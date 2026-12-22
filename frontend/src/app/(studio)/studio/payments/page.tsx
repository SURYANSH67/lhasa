'use client';

import {useEffect,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {Download,RefreshCw,Wallet} from 'lucide-react';
import {StudioLayout} from '@/components/studio/StudioLayout';
import {PageHeading,Sections} from '@/components/studio/WorkspaceControls';
import type {PaymentRow} from '@/lib/vastuPaymentHistory';
import {istDate,paymentCsv,summary} from '@/lib/paymentSummary';

const currency=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0});
const money=(paise:number)=>currency.format(paise/100);
const date=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'});
const field='min-w-0 rounded-lg border border-sand-beige bg-white px-3 py-2 text-sm';
const button='inline-flex items-center justify-center gap-2 rounded-lg bg-coffee-brown px-4 py-2 text-white disabled:opacity-50';
const statuses=['Successful','Pending','Failed','Refund','Setup failed','Cancelled'];

export default function Payments(){
  const [mode,setMode]=useState('Live');
  const [rows,setRows]=useState<PaymentRow[]|null>(null);
  const [locked,setLocked]=useState(false);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [revision,refresh]=useState(0);
  const [query,setQuery]=useState('');
  const [status,setStatus]=useState('');
  const [from,setFrom]=useState('');
  const [to,setTo]=useState('');
  const [limit,setLimit]=useState(25);
  const reset=()=>{setQuery('');setStatus('');setFrom('');setTo('');setLimit(25)};
  useEffect(()=>{
    const controller=new AbortController();
    setRows(null);setError('');
    fetch('/api/vastu-bookings/payments?mode='+mode.toLowerCase(),{cache:'no-store',signal:controller.signal}).then(async response=>{
      const result=await response.json();
      if(controller.signal.aborted) return;
      if(response.status===401){setLocked(true);return;}
      if(!response.ok || result.test!==(mode==='Test')) throw Error();
      setRows(result.rows);
    }).catch(()=>{if(!controller.signal.aborted) setError('Unable to load payments. Refresh or sign in again.')});
    return ()=>controller.abort();
  },[mode,revision]);

  async function unlock(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const accessKey=new FormData(e.currentTarget).get('key');
    setBusy(true);setError('');
    try{
      const res=await fetch('/api/vastu-review-session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({accessKey})});
      if(!res.ok){setError((await res.json()).error);return;}
      setLocked(false);refresh(n=>n+1);
    } catch {setError('Unable to unlock payments. Try again.');}
    finally {setBusy(false);}
  }
  const totals=summary(rows||[]);
  const term=query.trim().toLowerCase();
  const filtered=(rows||[]).filter(r=>(!status||status===r.status)
    && (!from||!!r.time && istDate(r.time)>=from) && (!to||!!r.time && istDate(r.time)<=to)
    && [r.customer,r.phone,r.booking,r.order,r.payment,r.refund,r.type].some(v=>v.toLowerCase().includes(term)));
  function download(){
    const url=URL.createObjectURL(new Blob([paymentCsv(filtered,mode)],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');
    a.href=url;a.download='vastu-'+mode.toLowerCase()+'-'+istDate(Date.now())+'.csv';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <StudioLayout><div className="mx-auto max-w-7xl space-y-5">
    <PageHeading title="Payments" description="Vastu consultation fees and processed refunds in Indian rupees.">
      <Link href="/studio/vastu-consultations" className="text-coffee-brown underline underline-offset-4">View bookings →</Link>
    </PageHeading>
    {error && <p role="alert" className="text-red-800">{error}</p>}
    {locked ? <form onSubmit={unlock} className="max-w-md space-y-4 rounded-xl border border-sand-beige bg-white p-5">
      <label className="block">Studio access key<input required name="key" type="password" className={field+' mt-2 block w-full'}/></label>
      <button disabled={busy} className={button}>Unlock payments</button>
    </form>:<>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Sections label="Payment mode" value={mode} options={['Live','Test']} onChange={v=>{if(v!==mode){setRows(null);reset();setMode(v)}}}/>
        <button className="flex items-center gap-2" onClick={()=>refresh(n=>n+1)}><RefreshCw size={16}/>Refresh</button>
      </div>
      {mode==='Test' && <p className="rounded-lg bg-amber-50 p-3 text-amber-900">Test transactions only. These amounts are excluded from live collections.</p>}
      {!rows && !error && <p role="status">Loading payments…</p>}
      {rows && <>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {([['Total received',totals.gross],['Received today',totals.day],['This month',totals.month],['Refunded',totals.refunds]] as const).map(([label,value])=>
            <div key={label} className="rounded-xl border border-sand-beige bg-white p-4"><div className="text-muted-olive">{label}</div><strong className="mt-2 block break-words text-2xl font-medium sm:text-3xl">{money(value)}</strong></div>)}
        </div>
        <div className="flex flex-wrap items-center gap-2"><Wallet size={18}/>After refunds <strong>{money(totals.net)}</strong><span className="text-sm text-muted-olive">Before gateway fees. Dates use Studio verification time (IST).</span></div>
        {!!totals.undated && <p className="text-sm">{totals.undated} older payment(s) have no verification date and appear only in all-time totals.</p>}
        <section className="rounded-xl border border-sand-beige bg-white">
          <div className="space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl">Transaction history ({filtered.length})</h2>
              <button className={button} disabled={!filtered.length} onClick={download}><Download size={16}/>Export CSV</button>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <input aria-label="Search payments" className={field+' w-full sm:w-auto sm:flex-1'} type="search" placeholder="Name, phone or reference" value={query} onChange={e=>setQuery(e.target.value)}/>
              <select aria-label="Payment status" className={field} value={status} onChange={e=>setStatus(e.target.value)}>
                <option value="">All statuses</option>{statuses.map(s=><option key={s}>{s}</option>)}
              </select>
              <label className="text-sm">From<input className={field+' block'} type="date" value={from} max={to} onChange={e=>setFrom(e.target.value)}/></label>
              <label className="text-sm">To<input className={field+' block'} type="date" value={to} min={from} onChange={e=>setTo(e.target.value)}/></label>
              <button className="py-2 text-sm underline" onClick={reset}>Clear</button>
            </div>
          </div>
          <div className="divide-y divide-sand-beige border-t border-sand-beige">
            {filtered.slice(0,limit).map(r=><details key={[r.booking,r.payment,r.refund,r.status].join(':')} className="p-4 sm:px-5">
              <summary className="cursor-pointer">
                <span className="inline-grid w-[92%] grid-cols-2 items-center gap-3 align-middle lg:grid-cols-[2fr_2fr_2fr_1fr_1fr]">
                  <strong className="break-words">{r.customer}</strong><span>{r.type}</span>
                  <span className="text-sm text-muted-olive">{r.time?date.format(r.time):'Date unavailable'}</span>
                  <span className={'w-fit rounded-md px-2 py-1 text-sm '+(r.status==='Successful'?'bg-green-50 text-green-900':r.status.includes('ailed')?'bg-red-50 text-red-900':'bg-[#f4eff5]')}>{r.status}</span>
                  <strong className="lg:text-right">{r.status==='Refund'?'−':''}{money(r.amount)}</strong>
                </span>
              </summary>
              <div className="mt-3 grid gap-2 break-all rounded-lg bg-[#faf8fa] p-4 text-sm sm:grid-cols-2">
                <span>Phone · {r.phone}</span><span>Booking · {r.bookingStatus}</span>
                <span>Reference · {r.booking}</span><span>Order · {r.order||'—'}</span>
                {r.payment && <span>Payment · {r.payment}</span>}{r.refund && <span>Refund · {r.refund}</span>}
              </div>
            </details>)}
            {!filtered.length && <p className="p-8 text-center text-muted-olive">{rows.length?'No matching transactions.':'No '+mode.toLowerCase()+' transactions yet.'}</p>}
            {filtered.length>limit && <button className="w-full py-3 text-coffee-brown" onClick={()=>setLimit(n=>n+25)}>Show more</button>}
          </div>
        </section>
      </>}
    </>}
  </div></StudioLayout>;
}
