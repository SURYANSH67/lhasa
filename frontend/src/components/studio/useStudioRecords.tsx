'use client';

import { useEffect, useRef, useState } from 'react';
import { normalizeLead, STUDIO_LEADS_KEY } from '@/lib/studioLeads';
import { initialMockLeads, type StudioLead } from '@/lib/studioMockData';

const endpoint = '/api/studio/leads';
const samples = new Set(initialMockLeads.map(lead=>lead.id));

function browserRecords(): StudioLead[] {
  try {
    const entries: StudioLead[] = JSON.parse(localStorage.getItem(STUDIO_LEADS_KEY) || '[]');
    return entries.filter(item=>!samples.has(item.id) && item.revision===undefined).map(normalizeLead);
  } catch { return []; }
}

export function useStudioRecords() {
  const [leads,setLeads] = useState<StudioLead[]>([]);
  const [notice,setNotice] = useState('Loading enquiries…');
  const busy = useRef(false);
  useEffect(()=>{
    const controller = new AbortController();
    fetch(endpoint,{cache:'no-store',signal:controller.signal}).then(async res=>{
      if (!res.ok) throw new Error();
      const records: StudioLead[] = (await res.json()).leads;
      const ids = new Set(records.map(item=>item.id));
      setLeads(current=>[...records.map(normalizeLead), ...current.filter(item=>!ids.has(item.id))]);
      setNotice('');
    }).catch(()=>{
      if (!controller.signal.aborted) setNotice('Unable to load shared enquiries. Refresh or sign in again.');
    });
    setLeads(browserRecords());
    return ()=>controller.abort();
  },[]);

  async function commit(updated: StudioLead[]) {
    const next = updated.find((item,i)=>item!==leads[i]);
    if (!next) return;
    if (busy.current) {
      window.alert('Another edit is being saved. Please retry this change.');
      return;
    }
    busy.current=true;
    setNotice('Saving…');
    try {
      if (next.revision===undefined) {
        const other = browserRecords().filter(item=>item.id!==next.id);
        localStorage.setItem(STUDIO_LEADS_KEY,JSON.stringify([next,...other]));
      } else {
        const res = await fetch(endpoint,{method:'PATCH',headers:{'Content-Type':'application/json','X-Studio-Request':'1'},body:JSON.stringify(next)});
        const result = await res.json();
        if (!res.ok) { setNotice(result.error || 'Unable to save changes.'); return; }
        Object.assign(next,{revision:result.revision,history:result.history});
      }
      setLeads(current=>current.map(item=>item.id===next.id ? next : item));
      setNotice('');
      return next;
    } catch { setNotice('Unable to save changes. Check your connection and retry.'); }
    finally { busy.current=false; }
  }
  const message = notice || (leads.some(item=>item.revision===undefined) ? 'Includes records stored only in this browser.' : '');
  const banner = message ? <div role="status" className="mx-auto mb-3 max-w-7xl text-sm text-[#70596e]">{message}</div> : null;
  return {leads,setLeads,commit,banner};
}
