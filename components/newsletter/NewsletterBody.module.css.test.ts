import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** 用了沒定義的 token，整條宣告會失效：方框內距曾因此變成 0，文字貼著邊框。 */
describe("NewsletterBody.module.css tokens", () => {
  const css = readFileSync(
    join(import.meta.dirname, "NewsletterBody.module.css"),
    "utf8",
  );
  const globals = readFileSync(
    join(import.meta.dirname, "../../app/globals.css"),
    "utf8",
  );

  it("用到的 token 都在 globals.css 有定義", () => {
    const used = [...new Set([...css.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]))];
    expect(used.length).toBeGreaterThan(0);
    const missing = used.filter((name) => !new RegExp(`^\\s*${name}:`, "m").test(globals));
    expect(missing).toEqual([]);
  });
});
