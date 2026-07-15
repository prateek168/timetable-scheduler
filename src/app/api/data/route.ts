import { NextResponse } from "next/server";
import { getInstitutionData } from "@/lib/institution-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getInstitutionData();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error reading institution data:", error);
    return NextResponse.json({ error: "Failed to load data" }, { status: 500 });
  }
}
