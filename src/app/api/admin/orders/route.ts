import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { requireStaff } from '@/lib/auth';
import { dispatchOrderNotifications } from '@/lib/notifications';
import type { OrderStatus } from '@/lib/types';

const updateOrderSchema = z.object({
  orderNumber: z.string().min(3),
  status: z.enum(['Order Received', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled']),
});

export async function PATCH(req: NextRequest) {
  try {
    const staff = await requireStaff(['Owner', 'Manager', 'Staff']);
    const body = await req.json();
    const parsed = updateOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid status payload' }, { status: 400 });
    }

    if (parsed.data.status === 'Cancelled' && staff.role === 'Staff') {
      return NextResponse.json({ error: 'Only Owner or Manager can cancel orders.' }, { status: 403 });
    }

    const updated = db.updateOrderStatus(parsed.data.orderNumber, parsed.data.status as OrderStatus);

    await dispatchOrderNotifications({
      order: updated,
      event: 'status_updated',
      newStatus: updated.status,
      logFn: async (rec) => db.addNotificationLog(rec),
    });

    db.addAuditLog({
      staffId: staff.id,
      staffEmail: staff.email,
      staffRole: staff.role,
      action: 'UPDATE_ORDER_STATUS',
      entityType: 'orders',
      entityId: updated.order_number,
      details: { status: updated.status },
    });

    return NextResponse.json({ ok: true, order: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to update order';
    if (msg === 'UNAUTHORIZED') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (msg === 'FORBIDDEN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
