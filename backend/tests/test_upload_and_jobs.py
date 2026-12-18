"""Phase 2 tests: private upload storage, validation, background status, and deletion."""

from __future__ import annotations

import io
from pathlib import Path

import pymupdf
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.config import Settings
from app.main import create_app


def make_png_bytes(width: int = 320, height: int = 240) -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (width, height), color=(248, 244, 238)).save(buf, format="PNG")
    return buf.getvalue()


def make_pdf_bytes(pages: int = 2) -> bytes:
    doc = pymupdf.open()
    for index in range(pages):
        page = doc.new_page(width=400, height=300)
        page.insert_text((40, 60), f"Lhasa Floor Plan Page {index + 1}")
    raw = doc.tobytes()
    doc.close()
    return raw


@pytest.fixture()
def client(tmp_path: Path):
    storage_dir = tmp_path / "private_storage"
    db_file = tmp_path / "test.sqlite3"
    settings = Settings(
        host="127.0.0.1",
        port=8000,
        cors_origins=["http://localhost:3000"],
        database_url=f"sqlite:///{db_file}",
        storage_path=storage_dir,
        max_upload_bytes=2 * 1024 * 1024,
        model_path=tmp_path / "missing.onnx",
        studio_api_key="studio-test-secret",
        openai_api_key="",
        openai_model="gpt-4.1-mini",
    )
    app = create_app(settings)
    with TestClient(app) as test_client:
        yield test_client, storage_dir


def test_health_endpoint(client):
    test_client, _ = client
    res = test_client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["database_connected"] is True


def test_upload_png_private_access_and_delete(client):
    test_client, storage_dir = client
    png = make_png_bytes()
    res = test_client.post(
        "/api/floorplans/upload",
        files={"file": ("sample-plan.png", png, "image/png")},
    )
    assert res.status_code == 201
    uploaded = res.json()
    plan_id = uploaded["plan_id"]
    token = uploaded["access_token"]
    assert uploaded["page_count"] == 1
    assert uploaded["status"] == "uploaded"

    # File exists on private disk only
    assert (storage_dir / plan_id / "source.png").exists()

    # Unauthorized preview request must fail
    no_auth = test_client.get(f"/api/floorplans/{plan_id}/preview")
    assert no_auth.status_code == 401

    wrong_auth = test_client.get(
        f"/api/floorplans/{plan_id}/preview",
        headers={"X-Plan-Token": "wrong-token"},
    )
    assert wrong_auth.status_code == 403

    # Authorized preview & status succeed
    ok_preview = test_client.get(
        f"/api/floorplans/{plan_id}/preview",
        headers={"X-Plan-Token": token},
    )
    assert ok_preview.status_code == 200
    assert ok_preview.headers["cache-control"] == "private, no-store"

    status_res = test_client.get(
        f"/api/floorplans/status/{plan_id}",
        headers={"X-Plan-Token": token},
    )
    assert status_res.status_code == 200
    assert status_res.json()["status"] == "uploaded"

    # Delete removes DB record and private file
    del_res = test_client.delete(
        f"/api/floorplans/{plan_id}",
        headers={"X-Plan-Token": token},
    )
    assert del_res.status_code == 200
    assert not (storage_dir / plan_id).exists()


def test_upload_multipage_pdf_and_reject_spoofed_binary(client):
    test_client, _ = client
    pdf = make_pdf_bytes(pages=3)
    res = test_client.post(
        "/api/floorplans/upload",
        files={"file": ("villa.pdf", pdf, "application/pdf")},
        data={"selected_page": "2"},
    )
    assert res.status_code == 201
    body = res.json()
    assert body["page_count"] == 3
    assert body["selected_page"] == 2

    # Spoofed executable disguised as PNG must be rejected by magic bytes
    bad = test_client.post(
        "/api/floorplans/upload",
        files={"file": ("evil.png", b"MZ\x90\x00notapng", "image/png")},
    )
    assert bad.status_code == 400
    assert "valid PDF, JPG, PNG or WebP" in bad.json()["detail"]

    # PDF with /JavaScript active content must be rejected
    js_pdf = test_client.post(
        "/api/floorplans/upload",
        files={"file": ("bad.pdf", b"%PDF-1.7\n/JavaScript (alert(1))", "application/pdf")},
    )
    assert js_pdf.status_code == 400
    assert "active scripts" in js_pdf.json()["detail"]


def test_real_model_job(tmp_path):
    import time
    from dataclasses import replace
    from app.config import load_settings
    from PIL import ImageDraw
    settings = replace(load_settings(),storage_path=tmp_path,database_url=f"sqlite:///{tmp_path}/db.sqlite3")
    drawing = Image.new("RGB",(500,400),"white")
    pen = ImageDraw.Draw(drawing)
    pen.rectangle((40,40,460,360),outline="black",width=10)
    pen.line((250,40,250,360),fill="black",width=9)
    buf = io.BytesIO()
    drawing.save(buf,"PNG")
    with TestClient(create_app(settings)) as c:
        base = "/api/floorplans/"
        plan = c.post(base+"upload",files={"file":("rooms.png",buf.getvalue(),"image/png")}).json()
        headers = {"X-Plan-Token":plan["access_token"]}
        pid = plan["plan_id"]
        jid = c.post(base+"recognize",headers=headers,json={"plan_id":pid}).json()["job_id"]
        for _ in range(1200):
            status = c.get(base+"jobs/"+jid,headers=headers).json()
            if status["status"] in ("completed","failed"):
                break
            time.sleep(.1)
        assert status["status"]=="completed"
        assert c.get(base+"results/"+jid,headers={"X-Plan-Token":"wrong"}).status_code==403
        result = c.get(base+"results/"+jid,headers=headers).json()
        assert len(result["geometry"]["rooms"])>=2
        url = base+pid+"/project"
        assert c.put(url,headers=headers,json={"items":[],"walls":[]}).status_code==422
        assert c.put(url,headers=headers,json={"items":[],"name":"Test","scale":42,"reference":[[1,1],[43,1]]}).is_success
        project = c.get(url,headers=headers).json()
        assert project["geometry"]==result["geometry"]
        assert project["scene_3d"]["scene"]["name"]=="Test"


def test_interior_constraints():
    from app.interiors import Project,check_layout
    geometry={"rooms":[{"id":0,"polygon":[[0,0],[100,0],[100,100],[0,100]],"holes":[]}],
              "walls":[{"p1":[80,0],"p2":[80,50],"thickness":2}],
              "openings":[{"kind":"door","polygon":[[0,40],[4,40],[4,60],[0,60]],"width":20}]}
    item=dict(id="a",asset="bed",name="Bed",room=0,x=50,y=50,w=2,d=1,h=.9,angle=45,color="#123456",material="Oak")
    design = Project(name="Room",items=[item],scale=10,reference=[[0,0],[100,0]])
    check_layout(design,geometry)
    for x in (1,20,80,98):
        design.items[0].x=x
        with pytest.raises(ValueError):
            check_layout(design,geometry)


def test_still_webp_plan(client):
    api, _ = client
    raw = io.BytesIO()
    Image.new('RGB', (320, 240), 'white').save(raw, format='WEBP')
    response = api.post('/api/floorplans/upload', files={
        'file': ('apartment.webp', raw.getvalue(), 'image/webp')
    })
    assert response.status_code == 201
    assert response.json()['page_count'] == 1
    bad = api.post('/api/floorplans/upload', files={
        'file': ('bad.webp', b'RIFF1234WEBPbroken', 'image/webp')
    })
    assert 400 <= bad.status_code < 500
