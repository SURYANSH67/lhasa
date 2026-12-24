import { proofHash, smsSettings } from '@/lib/estimateSms';
import { readPlan, storePlan } from '@/lib/enquiryPlan';
import { reserveEnquiry, EnquiryLimit } from '@/lib/enquiryGuard';
import { sharedPricing } from '@/lib/sharedPricing';
import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { ensureStudioSchema } from '@/lib/studioDb';
import { getVastuPool } from '@/lib/vastuDb';
import { currentStaff } from '@/lib/studioSession';
import { calculateQuotation, type PricingConfiguration, type QuoteInputs } from '@/lib/pricingEngine';
import { designSlots, slotStart } from '@/lib/designSlots';

export const dynamic = 'force-dynamic';
const formats = { studio:'Studio visit', video:'Video consultation', site:'On-site visit' };
const reply = (data:object,status=200) => NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
class Invalid extends Error {
  constructor(message='Please check your details.',readonly status=400){super(message);}
}
function field(value:unknown,max=160,required=false) {
  if (typeof value!=='string' || value.length>max || (required && !value.trim())) throw new Invalid();
  return value.trim();
}
function contact(data:Record<string,unknown>) {
  const phone=field(data.phone,40,true), email=field(data.email ?? '',190);
  if (!/^\+?[0-9 ()-]+$/.test(phone) || phone.replace(/\D/g,'').length<10 ||
    (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) throw new Invalid('Check your phone number and email address.');
  return {clientName:field(data.name ?? data.fullName,160,true),phone,email,city:field(data.city,120,true)};
}
function estimate(q: QuoteInputs, rates:PricingConfiguration) {
  if (!Array.isArray(q.selectedRooms) || !Array.isArray(q.selectedServices) || !q.selectedServices.length ||
    q.selectedRooms.length>50 || q.selectedServices.length>50 ||
    !Number.isFinite(q.areaSqft) || q.areaSqft<250 || q.areaSqft>1000000 ||
    !['classic','premium','luxury'].includes(q.finishTier)) throw new Invalid();
  for (const v of [...q.selectedRooms,...q.selectedServices,q.propertyStatus,q.bhk,q.propertyType,q.timeline]) field(v,160);
  field(q.materialNotes,3000); field(q.stylePreference,500); field(q.floorPlanName ?? '',255);
  const result=calculateQuotation(q,rates);
  if (!Number.isFinite(result.grandTotal) || result.grandTotal<=0) throw new Invalid();
  return {...result,quoteId:'LHASA-'+randomUUID()};
}

export async function GET(req:NextRequest) {
  const date=req.nextUrl.searchParams.get('date');
  if (date===null && !await currentStaff()) return reply({error:'Sign in first.'},401);
  await ensureStudioSchema();
  const db=getVastuPool();
  if (date!==null) {
    const starts=designSlots.map(slot=>slotStart(date,slot)).filter(Boolean);
    if (!starts.length) return reply({slots:[]});
    const [busy]=await db.query<RowDataPacket[]>("SELECT DATE_FORMAT(starts_at,'%Y-%m-%d %H:%i:%s') AS start FROM lhasa_design_reservations WHERE starts_at IN (?)",[starts]);
    const used=new Set(busy.map(row=>row.start));
    return reply({slots:designSlots.filter(slot=>{const time=slotStart(date,slot);return time && !used.has(time);})});
  }
  const [rows]=await db.query<RowDataPacket[]>('SELECT id,lead_id,details,status FROM lhasa_consultations ORDER BY starts_at DESC');
  return reply({appointments:rows.map(r=>({...r.details,id:r.id,linkedLeadId:r.lead_id,status:r.status}))});
}

async function write(db:PoolConnection,req:NextRequest,rates:PricingConfiguration) {
  const multipart = req.headers.get('content-type')?.startsWith('multipart/form-data');
  const upload = multipart ? await readPlan(req).catch(() => {
    throw new Invalid('Choose a valid JPG, PNG or PDF floor plan up to 10 MB.');
  }) : null;
  const data = upload ? await new Response(String(upload.form.get('details'))).json().catch(()=>null)
    : await req.json().catch(()=>null);
  if (!data || typeof data!=='object' || JSON.stringify(data).length>30000) throw new Invalid();
  const editing=req.method==='PATCH';
  const internal=editing || data.kind==='staff';
  if (internal && upload) throw new Invalid();
  if (!internal) {
    if (data.hasFloorPlan && !upload?.plan) throw new Invalid('Please attach your floor plan again.');
    data.hasFloorPlan = !!upload?.plan;
    data.floorPlanName = upload?.plan?.name || '';
  }
  const staff=internal ? await currentStaff() : null;
  if (internal && (!staff || req.headers.get('x-studio-request')!=='1')) throw new Invalid('Sign in first.',401);
  const now=new Date().toISOString();
  const quote=!internal && data.kind==='estimate' ? estimate(data,rates) : null;
  if (quote) {
    if(process.env.NODE_ENV!=='development' && !smsSettings()) throw new Invalid('SMS verification unavailable.',503);
    const phone=String(data.phone).replace(/\D/g,'').replace(/^91(?=\d{10}$)/,'');
    const [used]=await db.execute<import('mysql2').ResultSetHeader>(
      'DELETE FROM lhasa_estimate_otp WHERE phone=? AND proof=? AND expires>UTC_TIMESTAMP()',
      [phone,proofHash(phone,typeof data.proof==='string'?data.proof:'')]);
    if (!used.affectedRows) throw new Invalid('Request a new verification code.',401);
    delete data.proof;
  }
  let leadId=quote?.quoteId ?? randomUUID();
  let previous:RowDataPacket|undefined;
  if (editing) {
    const [rows]=await db.execute<RowDataPacket[]>('SELECT * FROM lhasa_consultations WHERE id=? FOR UPDATE',[field(data.id,48,true)]);
    previous=rows[0];
    if (!previous || previous.details.revision!==data.revision) throw new Invalid('Refresh the appointment and try again.',409);
    leadId=previous.lead_id;
  } else if (internal) leadId=field(data.linkedLeadId,48,true);
  let person;
  let existing:RowDataPacket|undefined;
  if (internal) {
    const [rows]=await db.execute<RowDataPacket[]>(`SELECT l.payload,c.name AS clientName,c.email,c.phone,c.city FROM lhasa_leads l
      JOIN lhasa_customers c ON c.id=l.customer_id WHERE l.id=? FOR UPDATE`,[leadId]);
    existing=rows[0];
    if (!existing) throw new Invalid('Select a shared CRM lead first.');
    const {clientName,email,phone,city}=existing;
    person=editing ? contact({...data,name:data.clientName}) : {clientName,email,phone,city};
  } else {
    person=contact(data);
    await reserveEnquiry(db,quote?'estimate':'booking',person.phone,person.email);
    const customerId=randomUUID();
    const budget=field(quote?data.budgetRange:data.budget ?? '',80);
    const property=field(data.propertyType,120,true);
    const crm=quote ? {
      property: data.bhk+' '+property+' ('+data.areaSqft+' sq.ft)', propertyType:property,bhk:data.bhk,areaSqft:data.areaSqft,
      possessionStatus:data.propertyStatus.replace(/_/g,' '),rooms:data.selectedRooms.join(', '),services:data.selectedServices.join(', '),
      timeline:data.timeline,finishTier:data.finishTier,floorPlan:data.floorPlanName || 'Not provided',
      notes:'Style: '+data.stylePreference+'. Material preference: '+data.materialNotes,
      quoteAmount:quote.grandTotal,quoteVersion:quote.version,approvalStatus:quote.approvalStatus,
      quotationVersions:[{version:quote.version,amount:quote.grandTotal,status:quote.approvalStatus,createdAt:now}],
      followUp24hDue:new Date(Date.now()+86400000).toISOString(),followUp48hDue:new Date(Date.now()+172800000).toISOString(),
    } : {property,propertyType:property,services:'Design consultation',floorPlan:data.floorPlanName,notes:field(data.notes ?? '',4000)};
    await db.execute(`INSERT INTO lhasa_customers(id,name,phone,email,city,pincode,whatsapp_consent,email_consent,consent_updated_at,created_at,updated_at)
      VALUES(?,?,?,?,?,?,?,?,UTC_TIMESTAMP(),UTC_TIMESTAMP(),UTC_TIMESTAMP())`,
      [customerId,person.clientName,person.phone,person.email,person.city,field(data.pincode ?? '',20),data.whatsappConsent===true,!!person.email && data.emailConsent===true]);
    await db.execute(`INSERT INTO lhasa_leads(id,customer_id,status,source,budget,project_type,payload,created_at,updated_at)
      VALUES(?,?,?,?,?,?,?,UTC_TIMESTAMP(),UTC_TIMESTAMP())`,[leadId,customerId,quote?'Quote Generated':'Consultation Scheduled',
      quote?'Website Quote Wizard':'Website Consultation Booking',budget,field(data.projectType ?? '',80),JSON.stringify({crm})]);
  }
  if (upload?.plan) await storePlan(db,leadId,upload.plan);
  let action='Indicative estimate generated';
  let appointment;
  if (quote) {
    await db.execute('INSERT INTO lhasa_quotes(id,lead_id,current_version,status,amount,created_at,updated_at) VALUES(?,?,?,?,?,UTC_TIMESTAMP(),UTC_TIMESTAMP())',
      [quote.quoteId,leadId,quote.version,quote.approvalStatus,quote.grandTotal]);
    await db.execute('INSERT INTO lhasa_quote_versions(id,quote_id,version,amount,status,snapshot,created_at) VALUES(?,?,?,?,?,?,UTC_TIMESTAMP())',
      [randomUUID(),quote.quoteId,quote.version,quote.grandTotal,quote.approvalStatus,JSON.stringify({inputs:data,result:quote,rates})]);
  } else {
    const id=previous?.id ?? 'LHASA-APT-'+randomUUID();
    const type=internal ? previous?.type ?? 'studio' : data.type;
    if (!Object.hasOwn(formats,type)) throw new Invalid();
    const status=editing ? data.status : 'Confirmed';
    if (!['Confirmed','Pending','Completed','Cancelled'].includes(status)) throw new Invalid();
    const date=field(data.date,10,true),slot=field(data.slot,30,true);
    const unchanged=previous && previous.details.date===date && previous.details.slot===slot;
    const start=slotStart(date,slot);
    if (!start && (!unchanged || (previous?.status==='Cancelled' && status!=='Cancelled'))) throw new Invalid('Choose a future appointment time.',409);
    appointment={...person,id,type,typeLabel:field(internal ? data.typeLabel ?? formats.studio : formats[type as keyof typeof formats],100,true),
      property:field(data.property ?? data.propertyType ?? '',160),assignedDesigner:field(data.assignedDesigner ?? 'Senior Interior Architect',160),
      notes:field(data.notes ?? '',4000),area:field(data.area ?? '',60),budget:field(data.budget ?? '',80),
      created:previous?.details.created ?? now,linkedLeadId:leadId,date,slot,status,revision:(previous?.details.revision ?? -1)+1};
    if (editing) {
      await db.execute('DELETE FROM lhasa_design_reservations WHERE consultation_id=?',[id]);
      await db.execute('UPDATE lhasa_consultations SET starts_at=COALESCE(?,starts_at),status=?,details=? WHERE id=?',[start || null,status,JSON.stringify(appointment),id]);
    } else {
      await db.execute('INSERT INTO lhasa_consultations(id,lead_id,type,starts_at,duration_minutes,status,details,created_at) VALUES(?,?,?,?,90,?,?,UTC_TIMESTAMP())',
        [id,leadId,type,start,status,JSON.stringify(appointment)]);
    }
    if (status!=='Cancelled' && start) await db.execute('INSERT INTO lhasa_design_reservations(starts_at,consultation_id) VALUES(?,?)',[start,id]);
    action='Consultation '+status.toLowerCase()+' · '+date+' · '+slot;
  }
  const history=[{time:now,action},...(existing?.payload.history ?? [])].slice(0,100);
  const revision=existing ? (existing.payload.revision ?? 0)+1 : 0;
  await db.execute(`UPDATE lhasa_leads SET payload=JSON_SET(payload,'$.history',CAST(? AS JSON),'$.revision',CAST(? AS UNSIGNED)),
    status=IF(? AND status NOT IN ('Won','Lost'),'Consultation Scheduled',status),updated_at=UTC_TIMESTAMP() WHERE id=?`,
    [JSON.stringify(history),revision,internal && !editing,leadId]);
  await db.execute('INSERT INTO lhasa_lead_activities(id,lead_id,actor_user_id,event_type,details,created_at) VALUES(?,?,?,?,?,UTC_TIMESTAMP())',
    [randomUUID(),leadId,staff?.id ?? null,quote?'estimate_generated':'consultation_updated',JSON.stringify({action})]);
  if (!internal) {
    const event=quote?'estimate_notification':'consultation_confirmation';
    const reference=quote?.quoteId ?? appointment?.id;
    const subject=quote?'Your Lhasa Interiors estimate':'Your design consultation';
    const detail=quote?'Indicative estimate ₹'+quote.grandTotal.toLocaleString('en-IN'):appointment?.date+' · '+appointment?.slot+' IST';
    for(const channel of ['email','whatsapp']){
      const recipient=channel==='email'?person.email:'91'+person.phone.replace(/\D/g,'').slice(-10);
      if(!recipient || (channel==='email'?data.emailConsent:data.whatsappConsent)!==true) continue;
      const variables=channel==='email'?{subject,body:'Hello '+person.clientName+',\n'+detail+'\nReference '+reference+'\nLhasa Interiors'}:[person.clientName,reference,detail];
      await db.execute(`INSERT INTO lhasa_notifications(id,lead_id,channel,event_type,status,payload,idempotency_key,scheduled_at,created_at)
        VALUES(?,?,?,?,?,?,?,UTC_TIMESTAMP(3),UTC_TIMESTAMP(3))`,
        [randomUUID(),leadId,channel,event,process.env.NODE_ENV==='development'?'local_pending':'queued',
         JSON.stringify({recipient,consent:true,templateKey:event,variables}),reference+':'+channel]);
    }
  }
  return {quote,appointment,leadId};
}

export async function POST(req:NextRequest) {
  const rates=await sharedPricing();
  const db=await getVastuPool().getConnection();
  try {
    await db.execute('DELETE FROM lhasa_enquiry_limits WHERE expires<=UTC_TIMESTAMP() LIMIT 100');
    await db.beginTransaction();
    const result=await write(db,req,rates);
    await db.commit();
    return reply(result);
  } catch(error) {
    await db.rollback();
    if(error instanceof EnquiryLimit) return reply({error:error.message},429);
    if(error instanceof Invalid) return reply({error:error.message},error.status);
    if((error as {code?:string}).code==='ER_DUP_ENTRY') return reply({error:'That slot is taken. Choose another time.'},409);
    console.error('Design request failed',(error as {code?:string}).code);
    return reply({error:'Unable to save. Please try again.'},503);
  } finally { db.release(); }
}
export const PATCH=POST;
