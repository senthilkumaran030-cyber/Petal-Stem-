import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { dispatchCustomEnquiryNotification } from '@/lib/notifications';
import { checkRateLimit, getClientIp, verifyTurnstileOrHoneypot } from '@/lib/rate-limit';

const MAX_FILES = 4;
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

const enquirySchema = z.object({
  enquiryType: z.enum([
    'Custom Bouquet',
    'Wedding Decoration',
    'Corporate Event',
    'Birthday Decoration',
    'Special Occasion',
  ]),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().regex(/^[+\d\s-]{10,16}$/, 'Enter a valid 10-digit phone number'),
  occasion: z.string().trim().min(2).max(120),
  preferredFlowers: z.string().trim().max(250).optional().default(''),
  colorPalette: z.string().trim().max(160).optional().default(''),
  budgetRange: z.string().trim().min(2).max(80),
  requiredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  instructions: z.string().trim().max(1000).optional().default(''),
  honeypot: z.string().optional(),
  turnstileToken: z.string().optional(),
});

function detectImageType(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { ext: 'png', mime: 'image/png' };
  }
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`custom-enquiry:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many enquiries submitted. Please wait a minute.' }, { status: 429 });
  }

  try {
    const form = await req.formData();
    const raw = {
      enquiryType: String(form.get('enquiryType') ?? ''),
      name: String(form.get('name') ?? ''),
      email: String(form.get('email') ?? ''),
      phone: String(form.get('phone') ?? ''),
      occasion: String(form.get('occasion') ?? ''),
      preferredFlowers: String(form.get('preferredFlowers') ?? ''),
      colorPalette: String(form.get('colorPalette') ?? ''),
      budgetRange: String(form.get('budgetRange') ?? ''),
      requiredDate: String(form.get('requiredDate') ?? ''),
      instructions: String(form.get('instructions') ?? ''),
      honeypot: String(form.get('honeypot') ?? ''),
      turnstileToken: String(form.get('turnstileToken') ?? ''),
    };

    const parsed = enquirySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please complete all required enquiry fields.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const bot = await verifyTurnstileOrHoneypot({
      honeypot: parsed.data.honeypot,
      turnstileToken: parsed.data.turnstileToken,
      ip,
    });
    if (!bot.ok) {
      return NextResponse.json({ error: bot.error || 'Spam check failed' }, { status: 400 });
    }

    const uploadedFiles = form.getAll('photos').filter((f): f is File => f instanceof File && f.size > 0);
    if (uploadedFiles.length > MAX_FILES) {
      return NextResponse.json({ error: `Please upload at most ${MAX_FILES} reference photos.` }, { status: 400 });
    }

    const savedUrls: string[] = [];
    if (uploadedFiles.length > 0) {
      const uploadDir = path.resolve(process.cwd(), 'public', 'uploads', 'enquiries');
      await fs.mkdir(uploadDir, { recursive: true });

      for (const file of uploadedFiles) {
        if (file.size > MAX_FILE_BYTES) {
          return NextResponse.json({ error: `"${file.name}" exceeds the 5 MB size limit.` }, { status: 400 });
        }
        const buf = Buffer.from(await file.arrayBuffer());
        const detected = detectImageType(buf);
        if (!detected) {
          return NextResponse.json(
            { error: `"${file.name}" is not a valid JPG, PNG, or WebP image.` },
            { status: 400 }
          );
        }
        const filename = `enq-${crypto.randomUUID()}.${detected.ext}`;
        await fs.writeFile(path.join(uploadDir, filename), buf);
        savedUrls.push(`/uploads/enquiries/${filename}`);
      }
    }

    const enquiry = db.createCustomEnquiry({
      enquiry_type: parsed.data.enquiryType,
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      occasion: parsed.data.occasion,
      preferred_flowers: parsed.data.preferredFlowers,
      color_palette: parsed.data.colorPalette,
      budget_range: parsed.data.budgetRange,
      required_date: parsed.data.requiredDate,
      instructions: parsed.data.instructions,
      reference_photos: savedUrls,
    });

    await dispatchCustomEnquiryNotification({
      enquiryId: enquiry.id,
      customerName: enquiry.name,
      customerEmail: enquiry.email,
      enquiryType: enquiry.enquiry_type,
      requiredDate: enquiry.required_date,
      logFn: async (rec) => db.addNotificationLog(rec),
    });

    return NextResponse.json({ ok: true, enquiry });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to submit enquiry' },
      { status: 500 }
    );
  }
}
