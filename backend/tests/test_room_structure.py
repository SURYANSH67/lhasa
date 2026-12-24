"""Regression for a parked vehicle misclassified as rooms on a pale plan."""
import json
from pathlib import Path
import subprocess

import numpy as np


def test_reject_car_keep_small_enclosed_room():
    gray = np.full((512, 420), 255, dtype=np.uint8)
    mask = np.zeros_like(gray)
    for x, y, width, height in [(45, 45, 150, 160), (225, 45, 60, 58)]:
        gray[y-7:y+height+7, x-7:x+width+7] = 188
        gray[y:y+height, x:x+width] = 255
        mask[y:y+height, x:x+width] = 2
    gray[320:425, 80:126] = 65
    gray[322:423, 82:124] = 255
    gray[365:367, 80:126] = 65
    mask[322:365, 82:124] = 2
    mask[367:423, 82:124] = 2
    script = Path(__file__).resolve().parents[1] / 'vector.cjs'
    def detect(data):
        result = subprocess.run(['node', str(script), '420', '512'], input=data,
                                capture_output=True, check=True, timeout=15)
        return json.loads(result.stdout)['rooms']
    assert len(detect(mask.tobytes())) == 4
    rooms = detect(mask.tobytes() + gray.tobytes())
    assert len(rooms) == 2
    assert all(room['centroid'][1] < 210 for room in rooms)


def test_vehicle_and_detached_opening_are_not_architecture():
    gray = np.full((512, 420), 255, dtype=np.uint8)
    mask = np.zeros_like(gray)
    gray[40:220, 40:380] = 185
    gray[48:212, 48:372] = 255
    mask[gray == 185] = 1
    mask[48:212, 48:372] = 2
    # The classifier has labelled a thin vehicle outline as wall segments.
    gray[301:403, 80:125] = 90
    gray[303:401, 82:123] = 255
    mask[300:405, 78:127] = 1
    mask[306:399, 84:121] = 2
    mask[300:306, 90:110] = 3
    mask[340:346, 202:229] = 4
    script = Path(__file__).resolve().parents[1] / 'vector.cjs'
    result = subprocess.run(['node', str(script), '420', '512'],
                            input=mask.tobytes() + gray.tobytes(),
                            capture_output=True, check=True, timeout=15)
    geo = json.loads(result.stdout)
    assert len(geo['walls']) >= 4
    assert all(max(w['p1'][1], w['p2'][1]) < 250 for w in geo['walls'])
    assert not geo['openings']


def test_room_ocr_corrections_preserve_dimensions():
    from app.recognition import normalize_room_text
    assert normalize_room_text("BAL C0NY 23'-2") == "Balcony 23'-2"
    assert normalize_room_text("L0BBY") == "Lobby"
    assert normalize_room_text("10 x 10") == "10 x 10"
