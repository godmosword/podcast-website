import { describe, expect, it } from "vitest";
import {
  counterpartPath,
  fill,
  htmlLang,
  LOCALE_INIT_SCRIPT,
  localeFromPath,
  localePath,
  stripLocalePrefix,
} from "./locale";

describe("localeFromPath", () => {
  it.each(["/en", "/en/", "/en/stories", "/en/story/ep-4/play", "/en?x=1", "/en#top"])(
    "%s 是英文",
    (path) => expect(localeFromPath(path)).toBe("en"),
  );

  it.each(["/", "/stories", "/english", "/enx/stories", "/story/en", "", null, undefined])(
    "%s 是中文",
    (path) => expect(localeFromPath(path)).toBe("zh"),
  );
});

describe("localePath", () => {
  it("中文原樣回傳", () => {
    expect(localePath("zh", "/story/ep-4")).toBe("/story/ep-4");
    expect(localePath("zh", "/")).toBe("/");
  });

  it("英文加上 /en，首頁不留結尾斜線，query 與 hash 保留", () => {
    expect(localePath("en", "/")).toBe("/en");
    expect(localePath("en", "/?a=1")).toBe("/en?a=1");
    expect(localePath("en", "/stories?tag=生活好習慣")).toBe("/en/stories?tag=生活好習慣");
    expect(localePath("en", "/characters#ling-ling")).toBe("/en/characters#ling-ling");
  });

  it("外連、相對路徑與已經有前綴的路徑直接丟錯，不默默組出壞連結", () => {
    for (const path of ["https://example.com", "//example.com", "stories", "/en/stories"]) {
      expect(() => localePath("en", path), path).toThrow();
    }
  });
});

describe("stripLocalePrefix", () => {
  it("英文路徑回到中文寫法，中文路徑不動", () => {
    expect(stripLocalePrefix("/en")).toBe("/");
    expect(stripLocalePrefix("/en/stories")).toBe("/stories");
    expect(stripLocalePrefix("/stories")).toBe("/stories");
    expect(stripLocalePrefix("/english")).toBe("/english");
  });
});

describe("counterpartPath", () => {
  const slugs = ["ep-4"];

  it.each([
    ["/", "/en"],
    ["/stories", "/en/stories"],
    ["/characters", "/en/characters"],
    ["/about", "/en/about"],
    ["/about/", "/en/about"],
    ["/story/ep-4", "/en/story/ep-4"],
    ["/story/ep-7", "/en/stories"],
    ["/games", "/en"],
    ["/for-parents/play-map", "/en"],
    [null, "/en"],
  ])("中文 %s → %s", (from, to) => expect(counterpartPath(from, slugs)).toBe(to));

  it.each([
    ["/en", "/"],
    ["/en/", "/"],
    ["/en/stories", "/stories"],
    ["/en/characters", "/characters"],
    ["/en/about", "/about"],
    ["/en/story/ep-4", "/story/ep-4"],
    ["/en/story/ep-7", "/story/ep-7"],
    ["/en/nope", "/"],
    ["/en/games", "/"],
  ])("英文 %s → %s", (from, to) => expect(counterpartPath(from)).toBe(to));
});

describe("fill", () => {
  it("代入數字與文字；少給值就丟錯", () => {
    expect(fill("EP {ep}: {title}", { ep: 4, title: "Hi" })).toBe("EP 4: Hi");
    expect(fill("沒有要代入的", { n: 1 })).toBe("沒有要代入的");
    expect(() => fill("{n} stories", {})).toThrow("n");
  });

  it("代入的內容含 $ 或大括號時原樣保留", () => {
    expect(fill('Search: "{q}"', { q: "$& {n}" })).toBe('Search: "$& {n}"');
  });
});

describe("LOCALE_INIT_SCRIPT", () => {
  function langAfter(pathname: string): string {
    const doc = { documentElement: { lang: "zh-Hant" } };
    new Function("location", "document", LOCALE_INIT_SCRIPT)({ pathname }, doc);
    return doc.documentElement.lang;
  }

  it("判斷結果和 localeFromPath 一致", () => {
    for (const path of ["/", "/stories", "/english", "/en", "/en/", "/en/story/ep-4"]) {
      expect(langAfter(path), path).toBe(htmlLang(localeFromPath(path)));
    }
  });
});
