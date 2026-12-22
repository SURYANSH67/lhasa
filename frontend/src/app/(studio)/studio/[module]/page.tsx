'use client';
import { PageHeading } from '@/components/studio/WorkspaceControls';

import { useStudioRecords } from '@/components/studio/useStudioRecords';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { StudioLayout } from '@/components/studio/StudioLayout';
import { StudioLead } from '@/lib/studioMockData';
import { addLeadActivity, getNextFollowUpAt, loadStudioTeam, TEAM_MEMBERS } from '@/lib/studioLeads';
import { formatCurrency } from '@/lib/utils';

const titles: Record<string, string> = { quotes: 'Quotes', 'follow-ups': 'Follow-ups', projects: 'Projects', customers: 'Customers', analytics: 'Analytics', team: 'Team', settings: 'Settings' };

export default function StudioModulePage() {
  const params = useParams<{ module: string }>();
  const moduleName = params.module;
  const { leads, commit, banner } = useStudioRecords();
  const [team, setTeam] = useState<string[]>(TEAM_MEMBERS);
  const [query, setQuery] = useState('');


  useEffect(() => {
    void loadStudioTeam().then(setTeam).catch(()=>setTeam([]));
  }, []);

  function updateLead(lead: StudioLead, action: (item: StudioLead) => StudioLead) { commit(leads.map((item) => item.id === lead.id ? action(item) : item)); }
  const matches = (lead: StudioLead) => `${lead.name} ${lead.phone} ${lead.id} ${lead.city}`.toLowerCase().includes(query.toLowerCase());
  const title = titles[moduleName] || 'Studio';
  const customers = Array.from(new Map(leads.filter(matches).slice().reverse().map((lead): [string, StudioLead] => [lead.customerId || lead.phone, lead])).values());
  const followUps = leads.filter((lead) => getNextFollowUpAt(lead) && lead.status !== 'Won' && lead.status !== 'Lost').filter(matches).sort((a,b)=>Date.parse(getNextFollowUpAt(a)!)-Date.parse(getNextFollowUpAt(b)!));
  const quotes = leads.filter((lead) => (lead.quotationVersions?.length || lead.quoteAmount > 0) && matches(lead));


  const projects=leads.filter(lead=>lead.status==='Won' && matches(lead));
  const descriptions:Record<string,string>={
    quotes:'View estimates and open the customer record for version history.',
    'follow-ups':'The earliest follow-ups appear first.',
    customers:'Find a customer and open their latest enquiry.',
    projects:'Enquiries marked as won appear here.',
    analytics:'Track enquiries, conversion and the value of open quotes.',
    team:'Review assignments by team member.',
    settings:'Choose the part of the studio you want to manage.'
  };
  const lists:Record<string,StudioLead[]>={quotes,customers,projects};
  const list=lists[moduleName];
  return <StudioLayout>{banner}<div className="mx-auto max-w-7xl space-y-5">
    <PageHeading title={title} description={descriptions[moduleName]}>
      {['quotes','follow-ups','customers','projects'].includes(moduleName) &&
        <label className="flex w-full items-center gap-2 rounded-lg border border-sand-beige bg-white px-3 py-2.5 focus-within:border-coffee-brown sm:w-80">
          <Search size={16}/><input type="search" aria-label={'Search '+title} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search name, city, phone or ID" className="min-w-0 flex-1 outline-none"/>
        </label>}
    </PageHeading>
    {list?.length===0 && <p className="rounded-xl border border-sand-beige bg-white p-8 text-center text-muted-olive">{query?'No matching records. Try another search.':'No '+title.toLowerCase()+' yet.'}</p>}
    {moduleName==='quotes' && quotes.length>0 && <div className="divide-y divide-sand-beige overflow-hidden rounded-xl border border-sand-beige bg-white">
      <div className="hidden grid-cols-[2fr_1fr_1fr_1fr_1.5fr] gap-3 bg-[#f2eef2] px-5 py-3 text-sm font-semibold lg:grid">
        <span>Customer</span><span>Estimate</span><span>Version</span><span>Created</span><span>Stage</span>
      </div>
      {quotes.map(lead=><Link key={lead.id} href={'/studio/leads?lead='+encodeURIComponent(lead.id)}
        className="grid grid-cols-2 items-center gap-3 p-5 hover:bg-[#faf7fa] lg:grid-cols-[2fr_1fr_1fr_1fr_1.5fr]">
        <span className="break-words"><strong>{lead.name}</strong><span className="block text-sm text-muted-olive">{lead.city}</span></span>
        <strong>{formatCurrency(lead.quoteAmount)}</strong>
        <span className="text-sm"><span className="lg:hidden">Version </span>{lead.quoteVersion}</span>
        <span className="text-sm">{lead.created}</span>
        <span className="col-span-2 flex items-center justify-between gap-2 lg:col-span-1"><span className="rounded-md bg-[#f4eff5] px-2 py-1 text-sm">{lead.status}</span>→</span>
      </Link>)}
    </div>}

    {moduleName === 'follow-ups' && <div className="grid gap-3">{followUps.map((lead) => <article key={lead.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sand-beige bg-white p-4"><div><Link href={`/studio/leads?lead=${encodeURIComponent(lead.id)}`} className="font-medium hover:underline">{lead.name}</Link><p className="mt-1 text-sm text-dark-walnut/70">{lead.city} · {lead.assigned}</p><p className="mt-1 text-sm">Due {new Date(getNextFollowUpAt(lead) || '').toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'})+' IST'}</p></div><div className="flex gap-2"><a href={`tel:${lead.phone}`} className="rounded-lg border border-sand-beige px-3 py-2 text-sm">Call</a><button onClick={() => updateLead(lead, (item) => addLeadActivity({ ...item, ...(!item.followUp24hDone ? { followUp24hDone: true } : { followUp48hDone: true }) }, !item.followUp24hDone ? '24-hour follow-up completed' : '48-hour follow-up completed'))} className="rounded-lg bg-coffee-brown px-3 py-2 text-sm text-white">Mark complete</button></div></article>)}{!followUps.length && <p className="rounded-xl border border-sand-beige bg-white p-6 text-sm">No open follow-ups for this search.</p>}</div>}

    {moduleName === 'projects' && <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{projects.map((lead) => <article key={lead.id} className="rounded-xl border border-sand-beige bg-white p-5"><Link className="text-sm text-coffee-brown underline" href={`/studio/leads?lead=${encodeURIComponent(lead.id)}`}>Open project enquiry →</Link><h3 className="mt-2 text-lg font-medium">{lead.name}</h3><p className="text-sm text-dark-walnut/70">{lead.property} · {lead.city}</p><p className="mt-4 font-mono text-sm">{formatCurrency(lead.quoteAmount)}</p><p className="mt-2 text-sm">Assigned: {lead.assigned}</p></article>)}</div>}

    {moduleName === 'customers' && <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{customers.map((lead) => <article key={lead.customerId || lead.phone} className="rounded-xl border border-sand-beige bg-white p-5"><h3 className="text-lg font-medium">{lead.name}</h3><p className="text-sm text-dark-walnut/70">{lead.phone}{lead.phoneVerified ? ' · verified' : ''}</p><p className="mt-2 text-sm">{lead.city} {lead.pincode && `· ${lead.pincode}`}</p><p className="mt-2 text-sm">{leads.filter((item) => (item.customerId || item.phone) === (lead.customerId || lead.phone)).length} linked enquiries</p><Link href={`/studio/leads?lead=${encodeURIComponent(lead.id)}`} className="mt-4 inline-block text-sm text-coffee-brown underline">Open latest enquiry</Link></article>)}</div>}

    {moduleName === 'analytics' && <Analytics leads={leads}/>}

    {moduleName === 'team' && <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{team.map((member) => { const owned = leads.filter((lead) => lead.assigned === member); return <article key={member} className="rounded-xl border border-sand-beige bg-white p-5"><h3 className="font-medium">{member}</h3><p className="mt-1 text-sm text-dark-walnut/70">{owned.length} records · {formatCurrency(owned.reduce((sum, lead) => sum + lead.quoteAmount, 0))} pipeline</p><div className="mt-4 space-y-2">{owned.slice(0, 4).map((lead) => <p key={lead.id} className="truncate text-sm">{lead.name} · {lead.status}</p>)}</div></article>; })}</div>}

    {moduleName==='settings' && <div className="grid gap-4 sm:grid-cols-2">
      {[
        ['Admin panel','Staff access, notifications, delivery policies and drafts','admin'],
        ['Pricing','Live estimate rates and an example calculation','pricing'],
        ['Vastu bookings','Consultation fees, appointments and available slots','vastu-consultations'],
        ['Team','Staff assignments and workload','team']
      ].map(([label,detail,path])=><Link key={path} href={'/studio/'+path} className="rounded-xl border border-sand-beige bg-white p-5 hover:border-coffee-brown">
        <h2 className="mb-2 flex justify-between text-xl">{label}<span>→</span></h2><p className="text-muted-olive">{detail}</p>
      </Link>)}
    </div>}
  </div></StudioLayout>;
}

function Analytics({ leads }: { leads: StudioLead[] }) {
  const total = leads.length;
  const won = leads.filter((lead) => lead.status === 'Won').length;
  const sources = Array.from(new Set(leads.map((lead) => lead.leadSource || 'Unknown'))).map((source) => ({ source, count: leads.filter((lead) => (lead.leadSource || 'Unknown') === source).length })).sort((a, b) => b.count - a.count);
  return <div className="space-y-5"><div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">{[['Enquiries', total], ['Won', won], ['Conversion rate', total ? `${Math.round(won / total * 100)}%` : '0%'], ['Open pipeline', formatCurrency(leads.filter((lead) => !['Won', 'Lost'].includes(lead.status)).reduce((sum, lead) => sum + lead.quoteAmount, 0))]].map(([label, value]) => <div key={String(label)} className="rounded-xl border border-sand-beige bg-white p-5"><p className="text-sm text-dark-walnut/70">{label}</p><strong className="mt-2 block text-2xl font-medium">{value}</strong></div>)}</div><div className="rounded-xl border border-sand-beige bg-white p-5"><h3 className="font-medium">Enquiry sources</h3><div className="mt-4 space-y-3">{sources.map(({ source, count }) => <div key={source}><div className="mb-1 flex justify-between text-sm"><span>{source}</span><span>{count}</span></div><div className="h-2 overflow-hidden rounded-full bg-warm-ivory"><div className="h-full bg-coffee-brown" style={{ width: `${total ? count / total * 100 : 0}%` }}/></div></div>)}</div></div></div>;
}
