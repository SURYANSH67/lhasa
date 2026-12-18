'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Clock, ArrowUpRight, SlidersHorizontal, Users, UserPlus, Phone, FileText, Send, Clock3, Calendar, Briefcase } from 'lucide-react';
import { StudioLayout } from '@/components/studio/StudioLayout';
import { StudioLead } from '@/lib/studioMockData';
import { getNextFollowUpAt, loadStudioLeads } from '@/lib/studioLeads';
import { formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/Button';

export default function StudioDashboard() {
  const [leads, setLeads] = useState<StudioLead[]>([]);
  const [consultations, setConsultations] = useState<Array<{ id: string; clientName: string; date: string; slot: string; status: string; typeLabel?: string }>>([]);

  useEffect(() => {
    setLeads(loadStudioLeads());
    try { setConsultations(JSON.parse(localStorage.getItem('lhasa_consultations') || '[]')); } catch { setConsultations([]); }
  }, []);

  const totalLeads = leads.length;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const dueFollowUps = leads.filter((lead) => {
    const date = getNextFollowUpAt(lead);
    return !!date && new Date(date) <= new Date() && !['Won', 'Lost'].includes(lead.status);
  });
  const overdueFollowUps = dueFollowUps.filter((lead) => new Date(getNextFollowUpAt(lead) || 0) < today).length;
  const weekEnd = new Date(today); weekEnd.setDate(weekEnd.getDate() + 7);
  const upcomingConsultations = consultations.filter((item) => item.status !== 'Cancelled' && new Date(item.date) >= today && new Date(item.date) < weekEnd);
  const pendingQuotes = leads.filter((lead) => lead.status === 'Quote Generated').length;
  const sentQuotes = leads.filter((lead) => lead.status === 'Quote Sent').length;
  const wonLeads = leads.filter((l) => l.status === 'Won').length;
  const recentActivities = leads.flatMap((lead) => (lead.history || []).slice(0, 2).map((activity) => ({ ...activity, lead }))).sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()).slice(0, 6);
  const leadSources = Array.from(new Set(leads.map((lead) => lead.leadSource || 'Website'))).map((source) => ({ source, count: leads.filter((lead) => (lead.leadSource || 'Website') === source).length })).sort((a, b) => b.count - a.count);

  return (
    <StudioLayout>
      <div className="studio-dashboard relative isolate mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-sans text-2xl font-medium tracking-[-0.03em] text-dark-walnut sm:text-3xl">
              Studio Operations Overview
            </h2>
            <p className="mt-1 text-sm text-dark-walnut/65">
              A clear view of enquiries, client follow-ups, and upcoming studio work.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button href="/studio/pricing" variant="outline" size="sm">
              <SlidersHorizontal className="w-3.5 h-3.5 mr-1.5" /> Pricing Rules
            </Button>
            <Button href="/studio/leads" variant="bronze" size="sm">
              Manage Enquiries
            </Button>
          </div>
        </div>

        {/* CRM health metrics */}
        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
          {[
            { label: 'Total enquiries', value: totalLeads, href: '/studio/leads', icon: Users },
            { label: 'New leads', value: leads.filter((lead) => lead.status === 'New').length, href: '/studio/leads', icon: UserPlus },
            { label: 'Contacted', value: leads.filter((lead) => lead.status === 'Contacted').length, href: '/studio/leads', icon: Phone },
            { label: 'Quotes pending', value: pendingQuotes, href: '/studio/quotes', icon: FileText },
            { label: 'Quotes sent', value: sentQuotes, href: '/studio/quotes', icon: Send },
            { label: 'Overdue follow-ups', value: overdueFollowUps, href: '/studio/follow-ups', icon: Clock3 },
            { label: 'Consultations this week', value: upcomingConsultations.length, href: '/studio/consultations', icon: Calendar },
            { label: 'Won projects', value: wonLeads, href: '/studio/projects', icon: Briefcase },
          ].map(({ label, value, href, icon: Icon }) => (
            <Link key={label} href={href} className="dashboard-panel group relative min-w-0 overflow-hidden rounded-2xl border border-sand-beige/80 bg-[#fffaf4] p-4 shadow-[0_8px_28px_-22px_rgba(56,37,27,.34)] transition duration-200 hover:-translate-y-0.5 hover:border-natural-wood hover:shadow-[0_14px_32px_-22px_rgba(56,37,27,.44)] sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <span className="min-h-8 text-[10px] font-semibold uppercase leading-tight tracking-[.12em] text-dark-walnut/55">{label}</span>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f5eee4] text-coffee-brown transition group-hover:bg-coffee-brown group-hover:text-white"><Icon className="h-4 w-4" strokeWidth={1.8} /></span>
              </div>
              <div className="mt-2 flex items-end justify-between gap-2">
                <strong className="text-3xl font-medium leading-none tracking-tight text-dark-walnut transition group-hover:text-coffee-brown sm:text-4xl">{value}</strong>
                <ArrowUpRight className="mb-0.5 h-4 w-4 text-dark-walnut/30 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-coffee-brown" />
              </div>
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="dashboard-panel rounded-xl border border-sand-beige/70 bg-[#fffaf4] p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="flex items-center gap-2 font-sans text-base font-medium tracking-tight text-dark-walnut sm:text-lg">
                <Clock className="w-4 h-4 text-coffee-brown" /> 24h &amp; 48h Follow-Ups
              </h3>
              <Link href="/studio/follow-ups" className="text-xs text-coffee-brown hover:underline">
                View all →
              </Link>
            </div>
            <div className="space-y-3 text-xs">
              {dueFollowUps.slice(0, 3).map((lead) => (
                <div
                  key={lead.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-soft-cream p-3.5"
                >
                  <div>
                    <strong className="block text-dark-walnut">{lead.name}</strong>
                    <span className="text-dark-walnut/65">{lead.city} · {lead.status}</span>
                  </div>
                  <div className="flex gap-1.5">
                    {!lead.followUp24hDone && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-mono text-[10px]">
                        24h Due
                      </span>
                    )}
                    {!lead.followUp48hDone && (
                      <span className="px-2 py-0.5 rounded-full bg-warm-ivory border border-natural-wood/40 text-coffee-brown font-mono text-[10px]">
                        48h Due
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {dueFollowUps.length === 0 && (
                <p className="text-xs text-muted-olive">All 24h and 48h client follow-ups completed.</p>
              )}
            </div>
          </div>
          <section className="dashboard-panel rounded-xl border border-sand-beige/70 bg-[#fffaf4] p-5 sm:p-6"><div className="flex items-center justify-between"><h3 className="text-base font-medium">Upcoming consultations</h3><Link href="/studio/consultations" className="text-xs text-coffee-brown hover:underline">View all →</Link></div><div className="mt-4 space-y-3">{upcomingConsultations.slice(0, 4).map((item) => <div key={item.id} className="flex items-center justify-between gap-3 rounded-lg bg-soft-cream px-3.5 py-3 text-xs"><div><strong>{item.clientName}</strong><p className="mt-1 text-dark-walnut/60">{item.typeLabel || 'Design consultation'}</p></div><span className="shrink-0 text-right text-dark-walnut/65">{new Date(item.date).toLocaleDateString()}<br/>{item.slot}</span></div>)}{!upcomingConsultations.length && <p className="rounded-lg bg-soft-cream p-4 text-xs text-dark-walnut/55">No consultations in the next seven days.</p>}</div></section>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="dashboard-panel rounded-xl border border-sand-beige/70 bg-[#fffaf4] p-5 sm:p-6"><div className="flex items-center justify-between"><h3 className="text-base font-medium">Recent activity</h3><Link href="/studio/leads" className="text-xs text-coffee-brown hover:underline">Open leads →</Link></div><div className="mt-4 space-y-3">{recentActivities.slice(0, 5).map((activity, index) => <div key={`${activity.lead.id}-${index}`} className="flex gap-3 text-xs"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-natural-wood"/><div className="min-w-0"><strong>{activity.lead.name}</strong><p className="mt-0.5 text-dark-walnut/65">{activity.action}</p><span className="text-[10px] text-dark-walnut/45">{activity.time}</span></div></div>)}{!recentActivities.length && <p className="text-xs text-dark-walnut/55">New lead activity will show here.</p>}</div></section>
          <section className="dashboard-panel rounded-xl border border-sand-beige/70 bg-[#fffaf4] p-5 sm:p-6"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-base font-medium">Lead sources</h3><p className="mt-1 text-xs text-dark-walnut/55">Where your enquiries are coming from</p></div><span className="rounded-full bg-warm-ivory px-3 py-1 text-[11px] text-dark-walnut/65">{totalLeads} total</span></div><div className="grid gap-3 sm:grid-cols-2">{leadSources.map(({ source, count }) => <div key={source} className="rounded-lg bg-soft-cream p-3"><div className="mb-2 flex justify-between gap-3 text-xs"><span className="truncate">{source}</span><span className="font-medium">{count}</span></div><div className="h-1.5 rounded-full bg-white"><div className="h-1.5 rounded-full bg-coffee-brown" style={{ width: `${totalLeads ? count / totalLeads * 100 : 0}%` }}/></div></div>)}</div></section>
        </div>

        <div className="dashboard-panel overflow-hidden rounded-xl border border-sand-beige/70 bg-[#fffaf4]">
          <div className="flex items-center justify-between border-b border-sand-beige px-5 py-4 sm:px-6">
            <h3 className="font-sans text-base font-medium tracking-tight text-dark-walnut sm:text-lg">
              Recent leads
            </h3>
            <Link
              href="/studio/leads"
              className="text-xs text-coffee-brown hover:underline font-medium flex items-center gap-1"
            >
              View all <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-sand-beige bg-[#f8f5ef] text-[10px] font-medium uppercase tracking-[0.12em] text-dark-walnut/65">
                  <th className="py-3 px-4">Ref ID</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Property</th>
                  <th className="py-3 px-4">Lead source</th>
                  <th className="py-3 px-4 text-right">Estimate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-beige/60">
                {leads.slice(0, 5).map((lead) => (
                  <tr key={lead.id} className="hover:bg-soft-cream transition-colors">
                    <td className="py-3.5 px-4 font-mono text-coffee-brown">{lead.id}</td>
                    <td className="py-3.5 px-4 font-medium text-dark-walnut">
                      <div>{lead.name}</div>
                      <div className="text-[11px] text-dark-walnut/55 font-normal">{lead.city}</div>
                    </td>
                    <td className="py-3.5 px-4 text-dark-walnut/80">{lead.property}</td>
                    <td className="py-3.5 px-4 text-dark-walnut/70">{lead.leadSource || 'Website'}</td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-dark-walnut">
                      {formatCurrency(lead.quoteAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </StudioLayout>
  );
}
