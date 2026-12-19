const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { after, test } = require('node:test');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const output = fs.mkdtempSync(path.join(os.tmpdir(), 'lhasa-themes-'));
execFileSync(path.join(root, 'node_modules/.bin/tsc'), [
  path.join(root, 'src/lib/floorplan/designOptions.ts'),
  path.join(root, 'src/lib/floorplan/history.ts'),
  '--outDir', output,
  '--module', 'commonjs',
  '--moduleResolution', 'node',
  '--target', 'es2022',
  '--skipLibCheck',
  '--esModuleInterop',
  '--strict',
]);

const { applyStyle } = require(path.join(output, 'designOptions.js'));
const { appendSavedVersion, commitHistory, redoHistory, undoHistory } = require(path.join(output, 'history.js'));
const { residential, resolveResidentialTheme } = require(path.join(output, 'residential.js'));

after(() => fs.rmSync(output, { recursive: true, force: true }));

const geometry = {
  width: 1000,
  height: 600,
  rooms: [
    { id: 1, label: 'Living', polygon: [[0, 0], [500, 0], [500, 600], [0, 600]], holes: [], area_px: 300000, area_m2: 30, centroid: [250, 300] },
    { id: 2, label: 'Bedroom', polygon: [[500, 0], [1000, 0], [1000, 600], [500, 600]], holes: [], area_px: 300000, area_m2: 30, centroid: [750, 300] },
  ],
  walls: [], openings: [], wall_polygons: [], px_per_meter: 100, meta: {},
};
const base = {
  scale: 100,
  name: 'Theme test',
  finishes: {},
  items: [
    { id: 'sofa', room: 1, name: 'Sofa', asset: 'sofa', x: 140, y: 220, w: 2, d: 0.9, h: 0.8, angle: 0, color: '#ffffff', material: 'Matte' },
    { id: 'bed', room: 2, name: 'Bed', asset: 'bed', x: 740, y: 220, w: 1.8, d: 2, h: 0.8, angle: 0, color: '#ffffff', material: 'Matte' },
  ],
};

test('Modern Contemporary updates finishes and upholstery without changing plan geometry or placement', () => {
  const transformed = applyStyle(base, geometry, 'Modern Contemporary', 1);
  assert.equal(transformed.finishes[1].theme, 'Modern Contemporary');
  assert.equal(transformed.finishes[1].pattern, residential['Modern Contemporary'].wallFinish);
  assert.equal(transformed.finishes[1].surface, residential['Modern Contemporary'].surface);
  assert.equal(transformed.finishes[2], undefined);
  assert.deepEqual(transformed.items[0], { ...base.items[0], color: residential['Modern Contemporary'].accent, material: 'Linen', woodColor: residential['Modern Contemporary'].woodColor, themeStyle: 'Modern Contemporary' });
  assert.deepEqual(transformed.items[1], base.items[1]);
  assert.equal(transformed.items[0].x, base.items[0].x);
  assert.equal(transformed.items[0].y, base.items[0].y);
});

test('all twelve themes have distinct individual previews and apply to every room', () => {
  assert.equal(Object.keys(residential).length, 12);
  const paths = new Set();
  for (const [name, palette] of Object.entries(residential)) {
    assert.ok(fs.existsSync(path.join(root, 'public', palette.image)), `${name} preview exists`);
    paths.add(palette.image);
  }
  assert.equal(paths.size, 12);
  const transformed = applyStyle(base, geometry, 'Art Deco');
  assert.equal(transformed.finishes[1].theme, 'Art Deco');
  assert.equal(transformed.finishes[2].theme, 'Art Deco');
  assert.deepEqual(transformed.items.map(({ x, y }) => [x, y]), base.items.map(({ x, y }) => [x, y]));
});

test('theme reset returns a room to Modern Contemporary', () => {
  const themed = applyStyle(base, geometry, 'Art Deco');
  const reset = applyStyle(themed, geometry, 'Modern Contemporary', 2);
  assert.equal(reset.finishes[2].theme, 'Modern Contemporary');
  assert.equal(reset.finishes[1].theme, 'Art Deco');
});

test('older saved theme names map to the closest new theme', () => {
  assert.equal(resolveResidentialTheme('Modern'), 'Modern Contemporary');
  assert.equal(resolveResidentialTheme('Warm Neutral'), 'Modern Contemporary');
  assert.equal(resolveResidentialTheme('Modern Indian'), 'Traditional Indian');
});

test('commit, undo, and redo move through theme states correctly', () => {
  const before = applyStyle(base, geometry, 'Modern Contemporary', 1);
  const after = applyStyle(before, geometry, 'Japandi', 1);
  const committed = commitHistory(before, after, [], []);
  assert.equal(committed.current.finishes[1].theme, 'Japandi');
  const undone = undoHistory(committed.current, committed.past, committed.future);
  assert.equal(undone.current.finishes[1].theme, 'Modern Contemporary');
  const redone = redoHistory(undone.current, undone.past, undone.future);
  assert.equal(redone.current.finishes[1].theme, 'Japandi');
});

test('saved versions capture current design without nesting old history and cap at eight', () => {
  const saved = appendSavedVersion({ name: 'After style', theme: 'Japandi', versions: [{ name: 'old' }] }, Array.from({ length: 8 }, (_, i) => ({ name: `version-${i}` })));
  assert.equal(saved.versions.length, 8);
  assert.deepEqual(saved.versions[0], { name: 'After style', theme: 'Japandi' });
  assert.equal('versions' in saved.versions[0], false);
});

test('whole-home theme application keeps a before snapshot for the live 3D comparison', () => {
  const before = appendSavedVersion(base);
  const after = applyStyle(before, geometry, 'Modern Luxury');
  assert.equal(after.finishes[1].theme, 'Modern Luxury');
  assert.equal(after.finishes[2].theme, 'Modern Luxury');
  assert.equal(after.versions[0].finishes[1], undefined);
  assert.deepEqual(after.versions[0].items.map(({ x, y }) => [x, y]), base.items.map(({ x, y }) => [x, y]));
});
