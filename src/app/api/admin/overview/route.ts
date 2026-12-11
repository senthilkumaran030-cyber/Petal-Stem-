import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireStaff } from '@/lib/auth';
import { addDaysIst, getIstClock } from '@/lib/delivery-engine';

export async function GET() {
  try {
    const staff = await requireStaff(['Owner', 'Manager', 'Staff']);
    const todayIst = getIstClock().dateIso;
    const orders = db.listOrders();
    const products = db.listProducts();
    const categories = db.listCategories();

    const paidOrders = orders.filter((o) => o.payment_status === 'paid' && o.status !== 'Cancelled');
    const totalRevenue = paidOrders.reduce((acc, o) => acc + o.total_inr, 0);
    const todaysOrders = orders.filter((o) => o.delivery_date === todayIst || o.created_at.startsWith(todayIst));
    const pendingOrders = orders.filter((o) => o.status === 'Order Received' || o.status === 'Preparing');
    const completedOrders = orders.filter((o) => o.status === 'Delivered');
    const outOfStockCount = products.filter((p) => !p.is_available || p.stock_count <= 0).length;

    // 7-day sales chart data
    const dailySales: { date: string; orders: number; revenueInr: number }[] = [];
    for (let i = -5; i <= 1; i++) {
      const d = addDaysIst(todayIst, i);
      const dayOrders = orders.filter(
        (o) => (o.delivery_date === d || o.created_at.slice(0, 10) === d) && o.status !== 'Cancelled'
      );
      dailySales.push({
        date: d,
        orders: dayOrders.length,
        revenueInr: dayOrders.filter((o) => o.payment_status === 'paid').reduce((s, o) => s + o.total_inr, 0),
      });
    }

    return NextResponse.json({
      staff,
      metrics: {
        totalOrders: orders.length,
        todaysOrders: todaysOrders.length,
        totalRevenueInr: totalRevenue,
        pendingOrders: pendingOrders.length,
        completedOrders: completedOrders.length,
        outOfStockItems: outOfStockCount,
      },
      dailySales,
      orders,
      products,
      categories,
      pincodes: db.listPincodes(),
      slots: db.listSlots(),
      holidays: db.listHolidays(),
      discounts: db.listDiscountCodes(),
      enquiries: db.listCustomEnquiries(),
      subscriptions: db.listSubscriptions(),
      customers: db.listCustomersSummary(),
      notifications: db.listNotificationLogs(80),
      auditLogs: db.listAuditLogs(80),
      staffProfiles: staff.role === 'Owner' ? db.listStaffProfiles() : [],
      settings: db.getSiteSettings(),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'UNAUTHORIZED') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
}
