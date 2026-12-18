"""Backend configuration loaded strictly from server environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from dotenv import load_dotenv

BACKEND_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_ROOT / ".env")


@dataclass(frozen=True)
class Settings:
    host: str
    port: int
    cors_origins: list[str]
    database_url: str
    storage_path: Path
    max_upload_bytes: int
    model_path: Path
    studio_api_key: str
    openai_api_key: str
    openai_model: str


def load_settings() -> Settings:
    storage_raw = os.getenv("STORAGE_PATH", "./private_storage")
    storage_path = Path(storage_raw)
    if not storage_path.is_absolute():
        storage_path = (BACKEND_ROOT / storage_path).resolve()

    model_raw = os.getenv("MODEL_PATH", "../frontend/public/models/floorplannet-lite.onnx")
    model_path = Path(model_raw)
    if not model_path.is_absolute():
        model_path = (BACKEND_ROOT / model_path).resolve()

    max_mb = max(1, int(os.getenv("MAX_UPLOAD_MB", "20")))
    origins_raw = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:3005")
    cors_origins = [origin.strip() for origin in origins_raw.split(",") if origin.strip()]

    return Settings(
        host=os.getenv("HOST", "127.0.0.1"),
        port=int(os.getenv("PORT", "8000")),
        cors_origins=cors_origins,
        database_url=os.getenv("DATABASE_URL") or os.getenv("MYSQL_URL") or "",
        storage_path=storage_path,
        max_upload_bytes=max_mb * 1024 * 1024,
        model_path=model_path,
        studio_api_key=os.getenv("STUDIO_API_KEY") or os.getenv("STUDIO_VASTU_REVIEW_KEY") or "",
        openai_api_key=os.getenv("OPENAI_API_KEY", "").strip(),
        openai_model=os.getenv("OPENAI_MODEL") or os.getenv("OPENAI_VASTU_MODEL") or "gpt-4.1-mini",
    )
