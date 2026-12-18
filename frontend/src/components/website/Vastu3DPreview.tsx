'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Clone, ContactShadows, Html, OrbitControls, PointerLockControls, RoundedBox, useGLTF } from '@react-three/drei';
import { Suspense } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { OrbitControls as OrbitControlsType } from 'three-stdlib';
import * as THREE from 'three';
import type { VastuRoomKey } from '@/lib/vastu';

export type Vastu3DRoom = {
  key: VastuRoomKey;
  label: string;
  direction: string;
  width: number;
  length: number;
  color: string;
};

type Mode = 'dollhouse' | 'interior' | 'walkthrough';
type ViewPreset = 'isometric' | 'top' | 'front' | 'side';

const compass: Record<string, [number, number]> = {
  'North-West': [-1, -1], North: [0, -1], 'North-East': [1, -1],
  West: [-1, 0], Centre: [0, 0], East: [1, 0],
  'South-West': [-1, 1], South: [0, 1], 'South-East': [1, 1],
};

const finishes = {
  plaster: '#e8dfd3', floor: '#cbb79e', oak: '#946b4c', oakLight: '#b88a61', linen: '#eee5d9',
  linenDark: '#cdb9a5', brass: '#b08a50', stone: '#d9d3c9', glass: '#a9c6c4', dark: '#59493d',
};

