import type { InstitutionData, TimetableConfig } from "./types";
import { generateTimeSlots } from "./timeSlots";

export function buildTimetableConfig(
  data: InstitutionData,
  opts: {
    numClassrooms: number;
    selectedTeachers: string[];
    days: string[];
    startHour: number;
    endHour: number;
    lunchStartHour: number;
    lunchEndHour: number;
  },
): TimetableConfig {
  const rooms = data.rooms.slice(0, opts.numClassrooms);
  const slots = generateTimeSlots(
    opts.startHour,
    opts.endHour,
    opts.lunchStartHour,
    opts.lunchEndHour,
  );
  const activeSlots = slots.filter((s) => !s.isLunch).map((s) => ({ start: s.start, end: s.end }));

  return {
    rooms,
    selectedTeachers: opts.selectedTeachers,
    days: opts.days,
    timeSlots: activeSlots,
    lunchStart: `${String(opts.lunchStartHour).padStart(2, "0")}:00`,
    lunchEnd: `${String(opts.lunchEndHour).padStart(2, "0")}:00`,
  };
}
