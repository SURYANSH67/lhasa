import { mkdir, writeFile } from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

// GLTFExporter uses FileReader only when it packs binary buffers/textures.
globalThis.FileReader = class FileReader {
  result = null; onloadend = null; onerror = null;
  readAsArrayBuffer(blob) { blob.arrayBuffer().then((value) => { this.result = value; this.onloadend?.(); }, (error) => this.onerror?.(error)); }
  readAsDataURL(blob) { blob.arrayBuffer().then((value) => { this.result = `data:${blob.type};base64,${Buffer.from(value).toString('base64')}`; this.onloadend?.(); }, (error) => this.onerror?.(error)); }
};

const scene = new THREE.Scene();
const mat = (color, roughness = .76, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const M = {
  oak: mat('#8e6040'), oak2: mat('#b08058'), cream: mat('#e7ddcf'), linen: mat('#f0e8dc'), taupe: mat('#b7a28c'),
  stone: mat('#d5cec2', .34), white: mat('#f5f3ef', .25), glass: mat('#a9c5c3', .17, .12), brass: mat('#b08a50', .28, .68),
  dark: mat('#393632', .35), olive: mat('#617558'), leaf: mat('#77865c'), tile: mat('#c9c6bd', .3),
};
for (const [name, material] of Object.entries(M)) material.name = name;
function box(parent, size, pos, material, name = '') {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material); mesh.position.set(...pos); mesh.name = name; parent.add(mesh); return mesh;
}
function sphere(parent, radius, pos, material, scale = [1,1,1], name = '') {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 18), material); mesh.position.set(...pos); mesh.scale.set(...scale); mesh.name = name; parent.add(mesh); return mesh;
}
function cylinder(parent, rTop, rBottom, height, pos, material, name = '') {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop,rBottom,height,24),material); mesh.position.set(...pos); mesh.name=name; parent.add(mesh); return mesh;
}
function furniture(key, create) { const group = new THREE.Group(); group.name = key; create(group); scene.add(group); }

furniture('bathroom', (g) => {
  box(g,[1.15,.12,1.15],[-.78,.08,-.42],M.tile,'shower-tray'); box(g,[.045,2,.98],[-.16,1.05,-.42],M.glass,'shower-glass');
  box(g,[.67,.5,.48],[.62,.34,-.48],M.oak2,'floating-vanity'); box(g,[.72,.08,.52],[.62,.62,-.48],M.stone,'vanity-top');
  sphere(g,.3,[.62,.72,-.48],M.white,[1,.46,.78],'basin'); cylinder(g,.025,.025,.38,[.62,.96,-.53],M.brass,'tap');
  sphere(g,.33,[-.73,.24,.69],M.white,[.85,.62,1.2],'toilet-bowl'); box(g,[.5,.49,.18],[-.73,.66,1.03],M.white,'toilet-cistern');
  box(g,[.58,.78,.045],[.62,1.76,-1.44],M.glass,'mirror');
});

furniture('kitchen', (g) => {
  box(g,[2.6,.82,.58],[0,.42,-1.05],M.oak,'base-cabinets'); box(g,[2.75,.1,.68],[0,.88,-1.05],M.stone,'countertop');
  box(g,[2.5,.58,.32],[0,1.48,-1.34],M.oak2,'wall-cabinets'); box(g,[.7,.06,.44],[-.66,.95,-1.05],M.glass,'sink');
  cylinder(g,.025,.025,.38,[-.66,1.15,-1.07],M.brass,'sink-faucet'); box(g,[.7,.07,.46],[.73,.96,-1.05],M.dark,'cooktop');
  for (const x of [.56,.9]) for (const z of [-1.2,-.9]) cylinder(g,.07,.07,.025,[x,1,z],M.brass,'burner');
  box(g,[.62,1.92,.58],[1.13,.96,.48],M.white,'refrigerator'); box(g,[.035,.62,.04],[1.39,1.04,.5],M.brass,'fridge-handle');
});

furniture('master', (g) => {
  box(g,[2.3,.38,1.8],[0,.25,-.24],M.oak,'bed-frame'); box(g,[2.25,.3,1.75],[0,.59,-.24],M.linen,'mattress');
  box(g,[2.35,1.15,.14],[0,1.16,-1.12],M.oak2,'headboard');
  box(g,[.78,.17,.44],[-.55,.83,-.64],M.white,'pillow-left'); box(g,[.78,.17,.44],[.55,.83,-.64],M.white,'pillow-right');
  box(g,[.43,.55,.42],[-1.32,.28,-.82],M.oak2,'bedside-left'); box(g,[.43,.55,.42],[1.32,.28,-.82],M.oak2,'bedside-right');
  box(g,[.82,1.95,.55],[1.13,.98,.95],M.oak,'wardrobe'); box(g,[.04,1.72,.05],[.97,.98,.67],M.brass,'wardrobe-handle');
});

