import type { Prisma } from "@prisma/client";
import { getPrisma } from "@/lib/prisma";

export type GridConfigPersist = {
  days: string[];
  slots: { start: string; end: string; isLunch: boolean }[];
  numClassrooms: number;
  startHour: number;
  endHour: number;
  lunchStartHour: number;
  lunchEndHour: number;
  selectedTeachers: string[];
};

export async function persistTimetableRun(payload: {
  schedule: Record<string, unknown>[];
  metrics: Record<string, unknown> | null;
  gridConfig: GridConfigPersist;
}): Promise<{ ok: true; id: string } | { ok: false; reason: string }> {
  const prisma = getPrisma();
  if (!prisma) {
    return { ok: false, reason: "no_database" };
  }

  const run = await prisma.timetableRun.upsert({
    where: { slug: "latest" },
    create: {
      slug: "latest",
      configJson: payload.gridConfig as Prisma.InputJsonValue,
      metricsJson: (payload.metrics ?? undefined) as Prisma.InputJsonValue | undefined,
    },
    update: {
      configJson: payload.gridConfig as Prisma.InputJsonValue,
      metricsJson: (payload.metrics ?? undefined) as Prisma.InputJsonValue | undefined,
    },
  });

  await prisma.timetableSlotEntry.deleteMany({ where: { timetableRunId: run.id } });

  if (payload.schedule.length > 0) {
    await prisma.timetableSlotEntry.createMany({
      data: payload.schedule.map((s) => ({
        timetableRunId: run.id,
        day: String(s.day ?? ""),
        timeLabel: String(s.time ?? ""),
        subject: s.subject != null ? String(s.subject) : null,
        teacher: s.teacher != null ? String(s.teacher) : null,
        roomId: s.room_id != null ? String(s.room_id) : null,
        courseId: s.course_id != null ? String(s.course_id) : null,
        classSection:
          s.class_section != null
            ? String(s.class_section)
            : s.classSection != null
              ? String(s.classSection)
              : null,
        subjectCode:
          s.subject_code != null
            ? String(s.subject_code)
            : s.subjectCode != null
              ? String(s.subjectCode)
              : null,
      })),
    });
  }

  return { ok: true, id: run.id };
}

export async function loadLatestTimetable(): Promise<{
  schedule: Record<string, unknown>[];
  metrics: Record<string, unknown> | null;
  gridConfig: GridConfigPersist | null;
} | null> {
  const prisma = getPrisma();
  if (!prisma) return null;

  const run = await prisma.timetableRun.findUnique({
    where: { slug: "latest" },
    include: { slots: { orderBy: [{ day: "asc" }, { timeLabel: "asc" }] } },
  });

  if (!run) return null;

  const schedule = run.slots.map((r) => ({
    day: r.day,
    time: r.timeLabel,
    subject: r.subject,
    teacher: r.teacher,
    room_id: r.roomId,
    course_id: r.courseId,
    class_section: r.classSection,
  }));

  return {
    schedule,
    metrics: (run.metricsJson as Record<string, unknown> | null) ?? null,
    gridConfig: (run.configJson as GridConfigPersist | null) ?? null,
  };
}
