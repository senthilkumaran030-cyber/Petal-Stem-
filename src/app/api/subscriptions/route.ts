import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCustomerSession } from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const SUBSCRIPTION_PLANS = [
  { id: 'home-weekly', name: 'Home Fresh Weekly', frequency: 'weekly' as const, space_type: 'home' as const, price_inr: 1199 },
  { id: 'home-monthly', name: 'Home Botanical Monthly', frequency: 'monthly' as const, space_type: 'home' as const, price_inr: 1699 },
  { id: 'office-weekly', name: 'Studio Desk Weekly Bloom', frequency: 'weekly' as const, space_type: 'office' as const, price_inr: 1399 },
  { id: 'office-monthly', name: 'Reception Statement Monthly', frequency: 'monthly' as const, space_type: 'office' as const, price_inr: 2499 },
];

const createSubSchema = z.object({
  planId: z.string().min(1),
  flowerPreferences: z.string().trim().max(300).optional().default(''),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  customerName: z.string().trim().min(2).max(120),
  customerEmail: z.string().trim().email(),
  customerPhone: z.string().trim().regex(/^[+\d\s-]{10,16}$/, 'Enter a valid mobile number'),
  addressLine: z.string().trim().min(6).max(300),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit pincode'),
});

export async function GET(req: NextRequest) {
  const emailParam = req.nextUrl.searchParams.get('email');
  const session = await getCustomerSession();
  const targetEmail = session?.email || emailParam;
  if (!targetEmail) {
    return NextResponse.json({ subscriptions: [] });
  }
  return NextResponse.json({ subscriptions: db.listSubscriptions(targetEmail) });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`sub:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many requests. Please wait.' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = createSubSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please check your subscription details.' }, { status: 400 });
    }

    const plan = SUBSCRIPTION_PLANS.find((p) => p.id === parsed.data.planId);
    if (!plan) {
      return NextResponse.json({ error: 'Invalid subscription plan.' }, { status: 400 });
    }

    const pin = db.getPincode(parsed.data.pincode);
    if (!pin || !pin.serviceable) {
      return NextResponse.json(
        { error: `Pincode ${parsed.data.pincode} is outside our recurring delivery zone.` },
        { status: 400 }
      );
    }

    const sub = db.createSubscription({
      plan_name: plan.name,
      frequency: plan.frequency,
      space_type: plan.space_type,
      price_inr: plan.price_inr,
      flower_preferences: parsed.data.flowerPreferences,
      start_date: parsed.data.startDate,
      next_delivery_date: parsed.data.startDate,
      customer_name: parsed.data.customerName,
      customer_email: parsed.data.customerEmail,
      customer_phone: parsed.data.customerPhone,
      address_line: parsed.data.addressLine,
      pincode: parsed.data.pincode,
      razorpay_subscription_id: `sub_sandbox_${crypto.randomBytes(5).toString('hex')}`,
    });

    return NextResponse.json({ ok: true, subscription: sub });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to start subscription' },
      { status: 500 }
    );
  }
}
