'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Clock, Search } from 'lucide-react';
import { StudioLayout } from '@/components/studio/StudioLayout';
import { PIPELINE_STAGES, PipelineStage, StudioLead } from '@/lib/studioMockData';
import { addLeadActivity, loadStudioLeads, loadStudioTeam, saveStudioLeads, TEAM_MEMBERS } from '@/lib/studioLeads';
import { formatCurrency } from '@/lib/utils';

export default function StudioPipelinePage() {
  const [leads, setLeads] = useState<StudioLead[]>([]);
  const [query, setQuery] = useState('');
  const [assigned, setAssigned] = useState('All');
  const [city, setCity] = useState('All');
  const [stageFilter, setStageFilter] = useState('All');
  const [team, setTeam] = useState<string[]>(TEAM_MEMBERS);

  useEffect(() => { setLeads(loadStudioLeads()); setTeam(loadStudioTeam()); }, []);
  const filtered = useMemo(() => leads.filter((lead) => `${lead.name} ${lead.phone} ${lead.id}`.toLowerCase().includes(query.toLowerCase()) && (assigned === 'All' || lead.assigned === assigned) && (city === 'All' || lead.city === city) && (stageFilter === 'All' || lead.status === stageFilter)), [leads, query, assigned, city, stageFilter]);

  function changeStage(lead: StudioLead, next: PipelineStage) {
    if (lead.status === next) return;
    const updated = leads.map((item) => item.id === lead.id ? addLeadActivity({ ...item, status: next }, `Pipeline status changed from ${lead.status} to ${next}`) : item);
    setLeads(updated); saveStudioLeads(updated);
  }
  function changeAssignee(lead: StudioLead, next: string) {
    const updated = leads.map((item) => item.id === lead.id ? addLeadActivity({ ...item, assigned: next }, `Assigned to ${next}`) : item);
    setLeads(updated); saveStudioLeads(updated);
  }
  const pipelineValue = filtered.filter((lead) => !['Won', 'Lost'].includes(lead.status)).reduce((sum, lead) => sum + (lead.quoteAmount || 0), 0);

  return <StudioLayout><div className="mx-auto w-full max-w-[1500px] space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-2xl font-medium text-dark-walnut sm:text-3xl">Lead pipeline</h2><p className="mt-1 text-sm text-dark-walnut/65">Move leads through each stage. Every status or assignment change is added to the activity history.</p></div><div className="rounded-full border border-sand-beige bg-white px-4 py-2 text-xs">Open pipeline: <strong className="text-coffee-brown">{formatCurrency(pipelineValue)}</strong></div></header>
    <div className="grid gap-2 rounded-xl border border-sand-beige bg-white p-3 sm:grid-cols-2 lg:grid-cols-4"><label className="flex items-center gap-2 rounded-lg border border-sand-beige px-3"><Search className="h-4 w-4 text-dark-walnut/45"/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search customer, phone, lead ID" className="min-w-0 py-2 text-xs outline-none"/></label><select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="editorial-input rounded-lg px-3 py-2 text-xs"><option>All</option>{PIPELINE_STAGES.map((stage) => <option key={stage}>{stage}</option>)}</select><select value={city} onChange={(e) => setCity(e.target.value)} className="editorial-input rounded-lg px-3 py-2 text-xs"><option>All</option>{Array.from(new Set(leads.map((lead) => lead.city))).map((name) => <option key={name}>{name}</option>)}</select><select value={assigned} onChange={(e) => setAssigned(e.target.value)} className="editorial-input rounded-lg px-3 py-2 text-xs"><option>All</option>{Array.from(new Set([...team, ...leads.map((lead) => lead.assigned)])).map((name) => <option key={name}>{name}</option>)}</select></div>
    <div className="grid auto-cols-[270px] grid-flow-col items-start gap-3 overflow-x-auto pb-4">{PIPELINE_STAGES.filter((stage) => stageFilter === 'All' || stage === stageFilter).map((stage) => {
      const stageLeads = filtered.filter((lead) => lead.status === stage);
      return <section key={stage} className="min-h-64 rounded-xl border border-sand-beige/70 bg-[#f8f5ef] p-3"><header className="mb-3 border-b border-sand-beige pb-3"><h3 className="text-sm font-medium">{stage}</h3><p className="mt-1 text-[10px] text-dark-walnut/60">{stageLeads.length} leads · {formatCurrency(stageLeads.reduce((sum, lead) => sum + (lead.quoteAmount || 0), 0))}</p></header><div className="space-y-3">{stageLeads.map((lead) => {
        const due = lead.followUpAt || lead.followUp24hDue || lead.followUp48hDue;
        return <article key={lead.id} className="rounded-lg border border-sand-beige/70 bg-white p-3.5 shadow-sm"><div className="flex items-center justify-between gap-2"><Link href={`/studio/leads?lead=${encodeURIComponent(lead.id)}`} className="truncate font-mono text-[10px] text-coffee-brown hover:underline">{lead.id}</Link><span className="text-[10px] text-dark-walnut/50">{lead.city}</span></div><h4 className="mt-2 text-sm font-medium">{lead.name}</h4><p className="mt-0.5 truncate text-[11px] text-dark-walnut/65">{lead.property}</p><p className="mt-2 font-mono text-xs">{formatCurrency(lead.quoteAmount)}</p><div className="mt-2 flex items-center gap-1 text-[10px] text-dark-walnut/60"><Clock className="h-3 w-3"/>{due ? new Date(due).toLocaleDateString() : 'No follow-up set'}</div><label className="mt-3 block text-[10px] text-dark-walnut/55">Assigned<select value={lead.assigned} onChange={(e) => changeAssignee(lead, e.target.value)} className="editorial-input mt-1 w-full rounded-md px-2 py-1.5 text-[11px]">{Array.from(new Set([...team, lead.assigned])).map((member) => <option key={member}>{member}</option>)}</select></label><label className="mt-2 block text-[10px] text-dark-walnut/55">Change stage<select value={lead.status} onChange={(e) => changeStage(lead, e.target.value as PipelineStage)} className="editorial-input mt-1 w-full rounded-md px-2 py-1.5 text-[11px]">{PIPELINE_STAGES.map((item) => <option key={item}>{item}</option>)}</select></label>{lead.history?.[0] && <p className="mt-2 line-clamp-2 border-t border-sand-beige/60 pt-2 text-[10px] text-dark-walnut/50">Latest: {lead.history[0].action}</p>}</article>;
      })}{!stageLeads.length && <div className="rounded-lg border border-dashed border-sand-beige p-4 text-center text-[11px] text-dark-walnut/40">No leads here</div>}</div></section>;
    })}</div>
  </div></StudioLayout>;
}
