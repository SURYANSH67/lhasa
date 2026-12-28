"""Train a lightweight verifier for faint rails in labelled floor-plan regions."""
import json
from pathlib import Path

import numpy as np


def strips(seed, count):
    rng = np.random.default_rng(seed)
    # Each row represents a candidate stroke sampled against paper on both sides.
    shape = (count, 96)
    target = np.arange(count) % 2
    signal = rng.uniform(9, 55, (count, 1))
    stroke = rng.random(shape) > rng.uniform(0, .17, (count, 1))
    # Paper noise, scattered lettering and abrupt changes in fill colour.
    scattered = rng.random(shape) < rng.uniform(.02, .6, (count, 1))
    edge = rng.random((count, 1)) < .4
    positive = target[:, None].astype(bool)
    center = np.where(positive, stroke, scattered | edge) * signal
    noise = rng.uniform(.2, 4, (count, 1))
    a = center + rng.normal(size=shape) * noise
    b = center + rng.normal(size=shape) * noise
    b -= (~positive & edge) * signal
    hits = np.maximum(a, b) >= 6
    both = np.minimum(a, b) >= 6
    features = np.column_stack((hits.mean(1), both.mean(1),
                                (hits[:, 1:] != hits[:, :-1]).mean(1), np.ones(count)))
    return features, target


if __name__ == '__main__':
    x, y = strips(1642, 16000)
    weights = np.zeros(x.shape[1])
    for _ in range(20):
        prob = 1 / (1 + np.exp(-x @ weights))
        hessian = x.T @ ((prob * (1 - prob))[:, None] * x) + np.eye(4)
        weights -= np.linalg.solve(hessian, x.T @ (prob - y) + weights)
    x, y = strips(9817, 4000)
    predicted = x @ weights >= 2
    fp = int(np.sum(predicted & (y == 0)))
    fn = int(np.sum(~predicted & (y == 1)))
    print(f'Synthetic holdout of {len(y)} strips: {fp} false positives, {fn} false negatives')
    path = Path(__file__).resolve().parents[1] / 'frontend/src/lib/floorplan/boundaryWeights.json'
    path.write_text(json.dumps(weights.round(6).tolist()) + '\n')
