import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireStaff } from '@/lib/auth';

function csvEscape(val: string | number | null | undefined): string {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET() {
  try {
    const staff = await requireStaff(['Owner', 'Manager']);
    const orders = db.listOrders();
    const header = [
      'Order Number',
      'Date',
      'Customer',
      'Email',
      'Phone',
      'Fulfillment',
      'Delivery Date',
      'Slot',
      'Pincode',
      'Subtotal INR',
      'Discount INR',
      'Delivery INR',
      'Total INR',
      'Payment Status',
      'Order Status',
    ];
    const rows = orders.map((o) =>
      [
        o.order_number,
        o.created_at,
        o.customer_name,
        o.customer_email,
        o.customer_phone,
        o.fulfillment_type,
        o.delivery_date,
        o.slot_label || o.slot_id,
        o.pincode || 'Pickup',
        o.subtotal_inr,
        o.discount_inr,
        o.delivery_charge_inr,
        o.total_inr,
        o.payment_status,
        o.status,
      ]
        .map(csvEscape)
        .join(',')
    );

    db.addAuditLog({
      staffId: staff.id,
      staffEmail: staff.email,
      staffRole: staff.role,
      action: 'EXPORT_ORDERS_CSV',
      entityType: 'orders',
      entityId: 'csv-export',
      details: { count: orders.length },
    });

    const csv = [header.join(','), ...rows].join('\r\n');
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="petal-stem-orders-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'UNAUTHORIZED') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ error: 'Only Owner or Manager can export sales CSV.' }, { status: 403 });
  }
}
