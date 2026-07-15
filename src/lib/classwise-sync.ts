import { getPrisma } from "@/lib/prisma";
import { getInstitutionData } from "@/lib/institution-store";
import {
  buildStableSubjectCode,
  inferCategory,
  inferSeries,
  inferStream,
} from "@/lib/subject-code";

type CourseRow = {
  id?: string;
  subject: string;
  teacher?: string;
  students?: number;
  class_section?: string;
};

/**
 * Upsert subjects + class sections + weekly period requirements from institution `courses[]`.
 */
export async function syncClasswiseFromInstitution(): Promise<{
  subjects: number;
  sections: number;
  links: number;
}> {
  const prisma = getPrisma();
  if (!prisma) {
    throw new Error("DATABASE_URL is not configured");
  }

  const payload = await getInstitutionData();
  const courses = (payload.courses ?? []) as CourseRow[];

  const uniqueNames = new Set<string>();
  courses.forEach((c) => {
    const name = (c.subject ?? "").trim();
    if (name) uniqueNames.add(name);
  });

  const subjectRows = Array.from(uniqueNames).map((name) => ({
    code: buildStableSubjectCode(name),
    name,
    series: inferSeries(name),
    stream: inferStream(name),
    category: inferCategory(name),
  }));

  // Bulk insert first, then patch mutable fields (fast on high-latency DB links).
  await prisma.subjectCatalog.createMany({
    data: subjectRows,
    skipDuplicates: true,
  });
  await Promise.all(
    subjectRows.map((s) =>
      prisma.subjectCatalog.update({
        where: { code: s.code },
        data: {
          name: s.name,
          series: s.series,
          stream: s.stream,
          category: s.category,
        },
      }),
    ),
  );

  const sectionMap = new Map<
    string,
    { studentCount: number; coordinator: string | null }
  >();

  for (const c of courses) {
    const code = (c.class_section ?? "").trim() || "UNASSIGNED";
    const prev = sectionMap.get(code);
    const students = c.students ?? 0;
    const coord = c.teacher?.trim() || null;
    if (!prev) {
      sectionMap.set(code, { studentCount: students, coordinator: coord });
    } else {
      sectionMap.set(code, {
        studentCount: Math.max(prev.studentCount, students),
        coordinator: prev.coordinator ?? coord,
      });
    }
  }

  const sectionRows = Array.from(sectionMap.entries()).map(([sectionCode, meta]) => ({
    sectionCode,
    studentCount: meta.studentCount || 40,
    coordinatorName: meta.coordinator,
  }));
  await prisma.classSection.createMany({
    data: sectionRows,
    skipDuplicates: true,
  });
  await Promise.all(
    sectionRows.map((row) =>
      prisma.classSection.update({
        where: { sectionCode: row.sectionCode },
        data: {
          studentCount: row.studentCount,
          coordinatorName: row.coordinatorName ?? undefined,
        },
      }),
    ),
  );

  const codeByName = new Map(subjectRows.map((s) => [s.name, s.code] as const));
  const [classRows, subjectRowsFromDb] = await Promise.all([
    prisma.classSection.findMany({ select: { id: true, sectionCode: true } }),
    prisma.subjectCatalog.findMany({ select: { id: true, code: true } }),
  ]);
  const sectionIdByCode = new Map(classRows.map((s) => [s.sectionCode, s.id] as const));
  const subjectIdByCode = new Map(subjectRowsFromDb.map((s) => [s.code, s.id] as const));

  const assignmentRows: { classSectionId: string; subjectId: string; periodsPerWeek: number }[] = [];
  for (const c of courses) {
    const name = (c.subject ?? "").trim();
    if (!name) continue;
    const subCode = codeByName.get(name);
    if (!subCode) continue;
    const sectionCode = (c.class_section ?? "").trim() || "UNASSIGNED";

    const classSectionId = sectionIdByCode.get(sectionCode);
    const subjectId = subjectIdByCode.get(subCode);
    if (!classSectionId || !subjectId) continue;

    assignmentRows.push({ classSectionId, subjectId, periodsPerWeek: 3 });
  }
  if (assignmentRows.length) {
    await prisma.classSubjectAssignment.createMany({
      data: assignmentRows,
      skipDuplicates: true,
    });
  }

  const [subjects, sections, links] = await prisma.$transaction([
    prisma.subjectCatalog.count(),
    prisma.classSection.count(),
    prisma.classSubjectAssignment.count(),
  ]);

  return { subjects, sections, links };
}
