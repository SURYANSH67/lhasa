'use client';
import { StaffContext } from '@/lib/studioAuth';

export function StaffProvider({staff,children}: {staff:{name:string;role:string};children:React.ReactNode}) {
  return <StaffContext.Provider value={staff}>{children}</StaffContext.Provider>;
}
