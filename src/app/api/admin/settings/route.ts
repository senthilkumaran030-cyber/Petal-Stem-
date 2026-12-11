import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireStaff } from '@/lib/auth';
import type { CustomEnquiry, StaffRole } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const staff = await requireStaff(['Owner', 'Manager', 'Staff']);
    const body = (await req.json()) as { type: string; payload: Record<string, unknown> };
    const p = body.payload || {};

    switch (body.type) {
      case 'upsert_pincode': {
        if (staff.role === 'Staff') throw new Error('FORBIDDEN');
        db.upsertPincode({
          code: String(p.code).trim(),
          area_name: String(p.area_name).trim(),
          serviceable: Boolean(p.serviceable),
          delivery_charge_inr: Number(p.delivery_charge_inr) || 0,
          same_day_eligible: Boolean(p.same_day_eligible),
        });
        break;
      }
      case 'delete_pincode': {
        if (staff.role === 'Staff') throw new Error('FORBIDDEN');
        db.deletePincode(String(p.code));
        break;
      }
      case 'update_slot': {
        if (staff.role === 'Staff') throw new Error('FORBIDDEN');
        db.updateSlot({
          id: String(p.id),
          max_capacity: Math.max(0, Number(p.max_capacity)),
          active: Boolean(p.active),
        });
        break;
      }
      case 'upsert_holiday': {
        if (staff.role === 'Staff') throw new Error('FORBIDDEN');
        db.upsertHoliday({
          date_iso: String(p.date_iso),
          reason: String(p.reason),
          is_closed: Boolean(p.is_closed),
          daily_order_cap_override: p.daily_order_cap_override ? Number(p.daily_order_cap_override) : null,
        });
        break;
      }
      case 'delete_holiday': {
        if (staff.role === 'Staff') throw new Error('FORBIDDEN');
        db.deleteHoliday(String(p.id));
        break;
      }
      case 'upsert_discount': {
        if (staff.role === 'Staff') throw new Error('FORBIDDEN');
        db.upsertDiscountCode({
          code: String(p.code).toUpperCase(),
          discount_type: p.discount_type === 'flat' ? 'flat' : 'percent',
          value: Number(p.value),
          min_order_inr: Number(p.min_order_inr) || 0,
          max_uses: Number(p.max_uses) || 100,
          expires_at: p.expires_at ? String(p.expires_at) : null,
          active: Boolean(p.active),
          description: String(p.description || ''),
        });
        break;
      }
      case 'delete_discount': {
        if (staff.role === 'Staff') throw new Error('FORBIDDEN');
        db.deleteDiscountCode(String(p.code));
        break;
      }
      case 'update_settings': {
        if (staff.role === 'Staff') throw new Error('FORBIDDEN');
        if (p.daily_order_cap !== undefined) {
          db.updateSiteSetting('daily_order_cap', Math.max(1, Number(p.daily_order_cap)));
        }
        if (p.promo_banner !== undefined) {
          db.updateSiteSetting('promo_banner', p.promo_banner);
        }
        break;
      }
      case 'update_enquiry_status': {
        db.updateCustomEnquiryStatus(String(p.id), String(p.status) as CustomEnquiry['status']);
        break;
      }
      case 'update_subscription': {
        db.updateSubscriptionAction(String(p.id), p.action as 'pause' | 'resume' | 'skip' | 'cancel');
        break;
      }
      case 'create_staff': {
        if (staff.role !== 'Owner') throw new Error('FORBIDDEN');
        db.createStaffProfile({
          name: String(p.name),
          email: String(p.email),
          role: String(p.role) as StaffRole,
          password: String(p.password),
        });
        break;
      }
      case 'toggle_staff': {
        if (staff.role !== 'Owner') throw new Error('FORBIDDEN');
        db.toggleStaffActive(String(p.id), Boolean(p.active));
        break;
      }
      default:
        return NextResponse.json({ error: 'Unknown settings action' }, { status: 400 });
    }

    db.addAuditLog({
      staffId: staff.id,
      staffEmail: staff.email,
      staffRole: staff.role,
      action: body.type.toUpperCase(),
      entityType: 'admin_settings',
      entityId: String(p.id || p.code || p.date_iso || 'global'),
      details: p,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to update settings';
    if (msg === 'UNAUTHORIZED') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (msg === 'FORBIDDEN') return NextResponse.json({ error: 'Insufficient role permissions.' }, { status: 403 });
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
