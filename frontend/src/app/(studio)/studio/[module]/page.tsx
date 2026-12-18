'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Plus, Search } from 'lucide-react';
import { StudioLayout } from '@/components/studio/StudioLayout';
import { StudioLead } from '@/lib/studioMockData';
import { addLeadActivity, getNextFollowUpAt, loadStudioLeads, saveStudioLeads, STUDIO_TEAM_KEY, TEAM_MEMBERS } from '@/lib/studioLeads';
import { formatCurrency } from '@/lib/utils';

const titles: Record<string, string> = { quotes: 'Quotes', 'follow-ups': 'Follow-ups', projects: 'Projects', customers: 'Customers', analytics: 'Analytics', team: 'Team', settings: 'Settings' };

export default function StudioModulePage() {
  const params = useParams<{ module: string }>();
  const moduleName = params.module;
  const [leads, setLeads] = useState<StudioLead[]>([]);
  const [team, setTeam] = useState<string[]>(TEAM_MEMBERS);
  const [query, setQuery] = useState('');
  const [newMember, setNewMember] = useState('');

  useEffect(() => {
    setLeads(loadStudioLeads());
    try { const saved = JSON.parse(localStorage.getItem(STUDIO_TEAM_KEY) || 'null'); if (Array.isArray(saved)) setTeam(saved); } catch { /* use studio defaults */ }
  }, []);

  function commit(updated: StudioLead[]) { setLeads(updated); try { saveStudioLeads(updated); } catch { /* Keep the current screen usable if local storage is full. */ } }
  function updateLead(lead: StudioLead, action: (item: StudioLead) => StudioLead) { commit(leads.map((item) => item.id === lead.id ? action(item) : item)); }
  const matches = (lead: StudioLead) => `${lead.name} ${lead.phone} ${lead.id} ${lead.city}`.toLowerCase().includes(query.toLowerCase());
  const title = titles[moduleName] || 'Studio';
  const customers = Array.from(new Map(leads.filter(matches).map((lead): [string, StudioLead] => [lead.phone, lead])).values());
  const followUps = leads.filter((lead) => getNextFollowUpAt(lead) && lead.status !== 'Won' && lead.status !== 'Lost').filter(matches);
  const quotes = leads.filter((lead) => (lead.quotationVersions?.length || lead.quoteAmount > 0) && matches(lead));

  function saveTeam(updated: string[]) { setTeam(updated); localStorage.setItem(STUDIO_TEAM_KEY, JSON.stringify(updated)); }

  return <StudioLayout><div className="mx-auto max-w-7xl space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-2xl font-medium text-dark-walnut sm:text-3xl">{title}</h2><p className="mt-1 text-sm text-dark-walnut/65">{moduleName === 'quotes' ? 'Quotation status and version history by lead.' : moduleName === 'follow-ups' ? 'Follow-up tasks scheduled for your leads.' : moduleName === 'projects' ? 'Won projects moving into delivery.' : moduleName === 'customers' ? 'Customer records consolidated by phone number.' : moduleName === 'analytics' ? 'Lead, source, conversion, and follow-up activity.' : moduleName === 'team' ? 'Workload and lead ownership by team member.' : 'Manage the local studio workspace settings.'}</p></div>{['quotes', 'follow-ups', 'customers'].includes(moduleName) && <label className="flex items-center gap-2 rounded-lg border border-sand-beige bg-white px-3 py-2"><Search className="h-4 w-4 text-dark-walnut/45"/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, phone, lead ID" className="w-56 max-w-full text-xs outline-none"/></label>}</header>

    {moduleName === 'quotes' && <div className="overflow-hidden rounded-xl border border-sand-beige bg-white"><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="bg-warm-ivory uppercase text-dark-walnut/60"><tr>{['Lead', 'Customer', 'Amount', 'Version', 'Status', 'Updated'].map((label) => <th key={label} className="px-4 py-3">{label}</th>)}</tr></thead><tbody className="divide-y divide-sand-beige/50">{quotes.map((lead) => <tr key={lead.id}><td className="px-4 py-3 font-mono text-coffee-brown">{lead.id}</td><td className="px-4 py-3"><Link href={`/studio/leads?lead=${encodeURIComponent(lead.id)}`} className="font-medium hover:underline">{lead.name}</Link></td><td className="px-4 py-3">{formatCurrency(lead.quoteAmount)}</td><td className="px-4 py-3">{lead.quoteVersion}</td><td className="px-4 py-3">{lead.status}</td><td className="px-4 py-3">{lead.created}</td></tr>)}</tbody></table></div></div>}

    {moduleName === 'follow-ups' && <div className="grid gap-3">{followUps.map((lead) => <article key={lead.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sand-beige bg-white p-4"><div><Link href={`/studio/leads?lead=${encodeURIComponent(lead.id)}`} className="font-medium hover:underline">{lead.name}</Link><p className="mt-1 text-xs text-dark-walnut/60">{lead.id} · {lead.city} · Assigned: {lead.assigned}</p><p className="mt-1 text-xs">Due {new Date(getNextFollowUpAt(lead) || '').toLocaleString()}</p></div><div className="flex gap-2"><a href={`tel:${lead.phone}`} className="rounded-full border border-sand-beige px-3 py-2 text-xs">Call</a><button onClick={() => updateLead(lead, (item) => addLeadActivity({ ...item, ...(!item.followUp24hDone ? { followUp24hDone: true } : { followUp48hDone: true }) }, !item.followUp24hDone ? '24-hour follow-up completed' : '48-hour follow-up completed'))} className="rounded-full bg-coffee-brown px-3 py-2 text-xs text-white">Mark complete</button></div></article>)}{!followUps.length && <p className="rounded-xl border border-sand-beige bg-white p-6 text-sm">No open follow-ups for this search.</p>}</div>}

    {moduleName === 'projects' && <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{leads.filter((lead) => lead.status === 'Won' && matches(lead)).map((lead) => <article key={lead.id} className="rounded-xl border border-sand-beige bg-white p-5"><p className="font-mono text-[10px] text-coffee-brown">{lead.id}</p><h3 className="mt-2 text-lg font-medium">{lead.name}</h3><p className="text-xs text-dark-walnut/60">{lead.property} · {lead.city}</p><p className="mt-4 font-mono text-sm">{formatCurrency(lead.quoteAmount)}</p><p className="mt-2 text-xs">Assigned: {lead.assigned}</p></article>)}</div>}

    {moduleName === 'customers' && <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{customers.map((lead) => <article key={lead.phone} className="rounded-xl border border-sand-beige bg-white p-5"><h3 className="text-lg font-medium">{lead.name}</h3><p className="text-xs text-dark-walnut/60">{lead.phone}{lead.phoneVerified ? ' · verified' : ''}</p><p className="mt-2 text-xs">{lead.city} {lead.pincode && `· ${lead.pincode}`}</p><p className="mt-2 text-xs">{leads.filter((item) => item.phone === lead.phone).length} linked lead(s)</p><Link href={`/studio/leads?lead=${encodeURIComponent(lead.id)}`} className="mt-4 inline-block text-xs text-coffee-brown underline">Open latest lead</Link></article>)}</div>}

    {moduleName === 'analytics' && <Analytics leads={leads}/>}

    {moduleName === 'team' && <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{team.map((member) => { const owned = leads.filter((lead) => lead.assigned === member); return <article key={member} className="rounded-xl border border-sand-beige bg-white p-5"><h3 className="font-medium">{member}</h3><p className="mt-1 text-xs text-dark-walnut/60">{owned.length} active records · {formatCurrency(owned.reduce((sum, lead) => sum + lead.quoteAmount, 0))} pipeline</p><div className="mt-4 space-y-2">{owned.slice(0, 4).map((lead) => <p key={lead.id} className="truncate text-xs">{lead.name} · {lead.status}</p>)}</div></article>; })}</div>}

    {moduleName === 'settings' && <div className="max-w-2xl rounded-xl border border-sand-beige bg-white p-5"><h3 className="font-medium">Studio team directory</h3><p className="mt-1 text-xs text-dark-walnut/60">Team names power the lead assignment selector across this browser workspace.</p><form onSubmit={(e) => { e.preventDefault(); if (newMember.trim() && !team.includes(newMember.trim())) saveTeam([...team, newMember.trim()]); setNewMember(''); }} className="mt-4 flex gap-2"><input value={newMember} onChange={(e) => setNewMember(e.target.value)} placeholder="Add a team member" className="editorial-input min-w-0 flex-1 rounded-lg px-3 py-2 text-sm"/><button className="inline-flex items-center gap-1 rounded-lg bg-coffee-brown px-3 py-2 text-xs text-white"><Plus className="h-4 w-4"/>Add</button></form><ul className="mt-4 divide-y divide-sand-beige">{team.map((member) => <li key={member} className="flex items-center justify-between py-3 text-sm"><span>{member}</span><span className="text-xs text-dark-walnut/55">{leads.filter((lead) => lead.assigned === member).length} leads</span></li>)}</ul></div>}
  </div></StudioLayout>;
}

function Analytics({ leads }: { leads: StudioLead[] }) {
  const total = leads.length;
  const won = leads.filter((lead) => lead.status === 'Won').length;
  const sources = Array.from(new Set(leads.map((lead) => lead.leadSource || 'Unknown'))).map((source) => ({ source, count: leads.filter((lead) => (lead.leadSource || 'Unknown') === source).length })).sort((a, b) => b.count - a.count);
  return <div className="space-y-5"><div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">{[['Total leads', total], ['Won', won], ['Conversion rate', total ? `${Math.round(won / total * 100)}%` : '0%'], ['Open pipeline', formatCurrency(leads.filter((lead) => !['Won', 'Lost'].includes(lead.status)).reduce((sum, lead) => sum + lead.quoteAmount, 0))]].map(([label, value]) => <div key={String(label)} className="rounded-xl border border-sand-beige bg-white p-5"><p className="text-xs text-dark-walnut/55">{label}</p><strong className="mt-2 block text-2xl font-medium">{value}</strong></div>)}</div><div className="rounded-xl border border-sand-beige bg-white p-5"><h3 className="font-medium">Lead source summary</h3><div className="mt-4 space-y-3">{sources.map(({ source, count }) => <div key={source}><div className="mb-1 flex justify-between text-xs"><span>{source}</span><span>{count}</span></div><div className="h-2 overflow-hidden rounded-full bg-warm-ivory"><div className="h-full bg-coffee-brown" style={{ width: `${total ? count / total * 100 : 0}%` }}/></div></div>)}</div></div></div>;
}
