import type { DeliverySlot, FulfillmentType, PincodeRule, ShopHoliday } from './types';

export const SAME_DAY_CUTOFF_HOUR_IST = 14; // 2:00 PM IST
export const IST_OFFSET_MS = 330 * 60 * 1000; // UTC+05:30 (fixed year-round, no DST)

export interface IstClock {
  dateIso: string; // YYYY-MM-DD
  hour: number;    // 0-23
  minute: number;  // 0-59
  minutesOfDay: number;
  isBeforeCutoff: boolean;
}

export interface SlotAvailability {
  slot: DeliverySlot;
  available: boolean;
  remainingCapacity: number;
  disabledReason: string | null;
}

export interface DateAvailability {
  dateIso: string;
  available: boolean;
  disabledReason: string | null;
  dailyOrdersUsed: number;
  dailyOrderCap: number;
  slots: SlotAvailability[];
}

export interface DeliveryCheckResult {
  todayIst: string;
  cutoffPassed: boolean;
  cutoffMessage: string | null;
  requestedDate: string;
  effectiveDate: string;
  autoMoved: boolean;
  autoMoveReason: string | null;
  recommendedSlotId: string | null;
  pincodeStatus: {
    checked: boolean;
    serviceable: boolean;
    areaName: string | null;
    deliveryChargeInr: number;
    sameDayEligible: boolean;
    reason: string | null;
  };
  dateAvailability: DateAvailability;
  upcomingDates: { dateIso: string; available: boolean; reason: string | null }[];
}

/**
 * Converts any Date (independent of host/device timezone) into IST clock parts.
 */
export function getIstClock(now: Date = new Date()): IstClock {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const year = ist.getUTCFullYear();
  const month = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const day = String(ist.getUTCDate()).padStart(2, '0');
  const hour = ist.getUTCHours();
  const minute = ist.getUTCMinutes();
  const minutesOfDay = hour * 60 + minute;

  return {
    dateIso: `${year}-${month}-${day}`,
    hour,
    minute,
    minutesOfDay,
    isBeforeCutoff: minutesOfDay < SAME_DAY_CUTOFF_HOUR_IST * 60,
  };
}

export function addDaysIst(dateIso: string, days: number): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d + days);
  const dt = new Date(utc);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export interface DeliveryEngineInput {
  now?: Date;
  requestedDate?: string | null;
  fulfillmentType: FulfillmentType;
  pincode?: string | null;
  pincodeRule?: PincodeRule | null;
  slots: DeliverySlot[];
  holidays: ShopHoliday[];
  defaultDailyCap: number;
  /** Map keyed by `${dateIso}::${slotId}` -> order count */
  slotUsage: Record<string, number>;
  /** Map keyed by `${dateIso}` -> total active orders */
  dailyUsage: Record<string, number>;
}

export function evaluateDateAvailability(
  dateIso: string,
  clock: IstClock,
  input: Pick<
    DeliveryEngineInput,
    'fulfillmentType' | 'pincodeRule' | 'slots' | 'holidays' | 'defaultDailyCap' | 'slotUsage' | 'dailyUsage'
  >
): DateAvailability {
  const holiday = input.holidays.find((h) => h.date_iso === dateIso);
  const dailyOrderCap = holiday?.daily_order_cap_override ?? input.defaultDailyCap;
  const dailyOrdersUsed = input.dailyUsage[dateIso] ?? 0;

  if (dateIso < clock.dateIso) {
    return {
      dateIso,
      available: false,
      disabledReason: 'Past dates cannot be selected.',
      dailyOrdersUsed,
      dailyOrderCap,
      slots: input.slots.map((slot) => ({
        slot,
        available: false,
        remainingCapacity: 0,
        disabledReason: 'Date is in the past.',
      })),
    };
  }

  if (holiday?.is_closed) {
    return {
      dateIso,
      available: false,
      disabledReason: `Shop closed: ${holiday.reason}`,
      dailyOrdersUsed,
      dailyOrderCap,
      slots: input.slots.map((slot) => ({
        slot,
        available: false,
        remainingCapacity: 0,
        disabledReason: holiday.reason,
      })),
    };
  }

  if (dailyOrdersUsed >= dailyOrderCap) {
    return {
      dateIso,
      available: false,
      disabledReason: 'Daily order capacity reached for this date.',
      dailyOrdersUsed,
      dailyOrderCap,
      slots: input.slots.map((slot) => ({
        slot,
        available: false,
        remainingCapacity: 0,
        disabledReason: 'Daily order limit reached.',
      })),
    };
  }

  const isToday = dateIso === clock.dateIso;

  if (
    isToday &&
    input.fulfillmentType === 'delivery' &&
    input.pincodeRule &&
    !input.pincodeRule.same_day_eligible
  ) {
    return {
      dateIso,
      available: false,
      disabledReason: `Same-day delivery is not available for pincode ${input.pincodeRule.code} (${input.pincodeRule.area_name}).`,
      dailyOrdersUsed,
      dailyOrderCap,
      slots: input.slots.map((slot) => ({
        slot,
        available: false,
        remainingCapacity: 0,
        disabledReason: 'Next-day only for this pincode.',
      })),
    };
  }

  const evaluatedSlots: SlotAvailability[] = [...input.slots]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((slot) => {
      if (!slot.active) {
        return {
          slot,
          available: false,
          remainingCapacity: 0,
          disabledReason: 'Slot temporarily disabled by shop.',
        };
      }

      const used = input.slotUsage[`${dateIso}::${slot.id}`] ?? 0;
      const remaining = Math.max(0, slot.max_capacity - used);

      if (remaining <= 0) {
        return {
          slot,
          available: false,
          remainingCapacity: 0,
          disabledReason: 'Slot is full for this date.',
        };
      }

      if (isToday) {
        if (!clock.isBeforeCutoff) {
          return {
            slot,
            available: false,
            remainingCapacity: remaining,
            disabledReason: 'Past 2:00 PM IST same-day cutoff.',
          };
        }

        // Slot must not have started yet on the same day so florists have prep time
        if (clock.minutesOfDay >= slot.start_hour_ist * 60) {
          return {
            slot,
            available: false,
            remainingCapacity: remaining,
            disabledReason: 'Delivery window has already started or passed.',
          };
        }
      }

      return {
        slot,
        available: true,
        remainingCapacity: remaining,
        disabledReason: null,
      };
    });

  const anySlotOpen = evaluatedSlots.some((s) => s.available);
  let dateDisabledReason: string | null = null;
  if (!anySlotOpen) {
    if (isToday && !clock.isBeforeCutoff) {
      dateDisabledReason = 'Same-day delivery closed after 2:00 PM IST. Moved to next available day.';
    } else if (isToday) {
      dateDisabledReason = 'All remaining slots for today are full or passed.';
    } else {
      dateDisabledReason = 'All delivery slots are full on this date.';
    }
  }

  return {
    dateIso,
    available: anySlotOpen,
    disabledReason: dateDisabledReason,
    dailyOrdersUsed,
    dailyOrderCap,
    slots: evaluatedSlots,
  };
}

