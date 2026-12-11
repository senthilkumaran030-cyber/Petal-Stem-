import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { dispatchCustomEnquiryNotification } from '@/lib/notifications';
import { checkRateLimit, getClientIp, verifyTurnstileOrHoneypot } from '@/lib/rate-limit';

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z.string().trim().max(20).optional().default(''),
  subject: z.string().trim().min(2).max(140),
  message: z.string().trim().min(8).max(1500),
  honeypot: z.string().optional(),
  turnstileToken: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`contact:${ip}`, 8, 60_000);
  if (!rl.allowed) return NextResponse.json({ error: 'Too many messages sent. Please try later.' }, { status: 429 });

  try {
    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please complete all required fields.' }, { status: 400 });
    }
    const bot = await verifyTurnstileOrHoneypot({
      honeypot: parsed.data.honeypot,
      turnstileToken: parsed.data.turnstileToken,
      ip,
    });
    if (!bot.ok) return NextResponse.json({ error: bot.error }, { status: 400 });

    const saved = db.createCustomEnquiry({
      enquiry_type: 'Contact Message',
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone || 'Not provided',
      occasion: parsed.data.subject,
      preferred_flowers: '',
      color_palette: '',
      budget_range: 'General Enquiry',
      required_date: new Date().toISOString().slice(0, 10),
      instructions: parsed.data.message,
      reference_photos: [],
    });

    await dispatchCustomEnquiryNotification({
      enquiryId: saved.id,
      customerName: saved.name,
      customerEmail: saved.email,
      enquiryType: 'Contact Message',
      requiredDate: saved.required_date,
      logFn: async (rec) => db.addNotificationLog(rec),
    });

    return NextResponse.json({ ok: true, id: saved.id });
  } catch {
    return NextResponse.json({ error: 'Unable to send message right now.' }, { status: 500 });
  }
}
