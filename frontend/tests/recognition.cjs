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
  ['BAL C0NY', 'Balcony'],
  ['L0BBY', 'Lobby'],
  ['TERRACE','Terrace'],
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

const { enhanceScan } = require('../src/lib/floorplan/contrast.ts');
for (const [ink,paper] of [[155,222],[0,255],[209,215]]) {
  const pixels = new Uint8ClampedArray(4*12*10).fill(255);
  for(let i=0;i<120;i++) if(i%12<10) pixels.fill(i%12===2?ink:paper,4*i,4*i+3);
  const before = pixels.slice();
  enhanceScan(pixels,10,10,12);
  if(ink===155) {
    assert.ok(pixels[8]<70 && pixels[0]===255);
    assert.equal(pixels[11],255);
    assert.equal(pixels[44],255);
  } else assert.deepEqual(pixels,before);
}

const {previewScale} = require('../src/lib/floorplan/scale.ts');
{
  const g = {width:900,height:400,openings:[],walls:[],rooms:[0,450].map((x,id)=>({
    id,label:'room',holes:[],area_px:120000,polygon:[[x,0],[x+400,0],[x+400,300],[x,300]]
  }))};
  const scan = (...texts) => readLabels(g,texts.map((text,k)=>({text,bbox:{
    x0:150+450*k,x1:250+450*k,y0:100,y1:120
  }})),1,1);
  assert.deepEqual(previewScale(scan('4m × 3m','4000mm X 3000mm')), {scale:100,source:'drawing'});
  assert.equal(previewScale(scan('4m 3m','4m 3m')).source,'drawing');
  assert.equal(previewScale(scan('4m × 3m')).source,'preview');
  assert.equal(previewScale(scan('4m × 3m','8m x 6m')).source,'preview');
  assert.equal(scan('Owner 9999','4 x 3').dimensions.length,0);
  console.log('PASS printed measurements, inconsistent scales and ambiguous labels');
}

{
  const { printedSize } = require('../src/lib/floorplan/scale.ts');
  const shape = {polygon:[[0,0],[400,0],[400,300],[0,300]],holes:[[[10,10],[80,10],[80,80],[10,80]]]};
  const dimensions = [{text:'4m x 3m', position:[200,150]}, {text:'1m x 1m',position:[40,40]}];
  assert.deepEqual(printedSize({dimensions},shape),['4m','3m']);
  assert.equal(printedSize({dimensions:[...dimensions,{text:'2m x 3m',position:[100,100]}]},shape),undefined);
}

{
  const { passages, completeBalcony } = require('../src/lib/floorplan/gaps.ts');
  const wall = (p1,p2) => ({p1,p2,thickness:4});
  const door = y => ({kind:'door',center:[50,y],width:40,depth:4});
  const corridor = {rooms:[], openings:[door(10),door(90)],
    walls:[wall([28,10],[28,90]),wall([72,10],[72,90])]};
  const gaps = passages(corridor);
  assert.equal(gaps.length,1);
  assert.equal(passages({...corridor,rooms:gaps}).length,0);
  assert.equal(passages({...corridor,walls:[...corridor.walls,wall([28,50],[72,50])]}).length,0);
  const balcony = {...room,label:'Balcony',area_px:2400,polygon:[[10,52],[70,52],[70,92],[10,92]],holes:[]};
  const plan = {rooms:[balcony],openings:[{kind:'window',width:166,depth:6,center:[93,94]}],
    walls:[wall([180,20],[180,94]),wall([0,20],[180,20]),wall([40,22],[40,50]),wall([0,50],[40,50])]};
  const full=completeBalcony(plan,balcony);
  assert.deepEqual(full.polygon,[[10,52],[42,52],[42,22],[178,22],[178,92],[10,92]]);
  assert.equal(completeBalcony({...plan,openings:[]},balcony),balcony);
  console.log('PASS passage recovery, occupied gaps and recessed balcony');
}

{
  const { vectorize } = require('../src/lib/floorplan/vectorize.ts');
  const { WALL, DOOR, WINDOW, ROOM } = require('../src/lib/floorplan/types.ts');
  const mask = new Uint8Array(120*120);
  const fill = (x,y,w,h,label) => {
    for(let i=y;i<y+h;i++) mask.fill(label,i*120+x,i*120+x+w);
  };
  fill(20,10,60,100,WALL);
  fill(24,14,52,92,0);
  fill(20,32,4,18,DOOR);
  const scan = () => vectorize(mask,120,120).rooms;
  assert.equal(scan().length,0);
  fill(76,68,4,18,DOOR);
  assert.equal(scan().length,1);
  fill(76,68,4,18,WINDOW);
  assert.equal(scan().length,1);
  fill(35,10,15,4,0);
  assert.equal(scan().length,0);
  fill(35,10,15,4,WALL);
  fill(24,14,52,92,ROOM);
  assert.equal(scan().length,1);
  console.log('PASS enclosed side entrances, window, exterior and existing room');
}

