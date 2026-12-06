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
      max: 3,
      idle_timeout: 5,
      connect_timeout: 8,
      max_lifetime: 60,
      connection: { statement_timeout: 12000, lock_timeout: 5000 },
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
  key: "admin" | "ticket",
  loader: () => Promise<void>,
): Promise<void> {
  const symbol = key === "admin" ? "__epmAdminSchema" : "__epmTicketSchema";
  const globalsRef = globalThis as typeof globalThis & {
    __epmAdminSchema?: Promise<void>;
    __epmTicketSchema?: Promise<void>;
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
