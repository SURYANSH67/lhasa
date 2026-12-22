'use client';
import { PageHeading } from '@/components/studio/WorkspaceControls';

import { useStudioRecords } from '@/components/studio/useStudioRecords';
import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Clock, Search } from 'lucide-react';
import { StudioLayout } from '@/components/studio/StudioLayout';
import { PIPELINE_STAGES, PipelineStage, StudioLead } from '@/lib/studioMockData';
import { getNextFollowUpAt, addLeadActivity, loadStudioTeam, TEAM_MEMBERS } from '@/lib/studioLeads';
import { formatCurrency } from '@/lib/utils';

export default function StudioPipelinePage() {
  const { leads, setLeads, commit, banner } = useStudioRecords();
  const [query, setQuery] = useState('');
  const [assigned, setAssigned] = useState('All');
  const [city, setCity] = useState('All');
  const [stageFilter, setStageFilter] = useState('All');
  const [team, setTeam] = useState<string[]>(TEAM_MEMBERS);

  useEffect(() => { void loadStudioTeam().then(setTeam).catch(()=>setTeam([])); }, []);
  const filtered = useMemo(() => leads.filter((lead) => `${lead.name} ${lead.phone} ${lead.id}`.toLowerCase().includes(query.toLowerCase()) && (assigned === 'All' || lead.assigned === assigned) && (city === 'All' || lead.city === city) && (stageFilter === 'All' || lead.status === stageFilter)), [leads, query, assigned, city, stageFilter]);

  function changeStage(lead: StudioLead, next: PipelineStage) {
    if (lead.status === next) return;
    const updated = leads.map((item) => item.id === lead.id ? addLeadActivity({ ...item, status: next }, `Pipeline status changed from ${lead.status} to ${next}`) : item);
    void commit(updated);
  }
  function changeAssignee(lead: StudioLead, next: string) {
    const updated = leads.map((item) => item.id === lead.id ? addLeadActivity({ ...item, assigned: next }, `Assigned to ${next}`) : item);
    void commit(updated);
  }
  const pipelineValue = filtered.filter((lead) => !['Won', 'Lost'].includes(lead.status)).reduce((sum, lead) => sum + (lead.quoteAmount || 0), 0);

  return <StudioLayout>{banner}<div className="mx-auto w-full max-w-7xl space-y-5">
    <PageHeading title="Sales pipeline" description="Update the stage or owner of each enquiry.">
      <span>Open quotes <strong className="ml-2 text-xl">{formatCurrency(pipelineValue)}</strong></span>
    </PageHeading>
    <div className="grid gap-2 rounded-xl border border-sand-beige bg-white p-3 sm:grid-cols-2 lg:grid-cols-4"><label className="flex items-center gap-2 rounded-lg border border-sand-beige px-3"><Search className="h-4 w-4 text-dark-walnut/45"/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search customer, phone, lead ID" className="min-w-0 py-2 text-sm outline-none"/></label><select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="editorial-input rounded-lg px-3 py-2 text-sm"><option>All</option>{PIPELINE_STAGES.map((stage) => <option key={stage}>{stage}</option>)}</select><select value={city} onChange={(e) => setCity(e.target.value)} className="editorial-input rounded-lg px-3 py-2 text-sm"><option>All</option>{Array.from(new Set(leads.map((lead) => lead.city))).map((name) => <option key={name}>{name}</option>)}</select><select value={assigned} onChange={(e) => setAssigned(e.target.value)} className="editorial-input rounded-lg px-3 py-2 text-sm"><option>All</option>{Array.from(new Set([...team, ...leads.map((lead) => lead.assigned)])).map((name) => <option key={name}>{name}</option>)}</select></div>
    <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 xl:grid-cols-3 pb-4">{PIPELINE_STAGES.filter((stage) => stageFilter === 'All' || stage === stageFilter).map((stage) => {
      const stageLeads = filtered.filter((lead) => lead.status === stage);
      return <section key={stage} className="min-w-0 rounded-xl border border-sand-beige bg-[#f1eef1] p-3"><header className="mb-3 border-b border-sand-beige pb-3"><h3 className="text-sm font-medium">{stage}</h3><p className="mt-1 text-sm text-dark-walnut/70">{stageLeads.length} leads · {formatCurrency(stageLeads.reduce((sum, lead) => sum + (lead.quoteAmount || 0), 0))}</p></header><div className="space-y-3">{stageLeads.map((lead) => {
        const due = getNextFollowUpAt(lead);
        return <article key={lead.id} className="rounded-lg border border-sand-beige/70 bg-white p-3.5 break-words"><div className="flex items-center justify-between gap-2"><Link href={`/studio/leads?lead=${encodeURIComponent(lead.id)}`} className="truncate text-base font-semibold text-coffee-brown hover:underline">{lead.name}</Link><span className="text-sm text-dark-walnut/70">{lead.city}</span></div><p className="mt-2 text-sm">{lead.phone}</p><p className="mt-0.5 truncate text-sm text-dark-walnut/65">{lead.property}</p><p className="mt-2 font-mono text-sm">{formatCurrency(lead.quoteAmount)}</p><div className="mt-2 flex items-center gap-1 text-sm text-dark-walnut/70"><Clock className="h-3 w-3"/>{due ? new Date(due).toLocaleDateString() : 'No follow-up set'}</div><label className="mt-3 block text-sm text-dark-walnut/70">Assigned<select value={lead.assigned} onChange={(e) => changeAssignee(lead, e.target.value)} className="editorial-input mt-1 w-full rounded-md px-2 py-1.5 text-sm">{Array.from(new Set([...team, lead.assigned])).map((member) => <option key={member}>{member}</option>)}</select></label><label className="mt-2 block text-sm text-dark-walnut/70">Change stage<select value={lead.status} onChange={(e) => changeStage(lead, e.target.value as PipelineStage)} className="editorial-input mt-1 w-full rounded-md px-2 py-1.5 text-sm">{PIPELINE_STAGES.map((item) => <option key={item}>{item}</option>)}</select></label>{lead.history?.[0] && <p className="mt-2 line-clamp-2 border-t border-sand-beige/60 pt-2 text-sm text-dark-walnut/70">Latest: {lead.history[0].action}</p>}</article>;
      })}{!stageLeads.length && <div className="rounded-lg border border-dashed border-sand-beige p-4 text-center text-sm text-dark-walnut/70">No enquiries at this stage</div>}</div></section>;
    })}</div>
  </div></StudioLayout>;
}
