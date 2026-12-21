'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Kanban,
  Calendar,
  Compass,
  FileText,
  Clock3,
  Briefcase,
  BarChart3,
  UserCog,
  Settings,
  SlidersHorizontal,
  ArrowUpRight,
  LogOut,
  Menu,
  X,
  Shield,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { hasStudioSession, signOutStudioAccount } from '@/lib/studioAuth';

type StudioRole = 'Admin' | 'Principal Architect' | 'Interior Designer' | 'Project Manager';
const studioNavGroupForPath = (path: string) => ['/studio/team', '/studio/admin', '/studio/settings', '/studio/vastu', '/studio/pricing'].some((route) => path.startsWith(route)) ? 'Studio & tools' : 'Workspace';

export function StudioLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [activeRole, setActiveRole] = useState<StudioRole>('Admin');
  const [expandedNavGroups, setExpandedNavGroups] = useState<string[]>(() => [studioNavGroupForPath(pathname)]);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useEffect(() => {
    if (hasStudioSession()) setAuthorized(true);
    else router.replace('/studio/login');
  }, [router]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    const activeGroup = studioNavGroupForPath(pathname);
    setExpandedNavGroups((groups) => groups.includes(activeGroup) ? groups : [...groups, activeGroup]);
    setShortcutsOpen(false);
  }, [pathname]);

  if (!authorized) return <div className="min-h-screen bg-soft-cream" aria-label="Loading studio workspace" />;

  const navItems = [
    { label: 'Overview', href: '/studio/dashboard', icon: LayoutDashboard },
    { label: 'Leads & Enquiries', href: '/studio/leads', icon: Users },
    { label: 'Deal Pipeline', href: '/studio/pipeline', icon: Kanban },
    { label: 'Quotes', href: '/studio/quotes', icon: FileText },
    { label: 'Follow-ups', href: '/studio/follow-ups', icon: Clock3 },
    { label: 'Consultations', href: '/studio/consultations', icon: Calendar },
    { label: 'Projects', href: '/studio/projects', icon: Briefcase },
    { label: 'Customers', href: '/studio/customers', icon: Users },
    { label: 'Analytics', href: '/studio/analytics', icon: BarChart3 },
    { label: 'Team', href: '/studio/team', icon: UserCog },
    { label: 'Admin panel', href: '/studio/admin', icon: SlidersHorizontal },
    { label: 'Settings', href: '/studio/settings', icon: Settings },
    { label: 'Vastu Consultation', href: '/studio/vastu-consultations', icon: Compass },
    { label: 'Archived Vastu Reports', href: '/studio/vastu', icon: Compass },
    { label: 'Pricing & Rates', href: '/studio/pricing', icon: SlidersHorizontal },
  ];
  const navGroups = [
    { label: 'Workspace', items: navItems.slice(0, 9) },
    { label: 'Studio & tools', items: navItems.slice(9) },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-soft-cream text-dark-walnut lg:flex-row">
      {/* Mobile Topbar */}
      <div className="sticky top-0 z-50 flex items-center justify-between border-b border-[#573b60] bg-[#2d1733] px-4 py-3 text-soft-cream lg:hidden">
        <Link href="/studio/dashboard" className="flex items-center gap-2.5">
          <div className="relative h-9 w-9">
            <Image
              src="/lhasa-interiors-logo-light.png"
              alt="Lhasa Interiors"
              fill
              className="object-contain"
            />
          </div>
          <span className="text-[11px] font-mono uppercase tracking-wider bg-coffee-brown px-2 py-0.5 rounded text-soft-cream">
            Studio CRM
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-1.5 text-soft-cream hover:text-[#dfcce7]"
          aria-label="Toggle studio menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex h-screen w-64 shrink-0 flex-col border-r border-[#604768]/60 bg-[linear-gradient(180deg,#39263f_0%,#302038_52%,#281832_100%)] p-4 text-soft-cream shadow-[14px_0_36px_-28px_rgba(34,14,40,.8)] transition-transform duration-300 lg:inset-y-0 lg:translate-x-0 lg:p-5 lg:shadow-none',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Logo */}
          <div className="border-b border-[#d9c8df]/15 pb-5">
            <Link href="/studio/dashboard" className="group flex items-center gap-3 rounded-2xl px-2 py-2 transition hover:bg-white/[0.06]">
              <div className="relative h-11 w-11 shrink-0 rounded-xl bg-white/[0.06] p-1 ring-1 ring-white/15 transition group-hover:ring-[#d5b77e]/60">
                <Image
                  src="/lhasa-interiors-logo-light.png"
                  alt="Lhasa Interiors"
                  fill
                  className="object-contain"
                />
              </div>
              <div>
                <span className="block font-serif text-[17px] font-medium tracking-[.12em] uppercase text-soft-cream leading-none">
                  Lhasa
                </span>
                  <span className="mt-1 block text-[9px] font-medium tracking-[.22em] text-[#d5b77e] uppercase">
                  Interiors Studio
                </span>
              </div>
            </Link>
            <div className="mt-3 flex items-center gap-2 px-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#d5b77e] shadow-[0_0_9px_rgba(213,183,126,.65)]" />
              <span className="text-[9px] font-semibold uppercase tracking-[.2em] text-[#dfcfe4]/65">Studio workspace</span>
            </div>
          </div>

          {/* Navigation */}
          <nav aria-label="Studio navigation" className="min-h-0 flex-1 space-y-3 overflow-y-auto py-3 pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {navGroups.map((group) => {
              const expanded = expandedNavGroups.includes(group.label);
              return <section key={group.label}>
              <button type="button" aria-expanded={expanded} onClick={() => setExpandedNavGroups((groups) => expanded ? groups.filter((label) => label !== group.label) : [...groups, group.label])} className="mb-1 flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[9px] font-semibold uppercase tracking-[.2em] text-[#d5c7dc]/65 transition hover:bg-white/[0.06] hover:text-white">
                <span>{group.label}</span><ChevronDown className={cn('h-3.5 w-3.5 transition-transform duration-200', expanded ? 'rotate-180 text-[#d5b77e]' : 'text-[#c6b5cd]/55')}/>
              </button>
              {expanded && <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return <Link key={item.href} href={item.href} scroll aria-current={isActive ? 'page' : undefined} onClick={() => { setMobileOpen(false); window.scrollTo({ top: 0, left: 0, behavior: 'auto' }); }} className={cn('group relative flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-[11px] font-medium tracking-[.01em] transition duration-200', isActive ? 'bg-gradient-to-r from-[#765183] to-[#593665] text-white shadow-[0_7px_18px_-12px_rgba(28,10,36,.9)] ring-1 ring-white/15' : 'text-[#e3d8e8]/80 hover:bg-white/[0.07] hover:text-white')}>
                    {isActive && <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-[#e2c995]" />}
                    <Icon className={cn('h-4 w-4 shrink-0 transition-colors', isActive ? 'text-[#f0ddb0]' : 'text-[#cbbbd2]/70 group-hover:text-[#e2c995]')} strokeWidth={1.8}/>
                    <span className="flex-1">{item.label}</span>
                    {isActive && <span className="h-1.5 w-1.5 rounded-full bg-[#e2c995]" />}
                  </Link>;
                })}
              </div>}
            </section>;})}
          </nav>

          {/* Shortcuts */}
          <div className="shrink-0 border-t border-[#d9c8df]/15 py-2">
            <button type="button" aria-expanded={shortcutsOpen} onClick={() => setShortcutsOpen((open) => !open)} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-[9px] font-semibold uppercase tracking-[.2em] text-[#d5c7dc]/65 transition hover:bg-white/[0.06] hover:text-white">
              <span>Public links</span><span className="flex items-center gap-2 text-[9px] font-medium normal-case tracking-normal text-[#cbbbd2]/55">3 shortcuts<ChevronDown className={cn('h-3.5 w-3.5 transition-transform duration-200', shortcutsOpen && 'rotate-180 text-[#d5b77e]')}/></span>
            </button>
            {shortcutsOpen && <>
              <div className="space-y-0.5 pt-1">
                <Link href="/" onClick={() => setShortcutsOpen(false)} className="flex items-center justify-between rounded-lg px-3 py-1.5 text-[10px] text-[#e3d8e8]/75 transition hover:bg-white/[0.07] hover:text-white"><span>Public Website</span><ArrowUpRight className="h-3.5 w-3.5 text-[#d5b77e]" /></Link>
                <Link href="/get-a-quote" onClick={() => setShortcutsOpen(false)} className="flex items-center justify-between rounded-lg px-3 py-1.5 text-[10px] text-[#e3d8e8]/75 transition hover:bg-white/[0.07] hover:text-white"><span>7-Stage Quote Wizard</span><ArrowUpRight className="h-3.5 w-3.5 text-[#d5b77e]" /></Link>
                <Link href="/vastu-consultation" onClick={() => setShortcutsOpen(false)} className="flex items-center justify-between rounded-lg px-3 py-1.5 text-[10px] text-[#e3d8e8]/75 transition hover:bg-white/[0.07] hover:text-white"><span>Vastu Consultation</span><ArrowUpRight className="h-3.5 w-3.5 text-[#d5b77e]" /></Link>
              </div>
            </>}
          </div>
        </div>

        {/* Role Selector (Transparent Demo Staff Mode) */}
        <div className="mt-2 shrink-0 rounded-xl border border-[#d9c8df]/20 bg-white/[0.05] p-2.5 text-xs shadow-inner shadow-white/[0.04]">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[.18em] text-[#dfcfe4]/70">
              <Shield className="w-3 h-3 text-[#d5b77e]" /> Studio Role View
            </label>
            <select
              value={activeRole}
              onChange={(e) => setActiveRole(e.target.value as StudioRole)}
              className="w-full rounded-lg border border-[#8d7296]/55 bg-[#49334f] px-2.5 py-1.5 text-[10px] text-soft-cream outline-none transition focus:border-[#d6b2df] focus:ring-2 focus:ring-[#c99cd6]/20"
            >
              <option value="Admin">Admin</option>
              <option value="Principal Architect">Principal Architect</option>
              <option value="Interior Designer">Interior Designer</option>
              <option value="Project Manager">Project Manager</option>
            </select>
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-[#d9c8df]/15 pt-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#e2c995]/55 bg-[#d9c3e1] text-[10px] font-semibold text-[#2d1733]">{activeRole.split(' ').map((part) => part[0]).join('').slice(0, 2)}</span>
              <span className="min-w-0"><strong className="block truncate text-[11px] font-semibold text-soft-cream">{activeRole}</strong><span className="block truncate text-[9px] text-[#dfcfe4]/60">Local preview workspace</span></span>
            </div>
            <button type="button" onClick={() => { signOutStudioAccount(); void fetch('/api/vastu-review-session', { method: 'DELETE' }); router.replace('/studio/login'); }} title="Sign out" className="rounded-lg p-2 text-[#cbbbd2]/65 transition hover:bg-white/10 hover:text-white">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col min-h-screen overflow-x-hidden lg:ml-64">
        <header className="sticky top-0 z-30 hidden items-center justify-between border-b border-[#dfd0e4] bg-[#fbf8fc] px-5 py-4 shadow-[0_4px_16px_-14px_rgba(54,30,62,.22)] lg:flex lg:px-8">
          <div className="flex items-center gap-3">
            <span className="text-xs uppercase font-mono text-dark-walnut/50 tracking-wider">
              Lhasa Interiors Studio
            </span>
            <span className="text-dark-walnut/30">/</span>
            <h1 className="font-sans text-lg font-medium tracking-tight text-dark-walnut capitalize xl:text-xl">
              {pathname.split('/').pop() || 'Dashboard'}
            </h1>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-warm-ivory border border-sand-beige text-coffee-brown font-medium">
              Role: {activeRole}
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-coffee-brown hover:underline font-medium"
            >
              Public Site ↗
            </Link>
          </div>
        </header>

        <main className="studio-workspace min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