export function resolveDeliverySchedule(input: DeliveryEngineInput): DeliveryCheckResult {
  const clock = getIstClock(input.now ?? new Date());
  const requestedDate = input.requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(input.requestedDate)
    ? input.requestedDate
    : clock.dateIso;

  // Pincode evaluation
  let pincodeStatus: DeliveryCheckResult['pincodeStatus'];
  if (input.fulfillmentType === 'pickup') {
    pincodeStatus = {
      checked: true,
      serviceable: true,
      areaName: 'Shop Pickup — Petal & Stem Boutique',
      deliveryChargeInr: 0,
      sameDayEligible: true,
      reason: null,
    };
  } else if (!input.pincode || input.pincode.trim().length === 0) {
    pincodeStatus = {
      checked: false,
      serviceable: false,
      areaName: null,
      deliveryChargeInr: 0,
      sameDayEligible: true,
      reason: 'Enter a 6-digit pincode to check serviceability and delivery fee.',
    };
  } else if (!input.pincodeRule) {
    pincodeStatus = {
      checked: true,
      serviceable: false,
      areaName: null,
      deliveryChargeInr: 0,
      sameDayEligible: false,
      reason: `Pincode ${input.pincode} is outside our local delivery zone. You can still choose Shop Pickup.`,
    };
  } else if (!input.pincodeRule.serviceable) {
    pincodeStatus = {
      checked: true,
      serviceable: false,
      areaName: input.pincodeRule.area_name,
      deliveryChargeInr: 0,
      sameDayEligible: false,
      reason: `Delivery is currently paused for ${input.pincodeRule.area_name} (${input.pincodeRule.code}).`,
    };
  } else {
    pincodeStatus = {
      checked: true,
      serviceable: true,
      areaName: input.pincodeRule.area_name,
      deliveryChargeInr: input.pincodeRule.delivery_charge_inr,
      sameDayEligible: input.pincodeRule.same_day_eligible,
      reason: null,
    };
  }

  // Evaluate requested date + scan up to 14 days for upcoming summary / auto-move
  const upcomingDates: { dateIso: string; available: boolean; reason: string | null }[] = [];
  let effectiveAvailability: DateAvailability | null = null;
  let effectiveDate = requestedDate;
  let autoMoved = false;
  let autoMoveReason: string | null = null;

  const requestedEval = evaluateDateAvailability(requestedDate, clock, input);

  if (requestedEval.available) {
    effectiveAvailability = requestedEval;
  } else {
    // Auto-move to next available date within 30 days
    for (let offset = 0; offset <= 30; offset++) {
      const candidate = addDaysIst(requestedDate < clock.dateIso ? clock.dateIso : requestedDate, offset);
      const candidateEval = evaluateDateAvailability(candidate, clock, input);
      if (candidateEval.available) {
        effectiveAvailability = candidateEval;
        effectiveDate = candidate;
        autoMoved = candidate !== requestedDate;
        autoMoveReason = requestedEval.disabledReason;
        break;
      }
    }
    if (!effectiveAvailability) {
      effectiveAvailability = requestedEval;
    }
  }

  for (let i = 0; i < 14; i++) {
    const d = addDaysIst(clock.dateIso, i);
    const ev = evaluateDateAvailability(d, clock, input);
    upcomingDates.push({
      dateIso: d,
      available: ev.available,
      reason: ev.disabledReason,
    });
  }

  const firstOpenSlot = effectiveAvailability.slots.find((s) => s.available);

  return {
    todayIst: clock.dateIso,
    cutoffPassed: !clock.isBeforeCutoff,
    cutoffMessage: !clock.isBeforeCutoff
      ? 'Same-day delivery cutoff (2:00 PM IST) has passed. Orders placed now are scheduled for the next available slot.'
      : null,
    requestedDate,
    effectiveDate,
    autoMoved,
    autoMoveReason,
    recommendedSlotId: firstOpenSlot?.slot.id ?? null,
    pincodeStatus,
    dateAvailability: effectiveAvailability,
    upcomingDates,
  };
}
