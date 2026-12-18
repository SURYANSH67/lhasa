'use client';

import { Canvas } from '@react-three/fiber';
import { ContactShadows, OrbitControls, RoundedBox, TransformControls, useGLTF } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsType } from 'three-stdlib';
import { Armchair, BedDouble, BookOpen, Coffee, Copy, LampDesk, LampFloor, Maximize2, Minus, PanelTop, Plus, RotateCw, Sofa, Sprout, Table2, Trash2, Tv } from 'lucide-react';
import { createStarterFurniture, type VastuFurnitureItem, type VastuInteriorDesign, type VastuInteriorRoomDesign, type VastuRoomKey } from '@/lib/vastu';
import type { Vastu2DRoom } from './Vastu2DPreview';
import Vastu2DPreview from './Vastu2DPreview';

const catalog = [
  { asset: 'designer-bed', label: 'Upholstered bed', category: 'Bedroom', icon: BedDouble, scale: [1, 1, 1] as [number, number, number] },
  { asset: 'designer-sofa', label: 'Linen sofa', category: 'Living', icon: Sofa, scale: [1, 1, 1] as [number, number, number] },
  { asset: 'designer-wardrobe', label: 'Walnut wardrobe', category: 'Storage', icon: PanelTop, scale: [1, 1, 1] as [number, number, number] },
  { asset: 'designer-dining-table', label: 'Stone dining table', category: 'Living', icon: Table2, scale: [1, 1, 1] as [number, number, number] },
  { asset: 'designer-chair', label: 'Dining chair', category: 'Living', icon: Armchair, scale: [1, 1, 1] as [number, number, number] },
  { asset: 'designer-coffee-table', label: 'Marble coffee table', category: 'Living', icon: Coffee, scale: [1, 1, 1] as [number, number, number] },
  { asset: 'designer-side-table', label: 'Bedside table', category: 'Bedroom', icon: Table2, scale: [1, 1, 1] as [number, number, number] },
  { asset: 'designer-floor-lamp', label: 'Brass floor lamp', category: 'Lighting', icon: LampFloor, scale: [1, 1, 1] as [number, number, number] },
  { asset: 'designer-tv-unit', label: 'Media console', category: 'Storage', icon: Tv, scale: [1, 1, 1] as [number, number, number] },
  { asset: 'designer-cabinet', label: 'Accent cabinet', category: 'Storage', icon: PanelTop, scale: [1, 1, 1] as [number, number, number] },
  { asset: 'designer-shelf', label: 'Oak display shelf', category: 'Storage', icon: BookOpen, scale: [1, 1, 1] as [number, number, number] },
  { asset: 'designer-plant', label: 'Indoor planter', category: 'Decor', icon: Sprout, scale: [1, 1, 1] as [number, number, number] },
  { asset: 'designer-pendant', label: 'Pendant light', category: 'Lighting', icon: LampDesk, scale: [1, 1, 1] as [number, number, number] },
];
const woods = [
  { name: 'Walnut', color: '#765039', finish: 'walnut' }, { name: 'Natural oak', color: '#b68459', finish: 'oak' },
  { name: 'Ivory', color: '#e9dfd1', finish: 'linen' }, { name: 'Plum', color: '#593953', finish: 'velvet' },
  { name: 'Sage', color: '#78836a', finish: 'matte' }, { name: 'Stone', color: '#c8c1b6', finish: 'marble' },
];
const wallSwatches = ['#eee7de', '#e8dfd9', '#ded8e4', '#d9d1c5', '#e6e8de'];
const floorSwatches = ['#cbb496', '#ad805b', '#c8c4bd', '#e0d8cc', '#a98e78'];
const paintMap: Record<string, string> = { walnut: '#765039', oak: '#b68459', linen: '#e9dfd1', velvet: '#593953', matte: '#78836a', marble: '#c8c1b6' };
const modelFootprints: Record<string, [number, number]> = { 'designer-bed': [2,2.05], 'designer-sofa': [2.25,.86], 'designer-wardrobe': [1.6,.62], 'designer-dining-table': [1.8,.95], 'designer-chair': [.48,.48], 'designer-coffee-table': [1.16,1.16], 'designer-side-table': [.6,.6], 'designer-floor-lamp': [.46,.46], 'designer-tv-unit': [1.86,.46], 'designer-cabinet': [.94,.48], 'designer-shelf': [1.3,.34], 'designer-plant': [.58,.58], 'designer-pendant': [.56,.56] };