furniture('living', (g) => {
  box(g,[2.45,.44,.66],[0,.33,-.8],M.taupe,'sofa-seat'); box(g,[2.5,.72,.2],[0,.78,-1.05],M.cream,'sofa-back');
  box(g,[.22,.62,.68],[-1.13,.56,-.8],M.taupe,'sofa-arm-left'); box(g,[.22,.62,.68],[1.13,.56,-.8],M.taupe,'sofa-arm-right');
  for (const x of [-.74,0,.74]) box(g,[.68,.22,.48],[x,.72,-.78],x===0?M.oak2:M.linen,'sofa-cushion');
  box(g,[2.75,.07,1.55],[0,.07,.82],M.taupe,'area-rug'); cylinder(g,.65,.65,.16,[0,.53,.43],M.stone,'coffee-table-top'); cylinder(g,.18,.25,.42,[0,.28,.43],M.oak,'coffee-table-pedestal');
  cylinder(g,.025,.025,1.46,[1.18,.73,-.78],M.brass,'floor-lamp-stem'); sphere(g,.21,[1.18,1.53,-.78],M.brass,[1,1,1],'floor-lamp-shade');
  cylinder(g,.19,.24,.38,[-1.15,.26,.45],M.oak2,'planter'); cylinder(g,.025,.025,.7,[-1.15,.72,.45],M.olive,'plant-stem');
  for (const p of [[-1.4,1,.4],[-.9,1.1,.42],[-1.18,1.22,.5]]) sphere(g,.28,p,M.leaf,[.5,1,.5],'plant-leaf');
});

furniture('pooja', (g) => {
  box(g,[1.18,1.45,.54],[0,.73,-.87],M.oak,'mandir-cabinet'); box(g,[1.38,.13,.7],[0,1.52,-.87],M.oak2,'mandir-canopy');
  box(g,[.1,1.34,.1],[-.57,.78,-.87],M.brass,'mandir-pillar-left'); box(g,[.1,1.34,.1],[.57,.78,-.87],M.brass,'mandir-pillar-right');
  box(g,[.91,.08,.52],[0,1.03,-.83],M.stone,'altar-shelf'); sphere(g,.12,[0,1.19,-.83],M.brass,[1,1.4,1],'diya');
  box(g,[1.35,.05,1.5],[0,.035,.38],M.taupe,'prayer-mat');
});

furniture('door', (g) => {
  box(g,[.09,2.2,.12],[-.46,1.1,0],M.oak,'jamb-left'); box(g,[.09,2.2,.12],[.46,1.1,0],M.oak,'jamb-right');
  box(g,[1.01,.12,.12],[0,2.19,0],M.oak,'lintel'); box(g,[.42,2.02,.065],[.23,1.05,.1],M.oak2,'open-door-leaf');
  sphere(g,.035,[.44,1.04,.14],M.brass,[1,1,1],'brass-door-knob');
});
furniture('window', (g) => {
  box(g,[1.3,.055,.07],[0,.45,0],M.oak,'window-top-trim'); box(g,[1.3,.055,.07],[0,-.45,0],M.oak,'window-sill');
  box(g,[.055,.9,.07],[-.62,0,0],M.oak,'window-left-trim'); box(g,[.055,.9,.07],[.62,0,0],M.oak,'window-right-trim');
  box(g,[.04,.84,.035],[0,0,-.02],M.oak,'window-mullion'); box(g,[1.18,.82,.018],[0,0,-.04],M.glass,'window-glazing');
});

