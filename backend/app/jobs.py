"""Background task coordinator for non-blocking floor-plan recognition."""

from __future__ import annotations

import logging
import secrets
from concurrent.futures import ThreadPoolExecutor
from typing import Callable

from .db import FloorPlanRepository

logger = logging.getLogger("lhasa.floorplan.jobs")


class RecognitionJobManager:
    def __init__(self, repo: FloorPlanRepository, max_workers: int = 2) -> None:
        self.repo = repo
        self._executor = ThreadPoolExecutor(max_workers=max_workers, thread_name_prefix="fp-worker")

    def enqueue(
        self,
        plan_id: str,
        worker_fn: Callable[[Callable[[str, int], None]], None],
    ) -> str:
        job_id = f"job_{secrets.token_hex(8)}"
        self.repo.upsert_job(
            job_id=job_id,
            plan_id=plan_id,
            status="queued",
            stage="Queued for background recognition",
            progress_pct=5,
        )
        self.repo.update_plan_status(plan_id, status="queued")
        self._executor.submit(self._run, job_id, plan_id, worker_fn)
        return job_id

    def _run(
        self,
        job_id: str,
        plan_id: str,
        worker_fn: Callable[[Callable[[str, int], None]], None],
    ) -> None:
        def report_progress(stage: str, pct: int) -> None:
            clamped = max(0, min(99, int(pct)))
            self.repo.upsert_job(
                job_id=job_id,
                plan_id=plan_id,
                status="processing",
                stage=stage,
                progress_pct=clamped,
            )

        try:
            self.repo.update_plan_status(plan_id, status="processing")
            report_progress("Starting recognition pipeline", 10)
            worker_fn(report_progress)
            self.repo.upsert_job(
                job_id=job_id,
                plan_id=plan_id,
                status="completed",
                stage="Recognition completed; ready for 2D review",
                progress_pct=100,
                completed=True,
            )
            self.repo.update_plan_status(plan_id, status="completed")
        except Exception as exc:
            logger.exception("Recognition failed for %s", plan_id)
            self.repo.upsert_job(
                job_id=job_id,
                plan_id=plan_id,
                status="failed",
                stage="Recognition failed",
                progress_pct=100,
                error_message=str(exc)[:1000],
                completed=True,
            )
            self.repo.update_plan_status(plan_id, status="failed")

    def shutdown(self) -> None:
        self._executor.shutdown(wait=False)
