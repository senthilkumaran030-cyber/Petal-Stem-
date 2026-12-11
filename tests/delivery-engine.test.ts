import { describe, expect, it } from 'vitest';
import { getIstClock, resolveDeliverySchedule } from '@/lib/delivery-engine';
import type { DeliverySlot, PincodeRule, ShopHoliday } from '@/lib/types';

const SLOTS: DeliverySlot[] = [
  { id: 'slot-morning', label: '9:00 AM – 12:00 PM', start_hour_ist: 9, end_hour_ist: 12, max_capacity: 5, active: true, sort_order: 1 },
  { id: 'slot-midday', label: '12:00 PM – 3:00 PM', start_hour_ist: 12, end_hour_ist: 15, max_capacity: 5, active: true, sort_order: 2 },
  { id: 'slot-afternoon', label: '3:00 PM – 6:00 PM', start_hour_ist: 15, end_hour_ist: 18, max_capacity: 5, active: true, sort_order: 3 },
  { id: 'slot-evening', label: '6:00 PM – 9:00 PM', start_hour_ist: 18, end_hour_ist: 21, max_capacity: 5, active: true, sort_order: 4 },
];

const PINCODE_OK: PincodeRule = {
  code: '560038',
  area_name: 'Indiranagar',
  serviceable: true,
  delivery_charge_inr: 49,
  same_day_eligible: true,
};

function makeIstDate(dateIso: string, hourIst: number, minuteIst: number): Date {
  // IST is UTC+05:30 -> UTC = IST - 330 min
  const [y, m, d] = dateIso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, hourIst, minuteIst) - 330 * 60 * 1000);
}

