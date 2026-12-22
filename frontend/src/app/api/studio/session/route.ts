import { NextRequest, NextResponse } from 'next/server';
import { authenticate, revokeSession, cookieName, lifetime } from '@/lib/studioSession';

const attempts = new Map<string,number>();
let pending = 0;
function reply(status: number, error?: string) {
  return NextResponse.json(error ? {error} : {ok:true}, {status,headers:{'Cache-Control':'no-store'}});
}
function permitted(req: NextRequest) {
  return req.headers.get('x-studio-request') === '1' && (!req.headers.has('origin') || req.headers.get('origin') === req.nextUrl.protocol+'//'+req.headers.get('host'));
}
function session(token: string) {
  const res = reply(200);
  res.cookies.set(cookieName,token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:token ? lifetime : 0});
  return res;
}
export async function POST(req: NextRequest) {
  if (!permitted(req)) return reply(403,'Invalid origin.');
  const data = await req.json().catch(()=>null);
  if (typeof data?.email !== 'string' || data.email.length>190 || typeof data.password !== 'string' || data.password.length>256)
    return reply(400,'Check your sign-in details.');
  const email = data.email.trim().toLowerCase();
  const now = Date.now();
  for (const [key,expiry] of Array.from(attempts)) if (expiry<=now) attempts.delete(key);
  const recent = Array.from(attempts.keys()).filter(key=>key.startsWith(email+'|'));
  if (pending>=2 || recent.length>=6 || attempts.size>=2000) return reply(429,'Please wait before trying again.');
  const attempt = email+'|'+crypto.randomUUID();
  attempts.set(attempt,now+600000);
  pending++;
  try {
    const token = await authenticate(email,data.password);
    if (!token) return reply(401,'Incorrect email or password.');
    for (const key of [...recent,attempt]) attempts.delete(key);
    return session(token);
  } catch {
    return reply(503,'Studio sign-in is temporarily unavailable.');
  } finally { pending--; }
}
export async function DELETE(req: NextRequest) {
  if (!permitted(req)) return reply(403,'Invalid origin.');
  await revokeSession();
  const res = session('');
  res.cookies.set('lhasa_vastu_review','',{path:'/api',maxAge:0});
  return res;
}
