import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { resolveDeliverySchedule } from '@/lib/delivery-engine';
import { computeServerOrderTotals } from '@/lib/pricing';
import { createGatewayOrder } from '@/lib/razorpay';
import { checkRateLimit, getClientIp, verifyTurnstileOrHoneypot } from '@/lib/rate-limit';

const createOrderSchema = z.object({
  idempotencyKey: z.string().min(8).max(100),
  customerName: z.string().trim().min(2).max(120),
  customerEmail: z.string().trim().email().max(160),
  customerPhone: z.string().trim().regex(/^[+\d\s-]{10,16}$/, 'Enter a valid 10-digit mobile number'),
  fulfillmentType: z.enum(['delivery', 'pickup']),
  addressLine: z.string().trim().max(300).optional().default(''),
  pincode: z.string().trim().max(10).optional().nullable(),
  deliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slotId: z.string().min(1),
  giftMessage: z.string().trim().max(400).optional().default(''),
  hidePriceOnReceipt: z.boolean().optional().default(false),
  specialInstructions: z.string().trim().max(400).optional().default(''),
  discountCode: z.string().trim().max(40).optional().nullable(),
  honeypot: z.string().optional(),
  turnstileToken: z.string().optional(),
  items: z
    .array(
      z.object({
        product_id: z.string().min(1),
        size_label: z.string().min(1),
        quantity: z.number().int().min(1).max(30),
        gift_note: z.string().max(240).optional(),
      })
    )
    .min(1),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`checkout:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many checkout attempts. Please wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please check your checkout details.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const botCheck = await verifyTurnstileOrHoneypot({
      honeypot: input.honeypot,
      turnstileToken: input.turnstileToken,
      ip,
    });
    if (!botCheck.ok) {
      return NextResponse.json({ error: botCheck.error || 'Verification failed' }, { status: 400 });
    }

    // Check idempotency first
    const existing = db.getOrderByIdempotencyKey(input.idempotencyKey);
    if (existing) {
      return NextResponse.json({
        ok: true,
        idempotentReplay: true,
        order: existing,
        gateway: {
          provider: existing.payment_provider,
          razorpayOrderId: existing.razorpay_order_id,
          amountPaise: existing.total_inr * 100,
          currency: 'INR',
          keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || null,
        },
      });
    }

    if (input.fulfillmentType === 'delivery') {
      if (!input.addressLine || input.addressLine.length < 6) {
        return NextResponse.json({ error: 'Please enter your complete delivery address.' }, { status: 400 });
      }
      if (!input.pincode || !/^\d{6}$/.test(input.pincode)) {
        return NextResponse.json({ error: 'Please enter a valid 6-digit delivery pincode.' }, { status: 400 });
      }
    }

    const pincodeRule = input.pincode ? db.getPincode(input.pincode) : null;
    const slots = db.listSlots();
    const holidays = db.listHolidays();
    const settings = db.getSiteSettings();
    const { slotUsage, dailyUsage } = db.getSlotAndDailyUsage();

    const schedule = resolveDeliverySchedule({
      requestedDate: input.deliveryDate,
      fulfillmentType: input.fulfillmentType,
      pincode: input.pincode,
      pincodeRule,
      slots,
      holidays,
      defaultDailyCap: settings.daily_order_cap,
      slotUsage,
      dailyUsage,
    });

    if (input.fulfillmentType === 'delivery' && !schedule.pincodeStatus.serviceable) {
      return NextResponse.json(
        { error: schedule.pincodeStatus.reason || 'Delivery unavailable for this pincode.' },
        { status: 400 }
      );
    }

    if (schedule.effectiveDate !== input.deliveryDate) {
      return NextResponse.json(
        {
          error:
            schedule.autoMoveReason ||
            `Selected date (${input.deliveryDate}) is unavailable. Earliest available date is ${schedule.effectiveDate}.`,
        },
        { status: 400 }
      );
    }

    const chosenSlot = schedule.dateAvailability.slots.find((s) => s.slot.id === input.slotId);
    if (!chosenSlot || !chosenSlot.available) {
      return NextResponse.json(
        { error: chosenSlot?.disabledReason || 'Selected time slot is no longer available.' },
        { status: 400 }
      );
    }

    const products = db.listProducts();
    const productsById = new Map(products.map((p) => [p.id, p]));
    const discount = input.discountCode ? db.getDiscountCode(input.discountCode) : null;

    const totals = computeServerOrderTotals({
      items: input.items,
      productsById,
      fulfillmentType: input.fulfillmentType,
      pincodeRule,
      discount,
      discountCodeRequested: input.discountCode,
    });

    if (input.discountCode && totals.discountError) {
      return NextResponse.json({ error: totals.discountError }, { status: 400 });
    }

    const year = new Date().getFullYear();
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const orderNumber = `PS-${year}-${suffix}`;

    const gateway = await createGatewayOrder({
      amountInr: totals.totalInr,
      receiptOrderNumber: orderNumber,
    });

    const holidayOverride = holidays.find((h) => h.date_iso === input.deliveryDate)?.daily_order_cap_override;
    const effectiveDailyCap = holidayOverride ?? settings.daily_order_cap;

    const order = db.createOrderAtomic({
      orderNumber,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      customerPhone: input.customerPhone,
      fulfillmentType: input.fulfillmentType,
      addressLine: input.fulfillmentType === 'pickup' ? 'Shop Pickup — Petal & Stem Studio' : input.addressLine,
      pincode: input.fulfillmentType === 'pickup' ? null : input.pincode ?? null,
      deliveryDate: input.deliveryDate,
      slotId: input.slotId,
      giftMessage: input.giftMessage,
      hidePriceOnReceipt: input.hidePriceOnReceipt,
      specialInstructions: input.specialInstructions,
      discountCode: totals.appliedCode,
      subtotalInr: totals.subtotalInr,
      discountInr: totals.discountInr,
      deliveryChargeInr: totals.deliveryChargeInr,
      totalInr: totals.totalInr,
      paymentProvider: gateway.provider,
      razorpayOrderId: gateway.razorpayOrderId,
      idempotencyKey: input.idempotencyKey,
      dailyCap: effectiveDailyCap,
      items: totals.pricedItems,
    });

    return NextResponse.json({
      ok: true,
      order,
      gateway,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to create order.' },
      { status: 400 }
    );
  }
}
