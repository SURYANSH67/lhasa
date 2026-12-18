'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Search,
  Phone,
  Clock3,
  MessageSquare,
  FileText,
  X,
  Download,
  CheckSquare,
  Square,
  RefreshCw,
  Pencil,
  Mail,
  Briefcase,
  Users,
} from 'lucide-react';
import { StudioLayout } from '@/components/studio/StudioLayout';
import { PIPELINE_STAGES, PipelineStage, StudioLead } from '@/lib/studioMockData';
import { addLeadActivity, loadStudioLeads, loadStudioTeam, saveStudioLeads, TEAM_MEMBERS, updateLeadRecord } from '@/lib/studioLeads';
import { formatCurrency } from '@/lib/utils';
import { VastuReport } from '@/lib/vastu';

export default function StudioLeadsPage() {
  const [leads, setLeads] = useState<StudioLead[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [cityFilter, setCityFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [budgetFilter, setBudgetFilter] = useState('All');
  const [propertyFilter, setPropertyFilter] = useState('All');
  const [serviceFilter, setServiceFilter] = useState('All');
  const [assignedFilter, setAssignedFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [selectedLead, setSelectedLead] = useState<StudioLead | null>(null);
  const [newNote, setNewNote] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'requirements' | 'floorPlan' | 'quote' | 'design' | 'vastu' | 'consultations' | 'notes'>('overview');
  const [vastuReports, setVastuReports] = useState<VastuReport[]>([]);
  const [consultations, setConsultations] = useState<Array<Record<string, string>>>([]);
  const [editing, setEditing] = useState(false);
  const [editDraft, setEditDraft] = useState<Partial<StudioLead>>({});
  const [designDraft, setDesignDraft] = useState<NonNullable<StudioLead['designSelections']>>({});
  const [consultDate, setConsultDate] = useState('');
  const [consultSlot, setConsultSlot] = useState('10:00 AM');
  const [followUpDraft, setFollowUpDraft] = useState('');
  const [studioTeam, setStudioTeam] = useState<string[]>(TEAM_MEMBERS);
  const [revisedAmountInput, setRevisedAmountInput] = useState('');

  useEffect(() => {
    setLeads(loadStudioLeads());
    setStudioTeam(loadStudioTeam());
    try { setConsultations(JSON.parse(localStorage.getItem('lhasa_consultations') || '[]')); } catch { setConsultations([]); }
    fetch('/api/vastu-reports', { cache: 'no-store' }).then(async (response) => {
      if (!response.ok) return;
      const data = await response.json() as { reports: VastuReport[] };
      setVastuReports(data.reports);
      const linkedLeads: StudioLead[] = data.reports.map((report) => ({ id: report.leadId, name: report.clientName, phone: report.phone, email: '', city: report.city || 'Not provided', pincode: '', budget: 'Not specified', property: 'Home — Vastu review', rooms: Object.entries(report.rooms).filter(([, direction]) => direction).map(([room]) => room).join(', ') || 'Floor plan review', services: report.consultation?(report.consultation.test?'Vastu test consultation':'Paid Vastu consultation · ₹99'):'Vastu-Based Interior Design', status: 'New' as const, assigned: 'Vastu Review Desk', created: report.createdAt.slice(0, 10), quoteAmount: 0, quoteVersion: 'v1.0', approvalStatus: 'Indicative Estimate' as const, floorPlan: report.planName, finishTier: 'Not selected', history: [{ time: report.createdAt, action: report.consultation?'WhatsApp consultation · '+report.consultation.paymentId:'Vastu plan submitted via website' }] }));
      setLeads((current) => { const currentIds = new Set(current.map((lead) => lead.id)); return [...current, ...linkedLeads.filter((lead) => !currentIds.has(lead.id))]; });
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    const leadId = new URLSearchParams(window.location.search).get('lead');
    if (!leadId) return;
    const lead = leads.find((item) => item.id === leadId);
    if (lead && selectedLead?.id !== lead.id) { setSelectedLead(lead); setDesignDraft(lead.designSelections || {}); }
  }, [leads, selectedLead?.id]);

  const persistLeads = (updated: StudioLead[], updatedSelected?: StudioLead) => {
    setLeads(updated);
    if (updatedSelected) setSelectedLead(updatedSelected);
    try { saveStudioLeads(updated); } catch (e) { console.error(e); }
  };

  const recordActivity = (leadId: string, action: string) => {
    const updated = updateLeadRecord(leads, leadId, (lead) => addLeadActivity(lead, action));
    persistLeads(updated, updated.find((lead) => lead.id === leadId));
  };

  const saveLeadEdits = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedLead) return;
    const phoneChanged = !!editDraft.phone && editDraft.phone !== selectedLead.phone;
    const next = addLeadActivity({ ...selectedLead, ...editDraft, ...(phoneChanged ? { phoneVerified: false, verifiedAt: undefined } : {}) }, 'Lead details updated');
    persistLeads(updateLeadRecord(leads, selectedLead.id, () => next), next);
    setEditing(false); setEditDraft({});
  };

  const scheduleFollowUp = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedLead || !followUpDraft) return;
    const updated = updateLeadRecord(leads, selectedLead.id, (lead) => addLeadActivity({ ...lead, followUpAt: new Date(followUpDraft).toISOString(), followUp24hDone: false, followUp48hDone: false }, `Follow-up scheduled for ${new Date(followUpDraft).toLocaleString()}`));
    persistLeads(updated, updated.find((lead) => lead.id === selectedLead.id)); setFollowUpDraft('');
  };

  const handleStatusChange = (leadId: string, newStatus: PipelineStage) => {
    let targetUpdated: StudioLead | undefined;
    const updated = leads.map((l) => {
      if (l.id === leadId) {
        targetUpdated = addLeadActivity({ ...l, status: newStatus }, `Status changed from ${l.status} to ${newStatus}`);
        return targetUpdated;
      }
      return l;
    });
    persistLeads(updated, selectedLead?.id === leadId ? targetUpdated : undefined);
  };

  const toggleFollowUp = (leadId: string, windowType: '24h' | '48h') => {
    let targetUpdated: StudioLead | undefined;
    const updated = leads.map((l) => {
      if (l.id === leadId) {
        const next24 = windowType === '24h' ? !l.followUp24hDone : l.followUp24hDone;
        const next48 = windowType === '48h' ? !l.followUp48hDone : l.followUp48hDone;
        targetUpdated = addLeadActivity({
          ...l,
          followUp24hDone: next24,
          followUp48hDone: next48,
        }, `Follow-up ${windowType} ${(windowType === '24h' ? next24 : next48) ? 'completed' : 'reopened'}`);
        return targetUpdated;
      }
      return l;
    });
    persistLeads(updated, selectedLead?.id === leadId ? targetUpdated : undefined);
  };

  const bumpQuoteRevision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    const parsedAmt = Number(revisedAmountInput) || selectedLead.quoteAmount;
    const currentNum = parseFloat((selectedLead.quoteVersion || 'v1.0').replace(/[^0-9.]/g, '')) || 1.0;
    const nextVersion = `v${(currentNum + 0.1).toFixed(1)}`;
    let targetUpdated: StudioLead | undefined;

    const updated = leads.map((l) => {
      if (l.id === selectedLead.id) {
        const version = { version: nextVersion, amount: parsedAmt, status: l.approvalStatus, createdAt: new Date().toISOString(), notes: 'Revised from lead record' };
        targetUpdated = addLeadActivity({ ...l, quoteAmount: parsedAmt, quoteVersion: nextVersion, quotationVersions: [...(l.quotationVersions || []), version] }, `Quotation modified: ${nextVersion} (${formatCurrency(parsedAmt)})`);
        return targetUpdated;
      }
      return l;
    });
    setRevisedAmountInput('');
    persistLeads(updated, targetUpdated);
  };

  const toggleQuoteApproval = (leadId: string) => {
    let targetUpdated: StudioLead | undefined;
    const updated = leads.map((l) => {
      if (l.id === leadId) {
        const nextApproval: StudioLead['approvalStatus'] =
          l.approvalStatus === 'Approved Final Quotation'
            ? 'Indicative Estimate'
            : 'Approved Final Quotation';
        targetUpdated = addLeadActivity({ ...l, approvalStatus: nextApproval }, nextApproval === 'Approved Final Quotation' ? 'Quotation approved' : 'Quotation approval reverted to indicative');
        return targetUpdated;
      }
      return l;
    });
    persistLeads(updated, selectedLead?.id === leadId ? targetUpdated : undefined);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote || !selectedLead) return;

    let targetUpdated: StudioLead | undefined;
    const updated = leads.map((l) => {
      if (l.id === selectedLead.id) {
        targetUpdated = addLeadActivity({ ...l, notes: l.notes ? `${l.notes}\n• ${newNote}` : `• ${newNote}` }, `Note added: "${newNote}"`);
        return targetUpdated;
      }
      return l;
    });
    setNewNote('');
    persistLeads(updated, targetUpdated);
  };

  const saveDesignSelections = (event: React.FormEvent) => {
    event.preventDefault();
    const updated = updateLeadRecord(leads, selectedLead!.id, (lead) => addLeadActivity({ ...lead, designSelections: designDraft }, 'Design selections updated'));
    persistLeads(updated, updated.find((lead) => lead.id === selectedLead!.id));
  };

  const bookConsultation = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedLead || !consultDate) return;
    const booking = { id: `CONS-${Date.now()}`, clientName: selectedLead.name, phone: selectedLead.phone, email: selectedLead.email, date: consultDate, slot: consultSlot, typeLabel: 'Design consultation', status: 'Confirmed', created: new Date().toISOString(), linkedLeadId: selectedLead.id };
    const updatedConsultations = [booking, ...consultations]; setConsultations(updatedConsultations); localStorage.setItem('lhasa_consultations', JSON.stringify(updatedConsultations));
    const updatedLeads = updateLeadRecord(leads, selectedLead.id, (lead) => addLeadActivity({ ...lead, status: ['Won', 'Lost'].includes(lead.status) ? lead.status : 'Consultation Scheduled', consultationIds: [...(lead.consultationIds || []), booking.id] }, `Consultation booked for ${new Date(consultDate).toLocaleDateString()} at ${consultSlot}`));
    persistLeads(updatedLeads, updatedLeads.find((lead) => lead.id === selectedLead.id));
    setConsultDate('');
  };

  const updateConsultation = (id: string, update: (consultation: Record<string, string>) => Record<string, string>, action: string) => {
    const updated = consultations.map((consultation) => consultation.id === id ? update(consultation) : consultation);
    setConsultations(updated); localStorage.setItem('lhasa_consultations', JSON.stringify(updated));
    if (selectedLead) recordActivity(selectedLead.id, action);
  };

  const filtered = leads.filter((l) => {
    const matchesSearch =
      l.name.toLowerCase().includes(search.toLowerCase()) ||
      l.phone.includes(search) ||
      l.id.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'All' || l.status === statusFilter;
    const matchesCity = !cityFilter || `${l.city} ${l.pincode}`.toLowerCase().includes(cityFilter.toLowerCase());
    const date = new Date(l.created).toISOString().slice(0, 10);
    const matchesDate = (!dateFrom || date >= dateFrom) && (!dateTo || date <= dateTo);
    const matchesBudget = budgetFilter === 'All' || l.budget === budgetFilter;
    const matchesProperty = propertyFilter === 'All' || (l.propertyType || l.property).toLowerCase().includes(propertyFilter.toLowerCase());
    const matchesService = serviceFilter === 'All' || l.services.toLowerCase().includes(serviceFilter.toLowerCase());
    const matchesAssigned = assignedFilter === 'All' || l.assigned === assignedFilter;
    const matchesSource = sourceFilter === 'All' || (l.leadSource || 'Website') === sourceFilter;
    return matchesSearch && matchesStatus && matchesCity && matchesDate && matchesBudget && matchesProperty && matchesService && matchesAssigned && matchesSource;
  });

  const followUpsDue = leads.filter((lead) => {
    const dueAt = lead.followUpAt || lead.followUp24hDue || lead.followUp48hDue;
    return !!dueAt && new Date(dueAt) <= new Date() && !lead.followUp24hDone && !['Won', 'Lost'].includes(lead.status);
  }).length;
  const quotesInProgress = leads.filter((lead) => ['Quote Generated', 'Quote Sent', 'Negotiation'].includes(lead.status)).length;
  const convertedProjects = leads.filter((lead) => lead.status === 'Won').length;

  const exportFilteredLeads = () => {
    const columns: Array<[string, (lead: StudioLead) => string | number]> = [
      ['Lead ID', (lead) => lead.id], ['Client', (lead) => lead.name], ['Phone', (lead) => lead.phone],
      ['City', (lead) => lead.city], ['Property', (lead) => lead.property], ['Budget', (lead) => lead.budget],
      ['Services', (lead) => lead.services], ['Status', (lead) => lead.status], ['Assigned', (lead) => lead.assigned],
      ['Source', (lead) => lead.leadSource || 'Website'], ['Created', (lead) => lead.created], ['Estimate', (lead) => lead.quoteAmount],
    ];
    const csvCell = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
    const csv = [columns.map(([label]) => csvCell(label)).join(','), ...filtered.map((lead) => columns.map(([, value]) => csvCell(value(lead))).join(','))].join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'lhasa-leads.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <StudioLayout>
      <div className="mx-auto w-full max-w-[1500px] space-y-5">
        <div className="relative overflow-hidden rounded-2xl border border-sand-beige/75 bg-gradient-to-br from-[#fffaf4] via-[#f8eee3] to-[#f3e7da] p-5 shadow-[0_14px_30px_-24px_rgba(56,37,27,.3)] sm:p-6">
          <div className="pointer-events-none absolute -right-8 -top-20 h-52 w-52 rounded-full bg-white/50 blur-3xl" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-natural-wood">Client relationship management</p>
            <h2 className="font-sans text-2xl font-medium tracking-[-0.03em] text-dark-walnut sm:text-3xl">
              Leads, follow-ups &amp; quotations
            </h2>
            <p className="mt-1 text-sm text-dark-walnut/65">
              Track enquiries, client conversations, follow-ups, and quotation progress in one place.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2"><Link href="/studio/vastu" className="rounded-full border border-coffee-brown/30 bg-white/75 px-3.5 py-2 text-xs text-coffee-brown transition hover:bg-white">Vastu reports ↗</Link><span className="rounded-full border border-sand-beige bg-white/75 px-3.5 py-2 text-xs text-coffee-brown">{filtered.length} of {leads.length} records</span></div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[
            { label: 'Total leads', value: leads.length, icon: Users },
            { label: 'Follow-ups due', value: followUpsDue, icon: Clock3 },
            { label: 'Quotes in progress', value: quotesInProgress, icon: FileText },
            { label: 'Converted projects', value: convertedProjects, icon: Briefcase },
          ].map(({ label, value, icon: Icon }) => <div key={label} className="dashboard-panel flex min-w-0 items-center gap-3 rounded-2xl border border-sand-beige/75 bg-[#fffaf4] p-3.5 shadow-[0_12px_24px_-18px_rgba(56,37,27,.3)] sm:gap-4 sm:p-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f3e8dc] text-coffee-brown"><Icon className="h-5 w-5" strokeWidth={1.8}/></span><div className="min-w-0"><strong className="block text-2xl leading-none text-dark-walnut sm:text-3xl">{value}</strong><span className="mt-1 block truncate text-[10px] font-medium uppercase tracking-[.1em] text-dark-walnut/55 sm:text-[11px]">{label}</span></div></div>)}
        </div>

        {/* Filters */}
        <div className="dashboard-panel rounded-2xl border border-sand-beige/75 bg-[#fffaf4] p-3.5 shadow-[0_12px_24px_-18px_rgba(56,37,27,.3)] sm:p-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="relative w-full xl:max-w-md">
            <Search className="w-4 h-4 text-dark-walnut/40 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search name, phone, or Lead ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-sand-beige bg-white/80 py-2.5 pl-9 pr-4 text-xs shadow-inner shadow-[#eee4d8]/40 outline-none transition focus:border-natural-wood focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="editorial-input rounded-lg px-3 py-2 text-xs"
            >
              <option value="All">All Stages</option>
              {PIPELINE_STAGES.map((st) => (
                <option key={st}>{st}</option>
              ))}
            </select>

            <input value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} placeholder="City or PIN" className="editorial-input rounded-lg px-3 py-2 text-xs"/>
            <Link href="/studio/vastu" className="inline-flex items-center gap-1.5 rounded-lg border border-sand-beige bg-white/75 px-3 py-2 text-xs text-coffee-brown xl:hidden"><FileText className="h-3.5 w-3.5"/>Vastu reports</Link>
            <button type="button" onClick={exportFilteredLeads} className="inline-flex items-center gap-1.5 rounded-lg border border-sand-beige bg-white/75 px-3 py-2 text-xs text-coffee-brown transition hover:bg-white"><Download className="h-3.5 w-3.5"/>Export</button>
            <Link href="/get-a-quote" className="inline-flex items-center gap-1.5 rounded-lg bg-coffee-brown px-3.5 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-dark-walnut"><span className="text-base leading-none">+</span> Add enquiry</Link>
          </div>
          </div>

          <div className="mt-3 grid w-full grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-7">
            <select value={budgetFilter} onChange={(e) => setBudgetFilter(e.target.value)} className="editorial-input rounded-lg px-2 py-2 text-[11px]"><option value="All">All budgets</option>{Array.from(new Set(leads.map((lead) => lead.budget))).filter(Boolean).map((budget) => <option key={budget}>{budget}</option>)}</select>
            <select value={propertyFilter} onChange={(e) => setPropertyFilter(e.target.value)} className="editorial-input rounded-lg px-2 py-2 text-[11px]"><option value="All">All property types</option>{Array.from(new Set(leads.map((lead) => lead.propertyType || lead.property.split('(')[0].trim()))).map((property) => <option key={property}>{property}</option>)}</select>
            <select value={serviceFilter} onChange={(e) => setServiceFilter(e.target.value)} className="editorial-input rounded-lg px-2 py-2 text-[11px]"><option value="All">All services</option>{Array.from(new Set(leads.flatMap((lead) => lead.services.split(',').map((service) => service.trim())))).filter(Boolean).map((service) => <option key={service}>{service}</option>)}</select>
            <select value={assignedFilter} onChange={(e) => setAssignedFilter(e.target.value)} className="editorial-input rounded-lg px-2 py-2 text-[11px]"><option value="All">All team members</option>{Array.from(new Set([...TEAM_MEMBERS, ...leads.map((lead) => lead.assigned)])).map((member) => <option key={member}>{member}</option>)}</select>
            <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="editorial-input rounded-lg px-2 py-2 text-[11px]"><option value="All">All lead sources</option>{Array.from(new Set(leads.map((lead) => lead.leadSource || 'Website'))).map((source) => <option key={source}>{source}</option>)}</select>
            <input type="date" aria-label="Created from" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="editorial-input rounded-lg px-2 py-2 text-[11px]"/>
            <input type="date" aria-label="Created to" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="editorial-input rounded-lg px-2 py-2 text-[11px]"/>
          </div>
        </div>

        {/* Table */}
        <div className="dashboard-panel overflow-hidden rounded-2xl border border-sand-beige/75 bg-[#fffaf4] shadow-[0_14px_28px_-19px_rgba(56,37,27,.3)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1260px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-sand-beige bg-warm-ivory/50 text-dark-walnut/75 uppercase font-mono">
                  <th className="px-3.5 py-3">Lead ID</th>
                  <th className="px-3.5 py-3">Client</th>
                  <th className="px-3.5 py-3">City &amp; Property</th>
                  <th className="px-3.5 py-3">Budget</th>
                  <th className="px-3.5 py-3">Services</th>
                  <th className="px-3.5 py-3">Assigned / Source</th>
                  <th className="px-3.5 py-3">Created</th>
                  <th className="px-3.5 py-3">Follow-Up SLA</th>
                  <th className="px-3.5 py-3 text-right">Estimate</th>
                  <th className="px-3.5 py-3 text-center">Stage</th>
                  <th className="px-3.5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-beige/60">
                {filtered.map((lead) => (
                  <tr
                    key={lead.id}
                    onClick={() => { setSelectedLead(lead); setDesignDraft(lead.designSelections || {}); setEditing(false); setEditDraft({}); }}
                    className="hover:bg-soft-cream cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono text-coffee-brown font-medium">
                      <div>{lead.id}</div>
                      <div className="text-[10px] text-dark-walnut/55">
                        {lead.quoteVersion || 'v1.0'} · {lead.approvalStatus || 'Indicative'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-dark-walnut">
                      <div>{lead.name}</div>
                      <div className="text-[11px] text-dark-walnut/55 font-normal">{lead.phone}</div>
                    </td>
                    <td className="py-3.5 px-4 text-dark-walnut/80">
                      <div>{lead.city} {lead.pincode && <span className="text-dark-walnut/50">({lead.pincode})</span>}</div>
                      <div className="text-[11px] text-dark-walnut/55 truncate max-w-[200px]">
                        {lead.property}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-dark-walnut/80">{lead.budget}</td>
                    <td className="max-w-48 truncate py-3.5 px-4 text-dark-walnut/75" title={lead.services}>{lead.services}</td>
                    <td className="py-3.5 px-4 text-dark-walnut/75"><div>{lead.assigned}</div><div className="text-[10px] text-dark-walnut/50">{lead.leadSource || 'Website'}</div></td>
                    <td className="py-3.5 px-4 text-dark-walnut/70">{new Date(lead.created).toLocaleDateString()}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex gap-1.5 text-[10px] font-mono">
                        <span
                          className={`px-2 py-0.5 rounded-full ${
                            lead.followUp24hDone
                              ? 'bg-muted-olive/15 text-muted-olive'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          24h {lead.followUp24hDone ? '✓' : 'Due'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full ${
                            lead.followUp48hDone
                              ? 'bg-muted-olive/15 text-muted-olive'
                              : 'bg-warm-ivory border border-sand-beige text-coffee-brown'
                          }`}
                        >
                          48h {lead.followUp48hDone ? '✓' : 'Due'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-dark-walnut">
                      {formatCurrency(lead.quoteAmount)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider bg-warm-ivory border border-sand-beige text-dark-walnut">
                        {lead.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLead(lead);
                        }}
                        className="px-3 py-1.5 bg-soft-cream border border-sand-beige rounded-full text-[11px] font-medium text-coffee-brown hover:border-coffee-brown"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Drawer */}
        {selectedLead && (
          <div className="fixed inset-0 z-50 bg-dark-walnut/40 backdrop-blur-[2px] flex items-center justify-end">
            <div
              className="bg-soft-cream w-full max-w-2xl h-full shadow-2xl flex flex-col overflow-y-auto border-l border-sand-beige"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-sand-beige bg-warm-ivory flex items-center justify-between">
                <div>
                  <span className="font-mono text-xs text-coffee-brown font-medium block mb-1">
                    {selectedLead.id} · {selectedLead.quoteVersion || 'v1.0'}
                  </span>
              <h3 className="font-sans text-xl font-medium tracking-tight text-dark-walnut sm:text-2xl">{selectedLead.name}</h3>
                  <div className="mt-2 flex flex-wrap gap-2 text-[10px]"><span className="rounded-full bg-white px-2 py-1">{selectedLead.status}</span><span className="rounded-full bg-white px-2 py-1">Assigned: {selectedLead.assigned}</span><span className="rounded-full bg-white px-2 py-1">{selectedLead.leadSource || 'Website'}</span></div>
                </div>
                <button type="button" onClick={() => { setEditing((value) => !value); setEditDraft(selectedLead); }} className="mr-2 inline-flex items-center gap-1 rounded-full border border-coffee-brown/35 px-3 py-2 text-xs text-coffee-brown"><Pencil className="h-3.5 w-3.5"/>{editing ? 'Cancel edit' : 'Edit'}</button>
                <button
                  type="button"
                  onClick={() => { setSelectedLead(null); setEditing(false); setEditDraft({}); }}
                  className="p-2 text-dark-walnut/65 hover:text-dark-walnut"
                  aria-label="Close drawer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 bg-white border-b border-sand-beige flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <a
                    href={`tel:${selectedLead.phone}`}
                    onClick={() => recordActivity(selectedLead.id, 'Call initiated from lead record')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-soft-cream border border-sand-beige rounded-full text-dark-walnut"
                  >
                    <Phone className="w-3.5 h-3.5 text-coffee-brown" /> Call
                  </a>
                  {selectedLead.email && <a href={`mailto:${selectedLead.email}?subject=${encodeURIComponent(`Lhasa Interiors · ${selectedLead.id}`)}`} onClick={() => recordActivity(selectedLead.id, 'Email draft opened (delivery not confirmed)')} className="inline-flex items-center gap-1.5 rounded-full border border-sand-beige bg-soft-cream px-3 py-1.5 text-dark-walnut"><Mail className="h-3.5 w-3.5 text-coffee-brown"/>Email</a>}
                  <a
                    href={`https://wa.me/${selectedLead.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hello ${selectedLead.name}, following up on your Lhasa Interiors enquiry ${selectedLead.id}.` )}`}
                    onClick={() => recordActivity(selectedLead.id, 'WhatsApp handoff opened (delivery not confirmed)')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-muted-olive text-soft-cream rounded-full font-medium"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
                  </a>
                </div>

                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1"><span className="font-mono text-dark-walnut/60 uppercase text-[10px]">Assigned:</span><select value={selectedLead.assigned} onChange={(e) => { const updated = updateLeadRecord(leads, selectedLead.id, (lead) => addLeadActivity({ ...lead, assigned: e.target.value }, `Assigned to ${e.target.value}`)); persistLeads(updated, updated.find((lead) => lead.id === selectedLead.id)); }} className="editorial-input rounded-lg px-2 py-1.5 text-xs">{Array.from(new Set([...studioTeam, selectedLead.assigned])).map((member) => <option key={member}>{member}</option>)}</select></label>
                  <span className="font-mono text-dark-walnut/60 uppercase text-[10px]">Stage:</span>
                  <select
                    value={selectedLead.status}
                    onChange={(e) => handleStatusChange(selectedLead.id, e.target.value as PipelineStage)}
                    className="px-3 py-1.5 editorial-input rounded-lg text-xs font-medium"
                  >
                    {PIPELINE_STAGES.map((st) => (
                      <option key={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>

              {editing && <form onSubmit={saveLeadEdits} className="grid grid-cols-2 gap-3 border-b border-sand-beige bg-white p-4 text-xs">
                {([['name', 'Customer'], ['phone', 'Phone'], ['email', 'Email'], ['city', 'City'], ['pincode', 'PIN'], ['budget', 'Budget'], ['propertyType', 'Property type'], ['bhk', 'BHK'], ['areaSqft', 'Area (sq.ft)'], ['possessionStatus', 'Possession'], ['projectType', 'Project type'], ['leadSource', 'Lead source'], ['timeline', 'Timeline']] as const).map(([key, label]) => <label key={key} className="block">{label}<input value={String(editDraft[key] ?? selectedLead[key] ?? '')} onChange={(e) => setEditDraft({ ...editDraft, [key]: key === 'areaSqft' ? Number(e.target.value) : e.target.value } as Partial<StudioLead>)} className="editorial-input mt-1 w-full rounded-lg px-2.5 py-2"/></label>)}
                <label className="col-span-2 block">Services<input value={String(editDraft.services ?? selectedLead.services)} onChange={(e) => setEditDraft({ ...editDraft, services: e.target.value })} className="editorial-input mt-1 w-full rounded-lg px-2.5 py-2"/></label>
                <div className="col-span-2 flex gap-2"><button className="rounded-full bg-coffee-brown px-4 py-2 text-white">Save changes</button><button type="button" onClick={() => { setEditing(false); setEditDraft({}); }} className="rounded-full border border-sand-beige px-4 py-2">Cancel</button></div>
              </form>}

              {/* Tabs */}
              <div className="flex overflow-x-auto border-b border-sand-beige bg-white px-3 pt-3 text-xs font-medium sm:px-6">
                {[
                  { id: 'overview', label: 'Overview & SLA' },
                  { id: 'requirements', label: 'Requirements' },
                  { id: 'floorPlan', label: 'Floor plan' },
                  { id: 'quote', label: 'Quotation' },
                  { id: 'design', label: 'Design' },
                  { id: 'vastu', label: 'Vastu' },
                  { id: 'consultations', label: 'Consultations' },
                  { id: 'notes', label: 'Activity' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id as typeof activeTab)}
                    className={`shrink-0 whitespace-nowrap px-3 pb-3 sm:px-4 border-b-2 transition-colors ${
                      activeTab === t.id
                        ? 'border-coffee-brown text-coffee-brown font-semibold'
                        : 'border-transparent text-dark-walnut/60 hover:text-dark-walnut'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="p-6 flex-1 space-y-6">
                {activeTab === 'overview' && (
                  <div className="space-y-4 text-xs">
                    <div className="grid grid-cols-2 gap-4 p-4 bg-white rounded-xl border border-sand-beige">
                      <div>
                        <span className="text-dark-walnut/55 uppercase block">Phone</span>
                        <strong className="text-dark-walnut">{selectedLead.phone} <span className="text-[10px] text-muted-olive">{selectedLead.phoneVerified ? '· Demo OTP checked' : '· Not verified'}</span></strong>
                      </div>
                      <div>
                        <span className="text-dark-walnut/55 uppercase block">Email</span>
                        <strong className="text-dark-walnut">{selectedLead.email}</strong>
                      </div>
                      <div>
                        <span className="text-dark-walnut/55 uppercase block">City &amp; PIN</span>
                        <strong className="text-dark-walnut">{selectedLead.city} ({selectedLead.pincode})</strong>
                      </div>
                      <div>
                        <span className="text-dark-walnut/55 uppercase block">Timeline</span>
                        <strong className="text-dark-walnut">{selectedLead.timeline || 'Within 1–2 Months'}</strong>
                      </div>
                    </div>

                    {/* Follow-Up Checklist */}
                    <div className="p-4 bg-white border border-sand-beige rounded-xl space-y-3">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-coffee-brown font-semibold block">
                        Follow-Up Cadence
                      </span>
                      <form onSubmit={scheduleFollowUp} className="flex flex-wrap items-center gap-2"><input type="datetime-local" required value={followUpDraft} onChange={(e) => setFollowUpDraft(e.target.value)} className="editorial-input rounded-lg px-2 py-2 text-xs"/><button className="rounded-full bg-coffee-brown px-3 py-2 text-[11px] text-white">Schedule follow-up</button><span className="text-[10px] text-dark-walnut/55">Current: {selectedLead.followUpAt ? new Date(selectedLead.followUpAt).toLocaleString() : 'Not scheduled'}</span></form>
                      <button
                        type="button"
                        onClick={() => toggleFollowUp(selectedLead.id, '24h')}
                        className="w-full flex items-center justify-between p-2.5 rounded-lg bg-soft-cream border border-sand-beige hover:border-coffee-brown"
                      >
                        <span>24-Hour Discovery Call &amp; Scope Verification</span>
                        {selectedLead.followUp24hDone ? (
                          <CheckSquare className="w-4 h-4 text-muted-olive" />
                        ) : (
                          <Square className="w-4 h-4 text-dark-walnut/40" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFollowUp(selectedLead.id, '48h')}
                        className="w-full flex items-center justify-between p-2.5 rounded-lg bg-soft-cream border border-sand-beige hover:border-coffee-brown"
                      >
                        <span>48-Hour Design Brief &amp; Site Visit Confirmation</span>
                        {selectedLead.followUp48hDone ? (
                          <CheckSquare className="w-4 h-4 text-muted-olive" />
                        ) : (
                          <Square className="w-4 h-4 text-dark-walnut/40" />
                        )}
                      </button>
                    </div>

                    <div className="p-4 bg-white border border-sand-beige rounded-xl flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <FileText className="w-5 h-5 text-coffee-brown" />
                        <span className="font-medium text-dark-walnut">{selectedLead.floorPlan}</span>
                      </div>
                      <span className="text-[11px] text-muted-olive font-medium">Floor Plan</span>
                    </div>
                  </div>
                )}

                {activeTab === 'requirements' && (
                  <div className="space-y-4 text-xs">
                    <div className="p-4 bg-white rounded-xl border border-sand-beige space-y-2">
                      <span className="text-dark-walnut/55 uppercase block">Property &amp; Area</span>
                      <strong className="text-sm text-dark-walnut block">{selectedLead.property}</strong>
                      <div className="grid grid-cols-2 gap-3 pt-3"><span><em className="not-italic text-dark-walnut/55">Property type</em><strong className="block">{selectedLead.propertyType || 'Not recorded'}</strong></span><span><em className="not-italic text-dark-walnut/55">BHK</em><strong className="block">{selectedLead.bhk || 'Not recorded'}</strong></span><span><em className="not-italic text-dark-walnut/55">Carpet area</em><strong className="block">{selectedLead.areaSqft ? `${selectedLead.areaSqft} sq.ft` : selectedLead.property.match(/[\d,]+ sq\.ft/i)?.[0] || 'Not recorded'}</strong></span><span><em className="not-italic text-dark-walnut/55">Possession</em><strong className="block">{selectedLead.possessionStatus || 'Not recorded'}</strong></span><span><em className="not-italic text-dark-walnut/55">Project type</em><strong className="block">{selectedLead.projectType || 'Not recorded'}</strong></span></div>
                      <span className="text-dark-walnut/55 uppercase block pt-2">Services Selected</span>
                      <p className="text-dark-walnut/85 m-0">{selectedLead.services}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4 p-4 bg-white rounded-xl border border-sand-beige">
                      <div>
                        <span className="text-dark-walnut/55 uppercase block">Budget Range</span>
                        <strong className="text-dark-walnut">{selectedLead.budget}</strong>
                      </div>
                      <div>
                        <span className="text-dark-walnut/55 uppercase block">Finish Tier</span>
                        <strong className="text-dark-walnut capitalize">{selectedLead.finishTier}</strong>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'vastu' && (
                  <div className="space-y-3 text-xs">
                    {vastuReports.filter((report) => report.leadId === selectedLead.id).length ? vastuReports.filter((report) => report.leadId === selectedLead.id).map((report) => (
                      <div key={report.id} className="rounded-xl border border-sand-beige bg-white p-4">
                        <div className="flex items-center justify-between gap-3"><strong>Preliminary rule-alignment indicator</strong><span className="rounded-full bg-warm-ivory px-2 py-1">{report.score === null ? '—' : `${report.score}%`}</span></div>
                        <p className="mt-2">{report.status} · {new Date(report.createdAt).toLocaleDateString()}</p>
                        <p className="mt-1 text-dark-walnut/65">{report.planName} · North is {report.north} · entrance faces {report.entrance}</p>
                        <a href="/studio/vastu" className="mt-3 inline-flex rounded-full bg-coffee-brown px-3 py-2 text-white">Open Vastu report review</a>
                      </div>
                    )) : <p className="rounded-xl border border-sand-beige bg-white p-4 text-dark-walnut/60">No Vastu report is linked to this lead yet.</p>}
                  </div>
                )}

                {activeTab === 'floorPlan' && <div className="space-y-4 text-sm"><div className="rounded-xl border border-sand-beige bg-white p-5"><span className="text-xs uppercase text-dark-walnut/55">Uploaded floor plan</span><p className="mt-2 flex items-center gap-2 font-medium"><FileText className="h-5 w-5 text-coffee-brown"/>{selectedLead.floorPlan || 'No floor plan provided'}</p><p className="mt-2 text-xs text-dark-walnut/60">{selectedLead.floorPlan?.includes('measurement') ? 'Client requested an on-site measurement visit.' : 'Floor plan reference from the customer enquiry.'}</p></div>{vastuReports.filter((report) => report.leadId === selectedLead.id).map((report) => <div key={report.id} className="rounded-xl border border-sand-beige bg-white p-4"><p className="text-xs">Vastu report includes an uploaded floor plan: {report.planName}</p><Link href="/studio/vastu" className="mt-2 inline-block text-xs text-coffee-brown underline">Open plan viewer</Link></div>)}</div>}

                {activeTab === 'design' && <form onSubmit={saveDesignSelections} className="space-y-4 text-sm"><p className="text-xs text-dark-walnut/60">Record design preferences and selections for this lead.</p>{([['mood', 'Design mood'], ['materials', 'Materials / finish selections'], ['notes', 'Design notes']] as const).map(([key, label]) => <label key={key} className="block">{label}{key === 'notes' ? <textarea rows={4} value={designDraft[key] || ''} onChange={(e) => setDesignDraft({ ...designDraft, [key]: e.target.value })} className="editorial-input mt-2 w-full rounded-lg p-3 text-sm"/> : <input value={designDraft[key] || ''} onChange={(e) => setDesignDraft({ ...designDraft, [key]: e.target.value })} className="editorial-input mt-2 w-full rounded-lg px-3 py-2.5 text-sm"/>}</label>)}<button className="rounded-full bg-coffee-brown px-4 py-2.5 text-xs text-white">Save design selections</button></form>}

                {activeTab === 'consultations' && <div className="space-y-4 text-xs"><form onSubmit={bookConsultation} className="flex flex-wrap items-end gap-2 rounded-xl border border-sand-beige bg-white p-4"><label>Schedule a session<input required type="date" min={new Date().toISOString().slice(0, 10)} value={consultDate} onChange={(e) => setConsultDate(e.target.value)} className="editorial-input mt-1 block rounded-lg px-2 py-2"/></label><label>Time<select value={consultSlot} onChange={(e) => setConsultSlot(e.target.value)} className="editorial-input mt-1 block rounded-lg px-2 py-2">{['10:00 AM', '12:00 PM', '2:00 PM', '4:00 PM', '6:00 PM'].map((slot) => <option key={slot}>{slot}</option>)}</select></label><button className="rounded-full bg-coffee-brown px-4 py-2.5 text-white">Book consultation</button></form>{consultations.filter((item) => item.phone === selectedLead.phone || item.linkedLeadId === selectedLead.id).map((consultation) => <div key={consultation.id} className="grid gap-2 rounded-xl border border-sand-beige bg-white p-4 sm:grid-cols-[1fr_auto_auto]"><div><strong>{consultation.typeLabel || 'Design consultation'}</strong><p>{consultation.date} · {consultation.slot} · {consultation.status}</p></div><input aria-label="Reschedule date" type="date" value={consultation.date} onChange={(e) => updateConsultation(consultation.id, (item) => ({ ...item, date: e.target.value }), `Consultation rescheduled to ${e.target.value}`)} className="editorial-input rounded-lg px-2 py-1.5"/><button disabled={consultation.status === 'Cancelled'} onClick={() => updateConsultation(consultation.id, (item) => ({ ...item, status: 'Cancelled' }), 'Consultation cancelled')} className="rounded-full border border-sand-beige px-3 py-1.5 disabled:opacity-40">Cancel</button></div>)}{!consultations.some((item) => item.phone === selectedLead.phone || item.linkedLeadId === selectedLead.id) && <p className="rounded-xl border border-sand-beige bg-white p-4 text-dark-walnut/60">No consultation linked to this lead yet.</p>}</div>}

                {activeTab === 'quote' && (
                  <div className="space-y-4 text-xs">
                    <div className="p-6 bg-dark-walnut text-soft-cream rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-mono uppercase text-natural-wood">
                          {selectedLead.approvalStatus || 'Indicative Estimate'} · {selectedLead.quoteVersion || 'v1.0'}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleQuoteApproval(selectedLead.id)}
                          className="px-3 py-1 rounded-full bg-coffee-brown text-soft-cream text-[11px] font-medium hover:bg-natural-wood transition-colors"
                        >
                          Switch to{' '}
                          {selectedLead.approvalStatus === 'Approved Final Quotation'
                            ? 'Indicative'
                            : 'Approved Final'}
                        </button>
                      </div>
                      <span className="font-serif text-3xl font-normal block text-soft-cream">
                        {formatCurrency(selectedLead.quoteAmount)}
                      </span>
                      <p className="text-[11px] text-warm-ivory/75 m-0">
                        {selectedLead.approvalStatus === 'Approved Final Quotation'
                          ? 'Signed studio final quotation after site verification.'
                          : 'Preliminary indicative estimate pending final BOQ approval.'}
                      </p>
                    </div>

                    <form
                      onSubmit={bumpQuoteRevision}
                      className="p-4 bg-white border border-sand-beige rounded-xl space-y-3"
                    >
                      <label className="block font-medium text-dark-walnut">
                        Issue Revised Quotation Amount (creates next version)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder={String(selectedLead.quoteAmount)}
                          value={revisedAmountInput}
                          onChange={(e) => setRevisedAmountInput(e.target.value)}
                          className="flex-1 px-3 py-2 editorial-input rounded-lg font-mono"
                        />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-coffee-brown text-soft-cream rounded-lg font-medium hover:bg-dark-walnut"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> Save Revision
                        </button>
                      </div>
                    </form>

                    <div className="flex items-center justify-between rounded-xl border border-sand-beige bg-white p-4"><div><strong>Quotation delivery</strong><p className="mt-1 text-[11px] text-dark-walnut/60">Record this transition after sharing the current quotation.</p></div><button type="button" onClick={() => handleStatusChange(selectedLead.id, 'Quote Sent')} disabled={selectedLead.status === 'Quote Sent'} className="rounded-full bg-coffee-brown px-4 py-2 text-[11px] text-white disabled:opacity-40">Mark quote sent</button></div>

                    <div className="rounded-xl border border-sand-beige bg-white p-4"><strong className="block">Quotation versions</strong><div className="mt-3 space-y-2">{(selectedLead.quotationVersions || []).map((version) => <div key={`${version.version}-${version.createdAt}`} className="flex items-center justify-between border-t border-sand-beige/60 pt-2"><span>{version.version} · {version.status}</span><span>{formatCurrency(version.amount)}</span></div>)}</div></div>

                    <div className="flex items-center justify-between p-4 bg-white border border-sand-beige rounded-xl">
                      <div>
                        <strong className="block text-dark-walnut">
                          Printable Document ({selectedLead.quoteVersion || 'v1.0'})
                        </strong>
                        <span className="text-dark-walnut/60 text-[11px]">
                          Clear status: {selectedLead.approvalStatus || 'Indicative Estimate'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 border border-sand-beige rounded-full bg-soft-cream text-coffee-brown font-medium hover:border-coffee-brown"
                      >
                        <Download className="w-3.5 h-3.5" /> Print PDF
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === 'notes' && (
                  <div className="space-y-4 text-xs">
                    <form onSubmit={handleAddNote} className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Add follow-up note or site remark..."
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        className="flex-1 px-3 py-2 editorial-input rounded-lg text-xs"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 bg-coffee-brown text-soft-cream rounded-lg text-xs font-medium hover:bg-dark-walnut"
                      >
                        Add Note
                      </button>
                    </form>

                    <div className="border-l-2 border-sand-beige pl-4 space-y-3 pt-2">
                      {(selectedLead.history || []).map((h, i) => (
                        <div key={i} className="relative">
                          <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-coffee-brown" />
                          <span className="text-[10px] font-mono text-dark-walnut/50 block">{h.time}</span>
                          <span className="text-xs text-dark-walnut font-medium">{h.action}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </StudioLayout>
  );
}
