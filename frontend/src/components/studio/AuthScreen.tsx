'use client';

import { FormEvent, useState } from 'react';
import styles from './AuthScreen.module.css';
import Image from 'next/image';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, CheckCircle2, ShieldCheck } from 'lucide-react';
import { signInStudioAccount } from '@/lib/studioAuth';

type AuthMode = 'login' | 'forgot';

export function AuthScreen({ mode }: { mode: AuthMode }) {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') || '').trim();
    const password = String(data.get('password') || '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Enter a valid email address.');
    if (mode === 'forgot') {
      setNotice('Password recovery needs a connected authentication service. No email was sent.');
      return;
    }
    if (password.length < 8) return setError('Use at least 8 characters for your password.');
    setBusy(true);
    try {
      await signInStudioAccount(email, password);
      window.location.replace('/studio/dashboard');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const title = mode === 'forgot' ? 'Reset your password' : 'Welcome back';
  const subtitle = mode === 'forgot' ? 'We’ll help you get back into your workspace.' : 'Sign in to continue to your studio workspace.';

  return (
    <main className={styles.screen} data-mode={mode}>
      <Image src={mode === 'login' ? '/studio-login-arch.webp' : '/studio-welcome.webp'} alt="" fill priority sizes="100vw" className={styles.photo} />
      <Link href="/" className={styles.brand} aria-label="Lhasa Interiors home">
        <Image src="/lhasa-interiors-logo.png" alt="" width={94} height={94} />
        <span>LHASA<small>INTERIORS</small></span>
      </Link>
      <div className={styles.content}>
        <header className={styles.welcome}>
          {mode === 'login' && <span className={styles.eyebrow}>Studio CRM</span>}
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </header>
        <section className={styles.panel} aria-label={mode==='login'?'Studio sign in':'Password recovery'}>
          {mode === 'forgot' && <Link href="/studio/login" className="mb-6 inline-flex items-center gap-2 text-coffee-brown hover:underline"><ArrowLeft size={16}/>Back to sign in</Link>}
          <form onSubmit={submit} noValidate>
              <Field label="Work email" name="email" type="email" autoComplete={mode === 'login' ? 'username' : 'email'} placeholder="you@studio.com" icon={<Mail size={24} strokeWidth={1.6} />} />
              {mode === 'login' && (
                <Field label="Password" name="password" type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password" placeholder="Enter your password" icon={<LockKeyhole size={24} strokeWidth={1.6} />}
                  trailing={
                    <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword(value => !value)}
                      className="grid h-10 w-10 place-items-center rounded-full text-coffee-brown focus-visible:ring-2">
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  }
                />
              )}
              {mode === 'login' && <div className="mt-4 flex justify-end"><Link href="/studio/forgot-password" className="text-base font-medium text-coffee-brown hover:underline">Forgot password?</Link></div>}
              {error && <p role="alert" className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-relaxed text-red-800"><AlertCircle size={16} className="mt-0.5 shrink-0" />{error}</p>}
              {notice && <p role="status" className="flex items-start gap-2 rounded-2xl border border-[#c69a63]/40 bg-[#f7efe6] px-4 py-3 text-xs leading-relaxed text-[#49344a]"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#8d7144]" />{notice}</p>}
            <button disabled={busy} className={styles.submit}>{busy ? 'Please wait…' : mode === 'forgot' ? 'Continue' : 'Sign in'}{!busy && <ArrowRight size={22} />}</button>
          </form>
          <p className={styles.note}><ShieldCheck size={18} className="shrink-0" />Staff access only. Contact your administrator for an account.</p>
        </section>
      </div>
    </main>
  );
}

function Field({ label, name, type, autoComplete, placeholder, icon, trailing }: { label: string; name: string; type: string; autoComplete: string; placeholder: string; icon: React.ReactNode; trailing?: React.ReactNode }) {
  return <div className={styles.field}>
    <label htmlFor={name}>{label}</label>
    <div className={styles.input}>
      <span>{icon}</span>
      <input required id={name} name={name} type={type} autoComplete={autoComplete} placeholder={placeholder}/>
      {trailing}
    </div>
  </div>;
}
