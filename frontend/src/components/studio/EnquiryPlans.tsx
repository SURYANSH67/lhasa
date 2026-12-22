import {useEffect, useState} from 'react';

type Plan = {id:string; name:string; mime:string};

export function EnquiryPlans({lead, legacy, report, booking}:{
  lead:string; legacy:string; report?:string; booking:boolean;
}) {
  const endpoint = '/api/studio/plans?lead='+encodeURIComponent(lead);
  const [files,setFiles] = useState<Plan[]>();
  const [error,setError] = useState('');
  const [saving,setSaving] = useState(false);
  useEffect(()=>{
    const controller = new AbortController();
    fetch(endpoint,{signal:controller.signal,cache:'no-store'}).then(async response=>{
      if (!response.ok) throw new Error();
      setFiles(await response.json());
    }).catch(()=>{if (!controller.signal.aborted) setError('Unable to load plans. Check your staff session and try again.');});
    return ()=>controller.abort();
  },[endpoint]);

  async function attach(file:File) {
    setSaving(true);
    setError('');
    try {
      const body = new FormData();
      body.set('plan',file);
      const response = await fetch(endpoint,{method:'POST',body,headers:{'x-studio-request':'1'}});
      if (!response.ok) throw new Error();
      const plan = await response.json();
      setFiles(current=>[plan,...(current || [])]);
    } catch {
      setError('Could not attach this file. Check the format, size and staff access to this enquiry.');
    } finally { setSaving(false); }
  }

  return <section className="space-y-4 text-sm">
    <h4 className="font-semibold">Floor plans</h4>
    {error && <p role="alert">{error}</p>}
    {!files && !error && <p>Loading plans…</p>}
    {report && <a className="block underline" href={'/api/vastu-reports/'+encodeURIComponent(report)+'/plan'}>Download Vastu drawing (requires review access)</a>}
    {booking && <a className="block underline" href="/studio/vastu-consultations">Check private attachments in Vastu bookings</a>}
    {files?.length===0 && !report && !booking && <p>{legacy && legacy!=='Not provided' ?
      'Only the filename was recorded: '+legacy+'. Attach the original file below.' : 'No floor plan attached to this enquiry.'}</p>}
    {files?.map(file=>{
      const url=endpoint+'&id='+encodeURIComponent(file.id);
      return <article key={file.id} className="space-y-3 rounded-xl border bg-white p-3">
        <strong className="block break-all">{file.name}</strong>
        {file.mime==='application/pdf' ? <iframe title={file.name} src={url} className="h-80 w-full"/> :
          <img src={url} alt="Client floor plan" className="max-h-96 w-full object-contain"/>}
        <div className="flex gap-5"><a className="underline" target="_blank" rel="noopener" href={url}>Open full size</a>
          <a className="underline" href={url+'&download=1'}>Download</a></div>
      </article>;
    })}
    {files && <label className="block rounded-xl border bg-white p-4">
      {saving?'Attaching…':'Attach a floor plan · JPG, PNG or PDF up to 10 MB'}
      <input type="file" className="mt-2 block w-full" accept=".jpg,.jpeg,.png,.pdf" disabled={saving}
        onChange={e=>{const file=e.target.files?.[0]; if(file) void attach(file); e.target.value='';}}/>
    </label>}
  </section>;
}
