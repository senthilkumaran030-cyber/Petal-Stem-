import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCustomerSession, getStaffSession } from '@/lib/auth';

const actionSchema = z.object({
  action: z.enum(['pause', 'resume', 'skip', 'cancel']),
  email: z.string().email().optional(),
});

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const body = await req.json();
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid subscription action' }, { status: 400 });
    }

    const staff = await getStaffSession();
    const customer = await getCustomerSession();
    const sub = db.listSubscriptions().find((s) => s.id === id);
    if (!sub) {
      return NextResponse.json({ error: 'Subscription not found' }, { status: 404 });
    }

    const matchesCustomer =
      (customer && customer.email.toLowerCase() === sub.customer_email.toLowerCase()) ||
      (parsed.data.email && parsed.data.email.toLowerCase() === sub.customer_email.toLowerCase());

    if (!staff && !matchesCustomer) {
      return NextResponse.json({ error: 'Please sign in or enter your subscription email to manage.' }, { status: 403 });
    }

    const updated = db.updateSubscriptionAction(id, parsed.data.action);
    return NextResponse.json({ ok: true, subscription: updated });
  } catch {
    return NextResponse.json({ error: 'Unable to update subscription' }, { status: 500 });
  }
}
