'use client';

import { useEffect, useMemo, useState } from 'react';
import { Maximize2, Minus, Plus, RotateCcw } from 'lucide-react';
import type { VastuRoomKey } from '@/lib/vastu';

export type Vastu2DRoom = {
  key: VastuRoomKey;
  label: string;
  direction: string;
  width: number;
  length: number;
  color: string;
};

const zoneCells: { name: string; short: string; x: number; y: number }[] = [
  { name: 'North-West', short: 'NW', x: 0, y: 0 }, { name: 'North', short: 'N', x: 1, y: 0 }, { name: 'North-East', short: 'NE', x: 2, y: 0 },
  { name: 'West', short: 'W', x: 0, y: 1 }, { name: 'Centre', short: 'C', x: 1, y: 1 }, { name: 'East', short: 'E', x: 2, y: 1 },
  { name: 'South-West', short: 'SW', x: 0, y: 2 }, { name: 'South', short: 'S', x: 1, y: 2 }, { name: 'South-East', short: 'SE', x: 2, y: 2 },
];

function FurnitureMark({ room, x, y, width, height }: { room: Vastu2DRoom; x: number; y: number; width: number; height: number }) {
  const pad = Math.max(4, Math.min(width, height) * .08);
  const sx = Math.min(1, (width - pad * 2) / 58);
  const sy = Math.min(1, (height - pad * 2) / 44);
  const left = x + pad;
  const top = y + height - pad - 40 * sy;
  const line = '#73543d';
  if (room.key === 'master') return <g opacity=".88" stroke={line} strokeWidth="1.4" fill="#fffaf4">
    <rect x={left} y={top} width={58*sx} height={38*sy} rx="3"/><rect x={left+3*sx} y={top+3*sy} width={24*sx} height={11*sy} rx="2"/><rect x={left+30*sx} y={top+3*sy} width={24*sx} height={11*sy} rx="2"/><path d={`M ${left} ${top+16*sy} H ${left+58*sx}`}/>
  </g>;
  if (room.key === 'living') return <g opacity=".88" stroke={line} strokeWidth="1.5" fill="#efe1d1">
    <rect x={left} y={top} width={58*sx} height={28*sy} rx="6"/><path d={`M ${left+4*sx} ${top+17*sy} H ${left+54*sx}`}/><path d={`M ${left+19*sx} ${top+2*sy} V ${top+16*sy} M ${left+39*sx} ${top+2*sy} V ${top+16*sy}`}/><ellipse cx={left+30*sx} cy={top+39*sy} rx={13*sx} ry={4*sy} fill="#d8c4ad"/>
  </g>;
  if (room.key === 'kitchen') return <g opacity=".9" stroke={line} strokeWidth="1.4" fill="#e7d6c3">
    <path d={`M ${left} ${top+5*sy} H ${left+58*sx} V ${top+17*sy} H ${left+17*sx} V ${top+39*sy} H ${left} Z`}/><circle cx={left+43*sx} cy={top+11*sy} r={3*sx} fill="#fffaf4"/><circle cx={left+51*sx} cy={top+11*sy} r={3*sx} fill="#fffaf4"/><rect x={left+3*sx} y={top+22*sy} width={10*sx} height={10*sy} rx="2" fill="#fffaf4"/>
  </g>;
  if (room.key === 'bathroom') return <g opacity=".9" stroke={line} strokeWidth="1.4" fill="#eef1ef">
    <rect x={left} y={top} width={27*sx} height={38*sy} rx="2"/><path d={`M ${left} ${top+4*sy} L ${left+27*sx} ${top+34*sy} M ${left+27*sx} ${top+4*sy} L ${left} ${top+34*sy}`}/><rect x={left+37*sx} y={top+3*sy} width={17*sx} height={11*sy} rx="2"/><ellipse cx={left+45*sx} cy={top+28*sy} rx={8*sx} ry={10*sy}/><ellipse cx={left+45*sx} cy={top+28*sy} rx={4*sx} ry={6*sy} fill="#fff"/>
  </g>;
  return <g opacity=".9" stroke={line} strokeWidth="1.4" fill="#efe2c7">
    <rect x={left+11*sx} y={top} width={38*sx} height={26*sy} rx="3"/><path d={`M ${left+11*sx} ${top+8*sy} H ${left+49*sx} M ${left+17*sx} ${top+2*sy} V ${top+24*sy} M ${left+43*sx} ${top+2*sy} V ${top+24*sy}`}/><ellipse cx={left+30*sx} cy={top+36*sy} rx={15*sx} ry={4*sy} fill="#ddc8a7"/>
  </g>;
}

