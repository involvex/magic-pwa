import { describe, expect, test } from "bun:test";
import { androidUsesBundledWeb } from "./android-load";

describe("androidUsesBundledWeb", () => {
  test("release always embeds the web bundle", () => {
    expect(androidUsesBundledWeb(false, "url")).toBe(true);
    expect(androidUsesBundledWeb(false, "bundle")).toBe(true);
  });

  test("dev honors android.mode", () => {
    expect(androidUsesBundledWeb(true, "url")).toBe(false);
    expect(androidUsesBundledWeb(true, "bundle")).toBe(true);
  });
});
