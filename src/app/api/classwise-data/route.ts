import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { syncClasswiseFromInstitution } from "@/lib/classwise-sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const prisma = getPrisma();
  if (!prisma) {
    return NextResponse.json(
      { error: "Database not configured (set DATABASE_URL)", sections: [] },
      { status: 503 },
    );
  }

  const sections = await prisma.classSection.findMany({
    orderBy: { sectionCode: "asc" },
    include: {
      assignments: {
        include: { subject: true },
        orderBy: { subject: { code: "asc" } },
      },
    },
  });

  return NextResponse.json({ sections });
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    if (body.action !== "sync") {
      return NextResponse.json({ error: "Use { \"action\": \"sync\" }" }, { status: 400 });
    }
    const counts = await syncClasswiseFromInstitution();
    return NextResponse.json({ ok: true, ...counts });
  } catch (e) {
    console.error(e);
    const msg = e instanceof Error ? e.message : "Sync failed";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
