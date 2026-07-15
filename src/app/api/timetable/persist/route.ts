import { NextResponse } from "next/server";
import { persistTimetableRun } from "@/lib/timetable-persist";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (
      !body?.gridConfig ||
      !Array.isArray(body.gridConfig.days) ||
      !Array.isArray(body.gridConfig.slots)
    ) {
      return NextResponse.json({ ok: false, error: "Invalid gridConfig" }, { status: 400 });
    }
    const result = await persistTimetableRun({
      schedule: Array.isArray(body.schedule) ? body.schedule : [],
      metrics: body.metrics ?? null,
      gridConfig: body.gridConfig,
    });

    if (!result.ok) {
      return NextResponse.json(
        { ok: false, reason: result.reason },
        { status: 503 },
      );
    }

    return NextResponse.json({ ok: true, id: result.id });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "Persist failed" }, { status: 500 });
  }
}
