'use client';

import { Canvas } from '@react-three/fiber';
import { ContactShadows, OrbitControls, RoundedBox, useGLTF } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsType } from 'three-stdlib';
import { ArrowUpRight, DoorOpen, Grid2X2, Maximize2, Minus, Move, PanelsTopLeft, Plus, RotateCcw, Ruler, Sofa, SquareDashedMousePointer } from 'lucide-react';
import { createStarterFurniture, type VastuHouseOpening, type VastuHousePlan, type VastuHouseRoom, type VastuInteriorDesign, type VastuRoomKey } from '@/lib/vastu';
import type { Vastu2DRoom } from './Vastu2DPreview';
import VastuInteriorDesigner from './VastuInteriorDesigner';

const roomDirections: Record<string, [number, number]> = {
  'North-West': [0, 0], North: [1, 0], 'North-East': [2, 0], West: [0, 1], East: [2, 1], 'South-West': [0, 2], South: [1, 2], 'South-East': [2, 2],
};
const roomColors: Record<VastuRoomKey, string> = { kitchen: '#bd9c75', master: '#d5b99a', pooja: '#d5c38e', living: '#c7ad8f', bathroom: '#a9b6b2',toilet:'#75858e' };
const presets: { name: string; sourceKey: VastuRoomKey; width: number; length: number }[] = [
  { name: 'Bedroom', sourceKey: 'master', width: 3.6, length: 3.6 }, { name: 'Living room', sourceKey: 'living', width: 4.6, length: 3.8 },
  { name: 'Kitchen', sourceKey: 'kitchen', width: 3.2, length: 3 }, { name: 'Dining room', sourceKey: 'living', width: 3.2, length: 3 },
  { name: 'Bathroom', sourceKey: 'bathroom', width: 2.1, length: 2.4 }, { name: 'Store room', sourceKey: 'living', width: 2, length: 2.2 },
  { name: 'Prayer room', sourceKey: 'pooja', width: 1.8, length: 2 }, { name: 'Porch', sourceKey: 'living', width: 3.2, length: 2 },
];
const finishes: Record<string, string> = { walnut: '#765039', oak: '#b68459', linen: '#e9dfd1', velvet: '#593953', matte: '#78836a', marble: '#c8c1b6' };

function findOverlaps(rooms: VastuHouseRoom[]) {
  const overlaps: [VastuHouseRoom, VastuHouseRoom][] = [];
  for (let i = 0; i < rooms.length; i += 1) for (let j = i + 1; j < rooms.length; j += 1) {
    const a = rooms[i], b = rooms[j];
    const separated = a.x + a.width <= b.x + .02 || b.x + b.width <= a.x + .02 || a.z + a.length <= b.z + .02 || b.z + b.length <= a.z + .02;
    if (!separated) overlaps.push([a, b]);
  }
  return overlaps;
}

function makeHousePlan(rooms: Vastu2DRoom[]): VastuHousePlan {
  const base = rooms.map((room) => {
    const [col, row] = roomDirections[room.direction] || [1, 1];
    return { id: `room-${room.key}`, name: room.label, sourceKey: room.key, direction: room.direction, col, row, width: room.width, length: room.length };
  });
  const columnWidths = [0, 1, 2].map((col) => Math.max(2.4, ...base.filter((room) => room.col === col).map((room) => room.width)));
  const rowDepths = [0, 1, 2].map((row) => Math.max(2.2, ...base.filter((room) => room.row === row).map((room) => room.length)));
  const colStart = [0, columnWidths[0], columnWidths[0] + columnWidths[1]];
  const rowStart = [0, rowDepths[0], rowDepths[0] + rowDepths[1]];
  return {
    rooms: base.map((room) => ({ id: room.id, name: room.name, sourceKey: room.sourceKey, direction: room.direction, x: colStart[room.col] + (columnWidths[room.col] - room.width) / 2, z: rowStart[room.row] + (rowDepths[room.row] - room.length) / 2, width: room.width, length: room.length })),
    openings: [],
  };
}

