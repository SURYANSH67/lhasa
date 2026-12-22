'use client';
import { PageHeading, Sections } from '@/components/studio/WorkspaceControls';

import { EmployeeAccess } from '@/components/studio/EmployeeAccess';
import { PolicyEditor } from '@/components/studio/PolicyEditor';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Plus, Save, Trash2 } from 'lucide-react';
import { StudioLayout } from '@/components/studio/StudioLayout';
import { servicesData } from '@/lib/servicesData';
import { projectsData } from '@/lib/projectsData';
import { TEAM_MEMBERS } from '@/lib/studioLeads';

type Field = { key: string; label: string; kind?: 'text' | 'number' | 'textarea' | 'select'; options?: string[] };
type Item = Record<string, string | number | boolean>;
type Section = { id: string; title: string; description: string; fields: Field[]; seed: Item[] };
const settingsUrl = '/api/studio/settings';
const sections: Section[] = [
  { id: 'services', title: 'Services', description: 'Service catalogue entries, public copy, display order, SEO, and indicative base pricing.', fields: [{ key: 'title', label: 'Service name' }, { key: 'slug', label: 'URL slug' }, { key: 'description', label: 'Description', kind: 'textarea' }, { key: 'baseRate', label: 'Base rate (₹/sq.ft)', kind: 'number' }, { key: 'image', label: 'Image path' }, { key: 'displayOrder', label: 'Display order', kind: 'number' }, { key: 'seoTitle', label: 'SEO title' }, { key: 'seoDescription', label: 'SEO description', kind: 'textarea' }, { key: 'active', label: 'Status', kind: 'select', options: ['Active', 'Archived'] }], seed: servicesData.map((service, index) => ({ title: service.title, slug: service.slug, description: service.description, baseRate: 1250, image: service.heroImage, displayOrder: index + 1, seoTitle: service.title, seoDescription: service.tagline, active: 'Active' })) },
  { id: 'materials', title: 'Materials', description: 'Manage catalogue materials and availability.', fields: [{ key: 'name', label: 'Material name' }, { key: 'category', label: 'Category' }, { key: 'description', label: 'Description', kind: 'textarea' }, { key: 'image', label: 'Image path' }, { key: 'unit', label: 'Unit' }, { key: 'price', label: 'Price (₹)', kind: 'number' }, { key: 'availability', label: 'Availability', kind: 'select', options: ['Available', 'Limited', 'Unavailable'] }], seed: [{ name: 'American walnut veneer', category: 'Wood finish', description: 'Warm natural veneer for joinery.', image: '', unit: 'sq.ft', price: 0, availability: 'Available' }] },
  { id: 'finishes', title: 'Finish tiers', description: 'Applicable finish multipliers are also editable in Pricing & Rates.', fields: [{ key: 'name', label: 'Tier name' }, { key: 'description', label: 'Description', kind: 'textarea' }, { key: 'multiplier', label: 'Multiplier', kind: 'number' }, { key: 'services', label: 'Applicable services (comma separated)' }], seed: [{ name: 'Classic', description: 'Essential durable finishes.', multiplier: 1, services: 'All services' }, { name: 'Premium', description: 'Elevated materials and detailing.', multiplier: 1.35, services: 'All services' }, { name: 'Luxury', description: 'Bespoke premium materials.', multiplier: 1.75, services: 'All services' }] },
  { id: 'projects', title: 'Projects', description: 'Portfolio project metadata, featured visibility, and SEO fields.', fields: [{ key: 'title', label: 'Project name' }, { key: 'slug', label: 'URL slug' }, { key: 'category', label: 'Category' }, { key: 'location', label: 'Location' }, { key: 'image', label: 'Cover image path' }, { key: 'description', label: 'Description', kind: 'textarea' }, { key: 'featured', label: 'Featured', kind: 'select', options: ['Yes', 'No'] }, { key: 'active', label: 'Status', kind: 'select', options: ['Published', 'Draft'] }, { key: 'seoTitle', label: 'SEO title' }, { key: 'seoDescription', label: 'SEO description', kind: 'textarea' }], seed: projectsData.map((project, index) => ({ title: project.title, slug: project.slug, category: project.categoryLabel, location: project.location, image: project.image, description: project.description, featured: index < 3 ? 'Yes' : 'No', active: 'Published', seoTitle: project.title, seoDescription: project.description })) },
  { id: 'team', title: 'Team directory', description: 'Active names appear in assignment menus. Use Staff sign-in access to control logins.', fields: [{ key: 'name', label: 'Team member' }, { key: 'role', label: 'Role', kind: 'select', options: ['Admin', 'Principal Architect', 'Interior Designer', 'Project Manager', 'Vastu Reviewer'] }, { key: 'permissions', label: 'Permissions (comma separated)' }, { key: 'active', label: 'Status', kind: 'select', options: ['Active', 'Inactive'] }, { key: 'assignments', label: 'Assignments / notes' }], seed: TEAM_MEMBERS.map((name, index) => ({ name, role: index === 0 ? 'Admin' : 'Interior Designer', permissions: 'Leads, consultations', active: 'Active', assignments: '' })) },
  { id: 'consultations', title: 'Consultations', description: 'Working hours, slot lengths, types, blocked dates, and holiday notes.', fields: [{ key: 'type', label: 'Consultation type' }, { key: 'duration', label: 'Slot duration (minutes)', kind: 'number' }, { key: 'days', label: 'Available days' }, { key: 'hours', label: 'Working hours' }, { key: 'blockedDates', label: 'Blocked dates (comma separated)' }, { key: 'active', label: 'Availability', kind: 'select', options: ['Available', 'Paused'] }], seed: [{ type: 'Studio consultation', duration: 60, days: 'Monday–Saturday', hours: '10:00 AM–6:00 PM', blockedDates: '', active: 'Available' }] },
  { id: 'communication', title: 'Communication', description: 'Message templates, opt-in rules, and local communication log labels. Sending integrations are not configured here.', fields: [{ key: 'channel', label: 'Channel', kind: 'select', options: ['WhatsApp', 'Email', 'SMS'] }, { key: 'name', label: 'Template name' }, { key: 'body', label: 'Template content', kind: 'textarea' }, { key: 'optInRule', label: 'Opt-in rule' }, { key: 'active', label: 'Status', kind: 'select', options: ['Active', 'Paused'] }], seed: [{ channel: 'WhatsApp', name: 'Consultation follow-up', body: 'Hello {{customer}}, following up on your Lhasa consultation.', optInRule: 'Send only after customer consent', active: 'Active' }] },
  { id: 'automation', title: 'Follow-up automation', description: 'Configure trigger policy for a future scheduled worker. Messages remain queued until a provider is configured and client consent is recorded.', fields: [{ key: 'trigger', label: 'Trigger', kind: 'select', options: ['New lead', '24 hours without action', '48 hours overdue', 'Consultation approaching', 'Quote sent'] }, { key: 'action', label: 'Action' }, { key: 'delayMinutes', label: 'Delay (minutes)', kind: 'number' }, { key: 'channel', label: 'Channel', kind: 'select', options: ['Internal task', 'WhatsApp', 'Email'] }, { key: 'consentRequired', label: 'Customer opt-in required', kind: 'select', options: ['Yes', 'No'] }, { key: 'enabled', label: 'Rule status', kind: 'select', options: ['Enabled', 'Paused'] }], seed: [{ trigger: 'New lead', action: 'Notify assigned studio team member', delayMinutes: 0, channel: 'Internal task', consentRequired: 'No', enabled: 'Enabled' }, { trigger: '24 hours without action', action: 'Create reminder for assigned owner', delayMinutes: 1440, channel: 'Internal task', consentRequired: 'No', enabled: 'Enabled' }, { trigger: '48 hours overdue', action: 'Escalate unresolved follow-up to owner', delayMinutes: 2880, channel: 'Internal task', consentRequired: 'No', enabled: 'Paused' }, { trigger: 'Consultation approaching', action: 'Remind customer and assigned team', delayMinutes: 1440, channel: 'WhatsApp', consentRequired: 'Yes', enabled: 'Paused' }, { trigger: 'Quote sent', action: 'Create quote follow-up task', delayMinutes: 1440, channel: 'Internal task', consentRequired: 'No', enabled: 'Enabled' }] },
];
const prefSections: { id: string; title: string; fields: Field[] }[] = [
  { id: 'vastu', title: 'Vastu availability & scope', fields: [{ key: 'enabled', label: 'Vastu consultation enabled', kind: 'select', options: ['Yes', 'No'] }, { key: 'ruleAnalysis', label: 'Rule based findings', kind: 'select', options: ['Enabled', 'Disabled'] }, { key: 'aiInterpretation', label: 'AI interpretation', kind: 'select', options: ['Enabled', 'Disabled'] }, { key: 'reportAccess', label: 'Studio report access', kind: 'select', options: ['Review key required', 'Disabled'] }, { key: 'notice', label: 'Required report disclaimer', kind: 'textarea' }] },
  { id: 'quote', title: 'Quote settings', fields: [{ key: 'validDays', label: 'Estimate validity (days)', kind: 'number' }, { key: 'disclaimer', label: 'Estimate disclaimer', kind: 'textarea' }, { key: 'inclusions', label: 'Inclusions', kind: 'textarea' }, { key: 'exclusions', label: 'Exclusions', kind: 'textarea' }, { key: 'pdfFooter', label: 'PDF footer', kind: 'text' }] },
  { id: 'site', title: 'Site settings', fields: [{ key: 'siteName', label: 'Site name' }, { key: 'contactEmail', label: 'Contact email' }, { key: 'phone', label: 'Contact phone' }, { key: 'whatsapp', label: 'WhatsApp number' }, { key: 'defaultCity', label: 'Default service location' }, { key: 'announcement', label: 'Announcement', kind: 'textarea' }] },
];

