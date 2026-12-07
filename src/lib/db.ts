import "server-only";

import postgres from "postgres";

type SqlClient = ReturnType<typeof postgres>;

const globals = globalThis as typeof globalThis & {
  __epmSql?: SqlClient;
};

/**
 * Shared PostgreSQL (Supabase) client used by secure fulfillment and the
 * admin content store. Requires DATABASE_URL; DATABASE_PASSWORD enables the
 * Supabase pooler SSL password flow without changing the URL.
 */
export function getSql(): SqlClient {
  const url = process.env.DATABASE_URL;
  if (!url || !/^postgres(?:ql)?:\/\//i.test(url)) {
    throw new Error("A PostgreSQL DATABASE_URL is required.");
  }
  if (!globals.__epmSql) {
    globals.__epmSql = postgres(url, {
      // Supabase recommends one client connection per warm serverless instance.
      // Supavisor transaction mode can hang on pipelined queries; Postgres.js
      // documents max_pipeline: 1 as the compatible setting.
      max: 1,
      max_pipeline: 1,
      idle_timeout: 10,
      connect_timeout: 10,
      queue_timeout: 12,
      query_timeout: 12,
      prepare: false,
      ...(process.env.DATABASE_PASSWORD
        ? { password: process.env.DATABASE_PASSWORD, ssl: "require" as const }
        : {}),
    });
  }
  return globals.__epmSql;
}

/** Runs the loader once per process and resets it when the schema fails. */
export async function ensureSchemaOnce(
  key: "admin" | "ticket" | "admin-settings" | "admin-overview",
  loader: () => Promise<void>,
): Promise<void> {
  const symbol = {
    admin: "__epmAdminSchema",
    ticket: "__epmTicketSchema",
    "admin-settings": "__epmAdminSettingsSchema",
    "admin-overview": "__epmAdminOverviewSchema",
  }[key];
  const globalsRef = globalThis as typeof globalThis & {
    __epmAdminSchema?: Promise<void>;
    __epmTicketSchema?: Promise<void>;
    __epmAdminSettingsSchema?: Promise<void>;
    __epmAdminOverviewSchema?: Promise<void>;
  };
  if (!globalsRef[symbol]) {
    globalsRef[symbol] = (async () => {
      await loader();
    })();
  }
  try {
    await globalsRef[symbol];
  } catch (error) {
    globalsRef[symbol] = undefined;
    throw error;
  }
}
