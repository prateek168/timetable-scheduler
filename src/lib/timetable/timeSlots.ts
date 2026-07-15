import type { TimeSlot } from "./types";

export function generateTimeSlots(
  startHour: number,
  endHour: number,
  lunchStartHour: number,
  lunchEndHour: number,
): TimeSlot[] {
  const slots: TimeSlot[] = [];
  for (let h = startHour; h < endHour; h++) {
    const start = `${String(h).padStart(2, "0")}:00`;
    const end = `${String(h + 1).padStart(2, "0")}:00`;
    const isLunch = h >= lunchStartHour && h < lunchEndHour;
    slots.push({ start, end, isLunch });
  }
  return slots;
}

export const WEEKDAY_POOL = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export function defaultDays(): string[] {
  return ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
}
