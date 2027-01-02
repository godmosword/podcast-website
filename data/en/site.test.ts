import { describe, expect, it } from "vitest";
import * as site from "./site";

/** 頁面文案都要是英文；「中文」是切換鈕的名字，404 會提到它。 */
describe("英文頁面文案", () => {
  it("沒有混進中文，也沒有空字串", () => {
    const texts: string[] = [];
    const collect = (value: unknown): void => {
      if (typeof value === "string") texts.push(value);
      else if (Array.isArray(value)) value.forEach(collect);
      else if (value && typeof value === "object" && !("$$typeof" in value)) {
        Object.values(value).forEach(collect);
      }
    };
    collect(Object.values(site).filter((value) => typeof value !== "function"));
    collect(site.englishParentFaq(45));
    expect(texts.length).toBeGreaterThan(20);
    expect(texts.filter((text) => text.trim() === "")).toEqual([]);
    expect(texts.filter((text) => /[\u3000-\u9fff]/.test(text.replaceAll("中文", "")))).toEqual([]);
  });
});
