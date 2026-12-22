'use client';

import {useState} from 'react';
import Link from 'next/link';
import {Calendar, Clock3, Users, FileText, ArrowRight, Search, CalendarCheck, ChevronRight} from 'lucide-react';
import {StudioLayout} from '@/components/studio/StudioLayout';
import {useAppointments} from '@/components/studio/useAppointments';
import {useStudioRecords} from '@/components/studio/useStudioRecords';
import {getNextFollowUpAt} from '@/lib/studioLeads';
import {slotStart,studioDate} from '@/lib/designSlots';
import {formatCurrency} from '@/lib/utils';

const panel='min-w-0 rounded-xl border border-[#e6e0e5] bg-white';
const row='flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5 hover:bg-[#faf7fa]';
const dateLabel=(date:string)=>new Date(date).toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'Asia/Kolkata'});
const leadUrl=(id:string)=>'/studio/leads?lead='+encodeURIComponent(id);

function Heading({title,path}:{title:string;path:string}) {
  return <div className="flex items-center justify-between gap-2 border-b border-sand-beige px-4 py-4 sm:px-5">
    <h2 className="text-xl">{title}</h2>
    <Link aria-label={'View all '+title} href={'/studio/'+path} className="flex shrink-0 items-center gap-1 text-sm text-coffee-brown hover:underline">View all <ArrowRight size={14}/></Link>
  </div>
}

