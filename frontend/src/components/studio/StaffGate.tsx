import { redirect } from 'next/navigation';
import { currentStaff } from '@/lib/studioSession';
import { StaffProvider } from './StaffProvider';

export function staffGate(adminOnly: boolean) {
  return async function StaffGate({children}: {children: React.ReactNode}) {
    const staff = await currentStaff();
    if (!staff) redirect('/studio/login');
    if (adminOnly && staff.role !== 'Admin') redirect('/studio/dashboard');
    return <StaffProvider staff={staff}>{children}</StaffProvider>;
  };
}
