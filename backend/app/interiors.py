"""Validate scene coordinates against the server's immutable recognition revision."""
from math import dist
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field
from shapely.affinity import rotate
from shapely.geometry import LineString, Polygon, box


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)


class Furniture(StrictModel):
    id: str
    room: int
    name: str
    asset: str
    x: float
    y: float
    angle: float
    color: str = Field(pattern=r"^#[0-9a-fA-F]{6}$")
    material: str
    w: float = Field(ge=.02, le=6)
    h: float = Field(ge=.02, le=6)
    d: float = Field(ge=.02, le=6)


class Finish(StrictModel):
    name: str
    wall: str
    floor: str
    ceiling: str
    light: float = Field(ge=0,le=3)
    theme: str
    surface: str
    pattern: str


class Interior(StrictModel):
    name: str
    items: list[Furniture] = Field(max_length=500)
    scale: float = Field(gt=0, le=100000)
    reference: tuple[tuple[float,float],tuple[float,float]] | None = None
    source: Literal["manual","drawing","preview"] | None = None
    finishes: dict[int,Finish] = Field(default_factory=dict)


class Project(Interior):
    versions: list[Interior] = Field(default_factory=list,max_length=8)


def check_layout(project, geo):
    rooms = {r["id"]:Polygon(r["polygon"],r["holes"]) for r in geo["rooms"]}
    walls = [(LineString([w["p1"],w["p2"]]),w["thickness"]/2) for w in geo["walls"]]
    openings = [(Polygon(o["polygon"]),o) for o in geo["openings"]]
    for design in [project,*project.versions]:
        s = design.scale
        if not design.finishes.keys() <= rooms.keys() or (design.reference is not None and dist(*design.reference)==0):
            raise ValueError("Invalid reference or room")
        for item in design.items:
            x,y = item.x,item.y
            a,b = item.w*s/2,item.d*s/2
            footprint = rotate(box(x-a,y-b,x+a,y+b),item.angle)
            if item.room not in rooms or not rooms[item.room].contains(footprint):
                raise ValueError("Furniture crosses the room boundary")
            if any(footprint.distance(line)<=gap for line,gap in walls):
                raise ValueError("Furniture crosses a wall")
            for poly,o in openings:
                gap = o["width"]*.55 if o["kind"]=="door" else .05*s
                if footprint.distance(poly)<=gap:
                    raise ValueError("Furniture blocks an opening")
