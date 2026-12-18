const fs = require('node:fs'),
  ts = require('typescript'),
  assert = require('node:assert/strict');
require.extensions['.ts'] = (mod, file) =>
  mod._compile(
    ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { esModuleInterop:true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
    }).outputText,
    file,
  );
const {drawRoom,merge,split,opening,wall}=require('../src/lib/floorplan/corrections.ts')
const base={width:500,height:500,rooms:[],walls:[],openings:[],meta:{},px_per_meter:20}
const first=drawRoom(base,[[20,20],[180,20],[180,180],[20,180]],'Living')
assert.equal(first.rooms[0].area_m2,64)
assert.deepEqual(first.rooms[0].centroid,[100,100])
assert.throws(()=>drawRoom(first,[[50,50],[220,50],[220,220]],'Kitchen'),/overlaps/)
assert.throws(()=>drawRoom(base,[[20,20],[180,180],[20,180],[180,20]],'Bad'))
for(const vertical of [true,false]){
const halves=split(first,first.rooms[0],[100,100],vertical)
assert.equal(halves.rooms.length,2)
assert.equal(halves.rooms[1].area_m2,32)
assert.equal(merge(halves,...halves.rooms).rooms[0].area_m2,64)
}
const pair=drawRoom(first,[[185,20],[300,20],[300,180],[185,180]],'Dining')
assert.equal(merge(pair,...pair.rooms).rooms.length,1)
const w=wall(pair,[180,20],[180,180])
const door=opening(w,w.walls[0],[179,40],[183,70],'door')
assert.deepEqual(door.openings[0].center,[180,55])
assert.throws(()=>opening(door,w.walls[0],[180,60],[180,95],'window'))
const moved=wall(door,[200,20],[200,180],door.walls[0])
assert.deepEqual(moved.openings[0].center,[200,55])
assert.equal(base.rooms.length,0)
console.log('PASS room editing, area, split, merge, wall and opening constraints')
