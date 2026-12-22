'use client';
import { useEffect, useState } from 'react';

export interface Appointment {
  id:string; linkedLeadId:string; clientName:string; phone:string; email:string;
  type:string; typeLabel:string; date:string; slot:string; city:string; property:string;
  area?:string; notes?:string; budget?:string;
  status:string; assignedDesigner:string; revision:number;
}
const endpoint='/api/design-requests';
export function useAppointments() {
  const [appointments,setAppointments]=useState<Appointment[]>([]);
  useEffect(()=>{
    const controller=new AbortController();
    fetch(endpoint,{signal:controller.signal,cache:'no-store'}).then(async response=>{
      if (!response.ok) throw new Error();
      setAppointments((await response.json()).appointments);
    }).catch(()=>{if(!controller.signal.aborted) window.alert('Unable to load studio appointments. Please refresh.');});
    return ()=>controller.abort();
  },[]);
  async function saveAppointment(data:Appointment | {linkedLeadId:string;date:string;slot:string}) {
    try {
      const response=await fetch(endpoint,{method:'id' in data?'PATCH':'POST',
        headers:{'Content-Type':'application/json','X-Studio-Request':'1'},
        body:JSON.stringify({...data,kind:'staff'})});
      const result=await response.json();
      if(!response.ok) throw new Error(result.error || 'Unable to save the appointment.');
      setAppointments(items=>[result.appointment,...items.filter(item=>item.id!==result.appointment.id)]);
      return true;
    } catch(error) {
      window.alert(error instanceof Error ? error.message : 'Please retry.');
      return false;
    }
  }
  return {appointments,saveAppointment};
}
