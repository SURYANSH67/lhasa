import { isStudioAdmin } from '@/lib/studioSession';
import { readDetails } from '@/lib/consultationDetails';
import { begin, configured } from '@/lib/vastuCheckout';
import { localReportsEnabled, saveLocalReport, listLocalReports } from '@/lib/localVastuReports';
import { NextRequest, NextResponse } from 'next/server';
import {
  createVastuFindings,
  VastuFurnitureItem,
  VastuHousePlan,
  VastuInteriorDesign,
  VastuRoomKey,
  VastuReport,
} from '@/lib/vastu';
import { ensureVastuSchema, getVastuPool, rowToVastuReport } from '@/lib/vastuDb';
import type { PoolConnection } from 'mysql2/promise';

export const runtime = 'nodejs';

const validDirections = [
  'North',
  'North-East',
  'East',
  'South-East',
  'South',
  'South-West',
  'West',
  'North-West',
  'Not sure',
];
const roomKeys: VastuRoomKey[] = ['kitchen', 'master', 'pooja', 'living', 'bathroom', 'toilet'];
const furnitureAssets = new Set([
  'designer-bed',
  'designer-sofa',
  'designer-wardrobe',
  'designer-dining-table',
  'designer-chair',
  'designer-coffee-table',
  'designer-side-table',
  'designer-floor-lamp',
  'designer-tv-unit',
  'designer-cabinet',
  'designer-shelf',
  'designer-plant',
  'designer-pendant',
]);
const finishes = new Set(['walnut', 'oak', 'linen', 'velvet', 'matte', 'marble']);
const houseRoomKeys = new Set(['kitchen', 'master', 'pooja', 'living', 'bathroom', 'toilet']);
const recentSubmissions = new Map<string, number[]>();

function readHousePlan(value: unknown, rooms: Record<VastuRoomKey, string>): VastuHousePlan | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const source = value as Record<string, unknown>;
  if (
    !Array.isArray(source.rooms) ||
    source.rooms.length > 30 ||
    !Array.isArray(source.openings) ||
    source.openings.length > 120
  )
    return null;
  const ids = new Set<string>();
  const planRooms: VastuHousePlan['rooms'] = [];
  for (const entry of source.rooms) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;
    const room = entry as Record<string, unknown>;
    const id = String(room.id || ''),
      name = String(room.name || ''),
      sourceKey = String(room.sourceKey || '');
    const x = Number(room.x),
      z = Number(room.z),
      width = Number(room.width),
      length = Number(room.length);
    const direction = String(room.direction || '');
    if (
      !id ||
      id.length > 100 ||
      ids.has(id) ||
      !name ||
      name.length > 40 ||
      !houseRoomKeys.has(sourceKey) ||
      !(validDirections.includes(direction) || direction === 'Not assigned') ||
      ![x, z, width, length].every(Number.isFinite) ||
      Math.abs(x) > 60 ||
      Math.abs(z) > 60 ||
      width < 1 ||
      width > 30 ||
      length < 1 ||
      length > 30
    )
      return null;
    if (
      id.startsWith('room-') &&
      (id !== `room-${sourceKey}` ||
        !rooms[sourceKey as VastuRoomKey] ||
        rooms[sourceKey as VastuRoomKey] === 'Not sure')
    )
      return null;
    ids.add(id);
    planRooms.push({ id, name, sourceKey: sourceKey as VastuRoomKey, direction, x, z, width, length });
  }
  const openings: VastuHousePlan['openings'] = [];
  const openingIds = new Set<string>();
  for (const entry of source.openings) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;
    const opening = entry as Record<string, unknown>;
    const id = String(opening.id || ''),
      roomId = String(opening.roomId || ''),
      wall = String(opening.wall || ''),
      type = String(opening.type || '');
    const offset = Number(opening.offset),
      width = Number(opening.width);
    if (
      !id ||
      id.length > 100 ||
      openingIds.has(id) ||
      !ids.has(roomId) ||
      !['north', 'east', 'south', 'west'].includes(wall) ||
      !['door', 'window'].includes(type) ||
      !Number.isFinite(offset) ||
      offset < 0.05 ||
      offset > 0.95 ||
      !Number.isFinite(width) ||
      width < 0.4 ||
      width > 2
    )
      return null;
    openingIds.add(id);
    openings.push({
      id,
      roomId,
      wall: wall as VastuHousePlan['openings'][number]['wall'],
      type: type as VastuHousePlan['openings'][number]['type'],
      offset,
      width,
    });
  }
  return { rooms: planRooms, openings };
}

