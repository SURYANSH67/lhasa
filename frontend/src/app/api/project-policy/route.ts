import { isStudioAdmin } from '@/lib/studioSession';
import { timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { database } from '@/lib/vastuBookings';
import { draftPolicy, validPolicy, type Policy, type PublishedPolicy } from '@/lib/projectPolicy';

export const dynamic = 'force-dynamic';
function reply(data: object, status = 200) {
  return NextResponse.json(data, {status, headers: {'Cache-Control':'private, no-store'}});
}
function allowed(req: NextRequest) {
  const key = Buffer.from(process.env.STUDIO_POLICY_KEY || '');
  const provided = Buffer.from(req.headers.get('x-policy-key') || '');
  return key.length >= 24 && key.length === provided.length && timingSafeEqual(key, provided);
}

async function readPolicy() {
  return database(async q => {
    const [row] = await q.rows<{body:string}>('SELECT body FROM lhasa_project_policy WHERE id=1');
    return row ? JSON.parse(row.body) as Policy : draftPolicy;
  });
}

export async function GET(req: NextRequest) {
  const admin = req.nextUrl.searchParams.has('admin');
  if (admin && (!allowed(req) || !(await isStudioAdmin()))) return reply({error:'Check the studio policy key and server configuration.'}, 403);
  try {
    if (admin) await database(q => q.run('CREATE TABLE IF NOT EXISTS lhasa_project_policy (id INTEGER PRIMARY KEY, body TEXT NOT NULL)'));
    const p = await readPolicy();
    if (!validPolicy(p)) throw Error();
    if (admin) return reply(p);
    const data: PublishedPolicy = {};
    const {standard, extended, limit, exclusions, compensation} = p;
    if (p.deliveryApproved) data.delivery = {standard, extended, limit, exclusions, compensation};
    if (p.financeApproved) data.financing = p.financing;
    return reply(data);
  } catch (err) {
    if (!admin && err instanceof Error && /no such table|doesn't exist/.test(err.message)) return reply({});
    return reply({error:'Policy storage unavailable.'},503);
  }
}

export async function PUT(req: NextRequest) {
  if (!allowed(req) || !(await isStudioAdmin())) return reply({error:'Check your policy key.'},403);
  const p = await req.json().catch(() => null);
  if (!validPolicy(p)) return reply({error:'Check the timelines and complete all terms marked for publication.'},400);
  try {
    await database(q => q.run('REPLACE INTO lhasa_project_policy (id,body) VALUES (1,?)',[JSON.stringify(p)]));
    return reply({ok:true});
  } catch { return reply({error:'Could not save policy.'},503); }
}
