import { NextResponse } from "next/server";
import { DatabaseConfigError } from "./db";
import { AuthConfigError } from "./auth";

export function unauthorizedResponse(message = "Authentication required.") {
  return NextResponse.json(
    { error: message, code: "UNAUTHORIZED" },
    { status: 401 }
  );
}

export function badRequestResponse(message: string) {
  return NextResponse.json(
    { error: message, code: "BAD_REQUEST" },
    { status: 400 }
  );
}

export function handleApiError(err: unknown, context: string) {
  console.error(`[API Error - ${context}]:`, err);

  if (err instanceof DatabaseConfigError || err instanceof AuthConfigError) {
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: 503 }
    );
  }

  const message =
    err instanceof Error ? err.message : "An unexpected server error occurred.";

  // Detect missing tables before schema.sql has been executed
  if (
    message.includes("relation") &&
    message.includes("does not exist")
  ) {
    return NextResponse.json(
      {
        error:
          "Database tables are not initialized yet. Please run db/schema.sql in your Neon SQL Editor.",
        code: "SCHEMA_MISSING",
      },
      { status: 503 }
    );
  }

  return NextResponse.json(
    { error: message, code: "INTERNAL_ERROR" },
    { status: 500 }
  );
}
