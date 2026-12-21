const fs = require('node:fs'),
  ts = require('typescript'),
  assert = require('node:assert/strict');
require.extensions['.ts'] = (mod, file) =>
  mod._compile(
    ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
    }).outputText,
    file,
  );
const { collision, nearWall, fits } = require('../src/lib/floorplan/interiors.ts');
const plan = {
  rooms: [
    {
      id: 1,
      polygon: [
        [0, 0],
        [500, 0],
        [500, 500],
        [0, 500],
      ],
      holes: [],
    },
  ],
  walls: [{ p1: [0, 0], p2: [500, 0], thickness: 10 }],
  openings: [],
};
const chair = { room: 1, id: 'a', asset: 'chair', w: 1, d: 1, h: 1, x: 100, y: 100, angle: 0 };
const second = { ...chair, id: 'b', x: 200 };
assert.equal(collision(chair, [second], 100), undefined);
assert.equal(collision({ ...chair, angle: 45 }, [second], 100), second);
assert.equal(collision({ ...chair, x: 151 }, [second], 100), second);
assert.equal(collision({ ...chair, x: 151, asset: 'rug' }, [second], 100), undefined);
assert.equal(collision(chair, [chair], 100), undefined);
const snap = nearWall({ ...chair, y: 61 }, plan, 100, []);
assert.equal(snap.y, 56.5);
assert.ok(fits(snap, 100, plan));
assert.ok(!fits({ ...chair, y: 54 }, 100, plan));
assert.ok(!fits({ ...chair, x: 501 }, 100, plan));
assert.ok(!fits({ ...chair, angle: NaN }, 100, plan));
assert.ok(
  !fits(chair, 100, {
    ...plan,
    openings: [
      {
        kind: 'door',
        width: 90,
        polygon: [
          [80, 0],
          [120, 0],
          [120, 10],
          [80, 10],
        ],
      },
    ],
  }),
);
console.log('PASS placement, rotation, contact, rugs, boundaries, doors, wall snapping');
const { applyStyle, placementTip, suggestedDesign } = require('../src/lib/floorplan/designOptions.ts');
const { residential, resolveResidentialTheme } = require('../src/lib/floorplan/residential.ts');
const bed = { ...chair, name: 'Queen bed', asset: 'bed', x: 250, y: 250, w: 1.5, d: 2 };
const original = { items: [bed], scale: 100, finishes: {} };
for (const style of [
  'Modern',
  'Contemporary',
  'Minimalist',
  'Scandinavian',
  'Japandi',
  'Bohemian (Boho)',
  'Mid-Century Modern',
  'Traditional Indian',
  'Neo-Classical',
  'Transitional',
  'Industrial',
  'Art Deco',
  'Luxury / Modern Classic',
  'Lhasa Signature',
]) {
  const result = applyStyle(original, plan, style);
  assert.equal(result.finishes[1].theme, style);
  assert.equal(result.items[0].color, residential[resolveResidentialTheme(style)].accent);
  assert.equal(result.items[0].x, bed.x);
  assert.equal(result.items[0].material, 'Linen');
}
assert.deepEqual(original.finishes, {});
for (const north of ['Top', 'Right', 'Bottom', 'Left']) {
  const suggested = suggestedDesign(original, plan, north, new Set());
  assert.ok(placementTip(suggested.items[0], north).matches);
  assert.ok(fits(suggested.items[0], 100, plan));
}
assert.equal(suggestedDesign(original, plan, 'Top', new Set([bed.id])).items[0], bed);
assert.equal(bed.angle, 0);
const blocked = { ...original, items: [{ ...bed, asset: 'cooktop', w: 2, d: 0.5 }] };
const narrow = {
  ...plan,
  rooms: [
    {
      id: 1,
      holes: [],
      polygon: [
        [100, 210],
        [400, 210],
        [400, 290],
        [100, 290],
      ],
    },
  ],
};
assert.equal(suggestedDesign(blocked, narrow, 'Top', new Set()).items[0].angle, 0);
console.log(
  'PASS residential palettes, orientation, ignored tips, read-only comparison and blocked rotations',
);

const { studioPosition, library } = require('../src/lib/floorplan/interiors.ts');
for (const [name,w,d,h,asset] of library['Lhasa Studio']) {
  const piece={...chair,name,w,d,h,asset}
  const placed=studioPosition(piece,plan,100,[],[250,450])
  assert.ok(placed && fits(placed,100,plan))
  assert.equal(placed.angle,180)
  assert.equal(studioPosition(piece,plan,100,[{...second,x:250,y:250,w:5,d:5}]),undefined)
}
console.log('PASS studio designs face into the room and reject occupied spaces')
