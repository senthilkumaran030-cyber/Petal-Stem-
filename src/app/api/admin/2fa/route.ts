import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { generateTotpSecret, requireStaff, verifyTotpCode } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const staff = await requireStaff(['Owner', 'Manager', 'Staff']);
    const body = (await req.json()) as { action: 'setup' | 'enable' | 'disable'; secret?: string; code?: string };

    if (body.action === 'setup') {
      const secret = generateTotpSecret();
      const otpauth = `otpauth://totp/Petal%20%26%20Stem:${encodeURIComponent(staff.email)}?secret=${secret}&issuer=Petal%20%26%20Stem`;
      return NextResponse.json({ ok: true, secret, otpauth });
    }

    if (body.action === 'enable') {
      if (!body.secret || !body.code || !verifyTotpCode(body.secret, body.code)) {
        return NextResponse.json({ error: 'Invalid 6-digit authenticator code.' }, { status: 400 });
      }
      db.updateStaff2FA(staff.id, true, body.secret);
      db.addAuditLog({
        staffId: staff.id,
        staffEmail: staff.email,
        staffRole: staff.role,
        action: 'ENABLE_2FA',
        entityType: 'staff_profiles',
        entityId: staff.id,
        details: {},
      });
      return NextResponse.json({ ok: true, totp_enabled: true });
    }

    if (body.action === 'disable') {
      db.updateStaff2FA(staff.id, false, null);
      db.addAuditLog({
        staffId: staff.id,
        staffEmail: staff.email,
        staffRole: staff.role,
        action: 'DISABLE_2FA',
        entityType: 'staff_profiles',
        entityId: staff.id,
        details: {},
      });
      return NextResponse.json({ ok: true, totp_enabled: false });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'UNAUTHORIZED') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
}
