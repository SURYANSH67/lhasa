const fs = require('node:fs'),
  ts = require('typescript'),
  assert = require('node:assert/strict');
require.extensions['.ts'] = (mod, file) =>
  mod._compile(
    ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: {
        esModuleInterop: true,
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
      },
    }).outputText,
    file,
  );
const { readLabels } = require('../src/lib/floorplan/labels.ts');
const { outlines } = require('../src/lib/floorplan/outlined.ts');
const room = {
  id: 0,
  label: 'room',
  polygon: [
    [0, 0],
    [300, 0],
    [300, 300],
    [0, 300],
  ],
  holes: [],
  area_px: 90000,
  centroid: [150, 150],
};
const base = { rooms: [room], walls: [], openings: [], width: 300, height: 300, meta: {} };
const line = (text, x, y) => ({ text, bbox: { x0: x - 20, x1: x + 20, y0: y - 7, y1: y + 7 } });
const bed = readLabels(base, [line('PRIMARY', 145, 120), line('BEDROOM', 145, 140)], 1, 1);
assert.equal(bed.rooms[0].label, 'Main bedroom');
assert.equal(base.rooms[0].label, 'room');
const blank = new Uint8Array(300 * 300).fill(255);
assert.equal(outlines(blank, 300, 300, bed, 32).length, 0);
const shared = readLabels(
  base,
  [line('DINING', 80, 80), line('KITCHEN', 150, 200), line('LIVING', 60, 220), line('BEDROOM', 400, 400)],
  1,
  1,
);
assert.equal(shared.rooms[0].label, 'Dining / Kitchen / Living room');
const fp = readLabels(base, [line('BALCONY', 20, 25)], 1, 1);
assert.equal(fp.rooms[0].label, 'Balcony');
console.log('PASS label grouping, open areas, no furniture from text alone');
for (const [label, expected] of [
  ['W.C.', 'Toilet'],
  ['PANTRY', 'Pantry'],
  ['CLOSET', 'Closet'],
]) {
  assert.equal(readLabels(base, [line(label, 80, 80)], 1, 1).rooms[0].label, expected);
}
const bathroom = readLabels(base, [line('BATH', 75, 80)], 1, 1);
const { fixtures } = require('../src/lib/floorplan/fixtures.ts');
const scanFixtures = (g, ink) => {
  const items = [];
  fixtures(ink, 300, 300, g, 40, items);
  return items;
};
const ink = new Float32Array(300 * 300);
assert.deepEqual(scanFixtures(bathroom, ink), []);
for (let y = 125; y <= 175; y++)
  for (let x = 125; x <= 175; x++) {
    const radius = Math.hypot((x - 150) / 11, (y - 150) / 9);
    if (Math.abs(radius - 1) < 0.17 || (Math.abs(x - 150) <= 1 && y >= 140 && y <= 148)) ink[y * 300 + x] = 1;
  }
const basins = scanFixtures(bathroom, ink);
assert.deepEqual(
  basins.map((i) => i.asset),
  ['basin'],
);
assert.ok(basins[0].evidence);
assert.deepEqual(scanFixtures(bed, ink), []);
console.log('PASS small space labels, basin recognition and bedroom exclusion');
