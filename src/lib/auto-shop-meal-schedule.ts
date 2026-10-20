export interface MealSlotSchedule {
  slotId: string;
  orderWindow: string;
  autoPayTime: string;
}

const SLOT_SCHEDULES: Record<string, Omit<MealSlotSchedule, "slotId">> = {
  breakfast: {
    orderWindow: "07:30 AM - 08:15 AM",
    autoPayTime: "07:30 AM",
  },
  lunch: {
    orderWindow: "12:15 PM - 01:00 PM",
    autoPayTime: "12:15 PM",
  },
  coffee: {
    orderWindow: "10:00 AM - 10:30 AM",
    autoPayTime: "10:00 AM",
  },
  groceries: {
    orderWindow: "05:30 PM - 06:30 PM",
    autoPayTime: "05:30 PM",
  },
};

export function currentMenuDayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function mealScheduleForSlot(slotId: string): MealSlotSchedule {
  const preset = SLOT_SCHEDULES[slotId] ?? {
    orderWindow: "09:00 AM - 10:00 AM",
    autoPayTime: "09:00 AM",
  };
  return { slotId, ...preset };
}

/** Deterministic daily rotation index for menu SKU picks (changes every calendar day). */
export function dailyRotationIndex(dayKey: string, slotId: string, candidateCount: number): number {
  if (candidateCount <= 1) return 0;
  let hash = 0;
  const seed = `${dayKey}:${slotId}`;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % candidateCount;
}