function RoomWall({ room, wall, openings, wallColor }: { room: VastuHouseRoom; wall: VastuHouseOpening['wall']; openings: VastuHouseOpening[]; wallColor: string }) {
  // The dollhouse uses low cutaway walls so furniture remains visible from the orbit camera.
  const height = 1.1, thickness = .13;
  const horizontal = wall === 'north' || wall === 'south';
  const length = horizontal ? room.width : room.length;
  const openingsOnWall = openings.filter((opening) => opening.roomId === room.id && opening.wall === wall).map((opening) => {
    const center = THREE.MathUtils.clamp(opening.offset, 0, 1) * length;
    const openingWidth = Math.min(opening.width, length * .72);
    return { ...opening, start: THREE.MathUtils.clamp(center - openingWidth / 2, 0, length), end: THREE.MathUtils.clamp(center + openingWidth / 2, 0, length), center: THREE.MathUtils.clamp(center, 0, length) };
  }).sort((a, b) => a.start - b.start);
  const solids: [number, number][] = [];
  let cursor = 0;
  for (const opening of openingsOnWall) { if (opening.start > cursor) solids.push([cursor, opening.start]); cursor = Math.max(cursor, opening.end); }
  if (cursor < length) solids.push([cursor, length]);
  const baseX = room.x + room.width / 2, baseZ = room.z + room.length / 2;
  const centerY = height / 2;
  return <group>
    {solids.map(([start, end], index) => {
      const segment = end - start; const along = start + segment / 2;
      const x = horizontal ? room.x + along : wall === 'west' ? room.x : room.x + room.width;
      const z = horizontal ? wall === 'north' ? room.z : room.z + room.length : room.z + along;
      return <RoundedBox key={`${wall}-${index}`} args={horizontal ? [segment + .035, height, thickness] : [thickness, height, segment + .035]} position={[x, centerY, z]} radius={.025} smoothness={2} castShadow receiveShadow><meshStandardMaterial color={wallColor} roughness={.91}/></RoundedBox>;
    })}
    {openingsOnWall.map((opening) => {
      const x = horizontal ? room.x + opening.center : wall === 'west' ? room.x : room.x + room.width;
      const z = horizontal ? wall === 'north' ? room.z : room.z + room.length : room.z + opening.center;
      const door = opening.type === 'door';
      return <group key={opening.id}>
        {door ? <>
          <mesh position={[x, .63, z]} rotation={[0, horizontal ? .22 : Math.PI / 2 + .22, 0]} castShadow><boxGeometry args={horizontal ? [opening.end-opening.start-.05, 1.26, .055] : [.055, 1.26, opening.end-opening.start-.05]}/><meshStandardMaterial color="#8b6244" roughness={.58}/></mesh>
          <mesh position={[x, .64, z]}><boxGeometry args={horizontal ? [opening.end-opening.start, 1.3, .075] : [.075, 1.3, opening.end-opening.start]}/><meshStandardMaterial color="#bf9a73" wireframe/></mesh>
        </> : <>
          <mesh position={[x, .88, z]}><boxGeometry args={horizontal ? [opening.end-opening.start-.08, .48, .045] : [.045, .48, opening.end-opening.start-.08]}/><meshPhysicalMaterial color="#d5e0dc" roughness={.12} transmission={.18} transparent opacity={.55}/></mesh>
          <mesh position={[x, .88, z]}><boxGeometry args={horizontal ? [opening.end-opening.start, .54, .065] : [.065, .54, opening.end-opening.start]}/><meshStandardMaterial color="#8b6244" wireframe/></mesh>
        </>}
      </group>;
    })}
    {/* Room-edge plinths make the shell read as an architectural model. */}
    {[-1, 1].map((side) => <mesh key={side} position={horizontal ? [baseX, .075, baseZ - side * room.length / 2] : [baseX - side * room.width / 2, .075, baseZ]} castShadow><boxGeometry args={horizontal ? [room.width, .15, .035] : [.035, .15, room.length]}/><meshStandardMaterial color="#a47e5c" roughness={.72}/></mesh>)}
  </group>;
}

function HouseFurniture({ item, x, z, onPick }: { item: NonNullable<VastuInteriorDesign[VastuRoomKey]>['furniture'][number]; x: number; z: number; onPick: () => void }) {
  const { scene } = useGLTF('/models/lhasa-vastu-furniture.glb');
  const source = scene.getObjectByName(item.asset);
  const object = useMemo(() => {
    const clone = source?.clone(true);
    clone?.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      child.castShadow = true; child.receiveShadow = true;
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      child.material = materials.map((original) => {
        if (!(original instanceof THREE.MeshStandardMaterial)) return original;
        const material = original.clone();
        if (/oak|linen|cream|taupe|wood|fabric/i.test(material.name)) material.color.set(finishes[item.material] || item.color);
        return material;
      });
    });
    return clone;
  }, [source, item.material, item.color]);
  if (!object) return null;
  return <group position={[x + item.position[0], .04, z + item.position[2]]} rotation={[0, item.rotation, 0]} scale={item.scale} onClick={(event) => { event.stopPropagation(); onPick(); }}><primitive object={object}/></group>;
}

function DollhouseRoom({ room, plan, designs, selected, onSelect, onCustomize }: { room: VastuHouseRoom; plan: VastuHousePlan; designs: VastuInteriorDesign; selected: boolean; onSelect: () => void; onCustomize: () => void }) {
  const design = designs[room.sourceKey];
  const floor = design?.floorColor || roomColors[room.sourceKey];
  const wall = design?.wallColor || '#eee7de';
  const centerX = room.x + room.width / 2, centerZ = room.z + room.length / 2;
  return <group onClick={(event) => { event.stopPropagation(); onSelect(); }}>
    <mesh position={[centerX, -.075, centerZ]} receiveShadow><boxGeometry args={[room.width, .15, room.length]}/><meshStandardMaterial color={floor} roughness={.8}/></mesh>
    <mesh position={[centerX, .012, centerZ]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[Math.max(.1, room.width-.08), Math.max(.1, room.length-.08)]}/><meshStandardMaterial color={floor} roughness={.73}/></mesh>
    {(['north', 'east', 'south', 'west'] as const).map((side) => <RoomWall key={side} room={room} wall={side} openings={plan.openings} wallColor={wall}/>)}
    {(design?.furniture.length ? design.furniture : createStarterFurniture(room.sourceKey)).map((item) => <HouseFurniture key={item.id} item={item} x={centerX} z={centerZ} onPick={onCustomize}/>)}
    {selected && <mesh position={[centerX, .019, centerZ]} rotation={[-Math.PI/2, 0, 0]}><planeGeometry args={[Math.max(.1, room.width-.08), Math.max(.1, room.length-.08)]}/><meshBasicMaterial color="#c89862" transparent opacity={.18} depthWrite={false} polygonOffset polygonOffsetFactor={-1}/></mesh>}
    <ContactShadows position={[centerX, -.16, centerZ]} opacity={.18} scale={Math.max(room.width, room.length)*1.35} blur={2} far={3}/>
  </group>;
}

