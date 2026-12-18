"""FastAPI service for Lhasa Interiors floor-plan storage, recognition, and 3D layout persistence."""

from __future__ import annotations

import json
import secrets
from threading import Lock
from .recognition import recognize
from .interiors import Project, check_layout
import hashlib
import hmac
import logging
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI, File, Form, Header, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse

from .config import Settings, load_settings
from .db import DatabaseUnavailableError, FloorPlanRepository
from .jobs import RecognitionJobManager
from .schemas import JobStatusResponse, ProjectResponse, UploadResponse
from .storage import (
    StorageValidationError,
    delete_plan_files,
    hash_token,
    resolve_private_file,
    save_private_upload,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("lhasa.floorplan.api")


def create_app(custom_settings: Optional[Settings] = None) -> FastAPI:
    settings = custom_settings or load_settings()
    repo: Optional[FloorPlanRepository] = None
    jobs: Optional[RecognitionJobManager] = None

    if settings.database_url:
        repo = FloorPlanRepository(settings.database_url)
        jobs = RecognitionJobManager(repo)

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        if repo is not None:
            try:
                repo.ensure_schema()
            except DatabaseUnavailableError as exc:
                logger.warning("Database unreachable on startup: %s", exc)
        yield
        if jobs is not None:
            jobs.shutdown()

    app = FastAPI(
        title="Lhasa Interiors Floor-Plan Recognition API",
        version="0.2.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    def require_repo() -> FloorPlanRepository:
        if repo is None:
            raise HTTPException(
                status_code=503,
                detail="Database is not configured. Set DATABASE_URL in backend/.env.",
            )
        return repo

    def authorize_plan(
        plan_id: str,
        x_plan_token: Optional[str],
        token_query: Optional[str],
        x_studio_key: Optional[str],
    ) -> dict:
        store = require_repo()
        plan = store.get_plan(plan_id)
        if not plan:
            raise HTTPException(status_code=404, detail="Floor plan not found.")
        if settings.studio_api_key and x_studio_key and hmac.compare_digest(x_studio_key, settings.studio_api_key):
            return plan
        provided = x_plan_token or token_query or ""
        if not provided:
            raise HTTPException(status_code=401, detail="Plan access token required.")
        if not hmac.compare_digest(hash_token(provided), plan["access_token_hash"]):
            raise HTTPException(status_code=403, detail="Invalid floor plan access token.")
        return plan

    gate = Lock()

    @app.post("/api/floorplans/recognize", status_code=202)
    def enqueue(body: dict, x_plan_token: str = Header()):
        plan_id = str(body.get("plan_id",""))
        plan = authorize_plan(plan_id,x_plan_token,None,None)
        store = require_repo()
        def worker(progress):
            path = resolve_private_file(settings.storage_path,plan["storage_rel_path"])
            result = recognize(path,plan,settings.model_path,progress)
            store.save_recognition_result(plan_id,plan_id,result)
            store.save_geometry_revision(revision_id=secrets.token_hex(12),plan_id=plan_id,
                                         geometry=result["geometry"],updated_by="model")
        with gate:
            latest = store.get_latest_job(plan_id)
            if latest and latest["status"] != "failed":
                return {"job_id":latest["job_id"]}
            return {"job_id":jobs.enqueue(plan_id,worker)}

    @app.get("/api/floorplans/jobs/{job_id}")
    def job(job_id: str, x_plan_token: str = Header()):
        row = require_repo().get_job(job_id)
        if not row:
            raise HTTPException(404,"Unknown job")
        authorize_plan(row["plan_id"],x_plan_token,None,None)
        return {k:row[k] for k in ("job_id","plan_id","status","stage","progress_pct")}

    @app.get("/api/floorplans/results/{job_id}")
    def results(job_id: str, x_plan_token: str = Header()):
        row = job(job_id,x_plan_token)
        if row["status"] != "completed":
            raise HTTPException(409,"Result unavailable")
        return require_repo().get_recognition_for_plan(row["plan_id"])

    @app.put("/api/floorplans/{plan_id}/project")
    def save_scene(plan_id: str, design: Project, x_plan_token: str = Header()):
        authorize_plan(plan_id,x_plan_token,None,None)
        store = require_repo()
        geometry = store.get_latest_geometry(plan_id)
        if not geometry:
            raise HTTPException(409,"Recognize the drawing first")
        body = design.model_dump()
        if len(json.dumps(body))>1000000:
            raise HTTPException(413,"Project too large")
        try:
            check_layout(design,geometry)
        except ValueError as exc:
            raise HTTPException(422,str(exc)) from exc
        store.save_3d_project(plan_id=plan_id,wall_height_m=2.8,wall_thickness_m=.16,north_deg=0,
                              furniture_json=body.pop("items"),scene_json=body)
        return {"saved":True}

    @app.get("/api/health")
    def health():
        db_ok = False
        db_mode = "unconfigured"
        if repo is not None:
            db_mode = "sqlite" if repo.is_sqlite else "mysql"
            try:
                repo.ensure_schema()
                db_ok = True
            except DatabaseUnavailableError:
                db_ok = False
        return {
            "status": "ok",
            "database_mode": db_mode,
            "database_connected": db_ok,
            "model_available": settings.model_path.exists(),
            "openai_configured": bool(settings.openai_api_key),
        }

    @app.post("/api/floorplans/upload", response_model=UploadResponse, status_code=201)
    async def upload_floorplan(
        file: UploadFile = File(...),
        selected_page: int = Form(default=1),
        lead_id: Optional[str] = Form(default=None),
    ):
        store = require_repo()
        raw = await file.read(settings.max_upload_bytes + 1)
        try:
            stored = save_private_upload(
                storage_root=settings.storage_path,
                raw=raw,
                filename=file.filename or "floorplan",
                declared_mime=file.content_type or "",
                max_bytes=settings.max_upload_bytes,
            )
        except StorageValidationError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

        page = max(1, min(selected_page, stored.page_count))
        try:
            store.create_plan(
                plan_id=stored.plan_id,
                file_name=stored.file_name,
                mime_type=stored.mime_type,
                file_hash=stored.file_hash,
                storage_rel_path=stored.rel_path,
                access_token_hash=stored.access_token_hash,
                page_count=stored.page_count,
                selected_page=page,
                file_size=stored.file_size,
                lead_id=lead_id,
            )
        except DatabaseUnavailableError as exc:
            delete_plan_files(settings.storage_path, stored.plan_id)
            raise HTTPException(status_code=503, detail=str(exc)) from exc

        return UploadResponse(
            plan_id=stored.plan_id,
            access_token=stored.access_token,
            file_name=stored.file_name,
            mime_type=stored.mime_type,
            file_size=stored.file_size,
            page_count=stored.page_count,
            selected_page=page,
            status="uploaded",
            preview_url=f"/api/floorplans/{stored.plan_id}/preview",
        )

    @app.get("/api/floorplans/status/{plan_id}", response_model=JobStatusResponse)
    def get_status(
        plan_id: str,
        x_plan_token: Optional[str] = Header(default=None),
        token: Optional[str] = Query(default=None),
        x_studio_key: Optional[str] = Header(default=None),
    ):
        plan = authorize_plan(plan_id, x_plan_token, token, x_studio_key)
        store = require_repo()
        latest_job = store.get_latest_job(plan_id)
        if not latest_job:
            return JobStatusResponse(
                plan_id=plan_id,
                status=plan["status"],
                stage="Uploaded to private storage; ready to recognize",
                progress_pct=0,
                requires_review=True,
            )
        return JobStatusResponse(
            plan_id=plan_id,
            job_id=latest_job["job_id"],
            status=latest_job["status"],
            stage=latest_job["stage"],
            progress_pct=int(latest_job["progress_pct"]),
            error=latest_job.get("error_message"),
            requires_review=True,
        )

    @app.get("/api/floorplans/{plan_id}/preview")
    def get_private_preview(
        plan_id: str,
        x_plan_token: Optional[str] = Header(default=None),
        token: Optional[str] = Query(default=None),
        x_studio_key: Optional[str] = Header(default=None),
    ):
        plan = authorize_plan(plan_id, x_plan_token, token, x_studio_key)
        file_path = resolve_private_file(settings.storage_path, plan["storage_rel_path"])
        if not file_path.exists():
            raise HTTPException(status_code=404, detail="Stored floor plan file missing.")
        return FileResponse(
            path=str(file_path),
            media_type=plan["mime_type"],
            filename=plan["file_name"],
            headers={"Cache-Control": "private, no-store"},
        )

    @app.get("/api/floorplans/{plan_id}/project", response_model=ProjectResponse)
    def get_project(
        plan_id: str,
        x_plan_token: Optional[str] = Header(default=None),
        token: Optional[str] = Query(default=None),
        x_studio_key: Optional[str] = Header(default=None),
    ):
        plan = authorize_plan(plan_id, x_plan_token, token, x_studio_key)
        store = require_repo()
        return ProjectResponse(
            plan_id=plan_id,
            file_name=plan["file_name"],
            mime_type=plan["mime_type"],
            page_count=int(plan["page_count"]),
            selected_page=int(plan["selected_page"]),
            status=plan["status"],
            approved=bool(plan["approved"]),
            approved_at=str(plan["approved_at"]) if plan.get("approved_at") else None,
            north_deg=float(plan.get("north_deg") or 0.0),
            recognition=store.get_recognition_for_plan(plan_id),
            geometry=store.get_latest_geometry(plan_id),
            scene_3d=store.get_3d_project(plan_id),
        )

    @app.delete("/api/floorplans/{plan_id}")
    def delete_plan(
        plan_id: str,
        x_plan_token: Optional[str] = Header(default=None),
        token: Optional[str] = Query(default=None),
        x_studio_key: Optional[str] = Header(default=None),
    ):
        authorize_plan(plan_id, x_plan_token, token, x_studio_key)
        store = require_repo()
        deleted = store.delete_plan(plan_id)
        delete_plan_files(settings.storage_path, plan_id)
        if not deleted:
            raise HTTPException(status_code=404, detail="Floor plan not found.")
        return {"deleted": True, "plan_id": plan_id}

    @app.exception_handler(DatabaseUnavailableError)
    def handle_db_error(_request, exc: DatabaseUnavailableError):
        return JSONResponse(status_code=503, content={"detail": str(exc)})

    return app


app = create_app()
