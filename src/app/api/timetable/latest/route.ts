import { NextResponse } from "next/server";
import { loadLatestTimetable } from "@/lib/timetable-persist";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await loadLatestTimetable();
    if (!data?.schedule?.length) {
      return NextResponse.json({
        schedule: null,
        metrics: null,
        gridConfig: null,
      });
    }
    return NextResponse.json(data);
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Failed to load timetable", schedule: null, metrics: null, gridConfig: null },
      { status: 500 },
    );
  }
}
