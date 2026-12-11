import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import {
  STAFF_COOKIE_NAME,
  createStaffSessionToken,
  getStaffSession,
  verifyPassword,
  verifyTotpCode,
} from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const staffLoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
  totpCode: z.string().optional(),
});

export async function GET() {
  const session = await getStaffSession();
  return NextResponse.json({ staff: session });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`admin-login:${ip}`, 10, 60_000);
  if (!rl.allowed) return NextResponse.json({ error: 'Too many sign-in attempts. Wait 1 minute.' }, { status: 429 });

  try {
    const body = await req.json();
    const parsed = staffLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Valid email and password are required.' }, { status: 400 });
    }

    const staff = db.findStaffByEmail(parsed.data.email);
    if (!staff || !staff.active || !verifyPassword(parsed.data.password, staff.password_hash)) {
      return NextResponse.json({ error: 'Invalid credentials or inactive staff account.' }, { status: 401 });
    }

    if (staff.totp_enabled && staff.totp_secret) {
      if (!parsed.data.totpCode || !verifyTotpCode(staff.totp_secret, parsed.data.totpCode)) {
        return NextResponse.json(
          { error: '2FA verification code required or invalid.', requires2fa: true },
          { status: 401 }
        );
      }
    }

    const token = createStaffSessionToken({
      id: staff.id,
      name: staff.name,
      email: staff.email,
      role: staff.role,
    });

    db.addAuditLog({
      staffId: staff.id,
      staffEmail: staff.email,
      staffRole: staff.role,
      action: 'STAFF_LOGIN',
      entityType: 'staff_profiles',
      entityId: staff.id,
      details: { ip },
    });

    const res = NextResponse.json({
      ok: true,
      staff: { id: staff.id, name: staff.name, email: staff.email, role: staff.role },
    });
    res.cookies.set(STAFF_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Unable to sign in.' }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(STAFF_COOKIE_NAME);
  return res;
}
