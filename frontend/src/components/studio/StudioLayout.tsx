'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';

import {
  LayoutDashboard,
  Users,
  Kanban,
  Calendar,
  Compass,
  Wallet,
  FileText,
  Clock3,
  Briefcase,
  BarChart3,
  UserCog,
  Settings,
  SlidersHorizontal,
  LogOut,
  Menu,
  X,

  ContactRound,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { StaffContext, signOutStudioAccount } from '@/lib/studioAuth';

const groups = [
  {label:'Daily work', links:[
    ['Dashboard','dashboard',LayoutDashboard],
    ['Enquiries','leads',Users],
    ['Follow-ups','follow-ups',Clock3],
    ['Consultations','consultations',Calendar],
    ['Vastu bookings','vastu-consultations',Compass],
  ]},
  {label:'Sales & projects',links:[
    ['Payments','payments',Wallet],
    ['Customers','customers',ContactRound],
    ['Quotes','quotes',FileText],
    ['Sales pipeline','pipeline',Kanban],
    ['Projects','projects',Briefcase],
    ['Analytics','analytics',BarChart3],
  ]},
  {label:'Administration',links:[
    ['Pricing','pricing',SlidersHorizontal],
    ['Team','team',UserCog],
    ['Admin panel','admin',SlidersHorizontal],
    ['Settings','settings',Settings],
    ['Vastu archive','vastu',Compass],
  ]},
] as const;

export function StudioLayout({children}:{children:React.ReactNode}) {
  const staff=React.useContext(StaffContext);
  const pathname=usePathname();
  const [open,setOpen]=useState(false);
  useEffect(()=>{setOpen(false);window.scrollTo(0,0)},[pathname]);
  useEffect(()=>{
    if(!open) return;
    const close=(event:KeyboardEvent)=>{if(event.key==='Escape') setOpen(false)};
    const desktop=window.matchMedia('(min-width: 1024px)');
    const reset=()=>setOpen(false);
    desktop.addEventListener('change',reset);
    document.addEventListener('keydown',close);
    return ()=>{
      desktop.removeEventListener('change',reset);
      document.removeEventListener('keydown',close);
    };
  },[open]);
  if(!staff) return <div role="status" className="p-6">Loading Studio…</div>;
  const admin=staff.role==='Admin';
  return <div className="min-h-screen bg-[#f8f7f6] text-dark-walnut">
    <div className="sticky top-0 z-50 flex h-14 items-center justify-between border-b bg-white px-4 lg:hidden">
      <Link href="/studio/dashboard" onClick={()=>setOpen(false)} className="text-lg">Lhasa Studio</Link>
      <button className="p-2" aria-expanded={open} aria-controls="studio-menu" aria-label="Toggle navigation" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
    </div>
    {open && <button aria-label="Close menu" onClick={()=>setOpen(false)} className="fixed inset-0 z-30 bg-black/25 lg:hidden"/>}
    <aside id="studio-menu" className={cn('fixed bottom-0 left-0 top-14 z-40 w-60 flex-col border-r border-[#e6dfe5] bg-white lg:top-0 lg:flex',open?'flex':'hidden')}>
      <Link href="/studio/dashboard" className="mx-5 hidden items-center gap-3 border-b border-sand-beige py-5 lg:flex">
        <Image src="/lhasa-interiors-logo.png" alt="" width={44} height={44} className="object-contain"/>
        <span className="text-xl tracking-widest">LHASA<span className="block text-xs tracking-[.17em] text-coffee-brown">STUDIO CRM</span></span>
      </Link>
      <nav aria-label="Studio navigation" className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        {groups.map(group=>group.label==='Administration' && !admin?null:
          <section key={group.label}>
            <h2 className="mb-1 mt-5 px-3 text-xs font-semibold uppercase tracking-widest text-[#786d77]">{group.label}</h2>
            {group.links.map(([label,path,Icon])=>{
              if((path==='vastu-consultations'||path==='payments') && !admin) return null;
              const href='/studio/'+path;
              const active=pathname===href;
              return <Link key={path} href={href} aria-current={active?'page':undefined} onClick={()=>setOpen(false)}
                className={cn('flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-base',active?'bg-coffee-brown text-white':'text-[#504350] hover:bg-[#f6f1f5]')}>
                <Icon size={17} strokeWidth={1.7}/>{label}
              </Link>
            })}
          </section>)}
        <details className="mt-4 border-t border-sand-beige px-3 pt-3 text-sm">
          <summary className="cursor-pointer">Website links</summary>
          <Link className="block py-2" href="/">Homepage</Link>
          <Link className="block py-2" href="/get-a-quote">Project estimate</Link>
          <Link className="block py-2" href="/vastu-consultation">Vastu consultation</Link>
        </details>
      </nav>
      <div className="flex items-center justify-between gap-2 border-t border-sand-beige px-5 py-4">
        <div className="min-w-0"><p className="truncate font-semibold">{staff.name}</p><p className="text-sm text-muted-olive">{staff.role}</p></div>
        <button aria-label="Sign out" title="Sign out" className="rounded-lg p-2 hover:bg-warm-ivory" onClick={()=>void signOutStudioAccount().catch(()=>alert('Sign out failed. Please retry.'))}><LogOut size={18}/></button>
      </div>
    </aside>
    <main inert={open || undefined} className="studio-workspace min-w-0 px-4 py-6 sm:px-7 lg:ml-60 lg:p-9">
      {children}
    </main>
  </div>
}