export default function VastuHouseDesigner({ rooms, designs, onChange, north = 'Top', referenceImage, referencePdf, onRoomSizeChange }: { rooms: Vastu2DRoom[]; designs: VastuInteriorDesign; onChange: (design: VastuInteriorDesign) => void; north?: string; referenceImage?: string; referencePdf?: string; onRoomSizeChange?: (key: VastuRoomKey, width: number, length: number) => void }) {
  const [mode, setMode] = useState<'plan'|'house'|'room'>('plan');
  const [selectedId, setSelectedId] = useState('');
  const [tool, setTool] = useState<'select'|'draw'|'door'|'window'>('select');
  const [drawPresetName, setDrawPresetName] = useState('Bedroom');
  const [showReference, setShowReference] = useState(true);
  const [referenceOpacity, setReferenceOpacity] = useState(.42);
  const [plan, setPlan] = useState<VastuHousePlan>(() => designs.housePlan?.rooms?.length ? designs.housePlan : makeHousePlan(rooms));
  const orbit = useRef<OrbitControlsType>(null);
  const pendingPlan = useRef(plan);
  const drag = useRef<{ id: string; pointerX: number; pointerY: number; x: number; z: number } | null>(null);
  const drawStart = useRef<{x:number;z:number}|null>(null);
  const roomSignature = rooms.map((room) => `${room.key}:${room.direction}:${room.width}:${room.length}`).join('|');

  useEffect(() => {
    setPlan((previous) => {
      const validKeys = new Set(rooms.map((room) => room.key));
      const nextRooms = previous.rooms.filter((room) => !room.id.startsWith('room-') || validKeys.has(room.sourceKey)).map((room) => {
        if (!room.id.startsWith('room-')) return room;
        const source = rooms.find((item) => item.key === room.sourceKey);
        return source ? { ...room, name: source.label, direction: source.direction, width: source.width, length: source.length } : room;
      });
      for (const incoming of rooms) if (!nextRooms.some((room) => room.id === `room-${incoming.key}`)) {
        const defaults = makeHousePlan([incoming]).rooms[0];
        nextRooms.push(defaults);
      }
      const ids = new Set(nextRooms.map((room) => room.id));
      const openings = previous.openings.filter((opening) => ids.has(opening.roomId));
      const next = { rooms: nextRooms, openings };
      pendingPlan.current = next;
      onChange({ ...designs, housePlan: next });
      return next;
    });
    // Sync dimensions/directions from the existing room step while preserving hand-edited room positions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomSignature]);

  const bounds = useMemo(() => {
    if (!plan.rooms.length) return { minX: 0, minZ: 0, width: 10, length: 8 };
    const minX = Math.min(0, ...plan.rooms.map((room) => room.x));
    const minZ = Math.min(0, ...plan.rooms.map((room) => room.z));
    return { minX, minZ, width: Math.max(1, ...plan.rooms.map((room) => room.x + room.width)) - minX, length: Math.max(1, ...plan.rooms.map((room) => room.z + room.length)) - minZ };
  }, [plan.rooms]);
  const houseCenter = useMemo(() => ({ x: bounds.minX + bounds.width / 2, z: bounds.minZ + bounds.length / 2 }), [bounds]);
  const map = useMemo(() => {
    const scale = Math.min(700 / bounds.width, 390 / bounds.length);
    return { scale, x: 450 - bounds.width * scale / 2 - bounds.minX * scale, y: 270 - bounds.length * scale / 2 - bounds.minZ * scale };
  }, [bounds]);
  const selected = plan.rooms.find((room) => room.id === selectedId) || plan.rooms[0];
  const displayRooms = useMemo(() => {
    const available = new Map<VastuRoomKey, Vastu2DRoom>();
    for (const room of rooms) if (room.direction && room.direction !== 'Not sure') available.set(room.key, room);
    for (const room of plan.rooms) {
      if (!available.has(room.sourceKey)) available.set(room.sourceKey, { key: room.sourceKey, label: room.name, direction: room.direction, width: room.width, length: room.length, color: roomColors[room.sourceKey] });
    }
    if (selected) available.set(selected.sourceKey, { key: selected.sourceKey, label: selected.name, direction: selected.direction, width: selected.width, length: selected.length, color: roomColors[selected.sourceKey] });
    return Array.from(available.values());
  }, [rooms, plan.rooms, selected]);
  const roomCountLabel = `${plan.rooms.length} ${plan.rooms.length === 1 ? 'room' : 'rooms'}`;
  const overlaps = useMemo(() => findOverlaps(plan.rooms), [plan.rooms]);
  const overlappingIds = useMemo(() => new Set(overlaps.flatMap(([a, b]) => [a.id, b.id])), [overlaps]);

  function savePlan(next: VastuHousePlan) { pendingPlan.current = next; setPlan(next); onChange({ ...designs, housePlan: next }); }
  function updateRoom(id: string, patch: Partial<VastuHouseRoom>) {
    const current = plan.rooms.find((room) => room.id === id);
    savePlan({ ...plan, rooms: plan.rooms.map((room) => room.id === id ? { ...room, ...patch } : room) });
    if (current?.id.startsWith('room-') && (patch.width !== undefined || patch.length !== undefined)) onRoomSizeChange?.(current.sourceKey, patch.width ?? current.width, patch.length ?? current.length);
  }
  function addRoom(preset: typeof presets[number]) {
    const id = `extra-${crypto.randomUUID()}`;
    const x = plan.rooms.length ? Math.max(...plan.rooms.map((room) => room.x + room.width)) + .35 : 0;
    const next: VastuHouseRoom = { id, name: preset.name, sourceKey: preset.sourceKey, direction: rooms.find((room) => room.key === preset.sourceKey)?.direction || 'Not assigned', x, z: 0, width: preset.width, length: preset.length };
    savePlan({ ...plan, rooms: [...plan.rooms, next] }); setSelectedId(id); setDrawPresetName(preset.name); setTool('select');
  }
  function worldPoint(clientX: number, clientY: number, svgRect: DOMRect) {
    const pointX = (clientX - svgRect.left) / svgRect.width * 900;
    const pointY = (clientY - svgRect.top) / svgRect.height * 540;
    return { x: (pointX - map.x) / map.scale + bounds.minX, z: (pointY - map.y) / map.scale + bounds.minZ };
  }
  function beginDraw(event: React.PointerEvent<SVGRectElement>) {
    if (tool !== 'draw') return;
    event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);
    const rect = event.currentTarget.ownerSVGElement?.getBoundingClientRect() || new DOMRect();
    drawStart.current = worldPoint(event.clientX, event.clientY, rect);
  }
  function finishDraw(event: React.PointerEvent<SVGSVGElement>) {
    if (!drawStart.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const end = worldPoint(event.clientX, event.clientY, rect);
    const start = drawStart.current; drawStart.current = null;
    const left = Math.round(Math.min(start.x, end.x) * 2) / 2, top = Math.round(Math.min(start.z, end.z) * 2) / 2;
    const width = Math.max(1, Math.round(Math.abs(end.x - start.x) * 2) / 2), length = Math.max(1, Math.round(Math.abs(end.z - start.z) * 2) / 2);
    const preset = presets.find((item) => item.name === drawPresetName) || presets[0];
    const base = rooms.find((item) => item.key === preset.sourceKey);
    const id = `extra-${crypto.randomUUID()}`;
    const room = { id, name: preset.name, sourceKey: preset.sourceKey, direction: base?.direction || 'Not assigned', x: left, z: top, width, length };
    savePlan({ ...plan, rooms: [...plan.rooms, room] }); setSelectedId(id); setTool('select');
  }
  function addOpening(room: VastuHouseRoom, clientX: number, clientY: number, svgRect: DOMRect) {
    const pointX = (clientX - svgRect.left) / svgRect.width * 900;
    const pointY = (clientY - svgRect.top) / svgRect.height * 540;
    const unitX = (pointX - map.x) / map.scale + bounds.minX, unitZ = (pointY - map.y) / map.scale + bounds.minZ;
    const candidates = [
      { wall: 'north' as const, distance: Math.abs(unitZ - room.z), offset: (unitX - room.x) / room.width },
      { wall: 'south' as const, distance: Math.abs(unitZ - (room.z + room.length)), offset: (unitX - room.x) / room.width },
      { wall: 'west' as const, distance: Math.abs(unitX - room.x), offset: (unitZ - room.z) / room.length },
      { wall: 'east' as const, distance: Math.abs(unitX - (room.x + room.width)), offset: (unitZ - room.z) / room.length },
    ].sort((a, b) => a.distance - b.distance);
    const nearest = candidates[0];
    const opening: VastuHouseOpening = { id: crypto.randomUUID(), roomId: room.id, wall: nearest.wall, type: tool === 'door' ? 'door' : 'window', offset: THREE.MathUtils.clamp(nearest.offset, .18, .82), width: tool === 'door' ? .9 : 1.15 };
    savePlan({ ...plan, openings: [...plan.openings, opening] }); setTool('select');
  }
  function beginRoomDrag(event: React.PointerEvent<SVGGElement>, room: VastuHouseRoom) {
    if (tool !== 'select') { event.stopPropagation(); addOpening(room, event.clientX, event.clientY, event.currentTarget.ownerSVGElement?.getBoundingClientRect() || new DOMRect()); return; }
    event.stopPropagation(); setSelectedId(room.id); event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: room.id, pointerX: event.clientX, pointerY: event.clientY, x: room.x, z: room.z };
  }
  function moveRoom(event: React.PointerEvent<SVGSVGElement>) {
    if (!drag.current) return;
    const svgRect = event.currentTarget.getBoundingClientRect();
    const deltaX = ((event.clientX - drag.current.pointerX) / svgRect.width) * 900 / map.scale;
    const deltaZ = ((event.clientY - drag.current.pointerY) / svgRect.height) * 540 / map.scale;
    const x = Math.round((drag.current.x + deltaX) * 2) / 2, z = Math.round((drag.current.z + deltaZ) * 2) / 2;
    setPlan((previous) => {
      const next = { ...previous, rooms: previous.rooms.map((room) => room.id === drag.current?.id ? { ...room, x, z } : room) };
      pendingPlan.current = next;
      return next;
    });
  }
  function endRoomDrag() { if (!drag.current) return; drag.current = null; onChange({ ...designs, housePlan: pendingPlan.current }); }

  return <section className="overflow-hidden rounded-2xl border border-[#dfcdbb] bg-[#fbf8f2] shadow-[0_16px_48px_rgba(65,42,24,.08)]">
    <header className="border-b border-[#e5d8c9] bg-white/90 p-4 sm:p-5"><p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#a35d35]">Lhasa · plan to home</p><div className="mt-1 flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-lg font-medium text-[#3c2a20]">Draw the layout. Then explore it in 3D.</h3><p className="mt-1 max-w-3xl text-[11px] leading-relaxed text-[#796a5e]">Your Vastu rooms seed an editable floor plan. Adjust room positions, dimensions and openings before converting the same layout into a cutaway dollhouse.</p></div><span className="rounded-full bg-[#f5efe7] px-3 py-1.5 text-[10px] text-[#705f51]">{roomCountLabel}</span></div>
      <nav aria-label="House designer views" className="mt-4 flex flex-wrap gap-1 rounded-xl bg-[#f5efe7] p-1">{([['plan','2D floor plan',Grid2X2],['house','Whole-house 3D',Maximize2],['room','Edit a room',Sofa]] as const).map(([key,label,Icon])=><button key={key} type="button" onClick={()=>setMode(key)} aria-pressed={mode===key} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[10px] font-medium transition ${mode===key?'bg-[#653c24] text-white shadow-sm':'text-[#705f51] hover:bg-white'}`}><Icon className="h-3.5 w-3.5"/>{label}</button>)}</nav>
    </header>
    {mode === 'plan' && <div className="grid xl:grid-cols-[minmax(0,1fr)_260px]">
      <div className="min-w-0 p-3 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h4 className="text-xs font-semibold text-[#3c2a20]">Editable architectural plan</h4><p className="mt-1 text-[10px] text-[#827263]">Draw a room footprint, drag it on a 0.5 m grid, then add doors and windows.</p>{referenceImage&&<div className="mt-2 flex flex-wrap items-center gap-2 text-[9px] text-[#827263]"><button type="button" aria-pressed={showReference} onClick={()=>setShowReference((value)=>!value)} className="rounded-full border border-[#e2d5c8] bg-white px-2.5 py-1.5 text-[#725d4a]">{showReference?'Hide':'Show'} uploaded plan</button>{showReference&&<label className="flex items-center gap-2">Reference opacity<input aria-label="Uploaded plan opacity" type="range" min="0.1" max="0.8" step="0.05" value={referenceOpacity} onChange={(event)=>setReferenceOpacity(Number(event.target.value))} className="w-20 accent-[#81502e]"/></label>}</div>}</div><div className="flex flex-wrap gap-1 rounded-full bg-white p-1"><button type="button" onClick={()=>setTool('draw')} className={`rounded-full px-2.5 py-1.5 text-[9px] ${tool==='draw'?'bg-[#653c24] text-white':'text-[#725d4a]'}`}><SquareDashedMousePointer className="mr-1 inline h-3 w-3"/>Draw room</button><button type="button" onClick={()=>setTool('select')} className={`rounded-full px-2.5 py-1.5 text-[9px] ${tool==='select'?'bg-[#653c24] text-white':'text-[#725d4a]'}`}><Move className="mr-1 inline h-3 w-3"/>Move</button><button type="button" onClick={()=>setTool('door')} className={`rounded-full px-2.5 py-1.5 text-[9px] ${tool==='door'?'bg-[#653c24] text-white':'text-[#725d4a]'}`}><DoorOpen className="mr-1 inline h-3 w-3"/>Door</button><button type="button" onClick={()=>setTool('window')} className={`rounded-full px-2.5 py-1.5 text-[9px] ${tool==='window'?'bg-[#653c24] text-white':'text-[#725d4a]'}`}><PanelsTopLeft className="mr-1 inline h-3 w-3"/>Window</button></div></div>
        <div className="overflow-hidden rounded-2xl border border-[#d8c8b8] bg-[#fffdfa] shadow-inner"><svg viewBox="0 0 900 540" role="img" aria-label="Editable 2D architectural floor plan" className={`block h-auto w-full touch-none ${tool==='select'?'cursor-grab active:cursor-grabbing':'cursor-crosshair'}`} onPointerMove={moveRoom} onPointerUp={(event)=>{endRoomDrag();finishDraw(event);}} onPointerCancel={(event)=>{endRoomDrag();finishDraw(event);}}>
          <defs><pattern id="house-grid" width={Math.max(12, map.scale)} height={Math.max(12, map.scale)} patternUnits="userSpaceOnUse"><path d={`M ${Math.max(12, map.scale)} 0 L 0 0 0 ${Math.max(12, map.scale)}`} fill="none" stroke="#e7ded4" strokeWidth=".7"/></pattern></defs>
          <rect width="900" height="540" fill="#fffdfa"/><rect width="900" height="540" fill="url(#house-grid)" opacity=".8" onPointerDown={beginDraw}/>
          <g transform={`translate(${map.x} ${map.y}) scale(${map.scale}) translate(${-bounds.minX} ${-bounds.minZ})`}>
            {referenceImage&&showReference&&<image href={referenceImage} x={bounds.minX} y={bounds.minZ} width={bounds.width} height={bounds.length} preserveAspectRatio="xMidYMid meet" opacity={referenceOpacity} pointerEvents="none"/>}
            {plan.rooms.map((room)=>{const selectedNow=room.id===selected?.id;const fill=roomColors[room.sourceKey];const open=plan.openings.filter((opening)=>opening.roomId===room.id);const overlapsRoom=overlappingIds.has(room.id);return <g key={room.id} onPointerDown={(event)=>beginRoomDrag(event,room)} onClick={()=>setSelectedId(room.id)}>
              <rect x={room.x} y={room.z} width={room.width} height={room.length} fill={overlapsRoom?'#c26050':fill} fillOpacity={overlapsRoom?'.3':selectedNow?'.28':'.17'} stroke={overlapsRoom?'#b43f32':'#30251e'} strokeWidth={overlapsRoom?.1:selectedNow?.075:.055} vectorEffect="non-scaling-stroke"/>
              <text x={room.x+room.width/2} y={room.z+room.length/2-.12} textAnchor="middle" fontSize={Math.min(.31,room.width*.12)} fontWeight="700" fill="#30251e" pointerEvents="none">{room.name}</text>
              <text x={room.x+room.width/2} y={room.z+room.length/2+.25} textAnchor="middle" fontSize={.22} fill="#74583e" pointerEvents="none">{room.width.toFixed(1)} × {room.length.toFixed(1)} m</text>
              {open.map((opening)=>{const span=opening.type==='door'?Math.min(.9,opening.width):Math.min(1.15,opening.width);const horizontal=opening.wall==='north'||opening.wall==='south';const along=opening.offset*(horizontal?room.width:room.length);const x=horizontal?room.x+along:opening.wall==='west'?room.x:room.x+room.width;const y=horizontal?opening.wall==='north'?room.z:room.z+room.length:room.z+along;return opening.type==='window'?<g key={opening.id} stroke="#688b91" strokeWidth=".08"><path d={horizontal?`M ${x-span/2} ${y} H ${x+span/2}`:`M ${x} ${y-span/2} V ${y+span/2}`}/><path d={horizontal?`M ${x-span/2} ${y+.13} H ${x+span/2}`:`M ${x+.13} ${y-span/2} V ${y+span/2}`}/></g>:<g key={opening.id} fill="none" stroke="#8c5e3e" strokeWidth=".035"><path d={horizontal?`M ${x-span/2} ${y} h ${span}`:`M ${x} ${y-span/2} v ${span}`}/><path d={horizontal?`M ${x-span/2} ${y} a ${span} ${span} 0 0 1 ${span} ${span}`:`M ${x} ${y-span/2} a ${span} ${span} 0 0 0 ${span} ${span}`}/></g>})}
            </g>})}
            {plan.rooms.length>0&&<rect x={Math.min(...plan.rooms.map((room)=>room.x))-.1} y={Math.min(...plan.rooms.map((room)=>room.z))-.1} width={bounds.width+.2} height={bounds.length+.2} fill="none" stroke="#6f5943" strokeWidth=".045" vectorEffect="non-scaling-stroke" pointerEvents="none"/>}
          </g>
          <g transform="translate(450 30)" textAnchor="middle"><text y="0" fontSize="13" fontWeight="700" fill="#6f4529">N ↑</text><text y="490" fontSize="11" fill="#75675a">Plan north follows “{north}” on the uploaded page · {plan.rooms.length} rooms · openings shown in plan</text></g>
        </svg></div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[9px] text-[#796a5e]"><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm border border-[#8e7259] bg-[#d5b99a]/60"/>Bedroom</span><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm border border-[#8e7259] bg-[#bd9c75]/60"/>Living / dining</span><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm border border-[#8e7259] bg-[#a9b6b2]/60"/>Bathroom</span><span className="inline-flex items-center gap-1"><PanelsTopLeft className="h-3 w-3 text-[#688b91]"/> Window</span><span className="inline-flex items-center gap-1"><DoorOpen className="h-3 w-3 text-[#8c5e3e]"/> Door</span></div>
      </div>
      <aside className="border-t border-[#e5d8c9] bg-white/70 p-4 xl:border-l xl:border-t-0"><div className="flex items-center gap-2"><Ruler className="h-4 w-4 text-[#9a6740]"/><h4 className="text-xs font-semibold text-[#3c2a20]">Plan tools</h4></div><p className="mt-1 text-[9px] leading-relaxed text-[#827263]">Rooms are drafted from your Vastu answers; refine the positions and approximate measurements to match your drawing.</p>{referencePdf&&<div className="mt-3 overflow-hidden rounded-xl border border-[#e3d7cb] bg-white"><div className="border-b border-[#eee4d9] px-2.5 py-2 text-[9px] font-medium text-[#705f51]">Uploaded plan reference</div><iframe src={`${referencePdf}#toolbar=0&navpanes=0`} title="Uploaded PDF floor plan reference" className="h-44 w-full"/></div>}
        <div className="mt-4"><label className="block text-[10px] font-medium text-[#514031]">Draw room type<select aria-label="New room type" value={drawPresetName} onChange={(event)=>setDrawPresetName(event.target.value)} className="mt-1 w-full rounded-lg border border-[#e2d5c8] bg-white px-2 py-2 text-xs text-[#493525]">{presets.map((preset)=><option key={preset.name}>{preset.name}</option>)}</select></label><p className="mt-3 text-[10px] font-medium text-[#514031]">Add a preset room</p><div className="mt-2 grid grid-cols-2 gap-1.5">{presets.map((preset)=><button key={preset.name} type="button" onClick={()=>addRoom(preset)} className="rounded-lg border border-[#e5d8c9] bg-white px-2 py-2 text-left text-[9px] text-[#725d4a] transition hover:border-[#a87954] hover:bg-[#faf5ee]">+ {preset.name}</button>)}</div></div>
        {selected ? <div className="mt-4 border-t border-[#eadfd2] pt-3"><div className="flex items-center justify-between gap-2"><label className="text-[9px] text-[#766553]">Room name<input value={selected.name} onChange={(event)=>updateRoom(selected.id,{name:event.target.value.slice(0,32)})} className="mt-1 w-full rounded-lg border border-[#e2d5c8] bg-white px-2 py-2 text-xs text-[#493525]"/></label><button type="button" aria-label="Remove room from plan" onClick={()=>{savePlan({...plan,rooms:plan.rooms.filter((room)=>room.id!==selected.id),openings:plan.openings.filter((opening)=>opening.roomId!==selected.id)});setSelectedId('');}} className="mt-4 rounded-lg border border-[#e2d5c8] p-2 text-[#925847]"><span className="text-[10px]">Remove</span></button></div>
          <div className="mt-3 grid grid-cols-2 gap-2"><label className="text-[9px] text-[#766553]">Width · m<input type="number" min="1" max="30" step=".1" value={selected.width} onChange={(event)=>updateRoom(selected.id,{width:Math.min(30,Math.max(1,Number(event.target.value)||1))})} className="mt-1 w-full rounded-lg border border-[#e2d5c8] bg-white px-2 py-2 text-xs text-[#493525]"/></label><label className="text-[9px] text-[#766553]">Length · m<input type="number" min="1" max="30" step=".1" value={selected.length} onChange={(event)=>updateRoom(selected.id,{length:Math.min(30,Math.max(1,Number(event.target.value)||1))})} className="mt-1 w-full rounded-lg border border-[#e2d5c8] bg-white px-2 py-2 text-xs text-[#493525]"/></label></div>
          {!selected.id.startsWith('room-')&&<label className="mt-3 block text-[9px] text-[#766553]">Vastu direction for this added room<select value={selected.direction} onChange={(event)=>updateRoom(selected.id,{direction:event.target.value})} className="mt-1 w-full rounded-lg border border-[#e2d5c8] bg-white px-2 py-2 text-xs text-[#493525]"><option>Not assigned</option>{['North','North-East','East','South-East','South','South-West','West','North-West'].map((direction)=><option key={direction}>{direction}</option>)}</select></label>}
          <p className="mt-2 rounded-lg bg-[#f7f2ea] px-2.5 py-2 text-[9px] text-[#806b57]">{selected.direction} · {(selected.width*selected.length).toFixed(1)} m² · position {selected.x.toFixed(1)}, {selected.z.toFixed(1)} m</p>
          <div className="mt-3"><p className="text-[9px] font-medium text-[#514031]">Openings in this room</p>{plan.openings.filter((opening)=>opening.roomId===selected.id).length===0?<p className="mt-1 text-[9px] text-[#958271]">Choose Door or Window, then click near a room wall.</p>:<div className="mt-1 space-y-1">{plan.openings.filter((opening)=>opening.roomId===selected.id).map((opening)=><div key={opening.id} className="flex items-center justify-between rounded-lg bg-[#faf7f2] px-2 py-1.5 text-[9px] text-[#705f51]"><span>{opening.type} · {opening.wall}</span><button type="button" onClick={()=>savePlan({...plan,openings:plan.openings.filter((item)=>item.id!==opening.id)})} className="text-[#925847]">Remove</button></div>)}</div>}</div>
        </div> : <p className="mt-4 rounded-xl bg-[#f7f2ea] p-3 text-[10px] text-[#827263]">Select or add a room to edit its footprint.</p>}
        <div className="mt-4 rounded-xl border border-[#e7d5c1] bg-[#faf5ed] p-3 text-[9px] leading-relaxed text-[#78634f]"><strong className="text-[#583a24]">Use the uploaded plan as your guide.</strong> The image is not automatically traced. This editable layout is the geometry used by the 3D house view.</div>
        {overlaps.length>0&&<p role="alert" className="mt-3 rounded-xl border border-[#e4b5aa] bg-[#fff3ef] p-3 text-[9px] leading-relaxed text-[#873c32]">{overlaps.length===1?'Two rooms overlap.':'Some rooms overlap.'} Move the highlighted rooms apart before converting to 3D.</p>}
        <button type="button" onClick={()=>setMode('house')} disabled={!plan.rooms.length||overlaps.length>0} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#653c24] px-4 py-2.5 text-[10px] font-medium text-white disabled:cursor-not-allowed disabled:opacity-40">Convert to whole-house 3D <ArrowUpRight className="h-3.5 w-3.5"/></button>
      </aside>
    </div>}
    {mode === 'house' && <div className="p-3 sm:p-5"><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><div><h4 className="text-sm font-semibold text-[#3c2a20]">Whole-house dollhouse</h4><p className="mt-1 text-[10px] text-[#827263]">Generated from the editable plan · select a room, then edit its interior below</p></div><div className="flex items-center gap-2"><button type="button" aria-label="Zoom out" onClick={()=>{orbit.current?.dollyOut(1.15);orbit.current?.update();}} className="rounded-lg border border-[#e2d5c8] bg-white p-2 text-[#68452e]"><Minus className="h-4 w-4"/></button><button type="button" aria-label="Reset camera" onClick={()=>orbit.current?.reset()} className="rounded-lg border border-[#e2d5c8] bg-white p-2 text-[#68452e]"><RotateCcw className="h-4 w-4"/></button><button type="button" aria-label="Zoom in" onClick={()=>{orbit.current?.dollyIn(1.15);orbit.current?.update();}} className="rounded-lg border border-[#e2d5c8] bg-white p-2 text-[#68452e]"><Plus className="h-4 w-4"/></button></div></div>
      <div className="relative h-[480px] overflow-hidden rounded-2xl border border-[#dccbbb] bg-[#e9e5de] sm:h-[620px]"><Canvas shadows dpr={[1,1.4]} camera={{position:[houseCenter.x+bounds.width*1.1,Math.max(bounds.width,bounds.length)*2.35,houseCenter.z+bounds.length*1.1],fov:38,near:.1,far:300}} gl={{antialias:true,alpha:false,powerPreference:'high-performance'}} onCreated={({gl})=>{gl.shadowMap.type=THREE.PCFSoftShadowMap;gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.12;}}>
        <color attach="background" args={['#e9e5de']}/><ambientLight intensity={.95} color="#fff8ec"/><hemisphereLight args={['#fffaf2','#847867',1.25]}/><directionalLight castShadow position={[-7,13,9]} intensity={2.5} color="#fff1db" shadow-mapSize-width={2048} shadow-mapSize-height={2048}/><pointLight position={[houseCenter.x,4,houseCenter.z]} intensity={.35} color="#f2d7ae"/>
        <mesh rotation={[-Math.PI/2,0,0]} position={[bounds.width/2,-.19,bounds.length/2]} receiveShadow><planeGeometry args={[bounds.width+3,bounds.length+3]}/><meshStandardMaterial color="#e9e5de" roughness={.95}/></mesh>
        {plan.rooms.map((room)=><DollhouseRoom key={room.id} room={room} plan={plan} designs={designs} selected={selected?.id===room.id} onSelect={()=>setSelectedId(room.id)} onCustomize={()=>{setSelectedId(room.id);setMode('room');}}/>)}
        <ContactShadows position={[houseCenter.x,-.2,houseCenter.z]} opacity={.2} scale={Math.max(bounds.width,bounds.length)*1.4} blur={2.7} far={6}/><OrbitControls ref={orbit} makeDefault target={[houseCenter.x,0,houseCenter.z]} enableDamping dampingFactor={.08} enablePan enableZoom minDistance={Math.min(bounds.width,bounds.length)*.55} maxDistance={Math.max(bounds.width,bounds.length)*4} maxPolarAngle={Math.PI*.48} minPolarAngle={.12}/>
      </Canvas>{selected&&<div className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] rounded-xl border border-white/75 bg-white/90 px-3 py-2 shadow-sm backdrop-blur-sm"><p className="text-[10px] font-semibold text-[#493525]">{selected.name} <span className="ml-1 font-normal text-[#92653f]">{selected.direction}</span></p><p className="mt-0.5 text-[9px] text-[#796a5e]">{selected.width.toFixed(1)} × {selected.length.toFixed(1)} m · {(selected.width*selected.length).toFixed(1)} m²</p></div>}<div className="absolute bottom-3 left-3 rounded-xl border border-white/70 bg-white/85 px-3 py-2 text-[9px] text-[#715e4f] shadow-sm">Drag to orbit · scroll to zoom · right-drag to pan · click a room to select</div></div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#eadfd2] bg-white/80 p-3"><div className="flex flex-wrap gap-1.5">{plan.rooms.map((room)=><button key={room.id} type="button" onClick={()=>setSelectedId(room.id)} className={`rounded-full border px-3 py-1.5 text-[9px] ${room.id===selected?.id?'border-[#7a4729] bg-[#653c24] text-white':'border-[#e1d4c7] bg-white text-[#796b60]'}`}>{room.name}</button>)}</div>{selected&&<button type="button" onClick={()=>setMode('room')} className="rounded-full bg-[#653c24] px-4 py-2 text-[9px] text-white">Customize {selected.name}</button>}</div>
      <p className="mt-3 text-[9px] leading-relaxed text-[#8c7b6a]">3D walls, windows and doors follow the edited room footprints and openings. Dimensions are approximate; please compare this model with the uploaded drawing.</p>
    </div>}
    {mode === 'room' && <div className="p-3 sm:p-5"><div className="mb-3 flex items-center justify-between gap-3"><div><h4 className="text-sm font-semibold text-[#3c2a20]">Room interior editor</h4><p className="mt-1 text-[10px] text-[#827263]">Changes save into this room and update its furniture in the whole-house model.</p></div><button type="button" onClick={()=>setMode('house')} className="rounded-full border border-[#d8c8b8] bg-white px-3 py-2 text-[10px] text-[#725d4a]">Back to dollhouse</button></div><VastuInteriorDesigner rooms={displayRooms} designs={designs} onChange={onChange} north={north} initialRoomKey={selected?.sourceKey} onRoomSizeChange={(key,width,length)=>{const current=plan.rooms.find((room)=>room.id===selected?.id&&room.sourceKey===key);if(current)updateRoom(current.id,{width,length});}}/></div>}
    <footer className="border-t border-[#e5d8c9] bg-white/90 px-4 py-3 text-[9px] leading-relaxed text-[#84766b]">Draft saved in this browser · included with your report when submitted · uploaded drawing is preserved as supplied and is never overwritten by the editable model.</footer>
  </section>;
}

useGLTF.preload('/models/lhasa-vastu-furniture.glb');
