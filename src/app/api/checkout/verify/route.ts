import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { dispatchOrderNotifications } from '@/lib/notifications';
import { computeSandboxPaymentSignature, isRazorpayLiveConfigured, verifyGatewaySignature } from '@/lib/razorpay';

const verifySchema = z.object({
  orderNumber: z.string().min(3),
  razorpayOrderId: z.string().min(3),
  razorpayPaymentId: z.string().min(3),
  razorpaySignature: z.string().min(10),
});

/**
 * Verifies Razorpay (or Sandbox HMAC) payment signature and marks order paid.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid payment verification payload' }, { status: 400 });
    }

    const order = db.getOrderByNumber(parsed.data.orderNumber);
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    if (order.payment_status === 'paid') {
      return NextResponse.json({ ok: true, order, alreadyVerified: true });
    }

    if (order.razorpay_order_id !== parsed.data.razorpayOrderId) {
      return NextResponse.json({ error: 'Order ID mismatch' }, { status: 400 });
    }

    const valid = verifyGatewaySignature({
      provider: order.payment_provider,
      razorpayOrderId: parsed.data.razorpayOrderId,
      razorpayPaymentId: parsed.data.razorpayPaymentId,
      signature: parsed.data.razorpaySignature,
    });

    if (!valid) {
      return NextResponse.json({ error: 'Payment signature verification failed.' }, { status: 400 });
    }

    const paidOrder = db.markOrderPaid(order.order_number, parsed.data.razorpayPaymentId);

    await dispatchOrderNotifications({
      order: paidOrder,
      event: 'order_confirmed',
      logFn: async (rec) => db.addNotificationLog(rec),
    });

    return NextResponse.json({ ok: true, order: paidOrder });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Payment verification failed' },
      { status: 500 }
    );
  }
}

/**
 * Sandbox-only simulated payment completion endpoint (strictly disabled when live Razorpay is active).
 */
export async function PUT(req: NextRequest) {
  if (isRazorpayLiveConfigured()) {
    return NextResponse.json({ error: 'Sandbox payment endpoint is disabled in live Razorpay mode.' }, { status: 403 });
  }

  try {
    const body = (await req.json()) as { orderNumber?: string; outcome?: 'success' | 'fail' };
    if (!body.orderNumber) {
      return NextResponse.json({ error: 'orderNumber is required' }, { status: 400 });
    }

    const order = db.getOrderByNumber(body.orderNumber);
    if (!order || order.payment_provider !== 'sandbox') {
      return NextResponse.json({ error: 'Sandbox order not found' }, { status: 404 });
    }

    if (body.outcome === 'fail') {
      const failed = db.markOrderPaymentFailed(order.order_number);
      return NextResponse.json({ ok: false, order: failed, error: 'Simulated payment failure in Sandbox Mode. Reserved stock has been restored.' });
    }

    const paymentId = `pay_sandbox_${crypto.randomBytes(6).toString('hex')}`;
    const signature = computeSandboxPaymentSignature(order.razorpay_order_id!, paymentId);

    return NextResponse.json({
      ok: true,
      razorpayOrderId: order.razorpay_order_id,
      razorpayPaymentId: paymentId,
      razorpaySignature: signature,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Sandbox checkout error' },
      { status: 500 }
    );
  }
}
