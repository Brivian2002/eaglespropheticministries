import { describe, expect, it } from "vitest";
import { getSafeDatabaseErrorSummary, getSafeDatabaseFailure } from "./safe-database-error";

describe("getSafeDatabaseErrorSummary", () => {
  it("classifies database permission errors without returning the raw message", () => {
    const error = Object.assign(
      new Error("permission denied for schema public; postgres://user:super-secret@db.example/private"),
      { code: "42501" },
    );
    const summary = getSafeDatabaseErrorSummary(error);
    expect(summary).toEqual({ errorName: "Error", databaseCode: "42501", failureClass: "permission-denied" });
    expect(JSON.stringify(summary)).not.toContain("super-secret");
    expect(JSON.stringify(summary)).not.toContain("db.example");
  });

  it("identifies missing or invalid database configuration", () => {
    expect(getSafeDatabaseErrorSummary(new Error("A PostgreSQL DATABASE_URL is required."))).toEqual({
      errorName: "Error",
      databaseCode: "unavailable",
      failureClass: "database-url-missing-or-invalid",
    });
  });
});

describe("getSafeDatabaseFailure", () => {
  it("returns actionable fixed-label guidance without including raw credentials", () => {
    const failure = getSafeDatabaseFailure(
      Object.assign(new Error("password authentication failed for postgres://u:top-secret@db.private/app"), { code: "28P01" }),
      "Settings could not be saved.",
    );
    expect(failure.error).toContain("Settings could not be saved.");
    expect(failure.error).toContain("DATABASE_URL");
    expect(failure.diagnostic).toEqual({ databaseCode: "28P01", failureClass: "authentication-failed" });
    expect(JSON.stringify(failure)).not.toContain("top-secret");
    expect(JSON.stringify(failure)).not.toContain("db.private");
  });
});