export default function StudioAdminPage() {
  const [tab,setTab]=useState('Staff access');
  const [active, setActive] = useState('services');
  const [items, setItems] = useState<Record<string, Item[]>>({});
  const [prefs, setPrefs] = useState<Record<string, Record<string, string>>>({});
  const [notice, setNotice] = useState('');
  const [databaseNotice, setDatabaseNotice] = useState('');
  const [revision,setRevision]=useState<string|null>();
  const [saving,setSaving]=useState(false);
  useEffect(() => {
    fetch(settingsUrl,{cache:'no-store'}).then(async res=>{
      if (!res.ok) throw Error();
      const saved=await res.json();
      setRevision(saved.revision);
      const nextItems: Record<string, Item[]> = {};
      sections.forEach((section) => { nextItems[section.id] = Array.isArray(saved.items?.[section.id]) ? saved.items[section.id] : section.seed; });
      setItems(nextItems);
      setPrefs({ vastu: { enabled: 'Yes', ruleAnalysis: 'Enabled', aiInterpretation: 'Enabled', reportAccess: 'Review key required', notice: 'Preliminary traditional guidance only. Not scientifically validated or authoritative architectural advice.' , ...(saved.prefs?.vastu || {}) }, quote: { validDays: '14', disclaimer: 'Indicative estimate subject to site measurement and final BOQ.', inclusions: '', exclusions: '', pdfFooter: 'Lhasa Interiors · Preliminary estimate', ...(saved.prefs?.quote || {}) }, site: { siteName: 'Lhasa Interiors', contactEmail: '', phone: '', whatsapp: '', defaultCity: 'Noida', announcement: '', ...(saved.prefs?.site || {}) }, ...(saved.prefs || {}) });
    }).catch(()=>setNotice('Unable to load settings. Refresh to retry.'));
  }, []);
  const selectedSection = sections.find((section) => section.id === active);
  const selectedPrefs = prefSections.find((section) => section.id === active);
  async function save() {
    if (saving || revision===undefined) return;
    setSaving(true);
    try {
      const res=await fetch(settingsUrl,{method:'PUT',headers:{'Content-Type':'application/json','X-Studio-Request':'1'},body:JSON.stringify({revision,items,prefs})});
      const result=await res.json();
      if(!res.ok) return setNotice(result.error);
      setRevision(result.revision);
      setNotice('Saved to Studio.');
    } catch {setNotice('Could not save settings. Please retry.');}
    finally {setSaving(false);}
  }
  function patchItem(index: number, key: string, value: string) { setItems((current) => ({ ...current, [active]: (current[active] || []).map((item, i) => i === index ? { ...item, [key]: value } : item) })); }
  function addItem() { setItems((current) => ({ ...current, [active]: [...(current[active] || []), Object.fromEntries((selectedSection?.fields || []).map((field) => [field.key, '']))] })); }
  function removeItem(index: number) { setItems((current) => ({ ...current, [active]: (current[active] || []).filter((_, i) => i !== index) })); }
  function patchPref(key: string, value: string) { setPrefs((current) => ({ ...current, [active]: { ...(current[active] || {}), [key]: value } })); }
  async function initializeDatabase() {
    setDatabaseNotice('Connecting to MySQL…');
    try {
      const response = await fetch('/api/studio/setup', { method: 'POST' });
      const result = await response.json();
      setDatabaseNotice(response.ok ? result.message : result.error || 'Database setup failed.');
    } catch { setDatabaseNotice('Could not reach the setup endpoint. Check deployment settings and try again.'); }
  }
  const nav = [...sections.map((section) => ({ id: section.id, title: section.title })), ...prefSections.map((section) => ({ id: section.id, title: section.title }))];
  return <StudioLayout><div className="mx-auto max-w-7xl space-y-5">
    <PageHeading title="Admin panel" description="Manage access, review customer messages and edit studio settings."/>
    <Sections label="Admin sections" value={tab} onChange={setTab} options={['Staff access','Notifications','Delivery & EMI','Shared drafts']}/>
    <div hidden={tab!=='Staff access'}><EmployeeAccess /></div>
    <div hidden={tab!=='Notifications'}><NotificationHistory /></div>
    <div hidden={tab!=='Delivery & EMI'}><PolicyEditor /></div>
    <div hidden={tab!=='Shared drafts'} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex flex-wrap items-center gap-3">Edit
          <select className="rounded-lg border border-sand-beige bg-white px-3 py-2" value={active} onChange={e=>setActive(e.target.value)}>
            {nav.map(entry=><option key={entry.id} value={entry.id}>{entry.title}</option>)}
          </select>
        </label>
        {notice && <p role="status">{notice}</p>}
        <button disabled={saving || revision===undefined} onClick={save} className="inline-flex items-center gap-2 rounded-lg bg-coffee-brown px-4 py-2.5 text-white disabled:opacity-60"><Save size={16}/>Save draft</button>
      </div>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sand-beige bg-warm-ivory p-3 text-sm leading-5 text-dark-walnut/75"><span>Drafts do not change the public site or appointment schedule. <Link className="font-medium text-coffee-brown underline" href="/studio/pricing">Edit live rates</Link></span><div className="flex items-center gap-2">{databaseNotice && <span role="status" className="max-w-xs text-sm">{databaseNotice}</span>}<button onClick={initializeDatabase} className="shrink-0 rounded-full border border-coffee-brown/30 bg-white px-3 py-2 text-sm font-medium text-coffee-brown">Initialize MySQL</button></div></div>
      <section className="min-w-0 rounded-xl border border-sand-beige bg-white p-4 sm:p-6">
        {selectedSection && <><div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-xl font-medium">{selectedSection.title}</h3><p className="mt-1 text-sm text-dark-walnut/70">{selectedSection.description}</p></div><button onClick={addItem} className="inline-flex items-center gap-1.5 rounded-full border border-sand-beige px-3 py-2 text-sm"><Plus className="h-4 w-4"/>Add entry</button></div><div className="space-y-4">{(items[active] || []).map((item, index) => <article key={`${active}-${index}`} className="rounded-xl border border-sand-beige bg-soft-cream/50 p-4"><div className="mb-3 flex items-center justify-between"><span className="text-sm font-mono uppercase tracking-wider text-coffee-brown">Entry {index + 1}</span><button onClick={() => removeItem(index)} aria-label="Remove entry" className="rounded-full p-2 text-dark-walnut/70 hover:bg-red-50 hover:text-red-700"><Trash2 className="h-4 w-4"/></button></div><div className="grid gap-3 sm:grid-cols-2">{selectedSection.fields.map((field) => <label key={field.key} className={`text-sm text-dark-walnut/70 ${field.kind === 'textarea' ? 'sm:col-span-2' : ''}`}>{field.label}{field.kind === 'textarea' ? <textarea rows={3} value={String(item[field.key] ?? '')} onChange={(e) => patchItem(index, field.key, e.target.value)} className="editorial-input mt-1 block w-full rounded-lg px-3 py-2 text-sm"/> : field.kind === 'select' ? <select value={String(item[field.key] ?? field.options?.[0] ?? '')} onChange={(e) => patchItem(index, field.key, e.target.value)} className="editorial-input mt-1 block w-full rounded-lg px-3 py-2 text-sm">{field.options?.map((option) => <option key={option}>{option}</option>)}</select> : <input type={field.kind === 'number' ? 'number' : 'text'} value={String(item[field.key] ?? '')} onChange={(e) => patchItem(index, field.key, e.target.value)} className="editorial-input mt-1 block w-full rounded-lg px-3 py-2 text-sm"/>}</label>)}</div></article>)}{!(items[active] || []).length && <p className="rounded-lg border border-dashed border-sand-beige p-8 text-center text-sm text-dark-walnut/70">No entries yet. Add an entry to get started.</p>}</div></>}
        {selectedPrefs && <><h3 className="text-xl font-medium">{selectedPrefs.title}</h3><p className="mt-1 mb-5 text-sm text-dark-walnut/70">These drafts are shared across Studio devices. Saving does not publish changes.</p><div className="grid gap-4 sm:grid-cols-2">{selectedPrefs.fields.map((field) => <label key={field.key} className={`text-sm text-dark-walnut/70 ${field.kind === 'textarea' ? 'sm:col-span-2' : ''}`}>{field.label}{field.kind === 'textarea' ? <textarea rows={4} value={prefs[active]?.[field.key] || ''} onChange={(e) => patchPref(field.key, e.target.value)} className="editorial-input mt-1 block w-full rounded-lg px-3 py-2 text-sm"/> : field.kind === 'select' ? <select value={prefs[active]?.[field.key] || field.options?.[0]} onChange={(e) => patchPref(field.key, e.target.value)} className="editorial-input mt-1 block w-full rounded-lg px-3 py-2 text-sm">{field.options?.map((option) => <option key={option}>{option}</option>)}</select> : <input type={field.kind === 'number' ? 'number' : 'text'} value={prefs[active]?.[field.key] || ''} onChange={(e) => patchPref(field.key, e.target.value)} className="editorial-input mt-1 block w-full rounded-lg px-3 py-2 text-sm"/>}</label>)}</div>{active === 'vastu' && <p className="mt-5 rounded-lg bg-warm-ivory p-3 text-sm">Vastu controls describe review scope only. Actual studio report access still requires the server review key. Rule based findings and AI interpretation must remain clearly distinguished.</p>}</>}
        {active === 'quote' && <p className="mt-5 text-sm">Live rate factors: <Link href="/studio/pricing" className="text-coffee-brown underline">Pricing &amp; Rates</Link></p>}
      </section>
    <p className="flex items-center gap-2 text-sm text-dark-walnut/70"><Check className="h-3.5 w-3.5"/>Saved drafts are shared across Studio devices.</p></div>
  </div></StudioLayout>;
}

type Message = {preview?:{subject?:string;body?:string;template?:string;parameters?:string[]};id:string;channel:string;status:string;event_type?:string;template_key?:string;created_at:string};
function NotificationHistory(){
  const [records,setRecords]=useState<{jobs:Message[];history:Message[]}>();
  const [notice,setNotice]=useState('');
  async function load(simulate=false){
    try {
      let result='';
      if(simulate){
        const res=await fetch('/api/automation/dispatch',{method:'POST',headers:{'X-Studio-Request':'1'}});
        if(!res.ok) throw Error();
        const counts=await res.json();
        result=`${counts.simulated} simulated, ${counts.held} held for review, ${counts.skipped} blocked, ${counts.failed} failed. No messages sent.`;
      }
      const res=await fetch('/api/automation/queue',{cache:'no-store'});
      if(!res.ok) throw Error();
      setRecords(await res.json());
      setNotice(result);
    } catch {setNotice('Unable to load notifications. Please retry.');}
  }
  useEffect(()=>{void load();},[]);
  return <section className="rounded-xl border border-sand-beige bg-white p-5">
    <div className="flex flex-wrap items-center gap-4"><h2 className="mr-auto text-xl">Customer notifications</h2>
      <button onClick={()=>load()} className="underline">Refresh</button>
      {process.env.NODE_ENV==='development' && <button className="underline" onClick={()=>load(true)}>Simulate delivery</button>}
    </div>
    <p role="status">{notice}</p>
    {records?.jobs.some(m=>m.status==='needs_review') && <p role="alert" className="mt-3 text-sm">
      Delivery is uncertain for some messages. Check provider records before arranging a retry. Automatic retries are paused for these messages.
    </p>}
    {records && (['jobs','history'] as const).map(key=><details key={key} className="mt-3">
      <summary className="cursor-pointer">{key==='jobs'?'Recent notifications':'Delivery attempts'} ({records[key].length})</summary>
      {records[key].map(m=><div key={m.id} className="flex flex-wrap gap-3 border-t py-2 text-sm">
        <span>{new Date(m.created_at).toLocaleString('en-IN')}</span><span>{m.channel}</span>
        <span>{(m.event_type || m.template_key || '').replaceAll('_',' ')}</span><strong>{m.status.replaceAll('_',' ')}</strong>
        {m.status==='needs_review' && <span className="break-all">Reference {m.id}</span>}
        {m.preview && <details className="w-full break-words rounded-lg bg-soft-cream p-3">
          <summary className="cursor-pointer">{m.preview.parameters?'WhatsApp template and values':'Email preview'}</summary>
          <p className="mt-2 font-bold">{m.preview.subject || m.preview.template}</p>
          {m.preview.parameters ? <ol className="list-decimal pl-5">{m.preview.parameters.map((value,i)=><li key={i}>{value}</li>)}</ol>
            : <p className="whitespace-pre-wrap">{m.preview.body}</p>}
        </details>}
      </div>)}
    </details>)}
  </section>;
}
