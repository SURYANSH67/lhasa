import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import type { RowDataPacket } from 'mysql2';
import { getVastuPool } from './vastuDb';
import { ensureStudioSchema } from './studioDb';

export const cookieName = 'lhasa_staff';
export const lifetime = 8 * 3600;
const digest = (value: string) => createHash('sha256').update(value).digest('hex');

export async function currentStaff() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const [rows] = await getVastuPool().execute<RowDataPacket[]>(`
    SELECT u.id,u.name, r.name AS role FROM lhasa_staff_sessions s
    JOIN lhasa_users u ON u.id=s.user_id
    JOIN lhasa_user_roles ur ON ur.user_id=u.id
    JOIN lhasa_roles r ON r.id=ur.role_id
    WHERE s.token_hash=? AND s.expires_at>UTC_TIMESTAMP() AND u.active=1
    ORDER BY (r.name='Admin') DESC LIMIT 1`, [digest(token)]);
  return rows.length ? { id: String(rows[0].id), name: String(rows[0].name), role: String(rows[0].role) } : null;
}

export async function isStudioAdmin() {
  return (await currentStaff())?.role === 'Admin';
}

export async function revokeSession() {
  const token = (await cookies()).get(cookieName)?.value;
  if (token) await getVastuPool().execute('DELETE FROM lhasa_staff_sessions WHERE token_hash=?',[digest(token)]);
}

export async function authenticate(email: string, password: string) {
  await ensureStudioSchema();
  const pool = getVastuPool();
  const [rows] = await pool.execute<RowDataPacket[]>(`
    SELECT id,password_hash FROM lhasa_users WHERE email=? AND active=1
    AND EXISTS (SELECT 1 FROM lhasa_user_roles WHERE user_id=lhasa_users.id)`,[email]);
  const [version,salt,hash] = String(rows[0]?.password_hash || '').split('$');
  const key = await new Promise<Buffer>((resolve,reject) =>
    scrypt(password, salt || 'missing-account', 64, { N:131072, r:8, p:1, maxmem:192*1024*1024 },
      (error,result) => error ? reject(error) : resolve(result)));
  if (version !== 'scrypt1' || !/^[a-f0-9]{128}$/.test(hash) || !timingSafeEqual(key,Buffer.from(hash,'hex'))) return null;
  const token = randomBytes(32).toString('hex');
  await revokeSession();
  await pool.execute('DELETE FROM lhasa_staff_sessions WHERE expires_at<=UTC_TIMESTAMP()');
  await pool.execute('INSERT INTO lhasa_staff_sessions(token_hash,user_id,expires_at) VALUES(?,?,TIMESTAMPADD(SECOND,?,UTC_TIMESTAMP()))',
    [digest(token),rows[0].id,lifetime]);
  return token;
}
