'use client';
import { useState,useEffect } from 'react';

type Staff={id:string;name:string;email:string;active:number};
const path='/api/studio/employees';
export function EmployeeAccess(){
  const [items,setItems]=useState<Staff[]>([]);
  const [message,setMessage]=useState('Loading staff…');
  const [busy,setBusy]=useState(false);
  async function load(){
    try {
      const res=await fetch(path,{cache:'no-store'});
      if(!res.ok) throw Error();
      const {employees}=await res.json();
      setItems(employees);
      setMessage(employees.length?'':'No staff accounts have been provisioned.');
    } catch {setMessage('Could not load staff accounts. Please refresh.');}
  }
  useEffect(()=>{void load();},[]);
  async function change(item:Staff){
    if(!confirm(item.active?'Disable access for '+item.email+' and end all their sessions?':'Enable access for '+item.email+'?')) return;
    setBusy(true);
    try{
      const res=await fetch(path,{method:'PATCH',headers:{'Content-Type':'application/json','X-Studio-Request':'1'},body:JSON.stringify({id:item.id,active:!item.active})});
      if(!res.ok) throw Error();
      await load();
    } catch {setMessage('Could not update staff access. Refresh and try again.');}
    finally {setBusy(false);}
  }
  return <section className="rounded-xl border border-sand-beige bg-white p-5">
    <h2 className="text-xl">Staff sign-in access</h2>
    <p className="my-2 text-sm" role="status">{message}</p>
    {items.map(item=><div key={item.id} className="flex flex-wrap items-center gap-3 border-t py-3 text-sm">
      <span className="mr-auto break-all">{item.name} · {item.email}</span>
      <span>{item.active?'Active':'Disabled'}</span>
      <button type="button" disabled={busy} onClick={()=>change(item)} className="underline">{item.active?'Disable access':'Enable access'}</button>
    </div>)}
  </section>;
}
