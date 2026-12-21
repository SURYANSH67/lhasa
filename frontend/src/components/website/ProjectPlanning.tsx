'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { monthlyPayment, type PublishedPolicy } from '@/lib/projectPolicy';

let pending: Promise<PublishedPolicy> | undefined;
export function usePolicy() {
  const [policy,set] = useState<PublishedPolicy>({});
  useEffect(()=>{
    pending ??= fetch('/api/project-policy',{cache:'no-store'})
      .then(r=>r.ok?r.json():{}).catch(()=>({})).finally(()=>{pending=undefined;});
    pending.then(set);
  },[]);
  return policy;
}

export function Delivery({terms=false}:{terms?:boolean}) {
  const {delivery:d,financing} = usePolicy();
  const summary = <>
    <p className="mt-2">{d ? 'Your delivery schedule depends on the agreed scope.' : 'Ask the studio for a written delivery date based on your scope, finishes and site readiness.'}</p>
    {d && <dl className="my-4 grid gap-4 sm:grid-cols-3">
      <div><dt className="font-semibold">Standard · {d.standard} days</dt><dd>Standard modular work with woodwork below ₹{d.limit} lakh.</dd></div>
      <div><dt className="font-semibold">Extended · {d.extended} days</dt><dd>Additional painting, flooring, lighting or premium finishes.</dd></div>
      <div><dt className="font-semibold">Custom · By project</dt><dd>Civil work, demolition, plumbing or bespoke interiors.</dd></div>
    </dl>}
  </>;

  if (!terms) return (
    <section className="scroll-mt-28 py-6 text-left text-base leading-relaxed text-dark-walnut">
      <h2 className="font-serif text-xl text-coffee-brown">Project delivery</h2>
      {summary}
      <Link href="/terms#delivery" className="mt-2 inline-block text-sm text-coffee-brown underline underline-offset-4">Delivery conditions and exclusions</Link>
    </section>
  );

  return <>
    <section id="delivery" className="scroll-mt-28 space-y-2 py-6">
      <h2 className="font-serif text-xl text-deep-espresso">4. Delivery and Delays</h2>
      {summary}
      <p>Before the delivery period begins, we confirm written design approval, the final scope, approved materials, required payments, site readiness, permissions and access. Check your agreement for the applicable category and start date.</p>
      <p className="whitespace-pre-line">Schedule changes. {d?.exclusions || 'Changes to the design, delayed approvals or payments, restricted access and unfinished work by other contractors can affect handover. Ask for any revised dates in writing.'}</p>
      <p className="whitespace-pre-line">Delay compensation. {d?.compensation || 'If handover is delayed, contact the studio with your project reference and agreed date. Your signed agreement sets out any exclusions, compensation and claim procedure.'}</p>
    </section>
    <section className="space-y-2 py-6">
      <h2 className="font-serif text-xl text-deep-espresso">5. Financing and EMI</h2>
      <p className="whitespace-pre-line">{financing || 'Check availability, eligibility, rates, fees and repayment periods with the lender before applying.'} Calculator results are illustrative and do not constitute loan approval.</p>
    </section>
  </>;
}

export function PaymentPlanner({total}:{total?:number}) {
  const {financing} = usePolicy();
  const [amount,setAmount] = useState(total ? String(Math.round(total)) : '');
  const [rate,setRate] = useState('');
  const [months,setMonths] = useState('');
  const fields = [
    {value:amount, change:setAmount, label:'Amount to finance (₹)'},
    {value:rate, change:setRate, label:'Annual interest (%)'},
    {value:months, change:setMonths, label:'Repayment period (months)'},
  ];
  const valid = +amount>0 && Number.isFinite(+amount) && rate!=='' && +rate>=0 && Number.isFinite(+rate) && Number.isSafeInteger(+months) && +months>0;
  const emi = valid ? monthlyPayment(+amount,+rate,+months) : NaN;
  return <section id="emi" className="mt-8 scroll-mt-28 rounded-3xl bg-[#fffdfb] p-5 text-left text-dark-walnut sm:p-8">
    <h2 className="font-serif text-2xl text-coffee-brown">Beautiful interiors. Flexible payments.</h2>
    <p className="mt-2 whitespace-pre-line">{financing || 'Explore monthly payments using your own figures. Ask the studio about financing availability and lender eligibility.'}</p>
    <div className="my-5 grid gap-3 sm:grid-cols-3">
      {fields.map(({value,change,label},i)=>
        <label key={label} className="text-sm">{label}
          <input type="number" min={i===2?1:0} step={i===2?1:'any'} className="mt-1 block w-full rounded-xl border border-sand-beige bg-white p-3 text-base" value={value} onChange={e=>change(e.target.value)}/>
        </label>)}
    </div>
    <output className="text-lg text-coffee-brown">{Number.isFinite(emi) ? 'Estimated monthly instalment ₹'+emi.toLocaleString('en-IN',{maximumFractionDigits:2}) : 'Enter an amount, annual rate and whole number of months.'}</output>
    <p className="mb-4 text-sm">Illustrative monthly payments exclude fees. A lender must confirm the final terms.</p>
    <a className="text-coffee-brown underline underline-offset-4" href="https://wa.me/918448333561?text=I%20would%20like%20financing%20assistance%20for%20my%20interior%20project.">Request financing assistance on WhatsApp ↗</a>
    <Delivery/>
  </section>;
}
