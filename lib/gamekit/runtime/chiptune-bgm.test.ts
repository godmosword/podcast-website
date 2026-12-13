import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { gamePlaysBackgroundMusic } from "./chiptune-bgm";

const ROOT = join(import.meta.dirname, "../../..");
const FORBIDDEN = "E5, B4, C5, D5";

function walk(dir: string, acc: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".next") continue;
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path, acc);
    else if (
      /\.(ts|tsx|js|jsx|css)$/.test(name) &&
      !/\.test\.(ts|tsx)$/.test(name)
    ) {
      acc.push(path);
    }
  }
  return acc;
}

describe("哪些遊戲有背景音樂", () => {
  it("消消樂、壽司屋、小橘有；方塊轉轉沒有", () => {
    expect(gamePlaysBackgroundMusic("candy-match")).toBe(true);
    expect(gamePlaysBackgroundMusic("dino-sushi")).toBe(true);
    expect(gamePlaysBackgroundMusic("orange-express")).toBe(true);
    expect(gamePlaysBackgroundMusic("block-drop")).toBe(false);
  });
});

describe("方塊轉轉旋律不上公開程式", () => {
  it("播放器與現役程式都不含那段開頭", () => {
    const roots = ["app", "components", "lib"].map((dir) => join(ROOT, dir));
    const hits = roots.flatMap((dir) => walk(dir)).filter((path) => {
      const source = readFileSync(path, "utf8");
      return source.includes(FORBIDDEN) || source.includes("retired-bgm");
    });
    expect(hits).toEqual([]);
  });
});