function defaultDesign(room: Vastu2DRoom): VastuInteriorRoomDesign {
  return { roomKey: room.key, width: room.width, length: room.length, wallColor: '#eee7de', floorColor: '#cbb496', ceiling: false, lighting: 1, furniture: createStarterFurniture(room.key) };
}

function EditableModel({ item, selected, roomWidth, roomLength, onSelect, onUpdate, transformMode }: {
  item: VastuFurnitureItem; selected: boolean; roomWidth: number; roomLength: number;
  onSelect: () => void; onUpdate: (item: VastuFurnitureItem) => void; transformMode: 'translate' | 'rotate';
}) {
  const { scene } = useGLTF('/models/lhasa-vastu-furniture.glb');
  const source = scene.getObjectByName(item.asset);
  const modelRef = useRef<THREE.Group>(null);
  const clone = useMemo(() => {
    const object = source?.clone(true);
    object?.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      child.castShadow = true; child.receiveShadow = true;
      const original = child.material as THREE.MeshStandardMaterial;
      if (original?.isMeshStandardMaterial && (original.name.includes('oak') || original.name.includes('linen') || original.name.includes('cream') || original.name.includes('taupe'))) {
        const material = original.clone(); material.color.set(paintMap[item.material] || item.color); child.material = material;
      }
    });
    return object;
  }, [source, item.material, item.color]);
  const constrainTransform = (object: THREE.Object3D) => {
    const [width, depth] = modelFootprints[item.asset] || [.7,.7];
    const xLimit = Math.max(0, (roomWidth - width * object.scale.x) / 2 - .04), zLimit = Math.max(0, (roomLength - depth * object.scale.z) / 2 - .04);
    object.position.x = THREE.MathUtils.clamp(object.position.x, -xLimit, xLimit);
    object.position.z = THREE.MathUtils.clamp(object.position.z, -zLimit, zLimit);
    object.position.y = 0;
  };
  const setTransform = (object: THREE.Object3D) => {
    constrainTransform(object);
    const rotation = object.rotation.y;
    onUpdate({ ...item, position: [object.position.x, 0, object.position.z], rotation, scale: [object.scale.x, object.scale.y, object.scale.z] });
  };
  if (!clone) return null;
  return <group>
    {selected ? <TransformControls mode={transformMode} showY={false} onObjectChange={() => { if (modelRef.current) constrainTransform(modelRef.current); }} onMouseUp={() => { if (modelRef.current) setTransform(modelRef.current); }}>
      <group ref={modelRef} position={item.position} rotation={[0, item.rotation, 0]} scale={item.scale} onClick={(event) => { event.stopPropagation(); onSelect(); }}>
        <primitive object={clone} />
      </group>
    </TransformControls> : <group position={item.position} rotation={[0, item.rotation, 0]} scale={item.scale} onClick={(event) => { event.stopPropagation(); onSelect(); }}><primitive object={clone}/></group>}
    {selected && <mesh position={[item.position[0], .018, item.position[2]]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[.32, .36, 32]}/><meshBasicMaterial color="#a87746"/></mesh>}
  </group>;
}