function ProceduralRoomFurniture({ room, width, depth }: { room: Vastu3DRoom; width: number; depth: number }) {
  const sx = Math.min(1, width / 3.3); const sz = Math.min(1, depth / 3.3);
  const rounded = (args: [number, number, number], position: [number, number, number], color: string, radius = 0.07) => (
    <RoundedBox args={args} radius={radius} smoothness={3} position={position} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={0.82}/>
    </RoundedBox>
  );
  if (room.key === 'bathroom') return <group>
    {rounded([1.05*sx,.12,1.1*sz],[-width*.26,.1,-depth*.25],finishes.stone)}
    <mesh position={[-width*.26+.53*sx,1.05,-depth*.25]} castShadow><boxGeometry args={[.045,1.92,1.1*sz]}/><meshPhysicalMaterial color={finishes.glass} roughness={.12} transmission={.28} transparent opacity={.48}/></mesh>
    {rounded([.65*sx,.55,.48*sz],[width*.22,.33,-depth*.28],finishes.linenDark,.16)}
    <mesh position={[width*.22,.63,-depth*.28]} castShadow><sphereGeometry args={[.29*sx,32,20]}/><meshStandardMaterial color="#fbfaf6" roughness={.2}/></mesh>
    {rounded([.52*sx,.42,.78*sz],[-width*.25,.23,depth*.2],'#f7f4ef',.2)}
    <mesh position={[-width*.25,.44,depth*.18]} castShadow><sphereGeometry args={[.3*sx,28,20,0,Math.PI*2,0,Math.PI/2]}/><meshStandardMaterial color="#fffdfa" roughness={.23}/></mesh>
    {rounded([.48*sx,.55,.19*sz],[-width*.25,.65,depth*.43],'#f7f4ef',.05)}
    <mesh position={[width*.22,1.85,-depth*.49]}><planeGeometry args={[.55*sx,.82]}/><meshStandardMaterial color="#a9c6c4" metalness={.35} roughness={.2}/></mesh>
    <mesh position={[width*.22,1.25,-depth*.26]}><cylinderGeometry args={[.025,.025,.45,12]}/><meshStandardMaterial color={finishes.brass} metalness={.72}/></mesh>
  </group>;
  if (room.key === 'kitchen') return <group>
    {rounded([width*.76,.78,.56*sz],[0,.43,-depth*.36],finishes.oak,.035)}
    {rounded([width*.8,.1,.62*sz],[0,.86,-depth*.36],finishes.stone,.025)}
    {rounded([width*.7,.58,.28*sz],[0,1.48,-depth*.46],finishes.oakLight,.035)}
    {rounded([.65*sx,.045,.36*sz],[-width*.22,.925,-depth*.36],'#8d9d99',.07)}
    <mesh position={[-width*.22,.97,-depth*.36]}><torusGeometry args={[.14*sx,.025,10,24]}/><meshStandardMaterial color={finishes.brass} metalness={.72}/></mesh>
    {rounded([.68*sx,.06,.44*sz],[width*.2,.94,-depth*.36],'#3f3b36',.045)}
    {[-.12,.12].flatMap((x) => [-.08,.08].map((z) => <mesh key={`${x}-${z}`} position={[width*.2+x,.985,-depth*.36+z]}><torusGeometry args={[.065*sx,.012,8,20]}/><meshStandardMaterial color="#b7afa2" metalness={.48}/></mesh>))}
    {rounded([.52*sx,1.82,.54*sz],[width*.39,.92,depth*.1],'#dfd9cf',.05)}
    {rounded([width*.68,.035,.035],[0,1.9,-depth*.305],finishes.brass,.014)}
  </group>;
  if (room.key === 'master') return <group>
    {rounded([width*.75,.38,depth*.56],[0,.32,-depth*.04],finishes.oak,.09)}
    {rounded([width*.72,.3,depth*.54],[0,.64,-depth*.04],finishes.linen,.12)}
    {rounded([width*.74,1.12,.14],[0,1.2,-depth*.42],finishes.oak,.06)}
    {[-.22,.22].map((x) => rounded([.52*sx,.16,.28], [x*width,.89,-depth*.26],'#fffaf2',.12))}
    {[-.41,.41].map((x) => <group key={x}>{rounded([.42,.52,.4],[x*width,.29,-depth*.34],finishes.oakLight,.06)}{rounded([.46,.045,.44],[x*width,.57,-depth*.34],finishes.stone,.03)}<mesh position={[x*width,.61,-depth*.34]}><sphereGeometry args={[.035,12,10]}/><meshStandardMaterial color={finishes.brass} metalness={.65}/></mesh></group>)}
    {rounded([.7*sx,1.84,.56*sz],[width*.35,.93,depth*.28],finishes.oak,.04)}
    {rounded([.74*sx,.08,.03],[width*.35,1.88,depth*.0],finishes.brass,.01)}
  </group>;
  if (room.key === 'living') return <group>
    {rounded([width*.72,.42,.6*sz],[0,.32,-depth*.23],finishes.linenDark,.13)}
    {rounded([width*.68,.3,.5*sz],[0,.67,-depth*.23],finishes.linen,.14)}
    {rounded([width*.72,.76,.18],[0,.82,-depth*.47],finishes.linenDark,.12)}
    {[-.29,0,.29].map((x) => rounded([.44*sx,.18,.4*sz],[x*width,.91,-depth*.23],x === 0 ? '#b88b6d' : '#f5eee5',.09))}
    {rounded([width*.52,.07,depth*.34],[0,.08,depth*.2],'#b49b80',.12)}
    <mesh position={[0,.48,depth*.18]} castShadow><cylinderGeometry args={[.55*sx,.55*sx,.14,48]}/><meshStandardMaterial color={finishes.stone} roughness={.32}/></mesh>
    <mesh position={[0,.25,depth*.18]}><cylinderGeometry args={[.12,.18,.35,24]}/><meshStandardMaterial color={finishes.oak} roughness={.48}/></mesh>
    <mesh position={[width*.38,.8,-depth*.22]} castShadow><cylinderGeometry args={[.018,.025,1.55,12]}/><meshStandardMaterial color={finishes.brass} metalness={.68}/></mesh>
    <mesh position={[width*.38,1.55,-depth*.22]} castShadow><sphereGeometry args={[.2,24,18]}/><meshStandardMaterial color="#ead3a3" emissive="#b8894e" emissiveIntensity={.22}/></mesh>
    {rounded([.34,.6,.32],[-width*.38,.32,-depth*.24],'#745b43',.06)}
    <mesh position={[-width*.38,.86,-depth*.24]}><sphereGeometry args={[.25,20,16]}/><meshStandardMaterial color="#557255"/></mesh>
  </group>;
  return <group>
    {rounded([.98*sx,1.48,.48*sz],[0,.75,-depth*.4],finishes.oak,.045)}
    {rounded([1.2*sx,.12,.68*sz],[0,1.58,-depth*.4],finishes.oakLight,.045)}
    {[-.48,.48].map((x) => rounded([.11,.1,.11],[x*sx,1.64,-depth*.4],finishes.brass,.025))}
    {rounded([.72*sx,.1,.48*sz],[0,1.02,-depth*.39],finishes.linen,.025)}
    {rounded([1.15*sx,.045,.72*sz],[0,.04,depth*.12],'#b9a182',.04)}
    <mesh position={[0,1.84,-depth*.4]}><sphereGeometry args={[.085,24,16]}/><meshStandardMaterial color="#d5a349" emissive="#d5a349" emissiveIntensity={.4}/></mesh>
  </group>;
}