// Individually placeable furniture assets for the interactive room designer.
// Each item is authored at roughly life-size proportions in metres.
furniture('designer-bed', (g) => {
  box(g,[2.0,.22,2.05],[0,.32,0],M.oak,'solid-oak-bed-frame');
  box(g,[1.9,.24,1.92],[0,.58,-.02],M.linen,'tailored-mattress');
  box(g,[2.04,1.08,.13],[0,.88,-.99],M.oak2,'upholstered-headboard');
  box(g,[.86,.14,.38],[-.47,.78,-.64],M.white,'left-pillow'); box(g,[.86,.14,.38],[.47,.78,-.64],M.white,'right-pillow');
  box(g,[1.9,.1,1.02],[0,.76,.42],M.cream,'folded-duvet');
  for (const x of [-.87,.87]) for (const z of [-.88,.88]) cylinder(g,.045,.055,.24,[x,.13,z],M.brass,'brushed-brass-bed-leg');
});
furniture('designer-sofa', (g) => {
  box(g,[2.25,.3,.86],[0,.36,0],M.oak,'sofa-base');
  box(g,[2.14,.38,.75],[0,.62,.02],M.cream,'upholstered-seat');
  box(g,[2.2,.74,.2],[0,.95,-.31],M.taupe,'sofa-back');
  for (const x of [-1.07,1.07]) box(g,[.22,.62,.83],[x,.65,0],M.taupe,'rolled-sofa-arm');
  for (const x of [-.68,0,.68]) box(g,[.58,.48,.18],[x,1.02,-.18],x===0?M.oak2:M.linen,'scatter-cushion');
  for (const x of [-.91,.91]) for (const z of [-.27,.27]) cylinder(g,.035,.045,.2,[x,.1,z],M.brass,'sofa-foot');
});
furniture('designer-wardrobe', (g) => {
  box(g,[1.6,2.2,.62],[0,1.13,0],M.oak,'walnut-wardrobe-body');
  box(g,[.018,2.06,.03],[0,1.13,-.325],M.oak2,'centre-door-reveal');
  for (const x of [-.52,.52]) { cylinder(g,.018,.018,.26,[x-.05,1.14,-.36],M.brass,'wardrobe-handle-top'); sphere(g,.035,[x-.05,1.28,-.36],M.brass,[.7,1.2,.7],'wardrobe-handle-cap'); }
  box(g,[1.64,.045,.66],[0,2.25,0],M.oak2,'wardrobe-crown');
  for (const x of [-.62,.62]) for (const z of [-.22,.22]) cylinder(g,.035,.04,.16,[x,.08,z],M.brass,'wardrobe-foot');
});
furniture('designer-dining-table', (g) => {
  box(g,[1.8,.12,.95],[0,.78,0],M.stone,'veined-stone-tabletop');
  box(g,[.17,.65,.17],[0,.4,0],M.oak,'sculptural-pedestal');
  box(g,[.58,.09,.36],[0,.2,0],M.oak2,'weighted-table-base');
});
furniture('designer-chair', (g) => {
  box(g,[.48,.12,.48],[0,.48,0],M.oak,'chair-seat-shell');
  box(g,[.46,.56,.11],[0,.79,-.18],M.cream,'upholstered-chair-back');
  for (const x of [-.18,.18]) for (const z of [-.17,.17]) cylinder(g,.022,.035,.46,[x,.22,z],M.brass,'tapered-chair-leg');
});
furniture('designer-coffee-table', (g) => {
  cylinder(g,.58,.58,.11,[0,.48,0],M.stone,'round-marble-top');
  cylinder(g,.24,.31,.38,[0,.23,0],M.oak,'fluted-pedestal');
  cylinder(g,.38,.38,.06,[0,.06,0],M.brass,'brass-plinth');
});
furniture('designer-side-table', (g) => {
  cylinder(g,.3,.28,.1,[0,.58,0],M.stone,'stone-top');
  cylinder(g,.12,.2,.52,[0,.28,0],M.oak,'turned-wood-base');
});
furniture('designer-floor-lamp', (g) => {
  cylinder(g,.2,.22,.06,[0,.04,0],M.brass,'weighted-brass-base');
  cylinder(g,.018,.025,1.55,[0,.82,0],M.brass,'slender-lamp-stem');
  cylinder(g,.23,.12,.25,[0,1.65,0],M.linen,'linen-drum-shade');
  sphere(g,.055,[0,1.48,0],M.white,[1,1,1],'warm-light-bulb');
});
furniture('designer-tv-unit', (g) => {
  box(g,[1.8,.48,.42],[0,.34,0],M.oak,'low-walnut-media-console');
  box(g,[1.86,.06,.46],[0,.6,0],M.oak2,'console-stone-cap');
  for (const x of [-.5,.5]) box(g,[.64,.32,.025],[x,.34,-.22],M.oak2,'reeded-cabinet-front');
  box(g,[.04,.25,.03],[0,.33,-.24],M.brass,'console-pull');
});
furniture('designer-cabinet', (g) => {
  box(g,[.9,1.45,.44],[0,.76,0],M.oak,'accent-cabinet');
  box(g,[.94,.07,.48],[0,1.5,0],M.stone,'cabinet-stone-top');
  for (const y of [.38,1.08]) box(g,[.84,.025,.025],[0,y,-.23],M.brass,'cabinet-detail');
  cylinder(g,.025,.025,.12,[0,.76,-.26],M.brass,'cabinet-knob');
});
furniture('designer-shelf', (g) => {
  for (const y of [.2,.75,1.3,1.85]) box(g,[1.3,.065,.32],[0,y,0],M.oak2,'floating-oak-shelf');
  for (const x of [-.58,.58]) box(g,[.06,1.95,.34],[x,1,0],M.oak,'shelf-upright');
});
furniture('designer-plant', (g) => {
  cylinder(g,.2,.29,.48,[0,.25,0],M.oak2,'ceramic-planter');
  cylinder(g,.018,.026,.75,[0,.86,0],M.olive,'plant-stem');
  for (const [x,y,z] of [[-.28,.75,0],[.26,.92,0],[-.14,1.15,.1],[.2,1.32,-.08],[0,1.52,0],[-.35,1.42,-.05]]) sphere(g,.24,[x,y,z],M.leaf,[.62,1,.34],'broad-leaf');
});
furniture('designer-pendant', (g) => {
  cylinder(g,.012,.012,.55,[0,1.55,0],M.brass,'pendant-cord');
  cylinder(g,.28,.13,.22,[0,1.18,0],M.brass,'brass-pendant-shade');
  sphere(g,.065,[0,1.05,0],M.white,[1,1,1],'warm-led');
});

const output = new URL('../public/models/lhasa-vastu-furniture.glb', import.meta.url);
await mkdir(new URL('../public/models/', import.meta.url), { recursive: true });
const binary = await new GLTFExporter().parseAsync(scene, { binary: true, onlyVisible: true });
await writeFile(output, Buffer.from(binary));
console.log(`Wrote ${output.pathname}`);