export default function Vastu2DPreview({ rooms, north = 'Top', activeRoomKey, onRoomSelect }: { rooms: Vastu2DRoom[]; north?: string; activeRoomKey?: VastuRoomKey | ''; onRoomSelect?: (key: VastuRoomKey) => void }) {
  const [internalSelectedKey, setInternalSelectedKey] = useState<VastuRoomKey | ''>(rooms[0]?.key || '');
  const selectedKey = activeRoomKey === undefined ? internalSelectedKey : activeRoomKey;
  const selectRoom = (key: VastuRoomKey) => { setInternalSelectedKey(key); onRoomSelect?.(key); };
  const [zoom, setZoom] = useState(1);
  const selectedRoom = rooms.find((room) => room.key === selectedKey);
  const roomGroups = useMemo(() => new Map(zoneCells.map((zone) => [zone.name, rooms.filter((room) => room.direction === zone.name)])), [rooms]);

  useEffect(() => {
    if ((!selectedKey || !rooms.some((room) => room.key === selectedKey)) && rooms.length) selectRoom(rooms[0].key);
  }, [rooms, selectedKey]);

  function fullscreen() {
    const target = document.getElementById('lhasa-vastu-2d-view');
    if (!target) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void target.requestFullscreen?.();
  }

  return <section id="lhasa-vastu-2d-view" className="overflow-hidden rounded-2xl border border-[#dfcdbb] bg-[#fbf8f2] shadow-[0_12px_36px_rgba(65,42,24,.07)]">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5d8c9] bg-white/90 px-4 py-3 sm:px-5">
      <div><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#a35d35]">Interactive 2D plan</p><h3 className="mt-0.5 text-base font-medium text-[#3c2a20]">North-up room layout</h3></div>
      <div className="flex items-center gap-1.5"><button type="button" aria-label="Zoom out" onClick={() => setZoom((value) => Math.max(.8, value-.1))} className="rounded-lg border border-[#e2d5c8] bg-white p-2 text-[#68452e] hover:bg-[#f8f2e9]"><Minus className="h-4 w-4"/></button><button type="button" aria-label="Reset zoom" onClick={() => setZoom(1)} className="rounded-lg border border-[#e2d5c8] bg-white p-2 text-[#68452e] hover:bg-[#f8f2e9]"><RotateCcw className="h-4 w-4"/></button><button type="button" aria-label="Zoom in" onClick={() => setZoom((value) => Math.min(1.5,value+.1))} className="rounded-lg border border-[#e2d5c8] bg-white p-2 text-[#68452e] hover:bg-[#f8f2e9]"><Plus className="h-4 w-4"/></button><button type="button" aria-label="Open fullscreen" onClick={fullscreen} className="rounded-lg border border-[#e2d5c8] bg-white p-2 text-[#68452e] hover:bg-[#f8f2e9]"><Maximize2 className="h-4 w-4"/></button></div>
    </header>
    <div className="overflow-hidden bg-[radial-gradient(ellipse_at_center,#fffdf9_0%,#f1e9dd_100%)] px-2 py-3 sm:px-4 sm:py-5">
      <svg viewBox="0 0 760 510" role="img" aria-label="Interactive two-dimensional Vastu room layout, north up" className="mx-auto block max-h-[510px] w-full transition-transform duration-300" style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}>
        <defs><filter id="room-shadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#60452f" floodOpacity=".12"/></filter></defs>
        <g transform="translate(380 25)"><path d="M0 22 V-4" stroke="#81502e" strokeWidth="2.5"/><path d="M0 -12 L-6 0 L0 -4 L6 0 Z" fill="#9a6840"/><text x="0" y="-17" textAnchor="middle" fontSize="11" fontWeight="700" fill="#654127">N</text></g>
        <g filter="url(#room-shadow)">
          {zoneCells.map((zone) => {
            const cellX = 80 + zone.x * 200; const cellY = 72 + zone.y * 128;
            const group = roomGroups.get(zone.name) || [];
            return <g key={zone.name}>
              <rect x={cellX} y={cellY} width="200" height="128" fill={zone.name === 'Centre' ? '#f2e6d8' : '#f7f3ed'} stroke="#b9a58f" strokeWidth="1.2"/>
              {group.length === 0 ? <g><text x={cellX+100} y={cellY+53} textAnchor="middle" fontSize="11" fontWeight="700" letterSpacing="1.3" fill="#9c8b7b">{zone.name.toUpperCase()}</text><text x={cellX+100} y={cellY+76} textAnchor="middle" fontSize="16" fill="#b9aa99">—</text></g> : group.map((room,index) => {
                const cols = group.length === 1 ? 1 : 2; const rows = Math.ceil(group.length/cols);
                const innerW = 188/cols; const innerH = 116/rows;
                const x = cellX+6+(index%cols)*innerW; const y = cellY+6+Math.floor(index/cols)*innerH;
                const w = innerW-4; const h = innerH-4; const active = selectedKey === room.key;
                return <g key={room.key} role="button" tabIndex={0} aria-label={`${room.label}, ${zone.name}, ${room.width} by ${room.length} metres`} aria-pressed={active} onClick={() => selectRoom(room.key)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectRoom(room.key); } }} className="cursor-pointer outline-none">
                  <rect x={x} y={y} width={w} height={h} rx="5" fill={room.color} fillOpacity={active?'.2':'.12'} stroke={active?'#744323':'#90765c'} strokeWidth={active?'2.6':'1.5'} />
                  <rect x={x+5} y={y+5} width={Math.max(26,w-10)} height="17" rx="8" fill="#fffdf9" fillOpacity=".96"/>
                  <text x={x+w/2} y={y+17} textAnchor="middle" fontSize={Math.min(10,group.length>2?7:9)} fontWeight="700" fill="#39291f">{room.label}</text>
                  <FurnitureMark room={room} x={x+4} y={y+23} width={w-8} height={h-27}/>
                  <text x={x+w-5} y={y+h-5} textAnchor="end" fontSize="7.5" fill="#74583e">{room.width} × {room.length} m</text>
                  {/* wall opening and door swing shown in plan view */}
                  <path d={`M ${x+w*.56} ${y+h} h ${Math.min(19,w*.2)}`} stroke="#fbf8f2" strokeWidth="3.5"/>
                  <path d={`M ${x+w*.56} ${y+h} v-${Math.min(16,h*.18)} a ${Math.min(16,h*.18)} ${Math.min(16,h*.18)} 0 0 1 ${Math.min(16,h*.18)} ${Math.min(16,h*.18)}`} fill="none" stroke="#8e6748" strokeWidth=".8"/>
                </g>;
              })}
            </g>;
          })}
          <rect x="80" y="72" width="600" height="384" fill="none" stroke="#6e5944" strokeWidth="5" pointerEvents="none"/>
        </g>
        <g transform="translate(380 477)" fill="#74583e" fontSize="9" textAnchor="middle"><text y="0">Plan positions are illustrative · north is {north.toLowerCase()} on uploaded page</text></g>
      </svg>
    </div>
    <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5d8c9] bg-white/90 px-4 py-3 sm:px-5">
      <div className="flex flex-wrap gap-1.5">{rooms.map((room) => <button key={room.key} type="button" onClick={() => selectRoom(room.key)} className={`rounded-full border px-3 py-1.5 text-[10px] transition ${selectedKey===room.key?'border-[#7a4729] bg-[#653c24] text-white':'border-[#e1d4c7] bg-white text-[#796b60]'}`}>{room.label}</button>)}</div>
      {selectedRoom ? <p className="text-[11px] text-[#6d5847]"><strong className="text-[#3e2b20]">{selectedRoom.label}</strong> · {selectedRoom.direction} · {selectedRoom.width} × {selectedRoom.length} m · {(selectedRoom.width*selectedRoom.length).toFixed(1)} m²</p> : <p className="text-[11px] text-[#84766b]">Add room zones to populate the plan.</p>}
    </footer>
  </section>;
}
