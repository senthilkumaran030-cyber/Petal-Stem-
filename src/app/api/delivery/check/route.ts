import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { resolveDeliverySchedule } from '@/lib/delivery-engine';
import type { FulfillmentType } from '@/lib/types';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const requestedDate = sp.get('date');
  const pincode = (sp.get('pincode') || '').trim();
  const fulfillmentType: FulfillmentType = sp.get('fulfillmentType') === 'pickup' ? 'pickup' : 'delivery';

  const slots = db.listSlots();
  const holidays = db.listHolidays();
  const settings = db.getSiteSettings();
  const { slotUsage, dailyUsage } = db.getSlotAndDailyUsage();
  const pincodeRule = pincode ? db.getPincode(pincode) : null;

  const result = resolveDeliverySchedule({
    requestedDate,
    fulfillmentType,
    pincode,
    pincodeRule,
    slots,
    holidays,
    defaultDailyCap: settings.daily_order_cap,
    slotUsage,
    dailyUsage,
  });

  return NextResponse.json(result);
}
