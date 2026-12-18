"""Private filesystem storage and file validation for uploaded floor plans."""

from __future__ import annotations

import hashlib
import io
import os
import re
import secrets
from dataclasses import dataclass
from pathlib import Path

from PIL import Image, ImageFile

ImageFile.LOAD_TRUNCATED_IMAGES = False

ALLOWED_MIME_TYPES = {
    "application/pdf": ".pdf",
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

SUSPICIOUS_PDF_TOKENS = (
    b"/JavaScript",
    b"/JS ",
    b"/Launch",
    b"/EmbeddedFile",
    b"/OpenAction",
)


class StorageValidationError(ValueError):
    """Raised when an uploaded file fails size, format, or security validation."""


@dataclass(frozen=True)
class StoredUpload:
    plan_id: str
    access_token: str
    access_token_hash: str
    file_name: str
    mime_type: str
    file_size: int
    file_hash: str
    page_count: int
    rel_path: str
    abs_path: Path


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def sanitize_filename(raw_name: str) -> str:
    base = Path(raw_name or "floorplan").name
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", base).strip("._")
    return (cleaned or "floorplan")[:180]


def detect_mime_from_magic(raw: bytes, declared_mime: str, filename: str) -> str:
    """Validate true file signature via magic bytes rather than trusting extension alone."""
    lower = filename.lower()
    if raw[:5] == b"%PDF-" or (b"%PDF-" in raw[:1024] and declared_mime == "application/pdf"):
        return "application/pdf"
    if raw.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if raw.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if raw.startswith(b"RIFF") and raw[8:12] == b"WEBP":
        return "image/webp"
    # Reject mismatched or unknown binary headers explicitly.
    if declared_mime in ALLOWED_MIME_TYPES or lower.endswith((".pdf", ".jpg", ".jpeg", ".png", ".webp")):
        raise StorageValidationError(
            "File contents do not match a valid PDF, JPG, PNG or WebP header."
        )
    raise StorageValidationError("Unsupported file format. Upload a PDF, JPG, JPEG, PNG or WebP floor plan.")


def scan_and_count_pages(raw: bytes, mime_type: str) -> int:
    """Perform structural verification, lightweight malware/active-content scan, and PDF page counting."""
    if mime_type == "application/pdf":
        # Lightweight structural + active-script check before invoking PyMuPDF
        for token in SUSPICIOUS_PDF_TOKENS:
            if token in raw:
                raise StorageValidationError(
                    "Uploaded PDF contains active scripts or embedded launch actions and was rejected."
                )
        try:
            import pymupdf

            with pymupdf.open(stream=raw, filetype="pdf") as doc:
                page_count = doc.page_count
                if page_count < 1:
                    raise StorageValidationError("PDF contains no readable pages.")
                if page_count > 50:
                    raise StorageValidationError("PDF exceeds the 50-page limit. Extract the plan pages first.")
                return page_count
        except StorageValidationError:
            raise
        except Exception as exc:
            raise StorageValidationError(f"PDF file appears corrupted or unreadable: {exc}") from exc

    # Image structural verification via Pillow
    try:
        with Image.open(io.BytesIO(raw)) as img:
            if getattr(img, "is_animated", False):
                raise StorageValidationError("Use a single still image for the floor plan.")
            img.verify()
        with Image.open(io.BytesIO(raw)) as img:
            width, height = img.size
            if width < 64 or height < 64:
                raise StorageValidationError("Floor plan image is too small (minimum 64x64 px).")
            if width * height > 60_000_000:
                raise StorageValidationError("Floor plan image exceeds 60 megapixels.")
        return 1
    except StorageValidationError:
        raise
    except Exception as exc:
        raise StorageValidationError(f"Image could not be verified: {exc}") from exc


def save_private_upload(
    storage_root: Path,
    raw: bytes,
    filename: str,
    declared_mime: str,
    max_bytes: int,
) -> StoredUpload:
    if not raw:
        raise StorageValidationError("Uploaded file is empty.")
    if len(raw) > max_bytes:
        raise StorageValidationError(
            f"Uploaded file exceeds maximum allowed size ({max_bytes // (1024 * 1024)} MB)."
        )

    safe_name = sanitize_filename(filename)
    mime_type = detect_mime_from_magic(raw, declared_mime, safe_name)
    page_count = scan_and_count_pages(raw, mime_type)

    plan_id = f"plan_{secrets.token_hex(8)}"
    access_token = secrets.token_urlsafe(24)
    file_hash = hashlib.sha256(raw).hexdigest()
    ext = ALLOWED_MIME_TYPES[mime_type]

    storage_root.mkdir(parents=True, exist_ok=True)
    plan_dir = (storage_root / plan_id).resolve()
    if storage_root.resolve() not in plan_dir.parents:
        raise StorageValidationError("Invalid storage destination.")
    plan_dir.mkdir(parents=True, exist_ok=True)

    rel_path = f"{plan_id}/source{ext}"
    abs_path = (storage_root / rel_path).resolve()
    with open(abs_path, "wb") as handle:
        handle.write(raw)
    try:
        os.chmod(abs_path, 0o600)
    except OSError:
        pass

    return StoredUpload(
        plan_id=plan_id,
        access_token=access_token,
        access_token_hash=hash_token(access_token),
        file_name=safe_name,
        mime_type=mime_type,
        file_size=len(raw),
        file_hash=file_hash,
        page_count=page_count,
        rel_path=rel_path,
        abs_path=abs_path,
    )


def resolve_private_file(storage_root: Path, rel_path: str) -> Path:
    candidate = (storage_root / rel_path).resolve()
    root = storage_root.resolve()
    if root not in candidate.parents and candidate != root:
        raise StorageValidationError("Path escapes private storage directory.")
    return candidate


def delete_plan_files(storage_root: Path, plan_id: str) -> None:
    if not re.fullmatch(r"plan_[a-f0-9]{16}", plan_id):
        return
    target = (storage_root / plan_id).resolve()
    if storage_root.resolve() not in target.parents or not target.exists():
        return
    for child in target.glob("**/*"):
        if child.is_file():
            child.unlink(missing_ok=True)
    for child in sorted(target.glob("**/*"), reverse=True):
        if child.is_dir():
            child.rmdir()
    target.rmdir()
