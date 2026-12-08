import { neon } from "@neondatabase/serverless";

function getDatabaseUrl(): string {
  const url =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.NEON_DATABASE_URL ||
    "";
  if (!url.trim()) {
    throw new Error(
      "Missing DATABASE_URL. Add your Neon connection string in Vercel Environment Variables."
    );
  }
  return url.trim();
}

/** Tagged-template SQL helper (Neon serverless). */
export function sql() {
  return neon(getDatabaseUrl());
}

export type Sql = ReturnType<typeof sql>;