export default function StudioDashboard(){
  const {leads,banner}=useStudioRecords();
  const {appointments}=useAppointments();
  const [query,setQuery]=useState('');
  const now=Date.now();
  const today=studioDate();
  const due=leads.map(lead=>({lead,time:Date.parse(getNextFollowUpAt(lead)||'')}))
    .filter(({lead,time})=>time<=now && !['Won','Lost'].includes(lead.status)).sort((a,b)=>a.time-b.time);
  const upcoming=appointments.filter(a=>!['Cancelled','Completed'].includes(a.status) && a.date<studioDate(7) && slotStart(a.date,a.slot))
    .sort((a,b)=>slotStart(a.date,a.slot).localeCompare(slotStart(b.date,b.slot)));
  const count=(status:string)=>leads.filter(l=>l.status===status).length;
  const stats=[
    {title:'All enquiries',value:leads.length,path:'leads',icon:Users},
    {title:'Follow-ups due',value:due.length,path:'follow-ups',icon:Clock3},
    {title:'Pending quotes',value:count('Quote Generated'),path:'quotes',icon:FileText},
    {title:'Consultations · 7 days',value:upcoming.length,path:'consultations',icon:Calendar},
  ];
  const term=query.trim().toLowerCase();
  const matches=leads.filter(l=>[l.name,l.phone,l.city,l.email,l.id].some(v=>v?.toLowerCase().includes(term)))
    .sort((a,b)=>(b.created || '').localeCompare(a.created || ''));
  const activity=leads.flatMap(l=>l.history?.map(a=>({...a,lead:l}))||[]).sort((a,b)=>Date.parse(b.time)-Date.parse(a.time)).slice(0,5);
  const sources=new Map<string,number>();
  for(const lead of leads){
    const source=lead.leadSource||'Website';
    sources.set(source,(sources.get(source)||0)+1);
  }
  return <StudioLayout>
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-3xl sm:text-4xl">Dashboard</h1>
          <p className="mt-1 text-muted-olive">{new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Kolkata'})}</p>
        </div>
        <Link href="/studio/leads" className="flex items-center gap-2 rounded-lg bg-coffee-brown px-4 py-2.5 text-white hover:bg-dark-walnut">Manage enquiries <ArrowRight size={16}/></Link>
      </header>
      {banner}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map(({title,value,path,icon:Icon})=><Link key={path} href={'/studio/'+path} className={panel+' flex flex-col justify-between gap-2 p-4 hover:border-coffee-brown sm:p-5'}>
          <span className="flex items-center gap-2 text-[#594957]"><Icon size={17} className="shrink-0"/>{title}</span>
          <strong className={'text-3xl font-medium '+(path==='follow-ups' && value?'text-[#a04519]':'')}>{value}</strong>
        </Link>)}
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <section className={panel}>
          <Heading title="Follow-ups due" path="follow-ups"/>
          <div className="divide-y divide-sand-beige">
            {due.slice(0,4).map(({lead,time})=>{
              const late=time<Date.parse(today+'T00:00:00+05:30');
              return <Link key={lead.id} href={leadUrl(lead.id)} className={row}>
                <div className="min-w-0"><strong className="block truncate">{lead.name}</strong><span className="text-sm text-muted-olive">{lead.city} · {lead.phone}</span></div>
                <span className="flex shrink-0 items-center gap-2 text-sm"><span className="rounded-md bg-[#fff1df] px-2 py-1 text-[#8a4215]">{late?'Due '+dateLabel(new Date(time).toISOString()):'Due today'}</span><ChevronRight size={15}/></span>
              </Link>
            })}
            {!due.length && <p className="p-6 text-muted-olive">No follow-ups due right now.</p>}
          </div>
        </section>
        <section className={panel}>
          <Heading title="Design consultations" path="consultations"/>
          <div className="divide-y divide-sand-beige">
            {upcoming.slice(0,4).map(a=><Link key={a.id} href="/studio/consultations" className={row}>
              <div className="min-w-0"><strong className="block truncate">{a.clientName}</strong><span className="text-sm text-muted-olive">{a.typeLabel}</span></div>
              <span className="text-right text-sm">{a.date===today?'Today':dateLabel(a.date)}<br/>{a.slot} IST</span>
            </Link>)}
            {!upcoming.length && <div className="flex flex-col items-center gap-2 px-4 py-8 text-center text-muted-olive">
              <CalendarCheck size={26} strokeWidth={1.4}/>No appointments in the next seven days.
              <Link href="/studio/consultations" className="text-coffee-brown underline underline-offset-4">View schedule</Link>
            </div>}
          </div>
        </section>
      </div>
      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand-beige p-4 sm:px-5">
          <h2 className="text-xl">{term?'Search results':'Recent enquiries'}</h2>
          <label className="flex w-full items-center gap-2 rounded-lg border border-[#ded5dd] px-3 py-2 focus-within:border-coffee-brown sm:w-80">
            <Search size={16}/><input type="search" aria-label="Search enquiries" placeholder="Search by name, city or phone" value={query} onChange={e=>setQuery(e.target.value)} className="min-w-0 flex-1 outline-none"/>
          </label>
        </div>
        <div className="divide-y divide-sand-beige">
          {matches.slice(0,term?matches.length:5).map(l=><Link key={l.id} href={leadUrl(l.id)} className={row}>
            <div className="min-w-0 flex-1"><strong className="block truncate">{l.name}</strong><span className="text-sm text-muted-olive">{l.city} · {l.phone}</span></div>
            <div className="hidden min-w-0 flex-1 truncate text-muted-olive lg:block">{l.property}</div>
            <span className="hidden w-28 text-right sm:block">{l.quoteAmount?formatCurrency(l.quoteAmount):'—'}</span>
            <span className="w-28 rounded-md bg-[#f4eff5] px-2 py-1 text-center text-sm sm:w-44">{l.status}</span><ChevronRight size={16}/>
          </Link>)}
          {!matches.length && <p className="p-5 text-muted-olive">{term?'No enquiries match your search.':'No enquiries yet.'}</p>}
        </div>
      </section>
      <details className={panel+' p-5'}>
        <summary className="cursor-pointer text-lg">Sales summary and recent activity</summary>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            {['New','Contacted','Quote Sent','Won'].map(status=><p className="flex justify-between" key={status}>{status}<strong>{count(status)}</strong></p>)}
            <h3 className="border-t pt-3 text-lg">Enquiry sources</h3>
            {Array.from(sources,([name,n])=><p className="flex justify-between" key={name}>{name}<strong>{n}</strong></p>)}
          </div>
          <div><h3 className="text-lg">Recent activity</h3>{activity.map((a,i)=><Link key={i} className="block border-b py-2 hover:underline" href={leadUrl(a.lead.id)}>{a.lead.name} · {a.action}</Link>)}{!activity.length && <p>No activity yet.</p>}</div>
        </div>
      </details>
    </div>
  </StudioLayout>
}
