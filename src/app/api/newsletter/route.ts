import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { checkRateLimit, getClientIp, verifyTurnstileOrHoneypot } from '@/lib/rate-limit';

const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  honeypot: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`nl:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many requests. Please wait a minute.' }, { status: 429 });
  }
  try {
    const body = await req.json();
    const parsed = newsletterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    const bot = await verifyTurnstileOrHoneypot({ honeypot: parsed.data.honeypot, ip });
    if (!bot.ok) return NextResponse.json({ error: bot.error }, { status: 400 });

    const res = db.subscribeNewsletter(parsed.data.email);
    return NextResponse.json({
      ok: true,
      alreadySubscribed: res.alreadySubscribed,
      message: res.alreadySubscribed
        ? 'You are already subscribed to seasonal bloom notes!'
        : 'Welcome to Petal & Stem! Watch your inbox for seasonal stems and festive previews.',
    });
  } catch {
    return NextResponse.json({ error: 'Unable to subscribe right now.' }, { status: 500 });
  }
}
