import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { CUSTOMER_COOKIE_NAME, createCustomerSessionToken } from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const regSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  phone: z.string().trim().regex(/^[+\d\s-]{10,16}$/, 'Enter a valid 10-digit phone'),
  password: z.string().min(6).max(100),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`cust-reg:${ip}`, 10, 60_000);
  if (!rl.allowed) return NextResponse.json({ error: 'Too many attempts' }, { status: 429 });

  try {
    const body = await req.json();
    const parsed = regSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please enter valid registration details (min 6 char password).' }, { status: 400 });
    }

    const customer = db.createCustomerAccount(parsed.data);
    const token = createCustomerSessionToken(customer);
    const res = NextResponse.json({ ok: true, customer });
    res.cookies.set(CUSTOMER_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 14,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to register' },
      { status: 400 }
    );
  }
}