function GltfRoomFurniture({ room, width, depth }: { room: Vastu3DRoom; width: number; depth: number }) {
  const { scene } = useGLTF('/models/lhasa-vastu-furniture.glb');
  const model = scene.getObjectByName(room.key);
  if (!model) return <ProceduralRoomFurniture room={room} width={width} depth={depth}/>;
  return <Clone object={model} scale={[width/3,1,depth/3]}/>;
}

function RoomFurniture({ room, width, depth }: { room: Vastu3DRoom; width: number; depth: number }) {
  return <Suspense fallback={<ProceduralRoomFurniture room={room} width={width} depth={depth}/> }><GltfRoomFurniture room={room} width={width} depth={depth}/></Suspense>;
}

function GltfArchitecture({ name, position, scale }: { name: string; position: [number,number,number]; scale: [number,number,number] }) {
  const { scene } = useGLTF('/models/lhasa-vastu-furniture.glb');
  const source = scene.getObjectByName(name);
  const clone = useMemo(() => source?.clone(true),[source]);
  return clone ? <primitive object={clone} position={position} scale={scale} castShadow receiveShadow/> : null;
}

function RoomModel({ room, position, width, depth, selected, onSelect, roof = false, visible = true }: {
  room?: Vastu3DRoom; position: [number, number, number]; width: number; depth: number;
  selected?: boolean; onSelect?: () => void; roof?: boolean; visible?: boolean;
}) {
  const w = room ? Math.min(width - .18, Math.max(2.4, room.width)) : width;
  const d = room ? Math.min(depth - .18, Math.max(2.4, room.length)) : depth;
  const wallHeight = 2.65;
  if (!room) return <group position={position} visible={visible}>
    <mesh position={[0,-.12,0]} receiveShadow><boxGeometry args={[width,.16,depth]}/><meshStandardMaterial color="#e9e2d8" roughness={.9}/></mesh>
    <mesh position={[0,-.025,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[Math.min(width,depth)*.48,Math.min(width,depth)*.485,4]}/><meshBasicMaterial color="#d7cbbc"/></mesh>
  </group>;
  return <group position={position} visible={visible} onClick={(event) => { event.stopPropagation(); onSelect?.(); }} onPointerOver={() => { if (room) document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
    <mesh position={[0,-.08,0]} receiveShadow><boxGeometry args={[width, .16, depth]}/><meshStandardMaterial color={room ? '#d0b99d' : '#ded5c9'} roughness={.86}/></mesh>
    <mesh position={[0,.012,0]} receiveShadow><planeGeometry args={[width-.16,depth-.16]}/><meshStandardMaterial color={room ? (selected ? '#deccb5' : '#e6d9c8') : '#eee8df'} roughness={.9}/></mesh>
    {/* low skirting makes the wall-to-floor join read as a finished interior */}
    <mesh position={[0,.075,-depth/2+.07]} castShadow><boxGeometry args={[width-.12,.14,.11]}/><meshStandardMaterial color={finishes.oakLight}/></mesh>
    <mesh position={[-width/2+.07,.075,0]} castShadow><boxGeometry args={[.11,.14,depth-.12]}/><meshStandardMaterial color={finishes.oakLight}/></mesh>
    <mesh position={[width/2-.07,.075,0]} castShadow><boxGeometry args={[.11,.14,depth-.12]}/><meshStandardMaterial color={finishes.oakLight}/></mesh>
    {/* rear and side walls, with a front cutaway so furniture can be explored */}
    {(() => { const ww = Math.min(1.15,width*.42); const wh = .86; const side = (width-ww)/2; const centerY = 1.78; return <>
      <mesh position={[-(ww+side)/2,wallHeight/2,-depth/2]} castShadow receiveShadow><boxGeometry args={[side,wallHeight,.12]}/><meshStandardMaterial color={finishes.plaster} roughness={.96}/></mesh>
      <mesh position={[(ww+side)/2,wallHeight/2,-depth/2]} castShadow receiveShadow><boxGeometry args={[side,wallHeight,.12]}/><meshStandardMaterial color="#e2d6c8" roughness={.96}/></mesh>
      <mesh position={[0,(centerY-wh/2)/2,-depth/2]} castShadow receiveShadow><boxGeometry args={[ww,centerY-wh/2,.12]}/><meshStandardMaterial color={finishes.plaster} roughness={.96}/></mesh>
      <mesh position={[0,(centerY+wh/2+wallHeight)/2,-depth/2]} castShadow receiveShadow><boxGeometry args={[ww,wallHeight-centerY-wh/2,.12]}/><meshStandardMaterial color={finishes.plaster} roughness={.96}/></mesh>
      <Suspense fallback={null}><GltfArchitecture name="window" position={[0,centerY,-depth/2+.09]} scale={[ww/1.3,wh/.9,1]}/></Suspense>
    </>; })()}
    <mesh position={[-width/2,wallHeight/2,0]} castShadow receiveShadow><boxGeometry args={[.12,wallHeight,depth]}/><meshStandardMaterial color="#e2d6c8" roughness={.96}/></mesh>
    <mesh position={[width/2,wallHeight/2,0]} castShadow receiveShadow><boxGeometry args={[.12,wallHeight,depth]}/><meshStandardMaterial color="#ded0c0" roughness={.96}/></mesh>
    <Suspense fallback={null}><GltfArchitecture name="door" position={[-width*.24,0,depth/2-.02]} scale={[1,1,1]}/></Suspense>
    {room && <RoomFurniture room={room} width={w} depth={d}/>}
    {room && <Html position={[0,2.82,0]} center distanceFactor={12} occlude={false}><div className={`whitespace-nowrap rounded-full border px-3 py-1 text-[10px] shadow-sm ${selected ? 'border-[#8a4a24] bg-[#6d3519] text-white' : 'border-[#d8c6b2] bg-white/90 text-[#473023]'}`}>{room.label} · {room.width} × {room.length} m</div></Html>}
    {selected && <mesh position={[0,.025,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[Math.min(width,depth)*.47,Math.min(width,depth)*.49,4]}/><meshBasicMaterial color="#b27946" transparent opacity={.7}/></mesh>}
    {/* a light partial roof panel keeps the dollhouse cutaway readable */}
    {roof && <group position={[0,3.1,-depth*.29]} rotation={[.12,0,-.13]}><mesh castShadow><boxGeometry args={[width*1.02,.16,depth*.48]}/><meshStandardMaterial color="#8d7159" roughness={.82}/></mesh><mesh position={[0,-.1,0]}><boxGeometry args={[width*.9,.035,depth*.4]}/><meshStandardMaterial color="#b79b7b" roughness={.72}/></mesh></group>}
  </group>;
}

function House({ rooms, mode, selectedKey, onSelect, roof }: {
  rooms: Vastu3DRoom[]; mode: Mode; selectedKey: VastuRoomKey | ''; onSelect: (key: VastuRoomKey) => void; roof: boolean;
}) {
  const { xPitch, zPitch } = useMemo(() => {
    const widths = [-1,0,1].map((column) => Math.max(3.5, ...rooms.filter((room) => compass[room.direction]?.[0] === column).map((room) => Math.min(6, room.width))) + .48);
    const depths = [-1,0,1].map((row) => Math.max(3.5, ...rooms.filter((room) => compass[room.direction]?.[1] === row).map((room) => Math.min(6, room.length))) + .48);
    return { xPitch: widths, zPitch: depths };
  }, [rooms]);
  const xAt = (column: number) => column < 0 ? -xPitch[0]/2 : column > 0 ? xPitch[1]/2 : 0;
  const zAt = (row: number) => row < 0 ? -zPitch[0]/2 : row > 0 ? zPitch[1]/2 : 0;
  const modelRooms = rooms.filter((room) => compass[room.direction]);
  const drawRooms = mode === 'interior' && selectedKey ? modelRooms.filter((room) => room.key === selectedKey) : modelRooms;
  const footprintW = xPitch.reduce((sum, value) => sum + value, 0);
  const footprintD = zPitch.reduce((sum, value) => sum + value, 0);
  const cells = [-1,0,1].flatMap((row) => [-1,0,1].map((column) => ({ row, column })));
  return <group>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.22,0]} receiveShadow><planeGeometry args={[footprintW+2,footprintD+2]}/><meshStandardMaterial color="#f0e9df" roughness={1}/></mesh>
    {cells.map(({ row, column }) => {
      const x = xAt(column); const z = zAt(row);
      const occupant = modelRooms.find((room) => compass[room.direction]?.[0] === column && compass[room.direction]?.[1] === row);
      const shownRoom = occupant && drawRooms.find((room) => room.key === occupant.key);
      const interiorHidden = mode === 'interior' && !!selectedKey && occupant?.key !== selectedKey;
      const position: [number,number,number] = mode === 'interior' && occupant?.key === selectedKey ? [0,0,0] : [x,0,z];
      return <RoomModel key={`${column}-${row}`} room={shownRoom} position={position} width={xPitch[column+1]} depth={zPitch[row+1]} selected={!!occupant && occupant.key === selectedKey} onSelect={occupant ? () => onSelect(occupant.key) : undefined} roof={roof && mode === 'dollhouse' && row === -1} visible={!interiorHidden}/>;
    })}
    <Html position={[0,.12,-footprintD/2-1]} center><div className="flex items-center gap-3 rounded-full border border-[#ddcbb8] bg-[#fffaf2]/90 px-4 py-2 text-[10px] font-semibold tracking-[.14em] text-[#63391f] shadow-sm"><span>↑ NORTH</span><span>↓ SOUTH</span><span>← WEST</span><span>EAST →</span></div></Html>
    {mode === 'walkthrough' ? <WalkControls xLimit={footprintW/2-.55} zLimit={footprintD/2-.55}/> : null}
    <ContactShadows position={[0,-.2,0]} opacity={.27} scale={Math.max(footprintW,footprintD)*1.3} blur={2.4} far={6}/>
  </group>;
}

function WalkControls({ xLimit, zLimit }: { xLimit: number; zLimit: number }) {
  const { camera } = useThree(); const keys = useRef(new Set<string>());
  useEffect(() => {
    camera.position.set(0,1.62,2.2);
    camera.lookAt(0,1.62,-2);
    const down = (event: KeyboardEvent) => keys.current.add(event.key.toLowerCase());
    const up = (event: KeyboardEvent) => keys.current.delete(event.key.toLowerCase());
    window.addEventListener('keydown',down); window.addEventListener('keyup',up);
    return () => { window.removeEventListener('keydown',down); window.removeEventListener('keyup',up); };
  }, [camera]);
  useFrame((_, delta) => {
    const move = Math.min(delta, .04) * 2.4;
    const forward = Number(keys.current.has('w') || keys.current.has('arrowup')) - Number(keys.current.has('s') || keys.current.has('arrowdown'));
    const side = Number(keys.current.has('d') || keys.current.has('arrowright')) - Number(keys.current.has('a') || keys.current.has('arrowleft'));
    if (forward || side) {
      const direction = new THREE.Vector3(); camera.getWorldDirection(direction); direction.y = 0; direction.normalize();
      const right = new THREE.Vector3().crossVectors(direction, camera.up).normalize();
      camera.position.addScaledVector(direction, forward*move); camera.position.addScaledVector(right, side*move);
      camera.position.x = THREE.MathUtils.clamp(camera.position.x,-xLimit,xLimit);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z,-zLimit,zLimit);
      camera.position.y = 1.62;
    }
  });
  return <PointerLockControls selector=".lhasa-house-canvas" />;
}

function CameraMotion({ mode, preset, activeRoom, houseSize, resetToken, controlRef }: {
  mode: Mode; preset: ViewPreset; activeRoom?: Vastu3DRoom; houseSize: number; resetToken: number; controlRef: RefObject<OrbitControlsType | null>;
}) {
  const { camera } = useThree(); const initial = useRef(true);
  useEffect(() => { initial.current = true; }, [mode,preset,activeRoom?.key,resetToken]);
  useFrame(() => {
    if (mode === 'walkthrough') return;
    if (!initial.current) return;
    const focus = mode === 'interior' && activeRoom ? new THREE.Vector3(0,1.15,0) : new THREE.Vector3(0,.7,0);
    const distance = mode === 'interior' ? Math.max(7,Math.max(activeRoom?.width || 3,activeRoom?.length || 3)*1.55) : Math.max(13,houseSize*1.22);
    const destinations: Record<ViewPreset, THREE.Vector3> = {
      isometric: new THREE.Vector3(distance*.86,distance*.88,distance),
      top: new THREE.Vector3(0,distance*1.48,.01), front: new THREE.Vector3(0,distance*.55,distance*1.5), side: new THREE.Vector3(distance*1.5,distance*.55,0),
    };
    const nextPosition = destinations[preset].add(focus);
    camera.position.lerp(nextPosition, initial.current ? .13 : .075);
    if (controlRef.current) {
      controlRef.current.target.lerp(focus,.09);
      controlRef.current.update();
    }
    if (camera.position.distanceTo(nextPosition)<.025) initial.current=false;
  });
  return null;
}

export default function Vastu3DPreview({ rooms }: { rooms: Vastu3DRoom[] }) {
  const [mode,setMode] = useState<Mode>('dollhouse');
  const [preset,setPreset] = useState<ViewPreset>('isometric');
  const [selectedKey,setSelectedKey] = useState<VastuRoomKey|''>(rooms[0]?.key || '');
  const [roof,setRoof] = useState(true);
  const [resetToken,setResetToken] = useState(0);
  const orbitRef = useRef<OrbitControlsType>(null);
  const selectedRoom = rooms.find((room) => room.key === selectedKey);
  const maxSize = useMemo(() => Math.max(4,...rooms.flatMap((room) => [Math.min(room.width,6),Math.min(room.length,6)])),[rooms]);
  const selectRoom = useCallback((key: VastuRoomKey) => { setSelectedKey(key); if (mode === 'walkthrough') setMode('interior'); },[mode]);
  useEffect(() => { if ((!selectedKey || !rooms.some((room) => room.key === selectedKey)) && rooms.length) setSelectedKey(rooms[0].key); },[rooms,selectedKey]);
  const fullscreen = () => { const target = document.getElementById('lhasa-3d-viewer'); if (!target) return; if (document.fullscreenElement) void document.exitFullscreen(); else void target.requestFullscreen?.(); };
  const modes: [Mode,string][] = [['dollhouse','Dollhouse'],['interior','Interior'],['walkthrough','Walkthrough']];
  const presets: [ViewPreset,string][] = [['isometric','Isometric'],['top','Top'],['front','Front'],['side','Side']];
  return <section id="lhasa-3d-viewer" className="overflow-hidden rounded-2xl border border-[#dfcdbb] bg-[#fbf8f2] shadow-[0_16px_48px_rgba(65,42,24,.08)]">
    <header className="space-y-3 border-b border-[#e5d8c9] bg-white/90 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#a35d35]">Interactive house model</p><h3 className="mt-1 text-lg font-medium text-[#3c2a20]">Explore your layout in 3D</h3><p className="mt-1 max-w-2xl text-[11px] leading-relaxed text-[#796a5e]">A room-by-room concept assembled from the directions and dimensions you entered. The uploaded 2D plan is not traced automatically.</p></div><div className="flex gap-2"><button type="button" onClick={() => setResetToken((value) => value+1)} className="rounded-full border border-[#ddcbb8] bg-white px-3 py-2 text-[10px] text-[#5f3b25]">Reset view</button><button type="button" onClick={fullscreen} className="rounded-full bg-[#61381f] px-3 py-2 text-[10px] text-white">Fullscreen</button></div></div>
      <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex flex-wrap gap-1.5 rounded-full bg-[#f5efe7] p-1">{modes.map(([value,label])=><button key={value} type="button" onClick={()=>{setMode(value);if(value==='walkthrough')setPreset('isometric');}} className={`rounded-full px-3 py-1.5 text-[10px] transition ${mode===value?'bg-[#653c24] text-white shadow-sm':'text-[#705f51] hover:bg-white'}`}>{label}</button>)}</div>{mode!=='walkthrough'&&<div className="flex flex-wrap gap-1">{presets.map(([value,label])=><button key={value} type="button" onClick={()=>setPreset(value)} className={`rounded-full px-2.5 py-1.5 text-[10px] ${preset===value?'bg-[#ead8c3] text-[#55331f]':'text-[#7a6b5f] hover:bg-white'}`}>{label}</button>)}</div>}</div>
      <div className="flex flex-wrap items-center gap-2">{rooms.map((room)=><button key={room.key} type="button" onClick={()=>selectRoom(room.key)} className={`rounded-full border px-3 py-1.5 text-[10px] transition ${selectedKey===room.key?'border-[#7a4729] bg-[#fff7ed] text-[#57351f]':'border-[#e1d4c7] bg-white text-[#796b60]'}`}>{room.label}<span className="ml-1.5 text-[#a36a43]">{room.direction}</span></button>)}{rooms.length>0&&<button type="button" onClick={()=>setMode('dollhouse')} className="rounded-full border border-dashed border-[#b99a7c] px-3 py-1.5 text-[10px] text-[#714727]">Complete house</button>}{mode==='dollhouse'&&<button type="button" onClick={()=>setRoof((value)=>!value)} className={`rounded-full px-3 py-1.5 text-[10px] ${roof?'bg-[#ead8c3] text-[#55331f]':'border border-[#e1d4c7] bg-white text-[#796b60]'}`}>{roof?'Cutaway roof on':'Cutaway roof off'}</button>}</div>
    </header>
    <div className="relative h-[360px] w-full bg-[radial-gradient(ellipse_at_center,#fffdf9_0%,#f1e9dd_100%)] sm:h-[480px] lg:h-[570px]">
      <Canvas className="lhasa-house-canvas" shadows dpr={[1,1.5]} camera={{position:[12,13,15],fov:38,near:.1,far:140}} gl={{antialias:true,alpha:true,powerPreference:'high-performance'}} onCreated={({gl})=>{gl.shadowMap.type=THREE.PCFSoftShadowMap;gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.12;}}>
        <color attach="background" args={['#f5f0e8']}/><fog attach="fog" args={['#f5f0e8',30,75]}/>
        <ambientLight intensity={1.0} color="#fff8ed"/><hemisphereLight args={['#fffaf2','#9e8974',1.4]}/><directionalLight castShadow position={[-8,15,10]} intensity={2.15} color="#fff0d9" shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-far={55} shadow-camera-left={-18} shadow-camera-right={18} shadow-camera-top={18} shadow-camera-bottom={-18}/>
        <House rooms={rooms} mode={mode} selectedKey={selectedKey} onSelect={selectRoom} roof={roof}/>
        {mode==='walkthrough'?null:<OrbitControls ref={orbitRef} makeDefault enableDamping dampingFactor={.08} enablePan enableZoom minDistance={4} maxDistance={Math.max(34,maxSize*8)} maxPolarAngle={Math.PI*.49} />}
        <CameraMotion mode={mode} preset={preset} activeRoom={selectedRoom} houseSize={maxSize*3.5} resetToken={resetToken} controlRef={orbitRef}/>
      </Canvas>
      {mode==='walkthrough'&&<div className="pointer-events-none absolute inset-x-3 top-3 flex justify-center"><div className="rounded-full border border-white/70 bg-white/85 px-4 py-2 text-center text-[10px] text-[#594633] shadow-sm">Click the model, then use W A S D or arrow keys to walk · Esc exits pointer control</div></div>}
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-xl border border-white/70 bg-white/85 px-3 py-2 text-[10px] text-[#715e4f] shadow-sm">Drag to rotate · scroll to zoom · right-drag to pan</div>
    </div>
    <footer className="grid gap-3 border-t border-[#e5d8c9] bg-white/90 p-4 sm:grid-cols-[1fr_auto] sm:items-center sm:px-5">{selectedRoom?<div><p className="text-sm font-medium text-[#3e2b20]">{selectedRoom.label}<span className="ml-2 text-xs font-normal text-[#876e59]">{selectedRoom.direction}</span></p><p className="mt-1 text-[11px] text-[#796a5e]">{selectedRoom.width} m × {selectedRoom.length} m <span className="mx-1.5 text-[#c1a88e]">·</span>{(selectedRoom.width*selectedRoom.length).toFixed(1)} m² approximate area</p></div>:<p className="text-xs text-[#796a5e]">Select an entered room to see its details.</p>}<p className="max-w-xl text-[10px] leading-relaxed text-[#84766b]">Concept visualization only. Room positions use the selected Vastu compass zones; exact topology, wall openings, windows, services and furniture locations must be traced or verified by a Lhasa designer.</p></footer>
  </section>;
}
