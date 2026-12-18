"""Database persistence layer supporting MySQL (production) and SQLite (automated local tests)."""

from __future__ import annotations

import json
import sqlite3
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional
from urllib.parse import unquote, urlparse

import mysql.connector
from mysql.connector import pooling


class DatabaseUnavailableError(RuntimeError):
    """Raised when database persistence is unconfigured or unreachable."""


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")[:-3]


class FloorPlanRepository:
    """Stores plans, recognition jobs, geometry revisions, and 3D scene configurations."""

    def __init__(self, database_url: str) -> None:
        self.database_url = (database_url or "").strip()
        self._lock = threading.Lock()
        self._mysql_pool: Optional[pooling.MySQLConnectionPool] = None
        self._sqlite_path: Optional[Path] = None
        self._schema_ready = False

        if not self.database_url:
            raise DatabaseUnavailableError(
                "DATABASE_URL / MYSQL_URL is not configured. Configure MySQL in backend/.env."
            )

        parsed = urlparse(self.database_url)
        if parsed.scheme == "sqlite":
            db_path = unquote(parsed.path or "")
            if db_path.startswith("/") and parsed.netloc in ("", "."):
                # sqlite:///./file.db -> ./file.db ; sqlite:////abs/file.db -> /abs/file.db
                if db_path.startswith("//"):
                    db_path = db_path[1:]
                elif parsed.netloc == ".":
                    db_path = "." + db_path
                elif db_path.startswith("/./"):
                    db_path = db_path[1:]
            self._sqlite_path = Path(db_path or ":memory:")
        elif parsed.scheme.startswith("mysql"):
            self._mysql_config = {
                "host": parsed.hostname or "127.0.0.1",
                "port": parsed.port or 3306,
                "user": unquote(parsed.username or "root"),
                "password": unquote(parsed.password or ""),
                "database": parsed.path.lstrip("/") or "lhasa_interiors",
                "autocommit": False,
            }
        else:
            raise DatabaseUnavailableError(f"Unsupported database scheme: {parsed.scheme}")

    @property
    def is_sqlite(self) -> bool:
        return self._sqlite_path is not None

    def _connect(self):
        if self.is_sqlite:
            assert self._sqlite_path is not None
            if str(self._sqlite_path) != ":memory:":
                self._sqlite_path.parent.mkdir(parents=True, exist_ok=True)
            conn = sqlite3.connect(str(self._sqlite_path), check_same_thread=False)
            conn.row_factory = sqlite3.Row
            return conn
        try:
            if self._mysql_pool is None:
                self._mysql_pool = pooling.MySQLConnectionPool(
                    pool_name="lhasa_fp_pool",
                    pool_size=5,
                    **self._mysql_config,
                )
            return self._mysql_pool.get_connection()
        except mysql.connector.Error as exc:
            raise DatabaseUnavailableError(f"MySQL connection failed: {exc}") from exc

    def _ph(self) -> str:
        return "?" if self.is_sqlite else "%s"

    def ensure_schema(self) -> None:
        if self._schema_ready:
            return
        with self._lock:
            if self._schema_ready:
                return
            conn = self._connect()
            try:
                cur = conn.cursor()
                if self.is_sqlite:
                    stmts = [
                        """CREATE TABLE IF NOT EXISTS lhasa_fp_plans (
                            plan_id TEXT PRIMARY KEY,
                            lead_id TEXT,
                            file_name TEXT NOT NULL,
                            mime_type TEXT NOT NULL,
                            file_hash TEXT NOT NULL,
                            storage_rel_path TEXT NOT NULL,
                            access_token_hash TEXT NOT NULL,
                            page_count INTEGER NOT NULL DEFAULT 1,
                            selected_page INTEGER NOT NULL DEFAULT 1,
                            file_size INTEGER NOT NULL,
                            north_deg REAL NOT NULL DEFAULT 0.0,
                            status TEXT NOT NULL DEFAULT 'uploaded',
                            approved INTEGER NOT NULL DEFAULT 0,
                            approved_at TEXT,
                            created_at TEXT NOT NULL,
                            updated_at TEXT NOT NULL
                        )""",
                        """CREATE TABLE IF NOT EXISTS lhasa_fp_jobs (
                            job_id TEXT PRIMARY KEY,
                            plan_id TEXT NOT NULL,
                            status TEXT NOT NULL,
                            stage TEXT NOT NULL,
                            progress_pct INTEGER NOT NULL DEFAULT 0,
                            error_message TEXT,
                            started_at TEXT NOT NULL,
                            completed_at TEXT
                        )""",
                        """CREATE TABLE IF NOT EXISTS lhasa_fp_recognition (
                            cache_key TEXT PRIMARY KEY,
                            plan_id TEXT NOT NULL,
                            payload_json TEXT NOT NULL,
                            created_at TEXT NOT NULL
                        )""",
                        """CREATE TABLE IF NOT EXISTS lhasa_fp_revisions (
                            revision_id TEXT PRIMARY KEY,
                            plan_id TEXT NOT NULL,
                            version INTEGER NOT NULL,
                            geometry_json TEXT NOT NULL,
                            updated_by TEXT NOT NULL DEFAULT 'client',
                            created_at TEXT NOT NULL
                        )""",
                        """CREATE TABLE IF NOT EXISTS lhasa_fp_3d_projects (
                            plan_id TEXT PRIMARY KEY,
                            wall_height_m REAL NOT NULL DEFAULT 2.8,
                            wall_thickness_m REAL NOT NULL DEFAULT 0.16,
                            north_deg REAL NOT NULL DEFAULT 0.0,
                            scene_json TEXT NOT NULL,
                            furniture_json TEXT NOT NULL,
                            updated_at TEXT NOT NULL
                        )""",
                    ]
                else:
                    stmts = [
                        """CREATE TABLE IF NOT EXISTS lhasa_fp_plans (
                            plan_id VARCHAR(48) PRIMARY KEY,
                            lead_id VARCHAR(48) NULL,
                            file_name VARCHAR(255) NOT NULL,
                            mime_type VARCHAR(80) NOT NULL,
                            file_hash VARCHAR(64) NOT NULL,
                            storage_rel_path VARCHAR(500) NOT NULL,
                            access_token_hash VARCHAR(64) NOT NULL,
                            page_count INT UNSIGNED NOT NULL DEFAULT 1,
                            selected_page INT UNSIGNED NOT NULL DEFAULT 1,
                            file_size BIGINT UNSIGNED NOT NULL,
                            north_deg DOUBLE NOT NULL DEFAULT 0,
                            status VARCHAR(48) NOT NULL DEFAULT 'uploaded',
                            approved BOOLEAN NOT NULL DEFAULT FALSE,
                            approved_at DATETIME(3) NULL,
                            created_at DATETIME(3) NOT NULL,
                            updated_at DATETIME(3) NOT NULL,
                            INDEX idx_fp_hash (file_hash)
                        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4""",
                        """CREATE TABLE IF NOT EXISTS lhasa_fp_jobs (
                            job_id VARCHAR(64) PRIMARY KEY,
                            plan_id VARCHAR(48) NOT NULL,
                            status VARCHAR(32) NOT NULL,
                            stage VARCHAR(120) NOT NULL,
                            progress_pct TINYINT UNSIGNED NOT NULL DEFAULT 0,
                            error_message TEXT NULL,
                            started_at DATETIME(3) NOT NULL,
                            completed_at DATETIME(3) NULL,
                            INDEX idx_fp_jobs_plan (plan_id, started_at)
                        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4""",
                        """CREATE TABLE IF NOT EXISTS lhasa_fp_recognition (
                            cache_key VARCHAR(96) PRIMARY KEY,
                            plan_id VARCHAR(48) NOT NULL,
                            payload_json LONGTEXT NOT NULL,
                            created_at DATETIME(3) NOT NULL,
                            INDEX idx_fp_rec_plan (plan_id)
                        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4""",
                        """CREATE TABLE IF NOT EXISTS lhasa_fp_revisions (
                            revision_id VARCHAR(64) PRIMARY KEY,
                            plan_id VARCHAR(48) NOT NULL,
                            version INT UNSIGNED NOT NULL,
                            geometry_json LONGTEXT NOT NULL,
                            updated_by VARCHAR(64) NOT NULL DEFAULT 'client',
                            created_at DATETIME(3) NOT NULL,
                            INDEX idx_fp_rev_plan (plan_id, version)
                        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4""",
                        """CREATE TABLE IF NOT EXISTS lhasa_fp_3d_projects (
                            plan_id VARCHAR(48) PRIMARY KEY,
                            wall_height_m DOUBLE NOT NULL DEFAULT 2.8,
                            wall_thickness_m DOUBLE NOT NULL DEFAULT 0.16,
                            north_deg DOUBLE NOT NULL DEFAULT 0,
                            scene_json LONGTEXT NOT NULL,
                            furniture_json LONGTEXT NOT NULL,
                            updated_at DATETIME(3) NOT NULL
                        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4""",
                    ]
                for stmt in stmts:
                    cur.execute(stmt)
                conn.commit()
                self._schema_ready = True
            finally:
                conn.close()

    def _row_to_dict(self, cur, row) -> Optional[dict[str, Any]]:
        if row is None:
            return None
        if isinstance(row, sqlite3.Row):
            return dict(row)
        cols = [d[0] for d in cur.description]
        return dict(zip(cols, row))

    def create_plan(
        self,
        *,
        plan_id: str,
        file_name: str,
        mime_type: str,
        file_hash: str,
        storage_rel_path: str,
        access_token_hash: str,
        page_count: int,
        selected_page: int,
        file_size: int,
        lead_id: Optional[str] = None,
    ) -> dict[str, Any]:
        self.ensure_schema()
        now = utc_now_iso()
        p = self._ph()
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute(
                f"""INSERT INTO lhasa_fp_plans
                (plan_id, lead_id, file_name, mime_type, file_hash, storage_rel_path, access_token_hash,
                 page_count, selected_page, file_size, north_deg, status, approved, created_at, updated_at)
                VALUES ({', '.join([p] * 15)})""",
                (
                    plan_id,
                    lead_id,
                    file_name,
                    mime_type,
                    file_hash,
                    storage_rel_path,
                    access_token_hash,
                    page_count,
                    selected_page,
                    file_size,
                    0.0,
                    "uploaded",
                    0,
                    now,
                    now,
                ),
            )
            conn.commit()
            return self.get_plan(plan_id) or {}
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def get_plan(self, plan_id: str) -> Optional[dict[str, Any]]:
        self.ensure_schema()
        p = self._ph()
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute(f"SELECT * FROM lhasa_fp_plans WHERE plan_id={p} LIMIT 1", (plan_id,))
            return self._row_to_dict(cur, cur.fetchone())
        finally:
            conn.close()

    def update_plan_status(
        self,
        plan_id: str,
        *,
        status: Optional[str] = None,
        selected_page: Optional[int] = None,
        north_deg: Optional[float] = None,
        approved: Optional[bool] = None,
    ) -> None:
        self.ensure_schema()
        p = self._ph()
        updates: list[str] = [f"updated_at={p}"]
        params: list[Any] = [utc_now_iso()]
        if status is not None:
            updates.append(f"status={p}")
            params.append(status)
        if selected_page is not None:
            updates.append(f"selected_page={p}")
            params.append(selected_page)
        if north_deg is not None:
            updates.append(f"north_deg={p}")
            params.append(float(north_deg))
        if approved is not None:
            updates.append(f"approved={p}")
            params.append(1 if approved else 0)
            if approved:
                updates.append(f"approved_at={p}")
                params.append(utc_now_iso())
        params.append(plan_id)
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute(
                f"UPDATE lhasa_fp_plans SET {', '.join(updates)} WHERE plan_id={p}",
                tuple(params),
            )
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def upsert_job(
        self,
        *,
        job_id: str,
        plan_id: str,
        status: str,
        stage: str,
        progress_pct: int,
        error_message: Optional[str] = None,
        completed: bool = False,
    ) -> None:
        self.ensure_schema()
        p = self._ph()
        now = utc_now_iso()
        completed_at = now if completed else None
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute(f"SELECT job_id FROM lhasa_fp_jobs WHERE job_id={p}", (job_id,))
            exists = cur.fetchone() is not None
            if exists:
                cur.execute(
                    f"""UPDATE lhasa_fp_jobs
                    SET status={p}, stage={p}, progress_pct={p}, error_message={p}, completed_at={p}
                    WHERE job_id={p}""",
                    (status, stage, progress_pct, error_message, completed_at, job_id),
                )
            else:
                cur.execute(
                    f"""INSERT INTO lhasa_fp_jobs
                    (job_id, plan_id, status, stage, progress_pct, error_message, started_at, completed_at)
                    VALUES ({', '.join([p] * 8)})""",
                    (job_id, plan_id, status, stage, progress_pct, error_message, now, completed_at),
                )
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def get_job(self, job_id: str) -> Optional[dict[str, Any]]:
        self.ensure_schema()
        p = self._ph()
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute(
                f"SELECT * FROM lhasa_fp_jobs WHERE job_id={p} ORDER BY started_at DESC LIMIT 1",
                (job_id,),
            )
            return self._row_to_dict(cur, cur.fetchone())
        finally:
            conn.close()

    def get_latest_job(self, plan_id: str) -> Optional[dict[str, Any]]:
        self.ensure_schema()
        p = self._ph()
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute(
                f"SELECT * FROM lhasa_fp_jobs WHERE plan_id={p} ORDER BY started_at DESC LIMIT 1",
                (plan_id,),
            )
            return self._row_to_dict(cur, cur.fetchone())
        finally:
            conn.close()

    def save_recognition_result(self, cache_key: str, plan_id: str, payload: dict[str, Any]) -> None:
        self.ensure_schema()
        p = self._ph()
        conn = self._connect()
        try:
            cur = conn.cursor()
            serialized = json.dumps(payload)
            now = utc_now_iso()
            cur.execute(f"DELETE FROM lhasa_fp_recognition WHERE cache_key={p}", (cache_key,))
            cur.execute(
                f"INSERT INTO lhasa_fp_recognition (cache_key, plan_id, payload_json, created_at) VALUES ({p}, {p}, {p}, {p})",
                (cache_key, plan_id, serialized, now),
            )
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def get_recognition_by_cache(self, cache_key: str) -> Optional[dict[str, Any]]:
        self.ensure_schema()
        p = self._ph()
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute(
                f"SELECT payload_json FROM lhasa_fp_recognition WHERE cache_key={p} LIMIT 1",
                (cache_key,),
            )
            row = self._row_to_dict(cur, cur.fetchone())
            return json.loads(row["payload_json"]) if row else None
        finally:
            conn.close()

    def get_recognition_for_plan(self, plan_id: str) -> Optional[dict[str, Any]]:
        self.ensure_schema()
        p = self._ph()
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute(
                f"SELECT payload_json FROM lhasa_fp_recognition WHERE plan_id={p} ORDER BY created_at DESC LIMIT 1",
                (plan_id,),
            )
            row = self._row_to_dict(cur, cur.fetchone())
            return json.loads(row["payload_json"]) if row else None
        finally:
            conn.close()

    def save_geometry_revision(
        self,
        *,
        revision_id: str,
        plan_id: str,
        geometry: dict[str, Any],
        updated_by: str = "client",
    ) -> int:
        self.ensure_schema()
        p = self._ph()
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute(
                f"SELECT COALESCE(MAX(version), 0) FROM lhasa_fp_revisions WHERE plan_id={p}",
                (plan_id,),
            )
            row = cur.fetchone()
            next_version = int(row[0] if row else 0) + 1
            cur.execute(
                f"""INSERT INTO lhasa_fp_revisions (revision_id, plan_id, version, geometry_json, updated_by, created_at)
                VALUES ({p}, {p}, {p}, {p}, {p}, {p})""",
                (revision_id, plan_id, next_version, json.dumps(geometry), updated_by, utc_now_iso()),
            )
            conn.commit()
            return next_version
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def get_latest_geometry(self, plan_id: str) -> Optional[dict[str, Any]]:
        self.ensure_schema()
        p = self._ph()
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute(
                f"SELECT geometry_json FROM lhasa_fp_revisions WHERE plan_id={p} ORDER BY version DESC LIMIT 1",
                (plan_id,),
            )
            row = self._row_to_dict(cur, cur.fetchone())
            return json.loads(row["geometry_json"]) if row else None
        finally:
            conn.close()

    def save_3d_project(
        self,
        *,
        plan_id: str,
        wall_height_m: float,
        wall_thickness_m: float,
        north_deg: float,
        scene_json: dict[str, Any],
        furniture_json: list[dict[str, Any]],
    ) -> None:
        self.ensure_schema()
        p = self._ph()
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute(f"DELETE FROM lhasa_fp_3d_projects WHERE plan_id={p}", (plan_id,))
            cur.execute(
                f"""INSERT INTO lhasa_fp_3d_projects
                (plan_id, wall_height_m, wall_thickness_m, north_deg, scene_json, furniture_json, updated_at)
                VALUES ({p}, {p}, {p}, {p}, {p}, {p}, {p})""",
                (
                    plan_id,
                    wall_height_m,
                    wall_thickness_m,
                    north_deg,
                    json.dumps(scene_json),
                    json.dumps(furniture_json),
                    utc_now_iso(),
                ),
            )
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def get_3d_project(self, plan_id: str) -> Optional[dict[str, Any]]:
        self.ensure_schema()
        p = self._ph()
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute(f"SELECT * FROM lhasa_fp_3d_projects WHERE plan_id={p} LIMIT 1", (plan_id,))
            row = self._row_to_dict(cur, cur.fetchone())
            if not row:
                return None
            return {
                "wall_height_m": float(row["wall_height_m"]),
                "wall_thickness_m": float(row["wall_thickness_m"]),
                "north_deg": float(row["north_deg"]),
                "scene": json.loads(row["scene_json"]),
                "furniture": json.loads(row["furniture_json"]),
                "updated_at": str(row["updated_at"]),
            }
        finally:
            conn.close()

    def delete_plan(self, plan_id: str) -> bool:
        self.ensure_schema()
        p = self._ph()
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute(f"SELECT plan_id FROM lhasa_fp_plans WHERE plan_id={p}", (plan_id,))
            if cur.fetchone() is None:
                return False
            for table in (
                "lhasa_fp_3d_projects",
                "lhasa_fp_revisions",
                "lhasa_fp_recognition",
                "lhasa_fp_jobs",
                "lhasa_fp_plans",
            ):
                cur.execute(f"DELETE FROM {table} WHERE plan_id={p}", (plan_id,))
            conn.commit()
            return True
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()
