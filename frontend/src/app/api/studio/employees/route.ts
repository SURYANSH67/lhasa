import { NextRequest, NextResponse } from 'next/server';
import type { RowDataPacket } from 'mysql2';
import { isStudioAdmin } from '@/lib/studioSession';
import { getVastuPool } from '@/lib/vastuDb';

const reply=(data:object,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const staffOnly=`EXISTS (SELECT 1 FROM lhasa_user_roles ur JOIN lhasa_roles r ON r.id=ur.role_id WHERE ur.user_id=u.id AND r.name='Staff')
  AND NOT EXISTS (SELECT 1 FROM lhasa_user_roles ur JOIN lhasa_roles r ON r.id=ur.role_id WHERE ur.user_id=u.id AND r.name!='Staff')`;

export async function GET(){
  if(!await isStudioAdmin()) return reply({error:'Admin access required.'},403);
  const [employees]=await getVastuPool().query(`SELECT u.id,u.name,u.email,u.active FROM lhasa_users u WHERE ${staffOnly} ORDER BY u.name`);
  return reply({employees});
}

export async function PATCH(req:NextRequest){
  if(req.headers.get('x-studio-request')!=='1' || !await isStudioAdmin()) return reply({error:'Admin access required.'},403);
  const data=await req.json().catch(()=>null);
  if(typeof data?.id!=='string'||typeof data.active!=='boolean') return reply({error:'Invalid employee.'},400);
  const db=await getVastuPool().getConnection();
  try {
    await db.beginTransaction();
    const [rows]=await db.execute<RowDataPacket[]>(`SELECT u.id FROM lhasa_users u WHERE u.id=? AND ${staffOnly} FOR UPDATE`,[data.id]);
    if(!rows.length){await db.rollback();return reply({error:'Staff account unavailable.'},404);}
    await db.execute('UPDATE lhasa_users SET active=? WHERE id=?',[data.active,data.id]);
    if(!data.active) await db.execute('DELETE FROM lhasa_staff_sessions WHERE user_id=?',[data.id]);
    await db.commit();
    return reply({ok:true});
  } catch(error){await db.rollback();throw error;}
  finally{db.release();}
}
