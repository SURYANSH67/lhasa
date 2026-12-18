"""Short-lived local OCR worker. No drawing is written to a temporary file."""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

if __name__ == "__main__":
    sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
    from app.recognition import ocr
    image = cv2.imdecode(np.frombuffer(sys.stdin.buffer.read(),np.uint8),cv2.IMREAD_COLOR)
    data = next(iter(ocr().predict(image)))
    words = []
    for box, text, score in zip(data["rec_polys"],data["rec_texts"],data["rec_scores"]):
        if score >= .65:
            words.append([*np.mean(box,axis=0).tolist(),text])
    print(json.dumps(words))
