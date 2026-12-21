'use client';

import React, { FormEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bot, LoaderCircle, MessageCircle, Send, Sparkles, X } from 'lucide-react';

type ChatMessage = { role: 'user' | 'assistant'; content: string; mode?: 'guide' | 'ai' };
const starter: ChatMessage = { role: 'assistant', content: 'Hello! I can help with interiors, quotes, consultations, and Vastu. What are you planning for your space?' };
const suggestions = ['How do I get a quote?', 'Can you help with Vastu?', 'Book a consultation'];
const pageLinks = new Set(['/services', '/projects', '/get-a-quote', '/consultation', '/contact', '/vastu-consultation', '/interior-designer']);

function MessageText({ content }: { content: string }) {
  return <>{content.split(/(\/(?:get-a-quote|vastu-consultation|interior-designer|consultation|services|projects|contact))\b/g).map((part, index) =>
    pageLinks.has(part) ? <Link key={index} href={part} className="font-semibold underline underline-offset-2">{part}</Link> : <React.Fragment key={index}>{part}</React.Fragment>
  )}</>;
}

export function SiteChatbot() {
  const [open, setOpen] = useState(false);
  const [greeting, setGreeting] = useState(false);
  const [muted, setMuted] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([starter]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }); }, [messages, busy, open]);

  function dismissGreeting() {
    setGreeting(false);
    setMuted(true);
    try {
      sessionStorage.setItem('lhasa-chat-muted', '1');
    } catch {
      // In-memory dismissal still works when storage is unavailable.
    }
  }

  useEffect(() => {
    if (muted) return;
    try {
      if (sessionStorage.getItem('lhasa-chat-muted')) return;
    } catch {
      // Storage is optional.
    }
    const show = () => {
      if (!document.hidden && !document.activeElement?.matches('input, textarea, select, [contenteditable="true"]')) {
        setGreeting(true);
      }
    };
    const timers = [
      window.setTimeout(show, 12000),
      window.setTimeout(() => setGreeting(false), 22000),
      window.setTimeout(show, 102000),
      window.setTimeout(() => setGreeting(false), 112000),
    ];
    return () => timers.forEach(timer => window.clearTimeout(timer));
  }, [muted]);

  function toggleChat() {
    dismissGreeting();
    setOpen(value => !value);
  }

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  async function sendMessage(text = draft, retry = false) {
    const content = text.trim();
    if (!content || busy) return;
    const updated = retry ? messages : [...messages, { role: 'user' as const, content }];
    setMessages(updated);
    setDraft('');
    setError('');
    setBusy(true);
    try {
      const response = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: updated.slice(-10).map(({ role, content: message }) => ({ role, content: message })) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The assistant is unavailable right now.');
      if (typeof data.answer !== 'string' || !data.answer.trim()) throw new Error('The assistant is unavailable right now.');
      setMessages((current) => [...current, { role: 'assistant', content: data.answer, mode: data.mode === 'guide' ? 'guide' : 'ai' }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The assistant is unavailable right now.');
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  function handleSubmit(event: FormEvent) { event.preventDefault(); void sendMessage(); }

  return <div className="fixed right-5 z-[60] bottom-[5.25rem] sm:bottom-[5.75rem]">
    {open && <section aria-label="Lhasa website assistant" className="mb-3 flex h-[min(540px,calc(100dvh-120px))] w-[min(360px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-xl border border-sand-beige bg-soft-cream shadow-[0_12px_34px_-22px_rgba(48,35,28,.45)]">
      <header className="flex items-center justify-between bg-coffee-brown px-4 py-3.5 text-white">
        <div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-full bg-white/15"><Sparkles className="h-4 w-4"/></span><div><p className="text-sm font-semibold">Lhasa Assistant</p><p className="text-[11px] text-white/75">Interior design guide</p></div></div>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="rounded-full p-2 hover:bg-white/10"><X className="h-4 w-4"/></button>
      </header>
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {messages.map((message, index) => <div key={index} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${message.role === 'user' ? 'rounded-br-sm bg-coffee-brown text-white' : 'rounded-bl-sm border border-sand-beige/70 bg-white text-dark-walnut'}`}>{message.mode === 'guide' && <span className="mb-1 block text-[10px] font-semibold text-coffee-brown">Studio guide</span>}{message.role === 'assistant' ? <MessageText content={message.content} /> : message.content}</div></div>)}
        {busy && <div className="flex items-center gap-2 text-xs text-deep-espresso/55"><LoaderCircle className="h-4 w-4 animate-spin"/> Thinking…</div>}
        {error && <div role="alert" className="rounded-xl border border-sand-beige bg-white p-3 text-xs text-dark-walnut"><p>{error}</p>{messages[messages.length - 1]?.role === 'user' && <button type="button" onClick={() => void sendMessage(messages[messages.length - 1].content, true)} className="mr-3 mt-2 font-semibold underline">Retry</button>}<a href="https://wa.me/918448333561" target="_blank" rel="noreferrer" className="mt-2 inline-block font-semibold text-coffee-brown underline">Chat with our team on WhatsApp</a></div>}
        {messages.length === 1 && <div className="flex flex-wrap gap-2 pt-1">{suggestions.map((suggestion) => <button key={suggestion} onClick={() => void sendMessage(suggestion)} className="rounded-full border border-sand-beige bg-white px-3 py-2 text-[11px] text-coffee-brown hover:border-coffee-brown">{suggestion}</button>)}</div>}
      </div>
      <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-sand-beige bg-white p-3"><input ref={inputRef} value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={1200} placeholder="Ask about your project…" aria-label="Message the assistant" className="editorial-input min-w-0 flex-1 rounded-full px-4 py-2.5 text-sm"/><button type="submit" disabled={!draft.trim() || busy} aria-label="Send message" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-coffee-brown text-white disabled:opacity-40"><Send className="h-4 w-4"/></button></form>
      <p className="bg-white px-4 pb-2 text-center text-[10px] text-dark-walnut/45">AI responses can be inaccurate. A Lhasa designer can review your plan.</p>
    </section>}
    {greeting && !open && (
      <div className="absolute right-[calc(100%+14px)] top-1/2 flex w-max max-w-[calc(100vw-7rem)] -translate-y-1/2 items-center rounded-xl border border-[#eaded3] bg-white text-dark-walnut shadow-lg">
        <span aria-hidden="true" className="absolute -right-1.5 size-3 rotate-45 border-r border-t border-[#eaded3] bg-white" />
        <button type="button" onClick={toggleChat} className="min-w-0 py-3 pl-4 text-left text-base leading-tight hover:text-coffee-brown">
          Hi! How may I assist you?
        </button>
        <button type="button" onClick={dismissGreeting} aria-label="Dismiss chat greeting" className="relative grid size-10 shrink-0 place-items-center rounded-full hover:bg-warm-ivory">
          <X size={15} />
        </button>
      </div>
    )}
    <button type="button" onClick={toggleChat} aria-label={open ? 'Close chat assistant' : 'Ask Lhasa'} aria-expanded={open} className="group ml-auto flex h-12 w-12 items-center justify-center gap-2 overflow-hidden rounded-full border border-white/45 bg-coffee-brown px-0 text-white shadow-[0_6px_18px_-8px_rgba(48,35,28,.48)] transition-[width,padding,background-color] duration-200 hover:w-[142px] hover:bg-dark-walnut hover:px-4 focus-visible:w-[142px] focus-visible:px-4 sm:h-14 sm:w-14">
      {open ? <X className="h-5 w-5 shrink-0"/> : <><span className="relative shrink-0"><MessageCircle className="h-5 w-5"/><Bot className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full bg-coffee-brown"/></span><span className="max-w-0 overflow-hidden whitespace-nowrap text-xs font-medium opacity-0 transition-all duration-300 group-hover:max-w-20 group-hover:opacity-100 group-focus-visible:max-w-20 group-focus-visible:opacity-100">Ask Lhasa</span></>}
    </button>
  </div>;
}
