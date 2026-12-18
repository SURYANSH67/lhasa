'use client';
import AppointmentEditor from '@/components/website/AppointmentEditor'
import type {Appointment} from '@/lib/consultationDetails'

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { Download, FileText, MessageSquareText } from 'lucide-react';
import { StudioLayout } from '@/components/studio/StudioLayout';
import { VastuInteriorDesign, VastuReport } from '@/lib/vastu';
import Vastu2DPreview, { type Vastu2DRoom } from '@/components/website/Vastu2DPreview';

const roomVisuals: { key: keyof VastuReport['rooms']; label: string; color: string }[] = [
  { key: 'kitchen', label: 'Kitchen', color: '#bb7950' },
  { key: 'master', label: 'Main bedroom', color: '#79816a' },
  { key: 'pooja', label: 'Prayer / quiet space', color: '#c6a76b' },
  { key: 'living', label: 'Living room', color: '#a76748' },
  { key: 'bathroom', label: 'Bathroom', color: '#78919a' },
];
const VastuInteriorDesigner = dynamic(() => import('@/components/website/VastuHouseDesigner'), { ssr: false, loading: () => <div className="rounded-xl bg-warm-ivory p-6 text-sm text-dark-walnut/60">Loading saved house design…</div> });

export default function StudioVastuPage() {
  const [reports, setReports] = useState<VastuReport[]>([]);
  const [active, setActive] = useState<VastuReport | null>(null);
  const [interiorDraft, setInteriorDraft] = useState<VastuInteriorDesign>({});
  const [notes, setNotes] = useState('');
  const [planUrl, setPlanUrl] = useState('');
  const [message, setMessage] = useState('');
  const [accessKey, setAccessKey] = useState('');
  const [authorized, setAuthorized] = useState(false);
  const [accessError, setAccessError] = useState('');
  const [loading, setLoading] = useState(true);
  const [needsKey, setNeedsKey] = useState(false);

  useEffect(() => {
    void loadReports();
  }, []);
  async function loadReports() {
    setLoading(true);
    try {
      const response = await fetch('/api/vastu-reports', { cache: 'no-store' });
      const data = await response.json();
      if (response.ok) { setReports(data.reports); setAuthorized(true); setAccessError(''); setNeedsKey(false); }
      else { setAuthorized(false); setNeedsKey(response.status === 401); setAccessError(data.error || 'Could not access Vastu reports.'); }
    } catch { setAuthorized(false); setNeedsKey(false); setAccessError('Could not connect to the MySQL report service.'); }
    finally { setLoading(false); }
  }
  async function unlockReports(event: React.FormEvent) {
    event.preventDefault(); setAccessError('');
    try {
      const response = await fetch('/api/vastu-review-session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accessKey }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to unlock reports.');
      setAccessKey(''); await loadReports();
    } catch (error) { setAccessError(error instanceof Error ? error.message : 'Unable to unlock reports.'); }
  }
  useEffect(() => {
    let objectUrl = '';
    setPlanUrl('');
    if (active?.planName && authorized) fetch(`/api/vastu-reports/${encodeURIComponent(active.id)}/plan`, { cache: 'no-store' }).then(async (response) => {
      if (!response.ok) return;
      objectUrl = URL.createObjectURL(await response.blob()); setPlanUrl(objectUrl);
    }).catch(() => undefined);
    return () => { if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [active, authorized]);

  async function updateReport(next: VastuReport, appointment?:Appointment) {
    const response = await fetch(`/api/vastu-reports/${encodeURIComponent(next.id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(appointment?{appointment}:{ notes: next.architectNotes }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not save review.');
    const updated = reports.map((report) => report.id === next.id ? data.report : report);
    setReports(updated); setActive(data.report);
  }

  async function approveReview() {
    if (!active || !notes.trim()) { setMessage('Add architect review notes before marking this report reviewed.'); return; }
    try { await updateReport({ ...active, status: 'Reviewed by architect', architectNotes: notes.trim() }); setMessage('Architect review saved to MySQL.'); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Could not save review.'); }
  }

  function downloadPlan() {
    if (!planUrl || !active) return;
    const link = document.createElement('a'); link.href = planUrl; link.download = active.planName; link.click();
  }

  const activeModel: Vastu2DRoom[] = useMemo(() => active ? roomVisuals.filter(({ key }) => active.rooms[key] && active.rooms[key] !== 'Not sure').map(({ key, label, color }) => ({
    key,
    label,
    direction: active.rooms[key],
    width: active.roomSizes?.[key]?.width || 3,
    length: active.roomSizes?.[key]?.length || 3,
    color,
  })) : [], [active]);

  return <StudioLayout><div className="mx-auto max-w-7xl space-y-5">
    <header><h2 className="text-2xl font-medium text-dark-walnut sm:text-3xl">Vastu Reports</h2><p className="mt-1 text-sm text-dark-walnut/65">Review submitted plans, confirm rule findings, and share a reviewed summary with the client.</p></header>
    {loading ? <div className="rounded-xl border border-sand-beige bg-white p-6 text-sm">Connecting to the shared Vastu report store…</div> : !authorized ? needsKey ? <form onSubmit={unlockReports} className="max-w-md rounded-xl border border-sand-beige bg-white p-6"><h3 className="font-medium">Unlock Vastu reports</h3><p className="mt-1 text-xs text-dark-walnut/60">Enter the studio review key configured on the server.</p><input type="password" required value={accessKey} onChange={(e) => setAccessKey(e.target.value)} className="editorial-input mt-4 w-full rounded-lg px-3 py-2.5 text-sm" autoComplete="current-password"/><button className="mt-3 rounded-full bg-coffee-brown px-4 py-2.5 text-xs text-white">Unlock reports</button>{accessError && <p role="alert" className="mt-3 text-xs text-red-700">{accessError}</p>}</form> : <div className="max-w-xl rounded-xl border border-sand-beige bg-white p-6"><p role="alert" className="text-sm text-red-800">{accessError || 'The shared report service is unavailable.'}</p><button onClick={() => void loadReports()} className="mt-3 rounded-full border border-coffee-brown px-4 py-2 text-xs text-coffee-brown">Retry connection</button></div> : <div className="grid lg:grid-cols-[330px_1fr] gap-5 items-start">
      <div className="space-y-3">{reports.length ? reports.map((report) => <button key={report.id} onClick={() => { setActive(report); setInteriorDraft(report.interiorDesign || {}); setNotes(report.architectNotes || ''); setMessage(''); }} className={`w-full rounded-xl border p-4 text-left ${active?.id === report.id ? 'border-coffee-brown bg-warm-ivory' : 'border-sand-beige bg-white'}`}><span className="flex items-start justify-between gap-2"><strong className="text-sm">{report.clientName}{report.consultation && (report.consultation.test?' · Test consultation':' · ₹99 paid')}</strong><span className="rounded-full bg-white px-2 py-1 text-[10px]">{report.score === null ? '—' : `${report.score}%`}</span></span><span className="mt-1 block text-xs text-dark-walnut/60">{report.leadId} · {new Date(report.createdAt).toLocaleDateString()}</span><span className="mt-2 block text-[11px] text-coffee-brown">{report.status}</span></button>) : <div className="rounded-xl border border-sand-beige bg-white p-5 text-sm text-dark-walnut/60">No Vastu reports are saved in this browser yet.</div>}</div>
      {active ? <article className="rounded-xl border border-sand-beige bg-white p-5 sm:p-7 space-y-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><span className="text-[11px] font-mono text-coffee-brown">Lead: {active.leadId}{active.consultation&&<span className="block">{active.consultation.test?'Test payment':'₹99 paid'} · {active.consultation.details?.mode||"Consultation"} · {active.consultation.paymentId}</span>}</span><h3 className="mt-1 text-xl font-medium">{active.clientName}</h3><p className="text-xs text-dark-walnut/60">{active.phone} · {active.city || 'City not provided'} · {active.planName}</p></div><span className="rounded-full bg-warm-ivory px-3 py-1.5 text-xs">{active.status}</span></div>
        {active.consultation&&<AppointmentEditor key={active.id} report={active} save={value=>updateReport(active,value)}/>}
        <div className="flex flex-wrap gap-2"><button onClick={downloadPlan} disabled={!planUrl} className="inline-flex items-center gap-2 rounded-full border border-sand-beige px-3 py-2 text-xs disabled:opacity-40"><Download className="h-3.5 w-3.5"/>Download floor plan</button><button onClick={() => downloadSummary(active)} className="inline-flex items-center gap-2 rounded-full border border-sand-beige px-3 py-2 text-xs"><Download className="h-3.5 w-3.5"/>Export report</button><a href={`https://wa.me/${active.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${active.clientName}, ${active.status === 'Reviewed by architect' ? 'Lhasa Interiors has reviewed' : 'Your preliminary, not-yet-reviewed'} Vastu report linked to ${active.leadId}. Rule-based indicator: ${active.score === null ? 'not available' : `${active.score}%`}. Findings: ${active.findings.map((finding) => `${finding.room} (${finding.direction}): ${finding.detail}`).join(' | ')} ${active.architectNotes || 'Please contact us to discuss the recommendations.'}`)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-muted-olive px-3 py-2 text-xs text-white"><MessageSquareText className="h-3.5 w-3.5"/>Share review on WhatsApp</a></div>
        {!active.planName?<p>No drawing attached.</p>:planUrl ? active.planName.toLowerCase().endsWith('.pdf') ? <iframe src={planUrl} title="Uploaded floor plan" className="h-[480px] w-full rounded-lg border border-sand-beige"/> : <img src={planUrl} alt="Uploaded floor plan" className="max-h-[480px] w-full rounded-lg border border-sand-beige object-contain"/> : <div className="flex min-h-36 items-center justify-center gap-2 rounded-lg border border-dashed border-sand-beige text-sm text-dark-walnut/55"><FileText className="h-4 w-4"/>Floor plan is unavailable in this browser storage.</div>}
        {active.lockedDesign && <div className="rounded-xl bg-warm-ivory p-4 text-sm"><strong>Submitted interior · {active.lockedDesign.design.name}</strong><p>{active.lockedDesign.geometry.rooms.length} regions · {active.lockedDesign.design.items.length} pieces</p><button className="mt-2 underline" onClick={()=>{
          const link = document.createElement('a');
          link.href=URL.createObjectURL(new Blob([JSON.stringify(active.lockedDesign,null,2)],{type:'application/json'}));
          link.download='submitted-interior.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
        }}>Download submitted interior</button></div>}
        {activeModel.length > 0 && <div><h4 className="mb-2 font-medium">Interactive 2D Vastu floor plan</h4><Vastu2DPreview rooms={activeModel} north={active.north}/><p className="mt-2 text-[10px] leading-relaxed text-dark-walnut/55">Built from customer-entered room zones and dimensions; the uploaded floor plan is not automatically traced. Confirm topology and exact placements against the plan.</p></div>}
        {activeModel.length > 0 && active.interiorDesign && Object.keys(active.interiorDesign).length > 0 && <div><h4 className="mb-2 font-medium">Submitted editable floor plan &amp; 3D home</h4><VastuInteriorDesigner rooms={activeModel} designs={interiorDraft || active.interiorDesign} onChange={setInteriorDraft} north={active.north}/><p className="mt-2 text-[10px] text-dark-walnut/55">This is a working preview of the submitted room settings; local preview changes do not overwrite the customer’s saved submission.</p></div>}
        <div className="rounded-xl bg-warm-ivory p-4"><p className="text-xs uppercase tracking-wide text-dark-walnut/55">Rule-alignment indicator · preliminary</p><p className="mt-1 font-serif text-4xl text-coffee-brown">{active.score === null ? '—' : `${active.score}%`}</p><p className="mt-1 text-xs">{active.scoreBasis}</p><p className="mt-2 text-xs">North on plan: {active.north} · Entrance faces: {active.entrance}</p></div>
        <div><h4 className="font-medium">Zone findings & recommendations</h4><ul className="mt-3 grid sm:grid-cols-2 gap-3">{active.findings.map((finding) => <li key={finding.room} className="rounded-lg border border-sand-beige p-3"><strong className="text-sm">{finding.room} · {finding.direction}</strong><p className="mt-1 text-xs text-dark-walnut/65">{finding.detail}</p></li>)}</ul></div>
        <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4"><strong className="text-xs uppercase tracking-wide text-blue-900">Separate AI visual interpretation · unverified draft</strong><p className="mt-2 whitespace-pre-wrap text-sm">{active.aiInterpretation?.text || active.aiInterpretationError || 'Not requested for this report. No AI interpretation was run.'}</p></div>
        {active.architectNotes && <div className="rounded-lg border border-muted-olive/30 bg-muted-olive/5 p-4"><strong className="text-sm">Architect review notes</strong><p className="mt-1 text-sm">{active.architectNotes}</p></div>}
        <div className="border-t border-sand-beige pt-4"><label className="block text-sm font-medium">Architect review notes<textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="editorial-input mt-2 w-full rounded-lg p-3 text-sm" placeholder="Record scope, accuracy review, and any changes to recommendations."/></label><div className="mt-3 flex flex-wrap items-center gap-3"><button onClick={approveReview} className="rounded-full bg-coffee-brown px-4 py-2.5 text-xs text-white">Save review & mark reviewed</button>{message && <span className="text-xs text-muted-olive">{message}</span>}</div><p className="mt-2 text-[11px] text-dark-walnut/55">Only mark reviewed after a qualified designer or architect has checked the supplied orientation and plan. The automated zone rules do not read the drawing.</p></div>
      </article> : <div className="rounded-xl border border-sand-beige bg-white p-8 text-sm text-dark-walnut/55">Select a report to review its plan, rule-based findings, and lead link.</div>}
    </div>}
  </div></StudioLayout>;
}

function downloadSummary(report: VastuReport) {
  const escape = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] as string));
  const items = report.findings.map((finding) => `<li><strong>${escape(finding.room)} — ${escape(finding.direction)}</strong><p>${escape(finding.detail)}</p></li>`).join('');
  const ai = report.aiInterpretation ? `<h2>Separate AI visual interpretation — unverified draft</h2><p>${escape(report.aiInterpretation.text).replace(/\n/g, '<br>')}</p>` : '<h2>AI visual interpretation</h2><p>Not requested; no AI interpretation was run.</p>';
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Vastu report ${escape(report.leadId)}</title><style>body{font:16px Arial;max-width:760px;margin:40px auto;color:#38251b;line-height:1.6}li{padding:12px;border-bottom:1px solid #ddd}.notice{background:#f3e8da;padding:16px}</style></head><body><small>LHASA INTERIORS · VASTU REPORT</small><h1>Preliminary review</h1><p>${escape(report.clientName)} · Lead ${escape(report.leadId)}</p><p>${escape(report.planName)} · North is ${escape(report.north)} · Entrance ${escape(report.entrance)}</p><h2>Rule-based alignment indicator: ${report.score === null ? 'N/A' : `${report.score}%`}</h2><p>${escape(report.scoreBasis)}</p><h2>Zone findings &amp; recommendations</h2><ul>${items}</ul>${ai}<p>Architect review: ${escape(report.status)}${report.architectNotes ? ` — ${escape(report.architectNotes)}` : ''}</p><div class="notice">Preliminary traditional guidance only. Not scientifically validated, guaranteed, or authoritative architectural advice. AI output is a separate, unverified visual draft. Architect review is required.</div></body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  const link = document.createElement('a'); link.href = url; link.download = `lhasa-vastu-${report.leadId}.html`; link.click(); URL.revokeObjectURL(url);
}
