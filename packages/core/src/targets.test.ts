import { describe, expect, test } from "bun:test";
import { hasNoTargetFlags, parseNoTargetFlags, resolveCreateTargetFlags } from "./targets";

describe("create target flags", () => {
  test("parseNoTargetFlags maps --no-* to false", () => {
    expect(parseNoTargetFlags(["--no-electron", "--no-android"])).toEqual({
      electron: false,
      android: false,
    });
  });

  test("hasNoTargetFlags detects any --no-* flag", () => {
    expect(hasNoTargetFlags(["--theme", "dark"])).toBe(false);
    expect(hasNoTargetFlags(["--no-chrome"])).toBe(true);
  });

  test("resolveCreateTargetFlags prefers --no-* over multiselect", () => {
    const flags = resolveCreateTargetFlags({
      flagOverrides: { chrome: false },
      selected: ["web"],
    });
    expect(flags).toEqual({
      web: true,
      electron: true,
      chrome: false,
      android: true,
    });
  });

  test("resolveCreateTargetFlags applies multiselect when no --no-* flags", () => {
    const flags = resolveCreateTargetFlags({
      flagOverrides: {},
      selected: ["web", "android"],
    });
    expect(flags).toEqual({
      web: true,
      electron: false,
      chrome: false,
      android: true,
    });
  });

  test("resolveCreateTargetFlags defaults to all targets", () => {
    expect(resolveCreateTargetFlags({ flagOverrides: {} })).toEqual({
      web: true,
      electron: true,
      chrome: true,
      android: true,
    });
  });
});
