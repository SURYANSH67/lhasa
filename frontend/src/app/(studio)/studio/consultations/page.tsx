'use client';

import React, { useState, useEffect } from 'react';
import { CheckCircle2, MessageSquare, Search, Pencil, X } from 'lucide-react';
import { StudioLayout } from '@/components/studio/StudioLayout';
import { addLeadActivity, loadStudioLeads, saveStudioLeads } from '@/lib/studioLeads';

interface ConsultationItem {
  id: string;
  clientName: string;
  phone: string;
  email: string;
  type: string;
  typeLabel: string;
  date: string;
  slot: string;
  city: string;
  property: string;
  status: string;
  assignedDesigner: string;
}

const mockConsultations: ConsultationItem[] = [
  {
    id: 'LHASA-APT-8120',
    clientName: 'Sample Studio Visit — Noida',
    phone: '+91 84483 33561',
    email: 'care@lhasainteriors.com',
    type: 'studio',
    typeLabel: 'Studio Experience Center (Golden I)',
    date: '2026-12-12',
    slot: '11:30 AM - 01:00 PM',
    city: 'Noida',
    property: '3BHK Residence',
    status: 'Confirmed',
    assignedDesigner: 'Senior Interior Architect',
  },
  {
    id: 'LHASA-APT-7441',
    clientName: 'Sample Video Call — Gurugram',
    phone: '+91 90000 00105',
    email: 'care@lhasainteriors.com',
    type: 'video',
    typeLabel: 'Virtual 3D Design Consultation',
    date: '2026-12-14',
    slot: '02:30 PM - 04:00 PM',
    city: 'Gurugram',
    property: '4BHK Penthouse',
    status: 'Confirmed',
    assignedDesigner: 'Design Desk',
  },
];

