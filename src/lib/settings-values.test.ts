import { describe, expect, it } from "vitest";
import { deserializeSettingValue } from "./settings-values";

describe("deserializeSettingValue", () => {
  it("decodes valid JSON text from legacy text-backed settings rows", () => {
    expect(deserializeSettingValue('{"showAnnouncements":false}')).toEqual({
      showAnnouncements: false,
    });
  });

  it("leaves already-decoded JSON values unchanged", () => {
    const value = { preset: "wine", primary: "#701a35" };
    expect(deserializeSettingValue(value)).toBe(value);
  });

  it("preserves non-JSON text instead of throwing", () => {
    expect(deserializeSettingValue("legacy setting text")).toBe("legacy setting text");
  });
});
