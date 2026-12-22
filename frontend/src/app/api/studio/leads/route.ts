import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import type { RowDataPacket } from 'mysql2';
import { currentStaff } from '@/lib/studioSession';
import { getVastuPool } from '@/lib/vastuDb';
import { PIPELINE_STAGES, type StudioLead } from '@/lib/studioMockData';

export const dynamic = 'force-dynamic';
function reply(data: object, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export async function GET() {
  if (!await currentStaff()) return reply({error:'Sign in to view enquiries.'},401);
  const [rows] = await getVastuPool().query<RowDataPacket[]>(`
    SELECT l.id,l.status,l.source,l.budget,l.project_type,l.payload,
      DATE_FORMAT(l.created_at,'%Y-%m-%dT%H:%i:%s.%fZ') AS created,
      c.id AS customerId,c.name,c.email,c.phone,c.city,c.pincode,c.phone_verified
    FROM lhasa_leads l JOIN lhasa_customers c ON c.id=l.customer_id ORDER BY l.created_at DESC`);
  const leads = rows.map(row => ({
    assigned:'Lhasa Design Desk', property:'', services:'', quoteAmount:0, quoteVersion:'v1.0',
    approvalStatus:'Indicative Estimate', floorPlan:'', finishTier:'',
    ...row.payload.crm,
    id:row.id, customerId:row.customerId, name:row.name, email:row.email, phone:row.phone,
    city:row.city, pincode:row.pincode, phoneVerified:!!row.phone_verified,
    leadSource:row.source, budget:row.budget, projectType:row.project_type, status:row.status,
    created:row.created.slice(0,10), message:row.payload.message, revision:row.payload.revision ?? 0,
    history:row.payload.history ?? [{time:row.created,action:'Enquiry received'}],
  }));
  return reply({leads});
}

function text(value: unknown, max: number) {
  return typeof value === 'string' && value.length <= max;
}
function editable(lead: StudioLead) {
  const {assigned,propertyType,bhk,areaSqft,possessionStatus,timeline,services,notes,designSelections,
    followUpAt,followUp24hDone,followUp48hDone,quoteAmount,quoteVersion,quotationVersions,approvalStatus} = lead;
  if (![assigned,propertyType,bhk,possessionStatus,timeline,services,quoteVersion].every(v=>v===undefined || text(v,500))
    || (notes!==undefined && !text(notes,32000))
    || (areaSqft!==undefined && (!Number.isFinite(areaSqft) || areaSqft<0))
    || (followUpAt!==undefined && (!text(followUpAt,40) || !Number.isFinite(Date.parse(followUpAt))))
    || ![followUp24hDone,followUp48hDone].every(v=>v===undefined || typeof v==='boolean')
    || !Number.isFinite(quoteAmount) || quoteAmount<0
    || !['Indicative Estimate','Approved Final Quotation'].includes(approvalStatus)
    || (quotationVersions!==undefined && (!Array.isArray(quotationVersions) || !quotationVersions.every(v=>
      v && text(v.version,80) && Number.isFinite(v.amount) && v.amount>=0 && text(v.status,80) && text(v.createdAt,80)
      && (v.notes===undefined || text(v.notes,4000)))))
    || (designSelections!==undefined && (!designSelections || typeof designSelections!=='object' ||
      Array.isArray(designSelections) || !Object.values(designSelections).every(v=>text(v,4000))))) return null;
  return {assigned,propertyType,bhk,areaSqft,possessionStatus,timeline,services,notes,designSelections,
    followUpAt,followUp24hDone,followUp48hDone,quoteAmount,quoteVersion,quotationVersions,approvalStatus};
}

export async function PATCH(req: NextRequest) {
  const staff = await currentStaff();
  if (!staff) return reply({error:'Session expired. Please sign in again.'},401);
  if (req.headers.get('x-studio-request') !== '1') return reply({error:'Invalid request.'},403);
  const lead = await req.json().catch(()=>null);
  if (!lead || !text(lead.id,48) || !Number.isSafeInteger(lead.revision) || !PIPELINE_STAGES.includes(lead.status)
    || !text(lead.name,160) || !lead.name.trim() || !text(lead.phone,40) || lead.phone.replace(/\D/g,'').length<7 || !/^\+?[\d ()-]{7,40}$/.test(lead.phone)
    || !text(lead.email,190) || lead.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)
    || !text(lead.city,120) || !text(lead.pincode,20) || !text(lead.budget,80)
    || !text(lead.projectType,80) || !text(lead.leadSource,120))
    return reply({error:'Check the customer details and lead status.'},400);
  const crm = editable(lead);
  if (!crm) return reply({error:'Check the quote, notes and follow-up details.'},400);
  const db = await getVastuPool().getConnection();
  try {
    await db.beginTransaction();
    const [rows] = await db.execute<RowDataPacket[]>('SELECT customer_id,payload,DATE_FORMAT(created_at,"%Y-%m-%dT%H:%i:%sZ") AS received FROM lhasa_leads WHERE id=? FOR UPDATE',[lead.id]);
    const row = rows[0];
    if (!row || (row.payload.revision ?? 0) !== lead.revision) {
      await db.rollback();
      return reply({error:'This enquiry changed. Reload before editing again.'},409);
    }
    const revision = lead.revision+1;
    const activity = {time:new Date().toISOString(),action:text(lead.history?.[0]?.action,4000) ? lead.history[0].action : 'Lead updated'};
    const history = [activity,...(row.payload.history ?? [{time:row.received,action:'Enquiry received'}])].slice(0,100);
    await db.execute(`UPDATE lhasa_customers SET phone_verified=IF(phone=?,phone_verified,0),
      email_verified=IF(email=?,email_verified,0),name=?,phone=?,email=?,city=?,pincode=?,updated_at=UTC_TIMESTAMP(3)
      WHERE id=?`,[lead.phone,lead.email,lead.name,lead.phone,lead.email,lead.city,lead.pincode,row.customer_id]);
    await db.execute(`UPDATE lhasa_leads SET status=?,budget=?,source=?,project_type=?,payload=?,updated_at=UTC_TIMESTAMP(3) WHERE id=?`,
      [lead.status,lead.budget,lead.leadSource,lead.projectType,JSON.stringify({...row.payload,crm:{...row.payload.crm,...crm},history,revision}),lead.id]);
    await db.execute(`INSERT INTO lhasa_lead_activities(id,lead_id,actor_user_id,event_type,details,created_at)
      VALUES(?,?,?,'lead_updated',?,UTC_TIMESTAMP(3))`,[randomUUID(),lead.id,staff.id,JSON.stringify(activity)]);
    if (row.payload.crm?.quoteAmount && (crm.quoteVersion!==row.payload.crm.quoteVersion || crm.approvalStatus!==row.payload.crm.approvalStatus)) {
      await db.execute('UPDATE lhasa_quotes SET current_version=?,status=?,amount=?,updated_at=UTC_TIMESTAMP() WHERE lead_id=?',
        [crm.quoteVersion,crm.approvalStatus,crm.quoteAmount,lead.id]);
      if (crm.quoteVersion!==row.payload.crm.quoteVersion) {
        await db.execute(`INSERT INTO lhasa_quote_versions(id,quote_id,version,amount,status,snapshot,created_at)
          SELECT ?,id,?,?,?,?,UTC_TIMESTAMP() FROM lhasa_quotes WHERE lead_id=?`,
          [randomUUID(),crm.quoteVersion,crm.quoteAmount,crm.approvalStatus,JSON.stringify(crm),lead.id]);
      }
    }
    await db.commit();
    return reply({revision,history});
  } catch(error) {
    await db.rollback();
    throw error;
  } finally { db.release(); }
}
