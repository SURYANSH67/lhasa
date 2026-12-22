import { createContext } from 'react';

export const StaffContext = createContext<{name:string;role:string} | null>(null);

async function request(method: string, body?: string) {
  const res = await fetch('/api/studio/session', {
    method, body, headers: {'Content-Type':'application/json','X-Studio-Request':'1'},
  });
  if (!res.ok) throw new Error((await res.json()).error || 'Please try again.');
}
export function signInStudioAccount(email:string,password:string) {
  return request('POST',JSON.stringify({email,password}));
}
export async function signOutStudioAccount() {
  await request('DELETE');
  window.location.replace('/studio/login');
}
