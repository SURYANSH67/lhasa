import { staffGate } from '@/components/studio/StaffGate';

export default async function ModuleLayout({params,children}: {params:Promise<{module:string}>;children:React.ReactNode}) {
  const adminOnly = !['quotes','follow-ups','projects','customers','analytics'].includes((await params).module);
  const Gate = staffGate(adminOnly);
  return <Gate>{children}</Gate>;
}
