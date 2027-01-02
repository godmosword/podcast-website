import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SOURCE = readFileSync(
  join(process.cwd(), "components/player/StoryPlayer.tsx"),
  "utf8",
);

describe("StoryPlayer 插圖跟讀", () => {
  it("timeupdate 不因關閉字幕而停止換頁", () => {
    expect(SOURCE).not.toMatch(/if \(!subtitlesOn\) return;\s*\/\/ 翻頁定位/);
    expect(SOURCE).toContain("插圖一律跟音檔時間走");
    expect(SOURCE).toContain('el.addEventListener("seeked", handleTimeUpdate)');
  });

  it("關閉字幕時的左右翻頁改跳插圖", () => {
    expect(SOURCE).toMatch(/function prev\(\) \{\s*skipIllustration\(-1\);/);
    expect(SOURCE).toMatch(/function next\(\) \{\s*skipIllustration\(1\);/);
  });

  it("單圖集不翻頁：所有翻頁入口都由 canPage 把關", () => {
    expect(SOURCE).toContain("const canPage = total > 1;");
    // 控制列兩顆鈕、點畫面左右、滑動、skipIllustration 本身（方向鍵與鎖屏都經過它）
    expect(SOURCE).toMatch(/\{canPage \? \(\s*<button[\s\S]*?aria-label=\{t\.previousPicture\}[\s\S]*?\) : \(\s*<span className=\{styles\.ctrlSlot\} aria-hidden="true" \/>/);
    expect(SOURCE).toMatch(/\{canPage \? \(\s*<button[\s\S]*?aria-label=\{t\.nextPicture\}[\s\S]*?\) : \(\s*<span className=\{styles\.ctrlSlot\} aria-hidden="true" \/>/);
    expect(SOURCE).toContain("{canPage && !subtitlesOn && !hasEnded && (");
    expect(SOURCE).toContain("if (!canPage || subtitlesOn || hasEnded) return;");
    expect(SOURCE).toContain('if (!canPage || !el || mediaError === "audio") return;');
    expect(SOURCE).toMatch(/\.\.\.\(canPage\s*\?\s*\{\s*previoustrack/);
  });
});
