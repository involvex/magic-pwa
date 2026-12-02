import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { initGitRepo, isGitRepo } from "./git-init";

const dirs: string[] = [];

afterAll(async () => {
  await Promise.all(dirs.map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("git-init", () => {
  test("initGitRepo creates .git and is idempotent", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "magic-pwa-git-"));
    dirs.push(root);
    expect(isGitRepo(root)).toBe(false);
    await initGitRepo(root);
    expect(isGitRepo(root)).toBe(true);
    await initGitRepo(root);
    expect(isGitRepo(root)).toBe(true);
  });
});
