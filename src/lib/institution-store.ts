import fs from "fs/promises";
import path from "path";
import type { Prisma } from "@prisma/client";
import { getPrisma } from "@/lib/prisma";

const DATA_FILE = path.join(process.cwd(), "public", "input_data.json");

export type InstitutionPayload = Record<string, unknown>;

async function readFromFile(): Promise<InstitutionPayload> {
  const raw = await fs.readFile(DATA_FILE, "utf-8");
  return JSON.parse(raw) as InstitutionPayload;
}

async function writeToFile(data: InstitutionPayload): Promise<void> {
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 4));
}

/**
 * Load institutional JSON. Uses Neon/Postgres when `DATABASE_URL` is set; otherwise `public/input_data.json`.
 * Seeds the DB from file on first access when the row is missing.
 */
export async function getInstitutionData(): Promise<InstitutionPayload> {
  const prisma = getPrisma();
  if (!prisma) {
    return readFromFile();
  }

  const row = await prisma.institutionData.findUnique({
    where: { id: "default" },
    select: { payload: true },
  });

  if (!row) {
    const initial = await readFromFile();
    await prisma.institutionData.create({
      data: { id: "default", payload: initial as Prisma.InputJsonValue },
    });
    return initial;
  }

  return row.payload as InstitutionPayload;
}

/** Persist payload (full document shape from the editor UI). */
export async function saveInstitutionData(data: InstitutionPayload): Promise<void> {
  const prisma = getPrisma();
  if (!prisma) {
    await writeToFile(data);
    return;
  }

  await prisma.institutionData.upsert({
    where: { id: "default" },
    create: { id: "default", payload: data as Prisma.InputJsonValue },
    update: { payload: data as Prisma.InputJsonValue },
  });
}
