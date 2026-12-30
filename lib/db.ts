import { neon } from "@neondatabase/serverless";

export class DatabaseConfigError extends Error {
  code = "CONFIG_MISSING";
  constructor(message: string) {
    super(message);
    this.name = "DatabaseConfigError";
  }
}

export function getSql() {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new DatabaseConfigError(
      "DATABASE_URL is not configured. Add your Neon Postgres connection string to environment variables."
    );
  }
  return neon(databaseUrl);
}
