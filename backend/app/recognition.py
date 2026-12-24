import json
import re
import subprocess
import sys
import time
from functools import lru_cache
from threading import Lock

from pathlib import Path

import cv2
import numpy as np
import onnxruntime as ort
import pymupdf
from PIL import Image, ImageOps
from shapely.geometry import LineString, Point, Polygon

ocr_lock = Lock()


def normalize_room_text(text):
    text = re.sub(r"\bbal\s*c[o0]n[yv]\b", "Balcony", text, flags=re.I)
    return re.sub(r"\b[li][o0]\s*bb[yv]\b", "Lobby", text, flags=re.I)



@lru_cache(maxsize=1)
def session(path):
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    return ort.InferenceSession(str(path), options, providers=["CPUExecutionProvider"])


@lru_cache(maxsize=1)
def ocr():
    from paddleocr import PaddleOCR
    return PaddleOCR(lang="en", cpu_threads=2, use_doc_orientation_classify=False,
                     use_doc_unwarping=False, use_textline_orientation=False)


def read_plan(path, plan, notes):
    words = []
    if plan["mime_type"] == "application/pdf":
        with pymupdf.open(path, filetype="pdf") as doc:
            page = doc[int(plan["selected_page"]) - 1]
            scale = min(4, 3000 / max(page.rect.width, page.rect.height))
            pix = page.get_pixmap(matrix=pymupdf.Matrix(scale, scale), colorspace=pymupdf.csRGB)
            image = np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, 3)
            for x,y,X,Y,text,*_ in page.get_text("words"):
                pt = pymupdf.Point((x+X)/2, (y+Y)/2) * page.rotation_matrix
                words.append((pt.x*scale, pt.y*scale, text))
    else:
        with Image.open(path) as im:
            if im.width*im.height > 40000000:
                raise ValueError("Image exceeds 40 megapixels")
            rgba = ImageOps.exif_transpose(im).convert("RGBA")
            white = Image.new("RGB", rgba.size, "white")
            white.paste(rgba, mask=rgba.getchannel("A"))
            image = np.asarray(white)
    if not words:
        if max(image.shape[:2])<1400:
            factor = min(4,1800/max(image.shape[:2]))
            image = cv2.resize(image,None,fx=factor,fy=factor,interpolation=cv2.INTER_CUBIC)
        try:
            # Keep Paddle memory isolated from the interactive rendering session.
            with ocr_lock:
                worker = Path(__file__).with_name("read_labels.py")
                encoded = cv2.imencode(".png",cv2.cvtColor(image,cv2.COLOR_RGB2BGR))[1]
                output = subprocess.run([sys.executable,str(worker)],input=encoded.tobytes(),
                                        capture_output=True,check=True,timeout=150)
                words = json.loads(output.stdout.splitlines()[-1])
        except Exception:
            notes.append("OCR unavailable. Enter room names and measurements manually.")
    return image, words


def recognize(path, plan, model, progress):
    start = time.monotonic()
    notes = ["Experimental segmentation. Check boundaries, openings and printed text before furnishing."]
    progress("Reading drawing and labels", 20)
    image, words = read_plan(path, plan, notes)
    H,W = image.shape[:2]
    scale = 512/max(H,W)
    w,h = max(1,round(W*scale)), max(1,round(H*scale))
    rgb = cv2.resize(image,(w,h),interpolation=cv2.INTER_AREA)
    padded = cv2.copyMakeBorder(rgb,0,-h%32,0,-w%32,cv2.BORDER_CONSTANT,value=(255,255,255))
    tensor = ((padded/255-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)
    progress("Detecting rooms, walls and openings", 50)
    net = session(model)
    logits = net.run(None,{net.get_inputs()[0].name:tensor[None].astype('float32')})[0][0,:,:h,:w]
    mask = logits.argmax(0).astype('uint8')
    confidence = 1/np.exp(logits-logits.max(0)).sum(0)
    progress("Checking room boundaries", 80)
    script = Path(__file__).resolve().parents[1]/"vector.cjs"
    geo = json.loads(subprocess.run(["node",str(script),str(w),str(h)],input=mask.tobytes()+cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY).tobytes(),
                                    capture_output=True,check=True,timeout=25).stdout)
    def score(points, cls, thickness=None):
        region = np.zeros_like(mask)
        pts = np.int32(points)
        if thickness:
            cv2.line(region,*pts,1,max(1,round(thickness)))
        else:
            cv2.fillPoly(region,[pts],1)
        values = confidence[(region>0)&(mask==cls)]
        return round(float(values.mean()),3) if values.size else 0

    labels = [(Point(float(x*w/W),float(y*h/H)),normalize_room_text(s)) for x,y,s in words]
    geo["dimensions"] = [dict(position=list(pt.coords[0]),text=s) for pt,s in labels if re.search(r"\d",s)]
    polygons = {}
    for room in geo["rooms"]:
        poly = Polygon(room["polygon"],room["holes"])
        if not poly.is_valid or poly.area<=0:
            notes.append("An invalid room boundary was omitted.")
            continue
        polygons[room["id"]] = poly
        name = " ".join(s for pt,s in labels if poly.contains(pt) and re.search(
            r"bed|living|dining|hall|kitchen|bath|toilet|pooja|study|balcony|terrace|lobby|lounge|utility|room|office|porch|parking|garage|carport|gallery|verand|sit[ -]?out|passage|corridor|store|storage|drawing|stair|\bw\.?\s?c\b",s,re.I))
        room.update(label=name[:60] or room["label"],confidence=score(room["polygon"],2),
                    area_px=poly.area,measurementConfirmed=False)
    geo["rooms"] = [r for r in geo["rooms"] if r["id"] in polygons]
    lines = [LineString([a["p1"],a["p2"]]) for a in geo["walls"]]
    for wall,line in zip(geo["walls"],lines):
        tolerance = wall["thickness"]+2
        wall.update(confidence=score(line.coords,1,wall["thickness"]),
                    roomIds=[i for i,p in polygons.items() if line.distance(p)<tolerance])
        if not any(other is not line and other.distance(line)<tolerance for other in lines):
            notes.append("Check isolated wall segments.")
    for op in geo["openings"]:
        op["confidence"] = score(op["polygon"],3 if op["kind"]=="door" else 4)
        if op["wall_id"] is None:
            notes.append("Some openings have no detected parent wall.")
    geo["unassignedOpenings"] = [o for o in geo["openings"] if o["wall_id"] is None]
    geo["openings"] = [o for o in geo["openings"] if o["wall_id"] is not None]
    for key in ("rooms","walls","openings"):
        if not geo[key] or any(o["confidence"]<.7 for o in geo[key]):
            notes.append(f"Missing or uncertain {key}. Verify against the original.")
    return dict(geometry=geo,notes=list(dict.fromkeys(notes)),meanConfidence=float(confidence.mean()),
                processingMs=round((time.monotonic()-start)*1000))
