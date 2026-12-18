'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { forget, savedPlans } from '@/lib/floorplan/projects';
import { projectUrl, designTools } from '@/lib/designTools';
import { allowance, money } from '@/lib/studio';
import { roomTypes, reviewZones, zone } from '@/components/website/RoomAllocation';
import { createVastuFindings } from '@/lib/vastu';
import type { Geometry } from '@/lib/floorplan/types';
function Summary({ id, g }: { id: string; g: Geometry }) {
  const [status, setStatus] = useState('No booking on this device');
  useEffect(() => {
    let active = true;
    const ref = localStorage.getItem('lhasa-consultation-' + id);
    if (!ref) return;
    setStatus('Checking consultation…');
    fetch('/api/vastu-consultation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ref }),
    })
      .then(async (res) => {
        if (!res.ok) throw Error();
        const data = await res.json();
        if (active)
          setStatus(
            data.test ? 'Test booking' : data.paid ? 'Paid ₹99' : data.pending ? 'Pending' : 'Unverified',
          );
      })
      .catch(() => {
        if (active) setStatus('Status unavailable');
      });
    return () => {
      active = false;
    };
  }, [id]);
  try {
    const d = JSON.parse(localStorage.getItem('lhasa-design-' + id) || 'null');
    const state = JSON.parse(localStorage.getItem('lhasa-rooms-' + id) || 'null');
    let score = null;
    if (state) {
      const { assigned, north } = state;
      const types = roomTypes(g, assigned);
      score = createVastuFindings(
        {
          ...{ kitchen: '', master: '', pooja: '', living: '', bathroom: '', toilet:'' },
          ...reviewZones(g, assigned, north),
        },
        g.rooms.map((r) => ({ id: r.id, use: types[r.id], direction: zone(g, r, north) })),
      ).score;
    }
    return (
      <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
        {Object.entries({
          'Vastu alignment': score == null ? 'Awaiting review' : score + '%',
          Design: d ? d.items.length + ' items' : 'Not started',
          'Item allowance': d ? money(allowance(d).total) : '—',
          Consultation: status,
        }).map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-stone-600">{label}</dt>
            <dd className="font-medium text-coffee-brown">{value}</dd>
          </div>
        ))}
      </dl>
    );
  } catch {
    return <p>Open the drawing to review saved details.</p>;
  }
}
export default function Projects() {
  const [plans, setPlans] = useState<Awaited<ReturnType<typeof savedPlans>>>();
  const [error, setError] = useState('');
  useEffect(() => {
    savedPlans()
      .then(setPlans)
      .catch(() => setError('This browser could not open project storage.'));
  }, []);
  async function remove(key: string) {
    if (!confirm('Remove this drawing and its design edits from this browser? Server copies will remain.'))
      return;
    try {
      await forget(key);
      for (const name of ['lhasa-design-' + key, 'lhasa-design-' + key + '-symbols', 'lhasa-rooms-' + key])
        localStorage.removeItem(name);
      setPlans((old) => old?.filter((p) => p.key !== key));
    } catch {
      setError('Could not remove the local project.');
    }
  }
  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-6 pb-24 pt-32">
      <h1 className="text-4xl">My Projects</h1>
      <p className="my-4 text-stone-600">
        Recognised floor plans saved in this browser. Clearing site data removes local copies and edits.
      </p>
      <div className="mb-8 flex flex-wrap gap-3">
        {designTools.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className="rounded-full border border-sand-beige bg-white px-4 py-2 text-sm text-coffee-brown"
          >
            {t.name}
          </Link>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      {!plans && !error && <p>Opening projects…</p>}
      {plans?.length === 0 && (
        <p className="rounded-xl bg-warm-ivory p-6">
          No saved drawings yet. Upload a plan and run room detection in either planner to save your first
          project.
        </p>
      )}
      {plans?.map(({ file, result, key }) => (
        <article
          key={key}
          className="mb-4 flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-sand-beige bg-white p-6"
        >
          <div className="min-w-0">
            <h2 className="break-all text-xl">{file.name}</h2>
            <Summary id={key} g={result.geometry} />
            <p className="text-sm text-stone-600">
              {result.geometry.rooms.length} rooms ·{' '}
              {result.project ? 'Private server and browser' : 'On this device'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <Link
              className="rounded-full border border-sand-beige px-4 py-3"
              href={projectUrl('vastu-planner', key)}
            >
              Review Vastu
            </Link>
            <Link
              className="rounded-full bg-coffee-brown px-4 py-3 text-white"
              href={projectUrl('interior-designer', key)}
            >
              Edit in 2D & 3D
            </Link>
            <button className="text-xs underline" onClick={() => remove(key)}>
              Remove locally
            </button>
          </div>
        </article>
      ))}
    </main>
  );
}