function readInteriorDesign(value: unknown, rooms: Record<VastuRoomKey, string>): VastuInteriorDesign | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const source = value as Record<string, unknown>;
  const result: VastuInteriorDesign = {};
  if (source.housePlan !== undefined) {
    const housePlan = readHousePlan(source.housePlan, rooms);
    if (!housePlan) return null;
    result.housePlan = housePlan;
  }
  let total = 0;
  for (const key of roomKeys) {
    const raw = source[key];
    if (raw === undefined) continue;
    if (!rooms[key] || rooms[key] === 'Not sure' || !raw || typeof raw !== 'object' || Array.isArray(raw))
      return null;
    const design = raw as Record<string, unknown>;
    const width = Number(design.width),
      length = Number(design.length);
    const wallColor = String(design.wallColor || ''),
      floorColor = String(design.floorColor || '');
    const lighting = Number(design.lighting);
    if (
      design.roomKey !== key ||
      !Number.isFinite(width) ||
      !Number.isFinite(length) ||
      width < 1 ||
      width > 30 ||
      length < 1 ||
      length > 30 ||
      !/^#[\da-f]{6}$/i.test(wallColor) ||
      !/^#[\da-f]{6}$/i.test(floorColor) ||
      typeof design.ceiling !== 'boolean' ||
      !Number.isFinite(lighting) ||
      lighting < 0.2 ||
      lighting > 2 ||
      !Array.isArray(design.furniture) ||
      design.furniture.length > 40
    )
      return null;
    const furniture: VastuFurnitureItem[] = [];
    for (const entry of design.furniture) {
      total++;
      if (total > 100 || !entry || typeof entry !== 'object' || Array.isArray(entry)) return null;
      const item = entry as Record<string, unknown>;
      const position = item.position,
        scale = item.scale;
      const validVector = (vector: unknown, size: number) =>
        Array.isArray(vector) &&
        vector.length === size &&
        vector.every((part) => Number.isFinite(Number(part)));
      if (
        typeof item.id !== 'string' ||
        item.id.length > 120 ||
        typeof item.asset !== 'string' ||
        !furnitureAssets.has(item.asset) ||
        typeof item.label !== 'string' ||
        item.label.length > 80 ||
        !validVector(position, 3) ||
        !validVector(scale, 3) ||
        !Number.isFinite(Number(item.rotation)) ||
        !/^#[\da-f]{6}$/i.test(String(item.color || '')) ||
        !finishes.has(String(item.material)) ||
        (position as number[]).some((part) => Math.abs(part) > 15) ||
        (scale as number[]).some((part) => Number(part) < 0.25 || Number(part) > 2)
      )
        return null;
      furniture.push({
        id: item.id,
        asset: item.asset,
        label: item.label,
        position: (position as number[]).map(Number) as [number, number, number],
        rotation: Number(item.rotation),
        scale: (scale as number[]).map(Number) as [number, number, number],
        color: String(item.color),
        material: String(item.material),
      });
    }
    result[key] = {
      roomKey: key,
      width,
      length,
      wallColor,
      floorColor,
      ceiling: design.ceiling,
      lighting,
      furniture,
    };
  }
  return result;
}

function authorized(request: NextRequest) {
  const key = process.env.STUDIO_VASTU_REVIEW_KEY;
  return !!key && request.cookies.get('lhasa_vastu_review')?.value === key;
}

export async function GET(request: NextRequest) {
  if (!process.env.STUDIO_VASTU_REVIEW_KEY)
    return NextResponse.json(
      { error: 'Configure STUDIO_VASTU_REVIEW_KEY on the server to enable studio review access.' },
      { status: 503 },
    );
  if (!authorized(request) || !(await isStudioAdmin()))
    return NextResponse.json({ error: 'Studio review access is required.' }, { status: 401 });
  try {
    if (localReportsEnabled()) return NextResponse.json({ reports: listLocalReports() });
    await ensureVastuSchema();
    const [rows] = await getVastuPool()
      .query(`SELECT id, lead_id, client_name, phone, city, plan_name, north, entrance, rooms_json, score,
      score_basis, findings_json, ai_text, ai_created_at, ai_error, status, architect_notes, created_at
      FROM lhasa_vastu_reports ORDER BY created_at DESC LIMIT 250`);
    return NextResponse.json({ reports: (rows as Record<string, unknown>[]).map(rowToVastuReport) });
  } catch {
    return NextResponse.json({ error: 'Could not load Vastu reports.' }, { status: 503 });
  }
}

export async function POST() {
  return NextResponse.json({ error: 'Vastu reports have been retired. Please book a Vastu consultation.' }, { status: 410 });
}
