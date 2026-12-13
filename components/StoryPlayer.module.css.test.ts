import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("StoryPlayer 字幕帶（桌機橫向）", () => {
  const css = readFileSync(join(import.meta.dirname, "StoryPlayer.module.css"), "utf8");
  const tsx = readFileSync(join(import.meta.dirname, "StoryPlayer.tsx"), "utf8");
  const start = css.indexOf("@media (min-width: 768px) and (min-height: 700px) and (orientation: landscape)");
  const block = css.slice(start, css.indexOf("\n}\n", start));

  it("只在夠高的橫向視窗讓出字幕帶（手機橫放、矮筆電不讓）", () => {
    expect(start).toBeGreaterThan(-1);
    expect(block).toMatch(/\.stage\s*\{[^}]*bottom:\s*calc\([^;]*var\(--caption-band, 0px\)\)/);
  });

  it("三種字級各有字幕帶高度，字幕關掉（off）就不讓", () => {
    for (const size of ["sm", "md", "lg"]) {
      expect(block).toMatch(new RegExp(`\\.player\\[data-captions="${size}"\\]\\s*\\{[^}]*--caption-band:\\s*\\d+px`));
    }
    expect(block).not.toMatch(/data-captions="off"\]\s*\{[^}]*--caption-band/);
    // 字幕框往下移 10px，只在有字幕帶時
    expect(block).toMatch(/\.player:not\(\[data-captions="off"\]\) \.captionWrap\s*\{[^}]*- 10px\)/);
    expect(tsx).toContain("showPlaybackNotice");
    expect(tsx).toMatch(/subtitlesOn && !hasEnded && hasCaptionContent && !showPlaybackNotice/);
  });
});

describe("StoryPlayer 主鍵與焦點", () => {
  const css = readFileSync(join(import.meta.dirname, "StoryPlayer.module.css"), "utf8");
  const tsx = readFileSync(join(import.meta.dirname, "StoryPlayer.tsx"), "utf8");

  it("主鍵用全站主按鈕的深墨底、白圖示，不再吃每集色", () => {
    expect(css).toMatch(/\.playBtn\s*\{[^}]*background-color:\s*var\(--cta-solid-bg\)/);
    expect(css).toMatch(/\.playBtn\s*\{[^}]*color:\s*var\(--cta-solid-fg\)/);
    expect(tsx).not.toMatch(/className=\{styles\.playBtn\}\s*style=/);
  });

  it("播放器內的鈕與連結用雙色焦點（白色 outline＋外圈深色 halo）", () => {
    expect(css).toMatch(
      /\.player button:focus-visible,\s*\.player a:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--on-dark\)[^}]*box-shadow:\s*0 0 0 6px rgba\(0, 0, 0, 0\.82\)/,
    );
    // 睡前定時選單間距只有 4px：環畫在鈕內、不加 halo
    expect(css).toMatch(/\.timerMenu button:focus-visible\s*\{[^}]*outline-offset:\s*-4px[^}]*box-shadow:\s*none/);
  });

  it("主鍵層級靠外框撐：外框 ≥2px、白色透明度 ≥0.7；停用時變淡", () => {
    const block = css.match(/\.playBtn\s*\{[^}]*\}/)?.[0] ?? "";
    const border = block.match(/border:\s*(\d+(?:\.\d+)?)px solid rgba\(255, 255, 255, (0?\.\d+|1)\)/);
    expect(border, ".playBtn border").not.toBeNull();
    expect(Number(border![1])).toBeGreaterThanOrEqual(2);
    expect(Number(border![2])).toBeGreaterThanOrEqual(0.7);
    expect(css).toMatch(/\.playBtn:disabled\s*\{[^}]*opacity:\s*0\.45/);
  });
});
