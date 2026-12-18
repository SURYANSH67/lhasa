'use client';

import { FormEvent, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Mail, UserRound, CheckCircle2 } from 'lucide-react';
import { registerStudioAccount, signInStudioAccount } from '@/lib/studioAuth';

type AuthMode = 'login' | 'register' | 'forgot';

export function AuthScreen({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    const password = String(data.get('password') || '');
    const confirm = String(data.get('confirmPassword') || '');
    if (mode === 'register' && name.length < 2) return setError('Please enter your full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Enter a valid email address.');
    if (mode === 'forgot') {
      setNotice('Password recovery needs a connected authentication service. No email was sent.');
      return;
    }
    if (password.length < 8) return setError('Use at least 8 characters for your password.');
    if (mode === 'register' && password !== confirm) return setError('Those passwords don’t match yet.');
    setBusy(true);
    try {
      if (mode === 'register') await registerStudioAccount(name, email, password);
      else await signInStudioAccount(email, password);
      router.push('/studio/dashboard');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const title = mode === 'register' ? 'Create your account' : mode === 'forgot' ? 'Reset your password' : 'Welcome back';
  const subtitle = mode === 'register' ? 'Set up your Lhasa studio workspace.' : mode === 'forgot' ? 'We’ll help you get back into your workspace.' : 'Sign in to continue to your studio workspace.';

  return (
    <main className="min-h-[100svh] bg-soft-cream px-4 py-6 sm:px-8 sm:py-10">
      <div className="mx-auto flex min-h-[calc(100svh-3rem)] max-w-6xl flex-col">
        <Link href="/" className="inline-flex w-fit items-center gap-3" aria-label="Lhasa Interiors home">
          <Image src="/lhasa-interiors-logo.png" alt="Lhasa Interiors" width={52} height={52} className="h-11 w-11 object-contain" />
          <span className="border-l border-sand-beige pl-3 text-[10px] font-medium uppercase tracking-[.22em] text-coffee-brown">Studio CRM</span>
        </Link>
        <div className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[1.05fr_.95fr] lg:gap-20">
          <section className="relative hidden min-h-[600px] overflow-hidden rounded-xl bg-dark-walnut p-12 text-soft-cream lg:flex lg:flex-col lg:justify-between">
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(34,22,15,.12),rgba(34,22,15,.82)),url('/luxury-bedroom-plum.webp')] bg-cover bg-center" />
            <div className="relative z-10"><span className="font-mono text-[10px] uppercase tracking-[.25em] text-warm-ivory/75">Spaces made personal</span><div className="mt-6 h-px w-14 bg-natural-wood" /></div>
            <div className="relative z-10 max-w-md"><p className="mb-4 font-mono text-[10px] uppercase tracking-[.22em] text-warm-ivory/70">Lhasa Interiors · Delhi NCR</p><h2 className="font-serif text-5xl leading-[1.12]">Thoughtful spaces.<br />Closer connections.</h2><p className="mt-5 max-w-sm text-sm text-soft-cream/75">A quieter way to keep every client conversation and project moving.</p></div>
            <span className="relative z-10 text-[10px] uppercase tracking-[.16em] text-soft-cream/55">Interiors in harmony with you</span>
          </section>
          <section className="mx-auto w-full max-w-md">
            <div className="mb-8 lg:hidden"><p className="font-mono text-[10px] uppercase tracking-[.2em] text-natural-wood">Lhasa Interiors · Studio CRM</p></div>
            {mode === 'forgot' && <Link href="/studio/login" className="mb-6 inline-flex items-center gap-2 text-xs text-coffee-brown hover:underline"><ArrowLeft size={15} /> Back to sign in</Link>}
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[.2em] text-natural-wood">Your studio workspace</p>
            <h1 className="font-serif text-3xl tracking-tight text-dark-walnut sm:text-4xl">{title}</h1>
            <p className="mt-2 text-sm text-dark-walnut/60">{subtitle}</p>
            <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
              {mode === 'register' && <Field label="Full name" name="name" type="text" autoComplete="name" placeholder="Your name" icon={<UserRound size={16} />} />}
              <Field label="Work email" name="email" type="email" autoComplete="email" placeholder="you@studio.com" icon={<Mail size={16} />} />
              {mode !== 'forgot' && <Field label="Password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'} icon={<KeyRound size={16} />} trailing={<button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="text-dark-walnut/50 hover:text-coffee-brown">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>} />}
              {mode === 'register' && <Field label="Confirm password" name="confirmPassword" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Enter your password again" icon={<KeyRound size={16} />} />}
              {mode === 'login' && <div className="-mt-2 flex justify-end"><Link href="/studio/forgot-password" className="text-xs font-medium text-coffee-brown hover:underline">Forgot password?</Link></div>}
              {error && <p role="alert" className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3.5 py-3 text-xs leading-relaxed text-red-800"><AlertCircle size={16} className="mt-0.5 shrink-0" />{error}</p>}
              {notice && <p role="status" className="flex items-start gap-2 rounded-md border border-natural-wood/30 bg-warm-ivory px-3.5 py-3 text-xs leading-relaxed text-dark-walnut"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-muted-olive" />{notice}</p>}
              <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-md bg-coffee-brown px-5 py-3.5 text-sm font-medium text-white transition hover:bg-dark-walnut disabled:cursor-wait disabled:opacity-60">{busy ? 'Please wait…' : mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Continue' : 'Sign in'}{!busy && mode !== 'forgot' && <ArrowRight size={16} />}</button>
            </form>
            {mode !== 'forgot' && <p className="mt-7 text-center text-sm text-dark-walnut/65">{mode === 'login' ? 'New to the workspace?' : 'Already have an account?'}{' '}<Link href={mode === 'login' ? '/studio/register' : '/studio/login'} className="font-semibold text-coffee-brown hover:underline">{mode === 'login' ? 'Create an account' : 'Sign in'}</Link></p>}
            <p className="mt-10 border-t border-sand-beige/70 pt-5 text-center text-[10px] leading-relaxed text-dark-walnut/45">Studio CRM preview · Accounts are stored locally on this device.</p>
          </section>
        </div>
      </div>
    </main>
  );
}

function Field({ label, name, type, autoComplete, placeholder, icon, trailing }: { label: string; name: string; type: string; autoComplete: string; placeholder: string; icon: React.ReactNode; trailing?: React.ReactNode }) {
  return <label className="block"><span className="mb-2 block text-xs font-medium text-dark-walnut">{label}</span><span className="flex h-12 items-center gap-3 rounded-md border border-sand-beige bg-white px-3.5 transition focus-within:border-coffee-brown focus-within:ring-2 focus-within:ring-coffee-brown/10"><span className="text-natural-wood">{icon}</span><input required name={name} type={type} autoComplete={autoComplete} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent text-sm text-dark-walnut outline-none placeholder:text-dark-walnut/35" />{trailing}</span></label>;
}