describe('Delivery Engine (Asia/Kolkata 2:00 PM IST cutoff)', () => {
  it('1:59 PM IST allows same-day delivery for upcoming afternoon/evening slots', () => {
    const now = makeIstDate('2026-12-10', 13, 59);
    const res = resolveDeliverySchedule({
      now,
      requestedDate: '2026-12-10',
      fulfillmentType: 'delivery',
      pincode: '560038',
      pincodeRule: PINCODE_OK,
      slots: SLOTS,
      holidays: [],
      defaultDailyCap: 50,
      slotUsage: {},
      dailyUsage: {},
    });

    expect(res.cutoffPassed).toBe(false);
    expect(res.effectiveDate).toBe('2026-12-10');
    expect(res.autoMoved).toBe(false);

    const morning = res.dateAvailability.slots.find((s) => s.slot.id === 'slot-morning')!;
    const afternoon = res.dateAvailability.slots.find((s) => s.slot.id === 'slot-afternoon')!;
    const evening = res.dateAvailability.slots.find((s) => s.slot.id === 'slot-evening')!;
    expect(morning.available).toBe(false); // 9-12 already passed at 1:59 PM
    expect(afternoon.available).toBe(true);
    expect(evening.available).toBe(true);
    expect(res.recommendedSlotId).toBe('slot-afternoon');
  });

  it('2:00 PM IST exactly closes same-day delivery and auto-moves to tomorrow', () => {
    const now = makeIstDate('2026-12-10', 14, 0);
    const res = resolveDeliverySchedule({
      now,
      requestedDate: '2026-12-10',
      fulfillmentType: 'delivery',
      pincode: '560038',
      pincodeRule: PINCODE_OK,
      slots: SLOTS,
      holidays: [],
      defaultDailyCap: 50,
      slotUsage: {},
      dailyUsage: {},
    });

    expect(res.cutoffPassed).toBe(true);
    expect(res.cutoffMessage).toContain('2:00 PM IST');
    expect(res.effectiveDate).toBe('2026-12-11');
    expect(res.autoMoved).toBe(true);
    expect(res.recommendedSlotId).toBe('slot-morning');
  });

  it('2:01 PM IST closes same-day delivery and auto-moves to next available date', () => {
    const now = makeIstDate('2026-12-10', 14, 1);
    const res = resolveDeliverySchedule({
      now,
      requestedDate: '2026-12-10',
      fulfillmentType: 'delivery',
      pincode: '560038',
      pincodeRule: PINCODE_OK,
      slots: SLOTS,
      holidays: [],
      defaultDailyCap: 50,
      slotUsage: {},
      dailyUsage: {},
    });

    expect(res.cutoffPassed).toBe(true);
    expect(res.effectiveDate).toBe('2026-12-11');
    expect(res.autoMoved).toBe(true);
  });

  it('Midnight IST (00:00) treats the new IST day as before cutoff with all slots open', () => {
    const now = makeIstDate('2026-12-11', 0, 0);
    const res = resolveDeliverySchedule({
      now,
      requestedDate: '2026-12-11',
      fulfillmentType: 'delivery',
      pincode: '560038',
      pincodeRule: PINCODE_OK,
      slots: SLOTS,
      holidays: [],
      defaultDailyCap: 50,
      slotUsage: {},
      dailyUsage: {},
    });

    expect(res.todayIst).toBe('2026-12-11');
    expect(res.cutoffPassed).toBe(false);
    expect(res.effectiveDate).toBe('2026-12-11');
    expect(res.dateAvailability.slots.every((s) => s.available)).toBe(true);
  });

  it('Skips a shop holiday tomorrow when auto-moving after cutoff', () => {
    const now = makeIstDate('2026-12-10', 15, 0); // 3:00 PM IST
    const holidays: ShopHoliday[] = [
      { id: 'h1', date_iso: '2026-12-11', reason: 'Studio Maintenance', is_closed: true, daily_order_cap_override: null },
    ];
    const res = resolveDeliverySchedule({
      now,
      requestedDate: '2026-12-10',
      fulfillmentType: 'delivery',
      pincode: '560038',
      pincodeRule: PINCODE_OK,
      slots: SLOTS,
      holidays,
      defaultDailyCap: 50,
      slotUsage: {},
      dailyUsage: {},
    });

    expect(res.effectiveDate).toBe('2026-12-12');
    expect(res.autoMoved).toBe(true);
    const tomorrowSummary = res.upcomingDates.find((d) => d.dateIso === '2026-12-11');
    expect(tomorrowSummary?.available).toBe(false);
    expect(tomorrowSummary?.reason).toContain('Studio Maintenance');
  });

  it('Disables a full slot with clear reason and recommends the next open slot', () => {
    const now = makeIstDate('2026-12-10', 10, 0);
    const res = resolveDeliverySchedule({
      now,
      requestedDate: '2026-12-10',
      fulfillmentType: 'delivery',
      pincode: '560038',
      pincodeRule: PINCODE_OK,
      slots: SLOTS,
      holidays: [],
      defaultDailyCap: 50,
      slotUsage: {
        '2026-12-10::slot-midday': 5, // max_capacity is 5
      },
      dailyUsage: {
        '2026-12-10': 5,
      },
    });

    const midday = res.dateAvailability.slots.find((s) => s.slot.id === 'slot-midday')!;
    expect(midday.available).toBe(false);
    expect(midday.disabledReason).toContain('full');
    expect(res.recommendedSlotId).toBe('slot-afternoon');
  });

  it('Computes IST accurately even when device/host clock is in a different timezone (e.g. America/Los_Angeles)', () => {
    // 2026-12-10T08:30:00Z is 00:30 AM PST (Los Angeles) on Dec 10,
    // AND 2:00 PM (14:00) IST in Asia/Kolkata on Dec 10!
    const utcMoment = new Date('2026-12-10T08:30:00.000Z');
    const clock = getIstClock(utcMoment);

    expect(clock.dateIso).toBe('2026-12-10');
    expect(clock.hour).toBe(14);
    expect(clock.minute).toBe(0);
    expect(clock.isBeforeCutoff).toBe(false);

    // 2026-12-10T20:00:00Z is 12:00 PM PST on Dec 10,
    // BUT already 01:30 AM IST on Dec 11!
    const lateUtcMoment = new Date('2026-12-10T20:00:00.000Z');
    const nextDayClock = getIstClock(lateUtcMoment);
    expect(nextDayClock.dateIso).toBe('2026-12-11');
    expect(nextDayClock.hour).toBe(1);
    expect(nextDayClock.minute).toBe(30);
    expect(nextDayClock.isBeforeCutoff).toBe(true);
  });

  it('Blocks unserviceable pincode for delivery while pickup remains zero-fee and serviceable', () => {
    const now = makeIstDate('2026-12-10', 10, 0);
    const unserviceable: PincodeRule = {
      code: '560099',
      area_name: 'Electronic City',
      serviceable: false,
      delivery_charge_inr: 0,
      same_day_eligible: false,
    };

    const deliv = resolveDeliverySchedule({
      now,
      requestedDate: '2026-12-10',
      fulfillmentType: 'delivery',
      pincode: '560099',
      pincodeRule: unserviceable,
      slots: SLOTS,
      holidays: [],
      defaultDailyCap: 50,
      slotUsage: {},
      dailyUsage: {},
    });
    expect(deliv.pincodeStatus.serviceable).toBe(false);

    const pickup = resolveDeliverySchedule({
      now,
      requestedDate: '2026-12-10',
      fulfillmentType: 'pickup',
      pincode: '560099',
      pincodeRule: unserviceable,
      slots: SLOTS,
      holidays: [],
      defaultDailyCap: 50,
      slotUsage: {},
      dailyUsage: {},
    });
    expect(pickup.pincodeStatus.serviceable).toBe(true);
    expect(pickup.pincodeStatus.deliveryChargeInr).toBe(0);
  });
});
