"""Train a small linear second opinion for normalized fixture proposals.

Run with the backend Python environment. Uses only simulated symbols.
The held-out check measures synthetic consistency, not accuracy on real plans.
"""
import json
from pathlib import Path
import cv2
import numpy as np

rng = np.random.default_rng(873)
classes = ["toilet", "basin", "tub", "other"]


def example(label):
    a = np.zeros((72, 72), np.uint8)
    pen = int(rng.integers(2, 6))
    if label == "toilet":
        cv2.rectangle(a, (5, 6), (67, 17), 255, pen)
        cv2.ellipse(a, (36, 42), (24, 24), 0, 0, 360, 255, pen)
    elif label == "basin":
        cv2.ellipse(a, (36, 36), (29, 28), 0, 0, 360, 255, pen)
        cv2.line(a, (36, 3), (36, 31), 255, pen + 2)
    elif label == "tub":
        cv2.rectangle(a, (7, 8), (65, 64), 255, pen)
        cv2.line(a, (4, 36), (17, 36), 255, pen + 1)
    else:
        if rng.random() < .6:
            cv2.rectangle(a, (6, 6), (66, 66), 255, pen)
            cv2.line(a, (6, 6), (66, 66), 255, pen)
            cv2.line(a, (6, 66), (66, 6), 255, pen)
        else:
            cv2.putText(a, str(rng.integers(10, 99)), (2, 55), 0, 1.6, 255, pen)
    if rng.random() < .4:
        cv2.line(a, tuple(rng.integers(72, size=2)), tuple(rng.integers(72, size=2)), 255, pen)
    m = cv2.getRotationMatrix2D((36, 36), rng.uniform(-5, 5), rng.uniform(.93, 1.07))
    m[:, 2] += rng.uniform(-3, 3, 2)
    a = cv2.warpAffine(a, m, (72, 72))
    return cv2.resize(a, (9, 9), interpolation=cv2.INTER_AREA).flatten() / 255


if __name__ == "__main__":
    x = np.array([example(c) for _ in range(600) for c in classes])
    x = np.column_stack([x, np.ones(len(x))])
    y = np.tile(np.eye(4), (600, 1))
    weights = np.linalg.solve(x[:2000].T @ x[:2000] + 4*np.eye(82), x[:2000].T @ y[:2000])
    accuracy = np.mean((x[2000:] @ weights).argmax(1) == y[2000:].argmax(1))
    print(f"Synthetic holdout {accuracy:.1%}")
    if accuracy < .90:
        raise ValueError("Check training data")
    path = Path(__file__).resolve().parents[1] / "frontend/src/lib/floorplan/fixtureWeights.json"
    path.write_text(json.dumps(dict(zip(classes, weights.T.round(5).tolist()))) + "\n")
