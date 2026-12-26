import { callbackBudgets, mobileDigits } from '@/lib/callback';
import { propertyTypes } from '@/lib/consultationDetails';
import { EnquiryLimit } from '@/lib/enquiryGuard';
import { saveContactLead } from '@/lib/contactLead';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

const attempts = new Map<string, { count: number; until: number }>();
const windowMs = 10 * 60 * 1000;
const locations = new Set([
  'Noida / Greater Noida West', 'Delhi', 'Gurugram', 'Ghaziabad',
  'Faridabad', 'Other / Remote Consultation',
]);

function reply(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

export async function POST(request: NextRequest) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const to = process.env.CONTACT_EMAIL_TO || 'care@lhasainteriors.com';
  if (!process.env.MYSQL_URL && (!key || !from)) return reply('Email delivery is temporarily unavailable. Please contact the studio directly.', 503);

  const now = Date.now();
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  attempts.forEach((entry, address) => { if (entry.until <= now) attempts.delete(address); });
  const entry = attempts.get(ip);
  if (entry && entry.count >= 5) return reply('Too many requests. Please try again in 10 minutes.', 429);
  if (!entry && attempts.size >= 10000) return reply('Please try again later.', 429);
  attempts.set(ip, { count: (entry?.count || 0) + 1, until: entry?.until || now + windowMs });

  if (Number(request.headers.get('content-length') || 0) > 12000) return reply('Message is too long.', 413);
  let data: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 12000) return reply('Message is too long.', 413);
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return reply('Invalid form details.', 400);
    data = parsed as Record<string, unknown>;
  } catch {
    return reply('Invalid form details.', 400);
  }
  if (data.website) return NextResponse.json({ok:true});
  const field = (name: string) => typeof data[name] === 'string' ? (data[name] as string).trim() : '';
  const name = field('name');
  const callback = data.kind === 'callback';
  const phone = callback ? mobileDigits(field('phone')) : field('phone');
  const email = callback ? '' : field('email');
  const city = field('city');
  const propertyType = field('propertyType');
  const budget = field('budget');
  let message = field('message');
  if (callback) {
    if (!name || name.length > 100 || !city || city.length > 120 || /[\x00-\x1f\x7f]/.test(name + city) ||
        !/^[6-9]\d{9}$/.test(phone) || !propertyTypes.includes(propertyType) ||
        (budget && !callbackBudgets.includes(budget))) {
      return reply('Check your name, Indian mobile number, location, property type and budget.', 400);
    }
    message = `Callback requested for ${propertyType}. Estimated budget: ${budget || 'Not specified'}.`;
  } else if (!name || /[\x00-\x1f\x7f]/.test(name+phone+email) || name.length > 100 || !/^\+?[\d\s()-]{7,20}$/.test(phone) || phone.replace(/\D/g, '').length < 7 ||
      email.length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !locations.has(city) || !message || message.length > 4000) {
    return reply('Please check your name, phone, email, location and message.', 400);
  }

  let leadId: string | undefined;
  if (process.env.MYSQL_URL) {
    try {
      leadId = await saveContactLead({ name, phone, email, city, message, callback: callback ? { propertyType, budget } : undefined });
      if(!leadId) return NextResponse.json({ok:true});
    } catch (error) {
      if(error instanceof EnquiryLimit) return reply(error.message,429);
      console.error('Contact storage failed', (error as { code?: string }).code);
      return reply('Unable to save your enquiry. Please try again or contact the studio directly.', 503);
    }
  }
  const saved = () => NextResponse.json({ ok: true, leadId });
  if (!key || !from) return saved();

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from, to: [to], reply_to: email || undefined,
        subject: callback ? 'New callback request' : 'New interior design enquiry',
        text: `Name: ${name}\nPhone: ${phone}\nEmail: ${email}\nLocation: ${city}\n\nMessage:\n${message}`,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error('Email failed');
    return saved();
  } catch {
    if (leadId) {
      console.warn('Studio email failed for saved lead', leadId);
      return saved();
    }
    return reply('Your message could not be sent. Please try again or email the studio directly.', 502);
  }
}
