"""Train the on-device swing verifier using synthetic door and non-door patches."""
import json
from pathlib import Path
import cv2
import numpy as np

rng = np.random.default_rng(4903)
# Sample ink on a quarter circle and two neighbouring radii. Splitting the
# arc in thirds discourages high scores from a single intersection.
angles = np.linspace(.12, np.pi / 2 - .12, 24)
radii = np.array([.80, 1., 1.20])[:, None]
x = np.rint(10 + 48 * radii * np.cos(angles)).astype(int)
y = np.rint(10 + 48 * radii * np.sin(angles)).astype(int)


def example(door):
    patch = np.zeros((80, 80), np.uint8)
    pen = int(rng.integers(1, 4))
    for _ in range(int(rng.integers(0, 6))):
        cv2.line(patch, tuple(rng.integers(80, size=2)), tuple(rng.integers(80, size=2)), 255, pen)
    if door:
        radius = int(rng.integers(46, 51))
        cv2.ellipse(patch, tuple(rng.integers(9, 12, size=2)), (radius, radius),
                    0, 0, 90, 255, pen, cv2.LINE_AA)
    else:
        kind = rng.integers(4)
        if kind == 0:
            cv2.rectangle(patch, (10, 10), (58, 58), 255, pen)
        elif kind == 1:
            cv2.line(patch, (10, 60), (60, 10), 255, pen)
        elif kind == 2:
            cv2.circle(patch, (34, 34), 24, 255, pen)
        else:
            cv2.putText(patch, '10', (9, 50), 0, 1, 255, pen)
    # Simulate faint ink, blur and deskewing noise.
    patch = cv2.GaussianBlur(patch, (5, 5), rng.uniform(.4, 1.2))
    ink = patch * rng.uniform(.25, 1) > 32
    return cv2.dilate(ink.astype('uint8'), np.ones((5, 5), np.uint8))[y, x].reshape(9, 8).mean(axis=1)


if __name__ == '__main__':
    target = np.arange(5000) % 2
    features = np.array([example(label) for label in target])
    features = np.column_stack((features, np.ones(len(features))))
    train = features[:4000]
    weights = np.linalg.solve(train.T @ train + np.eye(10), train.T @ target[:4000])
    predictions = features[4000:] @ weights >= .68
    truth = target[4000:].astype(bool)
    print('Synthetic holdout: TP, FP, FN, TN', *(int(v.sum()) for v in
          (predictions & truth, predictions & ~truth, ~predictions & truth, ~predictions & ~truth)))
    path = Path(__file__).resolve().parents[1] / 'frontend/src/lib/floorplan/doorWeights.json'
    path.write_text(json.dumps(weights.round(6).tolist()) + '\n')
