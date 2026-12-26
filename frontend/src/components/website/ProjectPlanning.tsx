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

const plannerHeading = 'font-sans text-lg font-semibold text-[#4c3453]';

export function Delivery({terms=false, compact=false}:{terms?:boolean; compact?:boolean}) {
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
    <section className={compact ? 'mt-6 rounded-3xl bg-[#fffdfb] p-5 text-left font-sans text-sm leading-relaxed text-dark-walnut sm:p-8' : 'scroll-mt-28 py-6 text-left text-base leading-relaxed text-dark-walnut'}>
      <h2 className={compact ? plannerHeading : 'font-serif text-xl text-coffee-brown'}>Project delivery</h2>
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

export function PaymentPlanner({total}:{total:number}) {
  const [amount,setAmount] = useState(String(total));
  const [rate,setRate] = useState('');
  const [months,setMonths] = useState('');
  const fields = [
    {value:amount, change:setAmount, label:'Amount to finance (₹)'},
    {value:rate, change:setRate, label:'Annual interest (%)'},
    {value:months, change:setMonths, label:'Repayment period (months)'},
  ];
  const valid = +amount>0 && Number.isFinite(+amount) && rate!=='' && +rate>=0 && Number.isFinite(+rate) && Number.isSafeInteger(+months) && +months>0;
  const emi = valid ? monthlyPayment(+amount,+rate,+months) : NaN;
  return (
    <details id="emi" className="mt-6 scroll-mt-28 rounded-3xl bg-[#fffdfb] px-5 py-4 text-left font-sans text-sm leading-relaxed text-dark-walnut sm:px-8">
      <summary className="cursor-pointer py-2 font-medium text-coffee-brown">
        EMI calculator (optional) · Illustrative estimates only
      </summary>
      <p className="mt-2">
        Adjust the amount and enter your own rate and repayment period. This example excludes fees and is not a financing offer or loan approval.
      </p>
      <div className="my-5 grid gap-3 sm:grid-cols-3">
        {fields.map(({value,change,label},i) => (
          <label key={label} className="text-sm font-medium">{label}
            <input type="number" min={i===2?1:0} step={i===2?1:'any'} className="mt-1 block w-full rounded-xl border border-sand-beige bg-white p-3 text-base font-normal" value={value} onChange={e=>change(e.target.value)}/>
          </label>
        ))}
      </div>
      <output className="block text-sm font-medium text-coffee-brown">
        {Number.isFinite(emi)
          ? 'Illustrative monthly instalment ₹' + emi.toLocaleString('en-IN',{maximumFractionDigits:2})
          : 'Enter an amount, annual rate and whole number of months.'}
      </output>
    </details>
  );
}
