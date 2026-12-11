import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const trackSchema = z.object({
  orderNumber: z.string().trim().min(4),
  contact: z.string().trim().min(4), // matching email or phone
});

function normalizePhone(v: string): string {
  const digits = v.replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`track:${ip}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many tracking requests. Please wait a minute.' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = trackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Enter both your Order ID and matching phone or email.' }, { status: 400 });
    }

    const order = db.getOrderByNumber(parsed.data.orderNumber);
    if (!order) {
      return NextResponse.json({ error: 'No order found matching that Order ID and contact.' }, { status: 404 });
    }

    const qContact = parsed.data.contact.trim().toLowerCase();
    const emailMatches = order.customer_email.trim().toLowerCase() === qContact;
    const phoneMatches =
      normalizePhone(qContact).length >= 10 && normalizePhone(order.customer_phone) === normalizePhone(qContact);

    if (!emailMatches && !phoneMatches) {
      return NextResponse.json({ error: 'No order found matching that Order ID and contact.' }, { status: 404 });
    }

    const logs = db.listNotificationLogs(30).filter((l) => l.order_number === order.order_number);

    return NextResponse.json({
      ok: true,
      order: {
        order_number: order.order_number,
        customer_name: order.customer_name,
        fulfillment_type: order.fulfillment_type,
        delivery_date: order.delivery_date,
        slot_label: order.slot_label,
        status: order.status,
        payment_status: order.payment_status,
        hide_price_on_receipt: order.hide_price_on_receipt,
        total_inr: order.hide_price_on_receipt ? null : order.total_inr,
        gift_message: order.gift_message,
        created_at: order.created_at,
        updated_at: order.updated_at,
        items: (order.items ?? []).map((it) => ({
          product_name: it.product_name,
          size_label: it.size_label,
          quantity: it.quantity,
          unit_price_inr: order.hide_price_on_receipt ? null : it.unit_price_inr,
        })),
      },
      notifications: logs.map((l) => ({
        channel: l.channel,
        template_name: l.template_name,
        status: l.status,
        created_at: l.created_at,
      })),
    });
  } catch {
    return NextResponse.json({ error: 'Unable to look up order right now.' }, { status: 500 });
  }
}
