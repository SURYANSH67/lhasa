'use client';
import { useState } from 'react';
import type { Policy } from '@/lib/projectPolicy';

export function PolicyEditor() {
  const [key,setKey] = useState('');
  const [p,set] = useState<Policy>();
  const [message,report] = useState('');
  const [busy,lock] = useState(false);
  async function update() {
    lock(true);
    try {
      const res = await fetch('/api/project-policy?admin', {
        method:p?'PUT':'GET', headers:{'x-policy-key':key,'Content-Type':'application/json'},
        body:p ? JSON.stringify(p) : undefined, cache:'no-store'
      });
      const data = await res.json();
      if (!res.ok) return report(data.error);
      if (!p) set(data);
      report(p ? 'Saved. Only checked sections are public.' : '');
    } catch { report('Connection failed. Please retry.'); }
    finally { lock(false); }
  }
  return <section className="rounded-xl border border-sand-beige bg-white p-5 text-sm">
    <h2 className="text-xl">Delivery &amp; EMI settings</h2>
    <form className="mt-4 space-y-4" onSubmit={e=>{e.preventDefault();update();}}>
      {!p ? <label>Studio policy key<input className="mt-2 block w-full max-w-sm rounded-lg border p-2" type="password" required value={key} onChange={e=>setKey(e.target.value)}/></label> :
      <>
        <p>Unchecked sections stay in draft. Uncheck and save to withdraw published terms.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {(['standard','extended','limit'] as const).map((k,i)=><label key={k}>{['Standard days','Extended days','Standard woodwork below (₹ lakh)'][i]}
            <input type="number" required min={1} max={999} className="block w-full rounded border p-2" value={p[k] || ''} onChange={e=>set({...p,[k]:Number(e.target.value),deliveryApproved:false})}/>
          </label>)}
        </div>
        {(['exclusions','compensation'] as const).map(k=><label className="block" key={k}>{k==='exclusions'?'Exclusions and schedule changes':'Delay compensation, limits and claim process'}
          <textarea className="block w-full rounded border p-2" required={p.deliveryApproved} maxLength={2000} value={p[k]} onChange={e=>set({...p,[k]:e.target.value,deliveryApproved:false})}/>
        </label>)}
        <label className="block"><input type="checkbox" checked={p.deliveryApproved} onChange={e=>set({...p,deliveryApproved:e.target.checked})}/> Publish studio-approved delivery commitment and terms</label>
        <label className="block">Partner, rates, eligibility, fees and repayment periods
          <textarea className="block w-full rounded border p-2" required={p.financeApproved} maxLength={2000} value={p.financing} onChange={e=>set({...p,financing:e.target.value,financeApproved:false})}/>
        </label>
        <label className="block"><input type="checkbox" checked={p.financeApproved} onChange={e=>set({...p,financeApproved:e.target.checked})}/> Publish lender-confirmed EMI terms</label>
      </>}
      <button disabled={busy} className="rounded-full bg-coffee-brown px-5 py-2 text-white">{p?'Save settings':'Unlock'}</button>
      <p role="status">{message}</p>
    </form>
  </section>;
}
