import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { dispatchOrderNotifications } from '@/lib/notifications';
import { verifyRazorpayWebhookSignature } from '@/lib/razorpay';

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get('x-razorpay-signature');

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
  }

  try {
    const event = JSON.parse(rawBody) as {
      event?: string;
      payload?: { payment?: { entity?: { id?: string; order_id?: string } } };
    };

    const paymentEntity = event.payload?.payment?.entity;
    const rpOrderId = paymentEntity?.order_id;
    const rpPaymentId = paymentEntity?.id;
    if (!rpOrderId) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const order = db.getOrderByRazorpayOrderId(rpOrderId);
    if (!order) {
      return NextResponse.json({ ok: true, notFound: true });
    }

    if (event.event === 'payment.captured' && order.payment_status !== 'paid' && rpPaymentId) {
      const paid = db.markOrderPaid(order.order_number, rpPaymentId);
      await dispatchOrderNotifications({
        order: paid,
        event: 'order_confirmed',
        logFn: async (rec) => db.addNotificationLog(rec),
      });
    } else if (event.event === 'payment.failed' && order.payment_status === 'pending') {
      db.markOrderPaymentFailed(order.order_number);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Malformed webhook payload' }, { status: 400 });
  }
}
