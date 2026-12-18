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
  if (!authorized(request))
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

export async function POST(request: NextRequest) {
  let connection: PoolConnection | undefined;
  try {
    const address = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const now = Date.now();
    const submissions = (recentSubmissions.get(address) || []).filter((time) => now - time < 60 * 60_000);
    if (submissions.length >= 5)
      return NextResponse.json(
        { error: 'Too many report submissions. Please try again later.' },
        { status: 429 },
      );
    submissions.push(now);
    recentSubmissions.set(address, submissions);
    const form = await request.formData();
    const consultation = form.get('consultation') === 'yes';
    if (consultation && form.get('consent') !== 'yes')
      return NextResponse.json({ error: 'Please confirm sharing your plan.' }, { status: 400 });
    if (consultation && !configured())
      return NextResponse.json(
        { error: 'Online payment is currently unavailable. No charge was made.' },
        { status: 503 },
      );
    const direct = consultation && form.get('direct') === 'yes';
    let requestDetails;
    if (consultation) {
      try {
        requestDetails = readDetails(JSON.parse(String(form.get('details'))));
      } catch {}
      if (!requestDetails)
        return NextResponse.json(
          { error: 'Check your property, email, address and preferred appointment time.' },
          { status: 400 },
        );
    }
    const planField = form.get('plan');
    const clientName = String(form.get('clientName') || '').trim();
    const phone = String(form.get('phone') || '').trim();
    const city = requestDetails?.city || String(form.get('city') || '').trim();
    const north = direct ? 'Unconfirmed' : String(form.get('north') || '');
    const entrance = direct ? 'Not sure' : String(form.get('entrance') || '');
    const roomsRaw = direct
      ? ({} as Record<string, unknown>)
      : (JSON.parse(String(form.get('rooms') || '{}')) as Record<string, unknown>);
    const roomSizesRaw = JSON.parse(String(form.get('roomSizes') || '{}')) as Record<string, unknown>;
    const interiorDesignRaw = JSON.parse(String(form.get('interiorDesign') || '{}')) as Record<
      string,
      unknown
    >;
    const lockedRaw = direct ? '' : String(form.get('lockedDesign') || '');
    if (lockedRaw.length > 1000000)
      return NextResponse.json({ error: 'Design exceeds the report size limit.' }, { status: 413 });
    const lockedDesign = lockedRaw ? JSON.parse(lockedRaw) : undefined;
    if (
      lockedDesign &&
      (!Array.isArray(lockedDesign.geometry?.rooms) || !Array.isArray(lockedDesign.design?.items))
    ) {
      return NextResponse.json({ error: 'The attached interior design is incomplete.' }, { status: 400 });
    }
    const aiText = String(form.get('aiText') || '').slice(0, 4000);
    const aiError = String(form.get('aiError') || '').slice(0, 300);
    if (
      !(direct && planField === null) &&
      (!planField || typeof planField === 'string' || typeof (planField as File).arrayBuffer !== 'function')
    )
      return NextResponse.json({ error: 'Upload a valid floor plan.' }, { status: 400 });
    const file = planField as File | null;
    if (
      file &&
      (file.size < 1 ||
        file.size > 10 * 1024 * 1024 ||
        !['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type))
    ) {
      return NextResponse.json({ error: 'Upload a JPG, PNG, WebP or PDF under 10 MB.' }, { status: 400 });
    }
    if (
      clientName.length < 2 ||
      clientName.length > 160 ||
      phone.replace(/\D/g, '').length < 10 ||
      phone.length > 40 ||
      city.length > 120
    ) {
      return NextResponse.json({ error: 'Enter a name and valid phone number.' }, { status: 400 });
    }
    if (
      !direct &&
      (!['Top', 'Right', 'Bottom', 'Left'].includes(north) || !validDirections.includes(entrance))
    )
      return NextResponse.json(
        { error: 'Choose a valid north orientation and entrance direction.' },
        { status: 400 },
      );
    const rooms = Object.fromEntries(
      roomKeys.map((key) => [
        key,
        typeof roomsRaw[key] === 'string' && validDirections.includes(roomsRaw[key] as string)
          ? roomsRaw[key]
          : '',
      ]),
    ) as Record<VastuRoomKey, string>;
    const roomSizes = Object.fromEntries(
      roomKeys.flatMap((key) => {
        const size = roomSizesRaw[key] as { width?: unknown; length?: unknown } | undefined;
        const width = Number(size?.width);
        const length = Number(size?.length);
        if (
          !rooms[key] ||
          !Number.isFinite(width) ||
          !Number.isFinite(length) ||
          width < 1 ||
          width > 30 ||
          length < 1 ||
          length > 30
        )
          return [];
        return [[key, { width, length }]];
      }),
    ) as VastuReport['roomSizes'];
    const interiorDesign = readInteriorDesign(interiorDesignRaw, rooms);
    if (!interiorDesign)
      return NextResponse.json(
        { error: 'One of the saved room designs is invalid. Please review the furniture and room settings.' },
        { status: 400 },
      );
    const annotated = lockedDesign?.geometry.rooms;
    if (
      annotated?.some(
        (r: any) =>
          !r ||
          !Number.isInteger(r.id) ||
          typeof r.use !== 'string' ||
          !(r.direction === 'Centre' || validDirections.includes(r.direction)),
      )
    ) {
      return NextResponse.json({ error: 'Check room labels and directions.' }, { status: 400 });
    }
    const analysis = createVastuFindings(rooms, annotated);
    const id = `vastu-${crypto.randomUUID()}`;
    const leadId = `LHASA-VS-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 5).toUpperCase()}`;
    const createdAt = new Date();
    const report: VastuReport = {
      id,
      leadId,
      clientName,
      phone,
      city,
      createdAt: createdAt.toISOString(),
      planName: file?.name || '',
      requestDetails: requestDetails || undefined,
      north,
      entrance,
      rooms,
      roomSizes,
      interiorDesign,
      lockedDesign: consultation ? undefined : lockedDesign,
      score: analysis.score,
      scoreBasis: analysis.scoreBasis,
      findings: analysis.findings,
      status: 'Awaiting architect review',
      aiInterpretation: aiText ? { text: aiText, createdAt: createdAt.toISOString() } : undefined,
      aiInterpretationError: aiError || undefined,
    };
    if (consultation) return await begin(report, file);
    if (!file) return NextResponse.json({ error: 'Missing drawing' }, { status: 400 });
    if (localReportsEnabled()) {
      saveLocalReport(report, file.type, Buffer.from(await file.arrayBuffer()));
      return NextResponse.json({ report, localOnly: true }, { status: 201 });
    }
    await ensureVastuSchema();
    connection = await getVastuPool().getConnection();
    await connection.beginTransaction();
    await connection.execute(
      'INSERT INTO lhasa_vastu_leads (id, name, phone, city, created_at) VALUES (?, ?, ?, ?, ?)',
      [leadId, clientName, phone, city, createdAt],
    );
    await connection.execute(
      `INSERT INTO lhasa_vastu_reports (id, lead_id, client_name, phone, city, plan_name, plan_mime, plan_blob, north, entrance, rooms_json, score, score_basis, findings_json, ai_text, ai_created_at, ai_error, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Awaiting architect review', ?)`,
      [
        id,
        leadId,
        clientName,
        phone,
        city,
        file.name.slice(0, 255),
        file.type,
        Buffer.from(await file.arrayBuffer()),
        north,
        entrance,
        JSON.stringify({ directions: rooms, sizes: roomSizes, interiorDesign, lockedDesign }),
        analysis.score,
        analysis.scoreBasis,
        JSON.stringify(analysis.findings),
        aiText || null,
        aiText ? createdAt : null,
        aiError || null,
        createdAt,
      ],
    );
    await connection.commit();
    return NextResponse.json({ report }, { status: 201 });
  } catch (error) {
    console.error('Vastu report submission failed', (error as { code?: string })?.code || 'SAVE_FAILED');
    if (connection) await connection.rollback().catch(() => undefined);
    return NextResponse.json(
      { error: 'Your report could not be saved. Your form is still here. Please retry in a moment.' },
      { status: 503 },
    );
  } finally {
    connection?.release();
  }
}
