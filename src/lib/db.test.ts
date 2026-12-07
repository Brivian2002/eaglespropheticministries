import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const postgresMock = vi.hoisted(() => vi.fn());
vi.mock("postgres", () => ({ default: postgresMock }));
// @ts-expect-error Vitest accepts the virtual-module option at runtime.
vi.mock("server-only", () => ({}), { virtual: true });

import { getSql } from "./db";

const globals = globalThis as typeof globalThis & { __epmSql?: unknown };
const originalUrl = process.env.DATABASE_URL;
const originalPassword = process.env.DATABASE_PASSWORD;

beforeEach(() => {
  vi.clearAllMocks();
  globals.__epmSql = undefined;
  process.env.DATABASE_URL = "postgresql://postgres.example:6543/postgres";
  process.env.DATABASE_PASSWORD = "test-only-password";
  postgresMock.mockReturnValue({});
});

afterEach(() => {
  globals.__epmSql = undefined;
  if (originalUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = originalUrl;
  if (originalPassword === undefined) delete process.env.DATABASE_PASSWORD;
  else process.env.DATABASE_PASSWORD = originalPassword;
});

describe("getSql", () => {
  it("uses Supabase transaction-pooler-safe, bounded settings and reuses one client", () => {
    const first = getSql();
    const second = getSql();

    expect(first).toBe(second);
    expect(postgresMock).toHaveBeenCalledOnce();
    expect(postgresMock).toHaveBeenCalledWith("postgresql://postgres.example:6543/postgres", {
      max: 1,
      max_pipeline: 1,
      idle_timeout: 10,
      connect_timeout: 10,
      queue_timeout: 12,
      query_timeout: 12,
      prepare: false,
      password: "test-only-password",
      ssl: "require",
    });
  });

  it("rejects a missing or invalid database URL before creating a client", () => {
    delete process.env.DATABASE_URL;

    expect(() => getSql()).toThrow("A PostgreSQL DATABASE_URL is required.");
    expect(postgresMock).not.toHaveBeenCalled();
  });
});
