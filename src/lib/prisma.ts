import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/** Returns null when `DATABASE_URL` is unset (file-backed fallback). */
export function getPrisma(): PrismaClient | null {
  const url = process.env.DATABASE_URL;
  if (!url || !url.startsWith("postgresql")) {
    return null;
  }
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    });
  }
  return globalForPrisma.prisma;
}
