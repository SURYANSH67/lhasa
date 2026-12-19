'use client';

import { FormEvent, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Mail, UserRound, CheckCircle2, ShieldCheck } from 'lucide-react';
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
    <main className="relative min-h-[100svh] overflow-hidden bg-[#fbf7f3] px-5 py-6 text-[#321632] sm:px-8 sm:py-8 lg:h-svh lg:min-h-0 lg:overflow-hidden lg:px-10 lg:py-8">
      <div aria-hidden="true" className="pointer-events-none absolute -right-28 -top-44 h-[28rem] w-[28rem] rounded-full border border-[#9e647f]/35" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-32 h-[24rem] w-[24rem] rounded-full border border-[#9e647f]/20" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-56 -left-44 h-[30rem] w-[30rem] rounded-full bg-[#eadde0]/70 blur-3xl" />
      <div className="relative mx-auto flex min-h-[calc(100svh-3rem)] max-w-[1440px] flex-col pt-16 lg:h-full lg:min-h-0 lg:pt-0">
        <Link href="/" className="fixed left-5 top-6 z-30 inline-flex w-fit items-center gap-3 sm:left-8 sm:top-8 lg:left-10 lg:top-7" aria-label="Lhasa Interiors home">
          <Image src="/lhasa-interiors-logo.png" alt="Lhasa Interiors" width={58} height={58} className="h-12 w-12 object-contain sm:h-14 sm:w-14" />
          <span className="border-l border-[#9d7184]/50 pl-4 text-[10px] font-semibold uppercase tracking-[.24em] text-[#52204f] sm:text-xs">Studio CRM</span>
        </Link>
        <div className="grid flex-1 items-center gap-8 py-8 sm:gap-10 sm:py-10 lg:min-h-0 lg:grid-cols-[1.08fr_.92fr] lg:grid-rows-[minmax(0,1fr)] lg:gap-16 lg:overflow-hidden lg:py-8 xl:gap-24">
          <section className="relative aspect-[1376/1143] min-h-[230px] overflow-hidden rounded-[24px] bg-[#8b6b60] shadow-[0_24px_70px_rgba(51,25,48,.18)] sm:rounded-[30px]">
            <Image src="/studio-login-panel.png" alt="Spaces made personal. Thoughtful spaces, closer connections. A smarter way to keep every client conversation and project moving." fill priority sizes="(max-width: 1024px) 100vw, 55vw" className="object-cover object-center" />
          </section>
          <section className="mx-auto w-full max-w-[480px] py-2 sm:py-4 lg:my-0 lg:max-h-full lg:overflow-y-auto lg:overscroll-contain lg:py-6 lg:pr-2">
            {mode === 'forgot' && <Link href="/studio/login" className="mb-6 inline-flex items-center gap-2 text-xs text-coffee-brown hover:underline"><ArrowLeft size={15} /> Back to sign in</Link>}
            <p className="mb-3 font-mono text-[10px] uppercase tracking-[.28em] text-[#794766]">Your studio workspace</p>
            <h1 className="font-serif text-[2.6rem] leading-none tracking-tight text-[#321632] sm:text-5xl">{mode === 'login' ? <>Welcome <em className="font-normal text-[#54214e]">back</em></> : title}</h1>
            <p className="mt-4 text-sm leading-6 text-[#665366] sm:text-base">{subtitle}</p>
            <form onSubmit={submit} className="mt-7 space-y-5 sm:mt-9 sm:space-y-6" noValidate>
              {mode === 'register' && <Field label="Full name" name="name" type="text" autoComplete="name" placeholder="Your name" icon={<UserRound size={16} />} />}
              <Field label="Work email" name="email" type="email" autoComplete="email" placeholder="you@studio.com" icon={<Mail size={16} />} />
              {mode !== 'forgot' && <Field label="Password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'} icon={<KeyRound size={16} />} trailing={<button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="text-dark-walnut/50 hover:text-coffee-brown">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>} />}
              {mode === 'register' && <Field label="Confirm password" name="confirmPassword" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Enter your password again" icon={<KeyRound size={16} />} />}
              {mode === 'login' && <div className="-mt-2 flex justify-end"><Link href="/studio/forgot-password" className="text-xs font-medium text-coffee-brown hover:underline">Forgot password?</Link></div>}
              {error && <p role="alert" className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-relaxed text-red-800"><AlertCircle size={16} className="mt-0.5 shrink-0" />{error}</p>}
              {notice && <p role="status" className="flex items-start gap-2 rounded-2xl border border-[#c69a63]/40 bg-[#f7efe6] px-4 py-3 text-xs leading-relaxed text-[#49344a]"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#8d7144]" />{notice}</p>}
              <button disabled={busy} className="flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-gradient-to-r from-[#4c1b4a] to-[#3b173b] px-5 py-4 text-sm font-medium text-white shadow-[0_12px_25px_rgba(75,27,74,.18)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_30px_rgba(75,27,74,.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a9718c] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60">{busy ? 'Please wait…' : mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Continue' : 'Sign in'}{!busy && <ArrowRight size={18} />}</button>
            </form>
            {mode !== 'forgot' && <>
              <div className="my-5 flex items-center gap-4 text-xs text-[#927f8f]"><span className="h-px flex-1 bg-[#e7dadd]" /><span>Or</span><span className="h-px flex-1 bg-[#e7dadd]" /></div>
              <button type="button" onClick={() => { setError(''); setNotice('Google sign-in is not connected yet. Connect a Google OAuth provider to enable it.'); }} className="flex min-h-14 w-full items-center justify-center gap-3 rounded-full border border-[#cbaebd] bg-white/45 px-5 py-3.5 text-sm font-medium text-[#492c49] transition hover:border-[#75426c] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a9718c] focus-visible:ring-offset-2">
                <GoogleMark />Continue with Google
              </button>
            </>}
            {mode !== 'forgot' && <p className="mt-6 text-center text-sm text-[#665366]">{mode === 'login' ? 'New to the workspace?' : 'Already have an account?'}{' '}<Link href={mode === 'login' ? '/studio/register' : '/studio/login'} className="font-semibold text-[#54214e] hover:underline">{mode === 'login' ? 'Create an account' : 'Sign in'}</Link></p>}
            <p className="mt-8 flex items-center justify-center gap-2 border-t border-[#ddcbd1]/70 pt-5 text-center text-[10px] leading-relaxed text-[#765f75]"><ShieldCheck size={14} className="shrink-0" />Studio CRM preview · Accounts are stored locally on this device.</p>
          </section>
        </div>
      </div>
    </main>
  );
}

function GoogleMark() {
  return <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.8 6-15Z"/><path fill="#34A853" d="M24 44c5.5 0 10.2-1.8 13.6-4.9l-6.7-5.1c-1.9 1.3-4.2 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.7v5.3A20.5 20.5 0 0 0 24 44Z"/><path fill="#FBBC05" d="M12.6 27.6a12.3 12.3 0 0 1 0-7.2v-5.3H5.7a20.4 20.4 0 0 0 0 17.8l6.9-5.3Z"/><path fill="#EA4335" d="M24 12c3 0 5.7 1 7.8 3.1l5.9-5.9A19.7 19.7 0 0 0 24 4 20.5 20.5 0 0 0 5.7 15.1l6.9 5.3C14.2 15.6 18.7 12 24 12Z"/></svg>;
}

function Field({ label, name, type, autoComplete, placeholder, icon, trailing }: { label: string; name: string; type: string; autoComplete: string; placeholder: string; icon: React.ReactNode; trailing?: React.ReactNode }) {
  return <label className="block"><span className="mb-2 block text-sm font-medium text-[#3f2b42]">{label}</span><span className="group flex h-[54px] items-center gap-3 rounded-full border border-[#e7dadd] bg-white/55 px-4 transition duration-200 hover:border-[#b78ba0] focus-within:border-[#652c61] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#652c61]/10 sm:h-[58px] sm:px-5"><span className="text-[#bd8d54] transition group-focus-within:text-[#652c61]">{icon}</span><input required name={name} type={type} autoComplete={autoComplete} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent text-sm text-[#321632] outline-none placeholder:text-[#8a7c8a]/70" />{trailing}</span></label>;
}
