import { NextResponse } from 'next/server';
import { CUSTOMER_COOKIE_NAME, getCustomerSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET() {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ customer: null, orders: [], subscriptions: [] });
  return NextResponse.json({
    customer: { id: session.id, name: session.name, email: session.email, phone: session.phone },
    orders: db.listOrdersForCustomer(session.email),
    subscriptions: db.listSubscriptions(session.email),
  });
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(CUSTOMER_COOKIE_NAME);
  return res;
}
