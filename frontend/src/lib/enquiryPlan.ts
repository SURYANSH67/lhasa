import { randomUUID } from 'node:crypto';
import type { PoolConnection, Pool } from 'mysql2/promise';
import { boundedForm, validatePlan } from './floorPlan';

export const maxPlan = 10 * 1024 * 1024;
export async function readPlan(request: Request) {
  const form = await boundedForm(request, maxPlan + 65536);
  if (!form) throw new Error();
  const file = form.get('plan');
  if (file === null) return {form};
  if (typeof file === 'string' || !file.size || file.size > maxPlan) throw new Error();
  const bytes = Buffer.from(await file.arrayBuffer());
  const format = await validatePlan(bytes, maxPlan);
  if (!format) throw new Error();
  const name = file.name.replace(/[\\/"\r\n]/g,'_').slice(0,255) || format.filename;
  return {form, plan:{bytes, mime:format.mime, name}};
}

export async function storePlan(db: PoolConnection | Pool, lead: string,
  plan: {name:string; bytes:Buffer; mime:string}) {
  const id = randomUUID();
  await db.execute(
    'INSERT INTO lhasa_floor_plans(id,lead_id,file_name,mime_type,file_blob,created_at) VALUES(?,?,?,?,?,UTC_TIMESTAMP(3))',
    [id,lead,plan.name,plan.mime,plan.bytes]);
  return {id,name:plan.name,mime:plan.mime};
}
