import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import { currentStaff, isStudioAdmin } from '@/lib/studioSession';
import { getVastuPool } from '@/lib/vastuDb';
import { TEAM_MEMBERS } from '@/lib/studioLeads';

const reply = (data:object,status=200) => NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const key='studio_configuration';

export async function GET(req:NextRequest) {
  const staff=await currentStaff();
  const directory=req.nextUrl.searchParams.get('directory')==='1';
  if (!staff || (!directory && staff.role!=='Admin')) return reply({error:'Access denied.'},403);
  const [rows]=await getVastuPool().execute<RowDataPacket[]>('SELECT value_json FROM lhasa_settings WHERE setting_key=?',[key]);
  const settings=rows[0]?.value_json ?? {revision:null};
  if (!directory) return reply(settings);
  const team: {active:string;name:string}[]|undefined=settings.items?.team;
  return reply({names:team ? team.filter(item=>item.active!=='Inactive').map(item=>item.name.trim()).filter(Boolean) : TEAM_MEMBERS});
}

function record(v:unknown):v is Record<string,unknown> {
  return !!v && typeof v==='object' && !Array.isArray(v);
}
function fields(v:unknown){
  return record(v) && Object.values(v).every(item=>typeof item==='string'||typeof item==='boolean'||typeof item==='number');
}
export async function PUT(req:NextRequest) {
  if (req.headers.get('x-studio-request')!=='1' || !await isStudioAdmin()) return reply({error:'Administrator access required.'},403);
  const data=await req.json().catch(()=>null);
  if (!data || !record(data.items) || !record(data.prefs) || JSON.stringify(data).length>1000000 ||
      !Object.values(data.items).every(list=>Array.isArray(list) && list.every(fields)) ||
      !Object.values(data.prefs).every(fields) || !Array.isArray(data.items.team) ||
      !data.items.team.every((item:{name:string})=>typeof item.name==='string' && item.name.trim() && item.name.length<=160) ||
      !(data.revision===null || typeof data.revision==='string')) return reply({error:'Check your settings and all team names.'},400);
  const revision=randomUUID();
  const value=JSON.stringify({items:data.items,prefs:data.prefs,revision});
  const db=getVastuPool();
  const [result]=data.revision===null
    ? await db.execute<ResultSetHeader>('INSERT IGNORE INTO lhasa_settings(setting_key,value_json,updated_at) VALUES(?,?,UTC_TIMESTAMP(3))',[key,value])
    : await db.execute<ResultSetHeader>("UPDATE lhasa_settings SET value_json=?,updated_at=UTC_TIMESTAMP(3) WHERE setting_key=? AND value_json->>'$.revision'=?",[value,key,data.revision]);
  return result.affectedRows ? reply({revision}) : reply({error:'Settings changed elsewhere. Reload before editing.'},409);
}