{
  const {joinBathRecesses} = require('../src/lib/floorplan/gaps.ts');
  const bath = {...room,label:'Hall bathroom'};
  const recess = {...room,id:1,polygon:[[0,300],[300,300],[300,420],[0,420]],area_px:36000,centroid:[150,360]};
  const rim = {id:0,p1:[50,300],p2:[250,300],thickness:14,exterior:false};
  const plan = {width:600,height:600,rooms:[bath,recess],walls:[rim],openings:[]};
  const joined = joinBathRecesses(plan);
  assert.equal(joined.rooms.length,1);
  assert.equal(joined.rooms[0].area_px,126000);
  assert.equal(joined.walls.length,0);
  assert.equal(joinBathRecesses({...plan,openings:[{wall_id:0}]}).rooms.length,2);
  assert.equal(joinBathRecesses({...plan,walls:[rim,{...rim,id:1,p1:[50,0],p2:[50,300]}]}).rooms.length,2);
  console.log('PASS bathtub recess and protected partitions');
}

{
  const { enhanceScan } = require('../src/lib/floorplan/contrast.ts');
  const { recoverLabelledRooms } = require('../src/lib/floorplan/faintRooms.ts');
  const pixels = new Uint8ClampedArray(400).fill(255);
  pixels.fill(235,0,12);
  enhanceScan(pixels,10,10,10);
  assert.ok(pixels[0]<110 && pixels[20]===255);
  const gray = new Uint8Array(200*200).fill(255);
  const wall = {id:1,p1:[20,40],p2:[180,40],thickness:6};
  const plan = {width:200,height:200,walls:[wall],rooms:[],openings:[],px_per_meter:null};
  const recover = () => recoverLabelledRooms(plan,gray,200,200,[{name:'Balcony',position:[100,90]}]);
  for(let y=40;y<=130;y++) gray[y*200+20]=gray[y*200+180]=235;
  assert.equal(recover().rooms.length,0);
  gray.fill(235,130*200+20,130*200+181);
  assert.equal(recover().rooms[0]?.label,'Balcony');
  // A line below the original contrast threshold with four missing pixels.
  gray.fill(245,130*200+20,130*200+181);
  gray.fill(255,130*200+80,130*200+84);
  assert.equal(recover().rooms[0]?.label,'Balcony');
  gray.fill(255,130*200+70,130*200+110);
  assert.equal(recover().rooms.length,0);
  console.log('PASS faint walls, pale balcony rails and exterior rejection');
}

{
  const { refineDoors } = require('../src/lib/floorplan/doorRecognition.ts');
  for(const vertical of [false,true]) {
    const point = (x,y) => vertical ? [y,x] : [x,y];
    const gray = new Uint8Array(400*400).fill(255);
    function ink(x,y,value) {
      const [a,b]=point(Math.round(x),Math.round(y));
      gray[400*b+a]=value;
    }
    const walls = [
      {id:1,p1:point(85,100),p2:point(320,100),thickness:10},
      {id:2,p1:point(50,30),p2:point(50,270),thickness:10},
    ];
    const scan = () => refineDoors({width:400,height:400,walls,openings:[]},gray,400,400);
    for(let y=95;y<=105;y++) for(let x=45;x<=320;x++) if(x<55 || x>=103) ink(x,y,0);
    assert.equal(scan().openings.length,0);
    for(let t=0;t<Math.PI/2;t+=.01) ink(55+48*Math.cos(t),105+48*Math.sin(t),200);
    const result=scan();
    assert.equal(result.openings.length,1);
    assert.equal(result.openings[0].width,48);
    assert.deepEqual(result.walls[0].p1,point(50,100));
    assert.equal(walls[0].p1[Number(vertical)],85);
    const stub={id:3,p1:point(50,110),p2:point(50,135),thickness:6};
    const fragment={id:5,kind:'door',wall_id:3,center:point(50,134),width:20};
    const filtered=refineDoors({width:400,height:400,walls:[...walls,stub],openings:[fragment]},gray,400,400);
    assert.deepEqual(filtered.openings.map(o=>o.wall_id),[1]);
  }
  console.log('PASS clipped horizontal and vertical swing doors, plain gap rejection');
}
