"""Pydantic data contracts for floor-plan upload, recognition, editing, and 3D generation."""

from __future__ import annotations

from typing import Literal, Optional
from pydantic import BaseModel, Field


Point2D = tuple[float, float]


class RoomDimensions(BaseModel):
    width: Optional[float] = Field(default=None, ge=0.0)
    length: Optional[float] = Field(default=None, ge=0.0)
    area: Optional[float] = Field(default=None, ge=0.0)


class RecognizedRoom(BaseModel):
    id: str
    name: str
    room_type: str = "other"
    confidence: float = Field(ge=0.0, le=1.0)
    polygon: list[list[float]]
    centroid: Optional[list[float]] = None
    dimensions: RoomDimensions = Field(default_factory=RoomDimensions)
    vastu_zone: Optional[str] = None
    needs_review: bool = True


class RecognizedWall(BaseModel):
    id: str
    start: list[float]
    end: list[float]
    thickness: float = Field(default=0.15, gt=0.0)
    exterior: bool = False
    confidence: float = Field(default=0.5, ge=0.0, le=1.0)


class RecognizedOpening(BaseModel):
    id: str
    kind: Literal["door", "window"]
    center: list[float]
    polygon: list[list[float]] = Field(default_factory=list)
    width: float = Field(gt=0.0)
    depth: float = Field(default=0.18, gt=0.0)
    angle_deg: float = 0.0
    wall_id: Optional[str] = None
    confidence: float = Field(default=0.5, ge=0.0, le=1.0)


class RecognitionPayload(BaseModel):
    plan_id: str
    unit: Literal["meters", "pixels"] = "pixels"
    scale_status: Literal["needs_confirmation", "calibrated", "printed_scale"] = "needs_confirmation"
    px_per_meter: Optional[float] = Field(default=None, gt=0.0)
    image_width_px: int = Field(gt=0)
    image_height_px: int = Field(gt=0)
    rooms: list[RecognizedRoom] = Field(default_factory=list)
    walls: list[RecognizedWall] = Field(default_factory=list)
    doors: list[RecognizedOpening] = Field(default_factory=list)
    windows: list[RecognizedOpening] = Field(default_factory=list)
    requires_review: bool = True
    notes: list[str] = Field(default_factory=list)
    ocr_labels_count: int = 0
    engine: str = "cv-onnx"


class UploadResponse(BaseModel):
    plan_id: str
    access_token: str
    file_name: str
    mime_type: str
    file_size: int
    page_count: int
    selected_page: int
    status: str
    preview_url: str


class RecognizeRequest(BaseModel):
    plan_id: str
    page: int = Field(default=1, ge=1)
    use_ai_validation: bool = False
    force_reprocess: bool = False


class JobStatusResponse(BaseModel):
    plan_id: str
    job_id: Optional[str] = None
    status: Literal["uploaded", "queued", "processing", "completed", "failed", "approved", "generated_3d"]
    stage: str
    progress_pct: int = Field(ge=0, le=100)
    error: Optional[str] = None
    requires_review: bool = True


class ScaleCalibrationRequest(BaseModel):
    point_a: list[float] = Field(min_length=2, max_length=2)
    point_b: list[float] = Field(min_length=2, max_length=2)
    known_meters: float = Field(gt=0.1, le=200.0)


class GeometryUpdateRequest(BaseModel):
    unit: Literal["meters", "pixels"] = "meters"
    scale_status: Literal["needs_confirmation", "calibrated", "printed_scale"] = "calibrated"
    px_per_meter: Optional[float] = Field(default=None, gt=0.0)
    rooms: list[RecognizedRoom]
    walls: list[RecognizedWall]
    doors: list[RecognizedOpening] = Field(default_factory=list)
    windows: list[RecognizedOpening] = Field(default_factory=list)
    north_deg: float = 0.0
    calibrate: Optional[ScaleCalibrationRequest] = None


class ApprovePlanRequest(BaseModel):
    approved_by: str = "client"
    north_deg: float = 0.0


class Generate3DRequest(BaseModel):
    wall_height_m: float = Field(default=2.8, ge=2.0, le=6.0)
    wall_thickness_m: float = Field(default=0.16, ge=0.05, le=0.6)
    north_deg: float = 0.0
    furniture: list[dict] = Field(default_factory=list)


class ProjectResponse(BaseModel):
    plan_id: str
    file_name: str
    mime_type: str
    page_count: int
    selected_page: int
    status: str
    approved: bool
    approved_at: Optional[str] = None
    north_deg: float = 0.0
    recognition: Optional[dict] = None
    geometry: Optional[dict] = None
    scene_3d: Optional[dict] = None
