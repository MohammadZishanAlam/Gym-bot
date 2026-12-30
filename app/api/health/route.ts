import { NextResponse } from "next/server";
import { getSql } from "../../../lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const hasDatabaseUrl = Boolean(process.env.DATABASE_URL?.trim());
  const hasSessionSecret = Boolean(
    process.env.SESSION_SECRET?.trim() &&
      process.env.SESSION_SECRET.trim().length >= 16
  );
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY?.trim());

  let dbConnected = false;
  let schemaReady = false;
  let dbError: string | null = null;

  if (hasDatabaseUrl) {
    try {
      const sql = getSql();
      await sql`SELECT 1`;
      dbConnected = true;

      const tables = await sql`
        SELECT to_regclass('public.users') AS users_table
      `;
      schemaReady = Boolean(tables[0]?.users_table);
    } catch (err) {
      dbError = err instanceof Error ? err.message : "Database connection failed";
    }
  }

  return NextResponse.json({
    ok: hasDatabaseUrl && hasSessionSecret && dbConnected && schemaReady,
    config: {
      databaseUrl: hasDatabaseUrl,
      sessionSecret: hasSessionSecret,
      geminiKey: hasGeminiKey,
    },
    database: {
      connected: dbConnected,
      schemaReady,
      error: dbError,
    },
  });
}
