import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * 主站新內容要中英同步（負責人 2027-01-01 決定）。新頁面只有兩條路：
 * 在 app/en 做英文版，或經負責人同意後列進這裡。
 */
const CHINESE_ONLY = [
  "adventures",
  "feedback",
  "for-parents",
  "games",
  "intro",
  "legal",
  "newsletter",
  "picture-books",
  "studio",
  "subscribe",
  "topic",
  "vehicles",
];

function pageRoutes(dir: string): string[] {
  return readdirSync(join(process.cwd(), dir), { recursive: true, encoding: "utf8" })
    .filter((file) => /(?:^|\/)page\.tsx$/.test(file))
    .map((file) => file.replace(/\/?page\.tsx$/, ""));
}

describe("中文頁面的英文版", () => {
  const english = new Set(pageRoutes("app/en"));
  const chinese = pageRoutes("app").filter((route) => route !== "en" && !route.startsWith("en/"));
  const section = (route: string) => route.split("/")[0]!;

  it("每個中文頁面都有英文版，或列在只有中文的清單", () => {
    const missing = chinese.filter(
      (route) => !english.has(route) && !CHINESE_ONLY.includes(section(route)),
    );
    expect(missing, "補 app/en 的對應頁面；只做中文要先問負責人，再列進 CHINESE_ONLY").toEqual([]);
  });

  it("清單沒有過期的項目", () => {
    const sections = new Set(chinese.map(section));
    expect(CHINESE_ONLY.filter((name) => !sections.has(name))).toEqual([]);
  });
});