export default function StudioConsultationsPage() {
  const [appointments, setAppointments] = useState<ConsultationItem[]>([]);
  const [search, setSearch] = useState('');
  const [editingAppointment, setEditingAppointment] = useState<ConsultationItem | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('lhasa_consultations');
      if (stored) {
        const parsed = JSON.parse(stored);
        const ids = new Set(parsed.map((c: ConsultationItem) => c.id));
        setAppointments([...parsed, ...mockConsultations.filter((m) => !ids.has(m.id))]);
      } else {
        setAppointments(mockConsultations);
      }
    } catch {
      setAppointments(mockConsultations);
    }
  }, []);

  const updateStatus = (id: string, newStatus: string) => {
    const target = appointments.find((item) => item.id === id);
    const updated = appointments.map((a) => (a.id === id ? { ...a, status: newStatus } : a));
    setAppointments(updated);
    try {
      localStorage.setItem('lhasa_consultations', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
    if (target) updateLinkedLead(target, `Consultation ${newStatus.toLowerCase()}`);
  };

  const saveAppointment = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingAppointment) return;
    const updated = appointments.map((appointment) =>
      appointment.id === editingAppointment.id ? editingAppointment : appointment
    );
    setAppointments(updated);
    try {
      localStorage.setItem('lhasa_consultations', JSON.stringify(updated));
    } catch (error) {
      console.error('Could not save consultation changes', error);
    }
    const previous = appointments.find((appointment) => appointment.id === editingAppointment.id);
    if (previous && (previous.date !== editingAppointment.date || previous.slot !== editingAppointment.slot)) updateLinkedLead(editingAppointment, `Consultation rescheduled to ${editingAppointment.date} at ${editingAppointment.slot}`);
    if (previous?.assignedDesigner !== editingAppointment.assignedDesigner) updateLinkedLead(editingAppointment, `Consultation assigned to ${editingAppointment.assignedDesigner}`);
    setEditingAppointment(null);
  };

  function updateLinkedLead(appointment: ConsultationItem, action: string) {
    const leads = loadStudioLeads();
    const match = leads.find((lead) => lead.id === (appointment as ConsultationItem & { linkedLeadId?: string }).linkedLeadId || lead.phone.replace(/\D/g, '') === appointment.phone.replace(/\D/g, ''));
    if (match) saveStudioLeads(leads.map((lead) => lead.id === match.id ? addLeadActivity(lead, action) : lead));
  }

  const filtered = appointments.filter(
    (a) =>
      a.clientName.toLowerCase().includes(search.toLowerCase()) ||
      a.phone.includes(search) ||
      a.id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <StudioLayout>
      <div className="mx-auto w-full max-w-7xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-sans text-2xl font-medium tracking-[-0.03em] text-dark-walnut sm:text-3xl">
              Consultation Schedule
            </h2>
            <p className="mt-1 text-sm text-dark-walnut/65">
              Appointments submitted via `/consultation` (Studio, Video, or On-Site Measurement visits).
            </p>
          </div>
          <span className="text-xs font-mono text-coffee-brown bg-white border border-sand-beige px-3.5 py-2 rounded-full">
            Total Bookings: {appointments.length}
          </span>
        </div>

        <div className="bg-white border border-sand-beige rounded-xl p-4">
          <div className="relative w-full max-w-sm">
            <Search className="w-4 h-4 text-dark-walnut/40 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search appointment by name or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 editorial-input rounded-lg text-xs"
            />
          </div>
        </div>

        <div className="grid gap-3 xl:hidden">
          {filtered.map((apt) => (
            <article key={apt.id} className="rounded-lg border border-sand-beige/70 bg-white p-4">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="mb-1 text-[10px] font-medium uppercase tracking-[0.12em] text-coffee-brown">{apt.id}</p>
                  <h3 className="m-0 font-sans text-base font-medium text-dark-walnut">{apt.clientName}</h3>
                  <a href={`tel:${apt.phone}`} className="mt-0.5 block text-xs text-dark-walnut/65">{apt.phone}</a>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide ${apt.status === 'Confirmed' ? 'bg-muted-olive/15 text-muted-olive' : 'bg-warm-ivory text-dark-walnut border border-sand-beige'}`}>
                  {apt.status}
                </span>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-sand-beige/70 py-3 text-xs">
                <div className="col-span-2"><dt className="mb-0.5 text-[10px] uppercase tracking-wide text-dark-walnut/50">Format</dt><dd className="m-0 text-dark-walnut/85">{apt.typeLabel || apt.type}</dd></div>
                <div><dt className="mb-0.5 text-[10px] uppercase tracking-wide text-dark-walnut/50">Date &amp; time</dt><dd className="m-0 text-dark-walnut/85">{apt.date}<br />{apt.slot}</dd></div>
                <div><dt className="mb-0.5 text-[10px] uppercase tracking-wide text-dark-walnut/50">Property</dt><dd className="m-0 text-dark-walnut/85">{apt.property}</dd></div>
              </dl>
              <div className="flex flex-wrap gap-2 border-t border-sand-beige/70 pt-3">
                <button type="button" onClick={() => setEditingAppointment({ ...apt })} className="inline-flex items-center gap-1.5 rounded-full border border-sand-beige px-3.5 py-2 text-xs font-medium text-coffee-brown transition hover:border-coffee-brown">
                  <Pencil className="h-3.5 w-3.5" /> Edit booking
                </button>
                {apt.status !== 'Completed' ? (
                  <button type="button" onClick={() => updateStatus(apt.id, 'Completed')} className="inline-flex items-center gap-1.5 rounded-full bg-coffee-brown px-3.5 py-2 text-xs font-medium text-white transition hover:bg-dark-walnut">
                    <CheckCircle2 className="h-4 w-4" /> Mark complete
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted-olive/10 px-3.5 py-2 text-xs font-medium text-muted-olive"><CheckCircle2 className="h-4 w-4" /> Completed</span>
                )}
                <a href={`https://wa.me/${apt.phone.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-sand-beige px-3.5 py-2 text-xs font-medium text-coffee-brown transition hover:border-coffee-brown" aria-label={`Message ${apt.clientName} on WhatsApp`}>
                  <MessageSquare className="h-4 w-4" /> WhatsApp
                </a>
              </div>
            </article>
          ))}
          {filtered.length === 0 && <p className="rounded-lg border border-dashed border-sand-beige p-8 text-center text-sm text-dark-walnut/60">No consultations match your search.</p>}
        </div>

        <div className="hidden overflow-hidden rounded-lg border border-sand-beige/70 bg-white xl:block">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-sand-beige bg-warm-ivory/50 text-dark-walnut/75 uppercase font-mono">
                  <th className="py-3.5 px-4">Booking ID</th>
                  <th className="py-3.5 px-4">Client</th>
                  <th className="py-3.5 px-4">Format</th>
                  <th className="py-3.5 px-4">Date &amp; Slot</th>
                  <th className="py-3.5 px-4">Property</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-beige/60">
                {filtered.map((apt) => (
                  <tr key={apt.id} className="hover:bg-soft-cream transition-colors">
                    <td className="py-3.5 px-4 font-mono font-medium text-coffee-brown">{apt.id}</td>
                    <td className="py-3.5 px-4 font-medium text-dark-walnut">
                      <div>{apt.clientName}</div>
                      <div className="text-[11px] text-dark-walnut/55 font-normal">{apt.phone}</div>
                    </td>
                    <td className="py-3.5 px-4 text-dark-walnut/85">{apt.typeLabel || apt.type}</td>
                    <td className="py-3.5 px-4 font-mono text-dark-walnut/80">
                      <div>{apt.date}</div>
                      <div className="text-[10px] text-dark-walnut/60">{apt.slot}</div>
                    </td>
                    <td className="py-3.5 px-4 text-dark-walnut/80">{apt.property}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                          apt.status === 'Confirmed'
                            ? 'bg-muted-olive/15 text-muted-olive'
                            : 'bg-warm-ivory text-dark-walnut border border-sand-beige'
                        }`}
                      >
                        {apt.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button type="button" onClick={() => setEditingAppointment({ ...apt })} className="inline-flex items-center gap-1.5 rounded-full border border-sand-beige px-3 py-1.5 text-[11px] font-medium text-coffee-brown transition hover:border-coffee-brown">
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </button>
                        {apt.status !== 'Completed' ? (
                          <button
                            type="button"
                            onClick={() => updateStatus(apt.id, 'Completed')}
                            className="inline-flex items-center gap-1.5 rounded-full bg-coffee-brown px-3 py-1.5 text-[11px] font-medium text-white transition hover:bg-dark-walnut"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-olive"><CheckCircle2 className="h-4 w-4" /> Done</span>
                        )}
                        <a
                          href={`https://wa.me/${apt.phone.replace(/[^0-9]/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-sand-beige px-3 py-1.5 text-[11px] font-medium text-coffee-brown transition hover:border-coffee-brown"
                          aria-label={`Message ${apt.clientName} on WhatsApp`}
                        >
                          <MessageSquare className="h-3.5 w-3.5" /> WhatsApp
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {editingAppointment && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-dark-walnut/45 p-4 backdrop-blur-[2px]" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditingAppointment(null); }}>
            <form onSubmit={saveAppointment} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-sand-beige bg-soft-cream shadow-2xl">
              <div className="flex items-start justify-between gap-4 border-b border-sand-beige px-5 py-4 sm:px-6">
                <div>
                  <p className="mb-1 text-[10px] font-medium uppercase tracking-[0.15em] text-coffee-brown">Edit consultation</p>
                  <h3 className="m-0 font-sans text-lg font-medium text-dark-walnut">{editingAppointment.id}</h3>
                </div>
                <button type="button" onClick={() => setEditingAppointment(null)} className="rounded-full p-2 text-dark-walnut/60 transition hover:bg-warm-ivory hover:text-dark-walnut" aria-label="Close edit form"><X className="h-5 w-5" /></button>
              </div>
              <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-6">
                {([
                  ['clientName', 'Client name'],
                  ['phone', 'Phone'],
                  ['email', 'Email'],
                  ['typeLabel', 'Consultation format'],
                  ['date', 'Date'],
                  ['slot', 'Time slot'],
                  ['city', 'City'],
                  ['property', 'Property'],
                  ['assignedDesigner', 'Assigned designer'],
                ] as const).map(([key, label]) => (
                  <label key={key} className="block text-xs font-medium text-dark-walnut/75">
                    {label}
                    <input
                      type={key === 'date' ? 'date' : key === 'email' ? 'email' : 'text'}
                      value={editingAppointment[key]}
                      onChange={(event) => setEditingAppointment({ ...editingAppointment, [key]: event.target.value })}
                      className="mt-1.5 w-full rounded-lg editorial-input px-3 py-2.5 text-sm"
                    />
                  </label>
                ))}
                <label className="block text-xs font-medium text-dark-walnut/75">
                  Status
                  <select value={editingAppointment.status} onChange={(event) => setEditingAppointment({ ...editingAppointment, status: event.target.value })} className="mt-1.5 w-full rounded-lg editorial-input px-3 py-2.5 text-sm">
                    <option>Confirmed</option>
                    <option>Pending</option>
                    <option>Completed</option>
                    <option>Cancelled</option>
                  </select>
                </label>
              </div>
              <div className="flex flex-col-reverse gap-2 border-t border-sand-beige px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                <button type="button" onClick={() => setEditingAppointment(null)} className="rounded-full border border-sand-beige px-4 py-2.5 text-sm font-medium text-dark-walnut transition hover:border-coffee-brown">Cancel</button>
                <button type="submit" className="rounded-full bg-coffee-brown px-5 py-2.5 text-sm font-medium text-white transition hover:bg-dark-walnut">Save changes</button>
              </div>
            </form>
          </div>
        )}
      </div>
    </StudioLayout>
  );
}