function EditableRoom({ design, selectedItem, transformMode, onSelectItem, onUpdateItem }: {
  design: VastuInteriorRoomDesign; selectedItem: string; transformMode: 'translate' | 'rotate';
  onSelectItem: (id: string) => void; onUpdateItem: (item: VastuFurnitureItem) => void;
}) {
  const w = design.width, d = design.length, h = 2.65;
  return <group onPointerMissed={() => onSelectItem('')}>
    <mesh position={[0,-.09,0]} receiveShadow><boxGeometry args={[w,.18,d]}/><meshStandardMaterial color={design.floorColor} roughness={.72}/></mesh>
    <mesh position={[0,.008,0]} rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[w-.08,d-.08]}/><meshStandardMaterial color={design.floorColor} roughness={.7}/></mesh>
    {/* Three finished wall planes and skirting leave the front open for editing. */}
    <RoundedBox args={[w,h,.12]} position={[0,h/2,-d/2]} radius={.035} smoothness={3} castShadow receiveShadow><meshStandardMaterial color={design.wallColor} roughness={.94}/></RoundedBox>
    <RoundedBox args={[.12,h,d]} position={[-w/2,h/2,0]} radius={.03} smoothness={3} castShadow receiveShadow><meshStandardMaterial color={design.wallColor} roughness={.94}/></RoundedBox>
    <RoundedBox args={[.12,h,d]} position={[w/2,h/2,0]} radius={.03} smoothness={3} castShadow receiveShadow><meshStandardMaterial color={design.wallColor} roughness={.94}/></RoundedBox>
    {[-1,1].map((side) => <mesh key={side} position={[side*(w/2-.08),.085,0]} castShadow><boxGeometry args={[.045,.17,d-.1]}/><meshStandardMaterial color="#a98461"/></mesh>)}
    <mesh position={[0,1.96,-d/2+.075]}><boxGeometry args={[Math.min(1.4,w*.34),.92,.04]}/><meshPhysicalMaterial color="#b4d2ce" roughness={.12} transmission={.12} transparent opacity={.58}/></mesh>
    <mesh position={[0,1.96,-d/2+.1]}><boxGeometry args={[Math.min(1.5,w*.36),1.02,.035]}/><meshStandardMaterial color="#9d7454" wireframe/></mesh>
    <mesh position={[-w*.25,1.05,d/2-.06]} rotation={[0,Math.PI,0]}><boxGeometry args={[.92,2.12,.055]}/><meshStandardMaterial color="#785338" roughness={.5}/></mesh>
    {design.ceiling && <mesh position={[0,h+.015,0]}><planeGeometry args={[w,d]}/><meshStandardMaterial color="#fbf7ef" side={THREE.DoubleSide}/></mesh>}
    {design.furniture.map((item) => <EditableModel key={item.id} item={item} selected={item.id === selectedItem} roomWidth={w} roomLength={d} onSelect={() => onSelectItem(item.id)} onUpdate={onUpdateItem} transformMode={transformMode}/>)}
    <ContactShadows position={[0,-.17,0]} opacity={.28} scale={Math.max(w,d)*1.6} blur={2.5} far={5}/>
  </group>;
}

