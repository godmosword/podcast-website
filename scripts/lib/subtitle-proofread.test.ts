import { describe, expect, it, vi } from "vitest";
import { getCatalogStories } from "../../data/content";
import {
  applySafeAutoFixes,
  lintSubtitles,
  verifySubtitleProofread,
  type SubtitleSegment,
} from "./subtitle-proofread";

describe("applySafeAutoFixes", () => {
  it("修正 Bonbon／馬米品牌名", () => {
    const segments: SubtitleSegment[] = [
      { t: 0, text: "嗨 我是 寶寶" },
      { t: 5, text: "我是媽咪" },
    ];
    const { segments: fixed, fixCount } = applySafeAutoFixes(segments);
    expect(fixCount).toBeGreaterThanOrEqual(2);
    expect(fixed[0].text).toContain("Bonbon");
    expect(fixed[1].text).toContain("馬米");
  });
});

describe("lintSubtitles", () => {
  it("抓出同音誤字與錯誤角色名", () => {
    const segments: SubtitleSegment[] = [
      { t: 100, text: "小蔥喜歡吃雞" },
      { t: 110, text: "全部都按了下來" },
    ];
    const report = lintSubtitles("ep-test", segments);
    const codes = report.issues.map((i) => i.code);
    expect(codes).toContain("wrong-char-name");
    expect(codes).toContain("homophone-stimulus");
    expect(codes).toContain("homophone-an");
  });

  it("乾淨字幕零 issue", () => {
    const segments: SubtitleSegment[] = [
      { t: 0, text: "嗨 我是 Bonbon" },
      { t: 5, text: "我是馬米" },
    ];
    const report = lintSubtitles("ep-test", segments);
    expect(report.issues).toEqual([]);
  });
});

describe("verifySubtitleProofread", () => {
  it("全幕集（pageCount>1）不 warn，且不拋 ReferenceError", () => {
    // ep-10 有字幕側車、無 --mark，但已全幕上線 → 應略過
    expect(() => verifySubtitleProofread("ep-10", false)).not.toThrow();
    expect(verifySubtitleProofread("ep-10", false)).toBeNull();
  });

  it("已 mark 的集略過", () => {
    expect(verifySubtitleProofread("ep-11", false)).toBeNull();
  });

  it("無側車檔略過", () => {
    expect(verifySubtitleProofread("ep-999", false)).toBeNull();
  });

  // release:approve 檢查的是「核准後的清單」，新集還不在模組載入時讀進的舊清單裡。
  // 若這裡跟著官網版過濾，帶 SITE_EDITION=official 核准新集時，未校對字幕會被靜默放過。
  it("結果不受官網發行清單影響", () => {
    const singleImage = getCatalogStories().filter((story) => story.pageCount === 1);
    const current = singleImage.map((story) => verifySubtitleProofread(story.slug, false));
    vi.stubEnv("NEXT_PUBLIC_SITE_EDITION", "official");
    try {
      const official = singleImage.map((story) => verifySubtitleProofread(story.slug, false));
      expect(official).toEqual(current);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe("autoProofreadFix 流程", () => {
  it("fix 品牌名後仍保留待人工 lint", () => {
    const segments: SubtitleSegment[] = [
      { t: 0, text: "嗨 我是 寶寶" },
      { t: 5, text: "小蔥喜歡吃雞" },
    ];
    const { segments: fixed, fixCount } = applySafeAutoFixes(segments);
    expect(fixCount).toBeGreaterThanOrEqual(1);
    expect(fixed[0].text).toContain("Bonbon");
    const lint = lintSubtitles("ep-test", fixed);
    expect(lint.issues.length).toBeGreaterThan(0);
  });
});