export default function VastuInteriorDesigner({ rooms, designs, onChange, north = 'Top', onRoomSizeChange, initialRoomKey }: {
  rooms: Vastu2DRoom[]; designs: VastuInteriorDesign; onChange: (designs: VastuInteriorDesign) => void;
  north?: string; onRoomSizeChange?: (key: VastuRoomKey, width: number, length: number) => void;
  initialRoomKey?: VastuRoomKey;
}) {
  const [roomKey, setRoomKey] = useState<VastuRoomKey>(initialRoomKey || rooms[0]?.key || 'living');
  const [selectedItem, setSelectedItem] = useState('');
  const [category, setCategory] = useState('All pieces');
  const [transformMode, setTransformMode] = useState<'translate' | 'rotate'>('translate');
  const orbitRef = useRef<OrbitControlsType>(null);
  const [view, setView] = useState<'3d' | '2d'>('3d');
  const room = rooms.find((candidate) => candidate.key === roomKey) || rooms[0];
  const design = room ? (designs[room.key] || defaultDesign(room)) : null;
  const selected = design?.furniture.find((item) => item.id === selectedItem);
  const selectedLimitX = selected && design ? Math.max(0, (design.width - (modelFootprints[selected.asset]?.[0] || .7) * selected.scale[0]) / 2 - .04) : 0;
  const selectedLimitZ = selected && design ? Math.max(0, (design.length - (modelFootprints[selected.asset]?.[1] || .7) * selected.scale[2]) / 2 - .04) : 0;
  const categories = ['All pieces', 'Bedroom', 'Living', 'Storage', 'Lighting', 'Decor'];
  const filteredCatalog = catalog.filter((item) => category === 'All pieces' || item.category === category);
  useEffect(() => { if (!rooms.some((item) => item.key === roomKey) && rooms[0]) setRoomKey(rooms[0].key); }, [rooms, roomKey]);
  useEffect(() => { if (initialRoomKey && rooms.some((item) => item.key === initialRoomKey)) { setRoomKey(initialRoomKey); setSelectedItem(''); } }, [initialRoomKey, rooms]);

  function updateDesign(next: VastuInteriorRoomDesign) { onChange({ ...designs, [next.roomKey]: next }); }
  function resizeDesign(width: number, length: number) {
    if (!design || !room) return;
    const furniture = design.furniture.map((item) => {
      const [footWidth, footDepth] = modelFootprints[item.asset] || [.7,.7];
      const limitX = Math.max(0, (width - footWidth * item.scale[0]) / 2 - .04);
      const limitZ = Math.max(0, (length - footDepth * item.scale[2]) / 2 - .04);
      return { ...item, position: [THREE.MathUtils.clamp(item.position[0], -limitX, limitX), 0, THREE.MathUtils.clamp(item.position[2], -limitZ, limitZ)] as [number,number,number] };
    });
    updateDesign({ ...design, width, length, furniture }); onRoomSizeChange?.(room.key, width, length);
  }
  function placeFurniture(asset: typeof catalog[number], position?: [number, number, number]) {
    if (!design || !room) return;
    const count = design.furniture.filter((item) => item.asset === asset.asset).length;
    const [footWidth, footDepth] = modelFootprints[asset.asset] || [.7,.7];
    const desired = position || [((count % 3) - 1) * .35, 0, Math.floor(count / 3) * .4];
    const xLimit = Math.max(0, (design.width - footWidth * asset.scale[0]) / 2 - .04), zLimit = Math.max(0, (design.length - footDepth * asset.scale[2]) / 2 - .04);
    const item: VastuFurnitureItem = { id: `${asset.asset}-${crypto.randomUUID()}`, asset: asset.asset, label: asset.label, position: [THREE.MathUtils.clamp(desired[0],-xLimit,xLimit), 0, THREE.MathUtils.clamp(desired[2],-zLimit,zLimit)], rotation: 0, scale: asset.scale, color: '#b68459', material: 'oak' };
    updateDesign({ ...design, width: room.width, length: room.length, furniture: [...design.furniture, item] });
    setSelectedItem(item.id); setView('3d');
  }
  function addFurniture(asset: typeof catalog[number]) { placeFurniture(asset); }
  function updateFurniture(item: VastuFurnitureItem) { if (design) updateDesign({ ...design, furniture: design.furniture.map((existing) => existing.id === item.id ? item : existing) }); }
  function patchSelected(patch: Partial<VastuFurnitureItem>) { if (selected) updateFurniture({ ...selected, ...patch }); }
  function duplicateSelected() {
    if (!selected || !design) return;
    const copy = { ...selected, id: `${selected.asset}-${crypto.randomUUID()}`, position: [THREE.MathUtils.clamp(selected.position[0] + .3,-selectedLimitX,selectedLimitX), 0, THREE.MathUtils.clamp(selected.position[2] + .3,-selectedLimitZ,selectedLimitZ)] as [number,number,number] };
    updateDesign({ ...design, furniture: [...design.furniture, copy] }); setSelectedItem(copy.id);
  }

  if (!room || !design) return <div className="rounded-2xl border border-[#e5d8c9] bg-white p-6 text-sm text-[#725d4a]">Add a room direction in the previous step to start a room design.</div>;
  return <section className="overflow-hidden rounded-2xl border border-[#dfcdbb] bg-[#fbf8f2] shadow-[0_16px_48px_rgba(65,42,24,.08)]">
    <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e5d8c9] bg-white/90 p-4 sm:p-5">
      <div><p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#a35d35]">Lhasa · room studio</p><h3 className="mt-1 text-lg font-medium text-[#3c2a20]">Design your interior in 3D</h3><p className="mt-1 max-w-2xl text-[11px] leading-relaxed text-[#796a5e]">Edit furniture and finishes for a room already marked on your Vastu plan. Room directions and rule calculations stay unchanged.</p></div>
      <div className="flex items-center gap-1 rounded-full bg-[#f5efe7] p-1"><button type="button" onClick={() => setView('2d')} className={`rounded-full px-3 py-1.5 text-[10px] ${view === '2d' ? 'bg-[#653c24] text-white' : 'text-[#705f51]'}`}>2D plan</button><button type="button" onClick={() => setView('3d')} className={`rounded-full px-3 py-1.5 text-[10px] ${view === '3d' ? 'bg-[#653c24] text-white' : 'text-[#705f51]'}`}>3D room editor</button></div>
    </header>
    <div className="flex flex-wrap gap-2 border-b border-[#eadfd2] bg-[#faf6ef] px-4 py-3">{rooms.map((item) => <button key={item.key} type="button" onClick={() => { setRoomKey(item.key); setSelectedItem(''); }} className={`rounded-full border px-3 py-1.5 text-[10px] ${item.key === room.key ? 'border-[#7a4729] bg-[#653c24] text-white' : 'border-[#e1d4c7] bg-white text-[#796b60]'}`}>{item.label}<span className={`ml-1.5 ${item.key === room.key ? 'text-[#ead2b6]' : 'text-[#a36a43]'}`}>{item.direction}</span></button>)}</div>
    {view === '2d' ? <div className="p-3 sm:p-5"><Vastu2DPreview rooms={rooms} north={north} activeRoomKey={room.key} onRoomSelect={(key) => { setRoomKey(key); setSelectedItem(''); }}/><p className="mt-3 text-[10px] text-[#796a5e]">Choose a room in the Vastu plan to open its matching 3D interior. Room directions remain attached to the same model.</p></div> : <div className="grid min-h-[590px] xl:grid-cols-[210px_minmax(0,1fr)_230px]">
      <aside className="border-b border-[#e5d8c9] bg-white/75 p-3 xl:border-b-0 xl:border-r"><div className="flex items-center justify-between"><h4 className="text-xs font-semibold text-[#3c2a20]">Furniture library</h4><span className="text-[9px] text-[#968170]">GLB models</span></div><div className="mt-3 flex flex-wrap gap-1">{categories.map((item)=><button key={item} type="button" onClick={()=>setCategory(item)} className={`rounded-full px-2 py-1 text-[9px] ${category===item?'bg-[#653c24] text-white':'bg-[#f4eee6] text-[#725d4a]'}`}>{item}</button>)}</div><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-1">{filteredCatalog.map((item)=>{const Icon=item.icon;return <button key={item.asset} type="button" draggable onDragStart={(event)=>event.dataTransfer.setData('application/x-lhasa-furniture',item.asset)} onClick={()=>addFurniture(item)} className="group flex min-w-0 items-center gap-2 rounded-xl border border-[#e7dacb] bg-[#fffdfa] p-2 text-left transition hover:border-[#ad805b] hover:bg-[#f8f0e7]" aria-label={`Add ${item.label} to room`}><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[radial-gradient(ellipse_at_center,#fff_0%,#eee5d8_100%)]"><Icon className="h-7 w-7 stroke-[1.35] text-[#775439]"/><span className="sr-only">{item.category} furniture preview</span></span><span className="min-w-0 flex-1"><span className="block truncate text-[10px] font-medium text-[#514031]">{item.label}</span><span className="mt-0.5 flex items-center gap-1 text-[9px] text-[#94785f]"><Icon className="h-3 w-3"/> Add to room</span></span><Plus className="h-3.5 w-3.5 shrink-0 text-[#a36a43]"/></button>})}</div><p className="mt-3 text-[9px] leading-relaxed text-[#938271]">Click to add or drag a piece into the room. GLB geometry is used in the editor.</p></aside>
      <div className="relative min-h-[420px] bg-[radial-gradient(ellipse_at_center,#fffdf9_0%,#eee7dc_100%)] sm:min-h-[520px]" onDragOver={(event)=>event.preventDefault()} onDrop={(event)=>{event.preventDefault();const assetName=event.dataTransfer.getData('application/x-lhasa-furniture');const asset=catalog.find((item)=>item.asset===assetName);if(!asset)return;const bounds=event.currentTarget.getBoundingClientRect();const x=((event.clientX-bounds.left)/bounds.width-.5)*design.width;const z=((event.clientY-bounds.top)/bounds.height-.5)*design.length;placeFurniture(asset,[THREE.MathUtils.clamp(x,-design.width/2+.5,design.width/2-.5),0,THREE.MathUtils.clamp(z,-design.length/2+.5,design.length/2-.5)]);}}>
        <div className="absolute left-3 top-3 z-10 flex gap-1 rounded-full border border-white/70 bg-white/85 p-1 shadow-sm"><button type="button" onClick={()=>{orbitRef.current?.dollyOut(1.15);orbitRef.current?.update();}} aria-label="Zoom out" className="rounded-full p-1.5 text-[#68452e]"><Minus className="h-3.5 w-3.5"/></button><button type="button" onClick={()=>orbitRef.current?.reset()} aria-label="Reset camera" className="rounded-full p-1.5 text-[#68452e]"><Maximize2 className="h-3.5 w-3.5"/></button><button type="button" onClick={()=>{orbitRef.current?.dollyIn(1.15);orbitRef.current?.update();}} aria-label="Zoom in" className="rounded-full p-1.5 text-[#68452e]"><Plus className="h-3.5 w-3.5"/></button></div>
          <div className="absolute right-3 top-3 z-10 rounded-full border border-white/70 bg-white/85 px-3 py-2 text-[9px] font-semibold tracking-wide text-[#6b513b] shadow-sm">{room.label} · {room.direction}</div>
        <Canvas shadows dpr={[1,1.35]} camera={{position:[room.width*1.1,room.length*.95,Math.max(room.width,room.length)*1.25],fov:38,near:.1,far:100}} gl={{antialias:true,alpha:true,powerPreference:'high-performance'}} onCreated={({gl})=>{gl.shadowMap.type=THREE.PCFSoftShadowMap;gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.12;}}>
          <color attach="background" args={['#f5f0e8']}/><ambientLight intensity={design.lighting} color="#fff9ef"/><hemisphereLight args={['#fffaf2','#9e8974',1.1]}/><directionalLight castShadow position={[-5,9,6]} intensity={2.2} color="#fff1dc" shadow-mapSize-width={1024} shadow-mapSize-height={1024}/><pointLight position={[0,2.25,0]} intensity={.35 * design.lighting} color="#f4d7a8"/>
          <EditableRoom design={design} selectedItem={selectedItem} transformMode={transformMode} onSelectItem={setSelectedItem} onUpdateItem={updateFurniture}/>
          <OrbitControls ref={orbitRef} makeDefault enableDamping dampingFactor={.08} enablePan enableZoom minDistance={Math.min(room.width,room.length)*.75} maxDistance={Math.max(room.width,room.length)*4} maxPolarAngle={Math.PI*.49} minPolarAngle={.12}/>
        </Canvas>
        <div className="pointer-events-none absolute bottom-3 left-3 rounded-xl border border-white/75 bg-white/85 px-3 py-2 text-[9px] text-[#715e4f] shadow-sm">Drag to orbit · scroll to zoom · right-drag to pan · select furniture to move</div>
        <div className="absolute bottom-3 right-3 flex gap-1 rounded-full border border-white/70 bg-white/90 p-1 shadow-sm"><button type="button" aria-label="Move furniture" onClick={()=>setTransformMode('translate')} className={`rounded-full p-1.5 ${transformMode==='translate'?'bg-[#ead8c3] text-[#55331f]':'text-[#806b57]'}`}><span className="text-[10px]">Move</span></button><button type="button" aria-label="Rotate furniture" onClick={()=>setTransformMode('rotate')} className={`rounded-full p-1.5 ${transformMode==='rotate'?'bg-[#ead8c3] text-[#55331f]':'text-[#806b57]'}`}><RotateCw className="h-3.5 w-3.5"/></button></div>
      </div>
      <aside className="border-t border-[#e5d8c9] bg-white/75 p-4 xl:border-l xl:border-t-0"><h4 className="text-xs font-semibold text-[#3c2a20]">Room &amp; finishes</h4><p className="mt-1 text-[9px] leading-relaxed text-[#8d7c6b]">Approximate dimensions from the room step. Edits update this room’s saved size and interior concept, not its Vastu direction.</p><div className="mt-3 grid grid-cols-2 gap-2"><label className="text-[9px] text-[#766553]">Width · m<input type="number" min="1" max="30" step=".1" value={design.width} onChange={(e)=>resizeDesign(Math.min(30,Math.max(1,Number(e.target.value)||1)),design.length)} className="mt-1 w-full rounded-lg border border-[#e2d5c8] bg-white px-2 py-2 text-xs text-[#493525]"/></label><label className="text-[9px] text-[#766553]">Length · m<input type="number" min="1" max="30" step=".1" value={design.length} onChange={(e)=>resizeDesign(design.width,Math.min(30,Math.max(1,Number(e.target.value)||1)))} className="mt-1 w-full rounded-lg border border-[#e2d5c8] bg-white px-2 py-2 text-xs text-[#493525]"/></label></div>
        <div className="mt-4"><p className="text-[10px] font-medium text-[#514031]">Wall colour</p><div className="mt-2 flex gap-2">{wallSwatches.map((color)=><button key={color} type="button" aria-label={`Wall colour ${color}`} onClick={()=>updateDesign({...design,wallColor:color})} className={`h-6 w-6 rounded-full border ${design.wallColor===color?'ring-2 ring-[#80542f] ring-offset-2':''}`} style={{backgroundColor:color}}/>)}</div></div>
        <div className="mt-4"><p className="text-[10px] font-medium text-[#514031]">Floor finish</p><div className="mt-2 flex gap-2">{floorSwatches.map((color,i)=><button key={color} type="button" aria-label={`Floor finish ${i+1}`} onClick={()=>updateDesign({...design,floorColor:color})} className={`h-6 w-6 rounded-md border ${design.floorColor===color?'ring-2 ring-[#80542f] ring-offset-2':''}`} style={{backgroundColor:color}}/>)}</div><p className="mt-1 text-[9px] text-[#917d68]">Oak · walnut · marble · warm tile</p></div>
        <div className="mt-4"><div className="flex items-center justify-between"><p className="text-[10px] font-medium text-[#514031]">Ceiling</p><button type="button" onClick={()=>updateDesign({...design,ceiling:!design.ceiling})} className="rounded-full border border-[#e2d5c8] px-2 py-1 text-[9px] text-[#725d4a]">{design.ceiling?'Show cutaway':'Add ceiling'}</button></div><label className="mt-3 block text-[9px] text-[#766553]">Ambient lighting<input type="range" min=".45" max="1.8" step=".05" value={design.lighting} onChange={(e)=>updateDesign({...design,lighting:Number(e.target.value)})} className="mt-1 w-full accent-[#765039]"/></label></div>
        <div className="mt-5 border-t border-[#e9ded2] pt-3">
          <div className="flex items-center justify-between"><p className="text-[10px] font-semibold text-[#514031]">Furniture in room</p><span className="text-[9px] text-[#9b8065]">{design.furniture.length}</span></div>
          {selected ? (
            <div className="mt-3 rounded-xl border border-[#e7dacb] bg-[#fcfaf7] p-3">
              <div className="flex items-start justify-between gap-2"><div><p className="text-[10px] font-semibold text-[#493525]">{selected.label}</p><p className="mt-0.5 text-[9px] text-[#8d7c6b]">Drag to reposition</p></div><div className="flex gap-1"><button type="button" aria-label="Duplicate selected furniture" onClick={duplicateSelected} className="rounded-md p-1.5 text-[#765039] hover:bg-[#f4eee6]"><Copy className="h-3.5 w-3.5"/></button><button type="button" aria-label="Remove selected furniture" onClick={()=>{updateDesign({...design,furniture:design.furniture.filter((item)=>item.id!==selected.id)});setSelectedItem('');}} className="rounded-md p-1.5 text-[#9a5a42] hover:bg-[#f4e8e0]"><Trash2 className="h-3.5 w-3.5"/></button></div></div>
              <label className="mt-3 block text-[9px] text-[#766553]">Position left / right<input type="range" min={-selectedLimitX} max={selectedLimitX} step=".05" value={selected.position[0]} onChange={(e)=>patchSelected({position:[Number(e.target.value),0,selected.position[2]]})} className="mt-1 w-full accent-[#765039]"/></label>
              <label className="mt-2 block text-[9px] text-[#766553]">Position front / back<input type="range" min={-selectedLimitZ} max={selectedLimitZ} step=".05" value={selected.position[2]} onChange={(e)=>patchSelected({position:[selected.position[0],0,Number(e.target.value)]})} className="mt-1 w-full accent-[#765039]"/></label>
              <p className="mt-2 text-[9px] text-[#766553]">Dimensions · proportional scale</p><div className="mt-1 grid grid-cols-3 gap-2"><label className="text-[8px] text-[#8d7c6b]">Width<input type="range" min=".55" max="1.45" step=".05" value={selected.scale[0]} onChange={(e)=>patchSelected({scale:[Number(e.target.value),selected.scale[1],selected.scale[2]]})} className="w-full accent-[#765039]"/></label><label className="text-[8px] text-[#8d7c6b]">Height<input type="range" min=".55" max="1.45" step=".05" value={selected.scale[1]} onChange={(e)=>patchSelected({scale:[selected.scale[0],Number(e.target.value),selected.scale[2]]})} className="w-full accent-[#765039]"/></label><label className="text-[8px] text-[#8d7c6b]">Depth<input type="range" min=".55" max="1.45" step=".05" value={selected.scale[2]} onChange={(e)=>patchSelected({scale:[selected.scale[0],selected.scale[1],Number(e.target.value)]})} className="w-full accent-[#765039]"/></label></div>
              <label className="mt-2 block text-[9px] text-[#766553]">Rotation · degrees<input type="range" min="0" max="360" step="5" value={THREE.MathUtils.radToDeg(selected.rotation)} onChange={(e)=>patchSelected({rotation:THREE.MathUtils.degToRad(Number(e.target.value))})} className="mt-1 w-full accent-[#765039]"/></label>
              <p className="mt-3 text-[9px] text-[#766553]">Material / colour</p><div className="mt-2 flex gap-2">{woods.map((wood)=><button key={wood.finish} type="button" aria-label={`Set ${selected.label} finish to ${wood.name}`} title={wood.name} onClick={()=>patchSelected({material:wood.finish,color:wood.color})} className={`h-6 w-6 rounded-full border ${selected.material===wood.finish?'ring-2 ring-[#80542f] ring-offset-2':''}`} style={{backgroundColor:wood.color}}/>)}</div>
            </div>
          ) : <div className="mt-3 rounded-xl bg-[#f7f2ea] p-3 text-[9px] leading-relaxed text-[#8d7c6b]">Choose a library piece or select an item in the room. You can move, rotate, resize, recolour or remove it here.</div>}
        </div>
        <div className="mt-4 rounded-xl bg-[#f7f2ea] p-3 text-[9px] text-[#806b57]"><strong className="text-[#60432b]">{design.width} × {design.length} m</strong><span className="ml-1">· {(design.width*design.length).toFixed(1)} m² · {room.direction}</span></div>
      </aside>
    </div>}
    <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e5d8c9] bg-white/90 px-4 py-3 text-[9px] text-[#84766b]"><span>Draft saved in this browser · included with your report when submitted</span><span>3D room concept uses approximate dimensions; Vastu directions stay unchanged</span></footer>
  </section>;
}

useGLTF.preload('/models/lhasa-vastu-furniture.glb');
