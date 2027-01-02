import React from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.stubGlobal("React", React);

vi.mock("next/navigation", () => ({ usePathname: () => "/story/ep-39/play" }));
// 測試只看伺服器輸出；動態載入的播放器在伺服器端本來就只畫 loading。
vi.mock("next/dynamic", () => ({
  default: (_load: unknown, options: { loading: () => React.ReactNode }) =>
    function DynamicStub() {
      return <>{options.loading()}</>;
    },
}));

import StoryPlayerSkeleton from "./StoryPlayerSkeleton";
import StoryPlayerClient from "./StoryPlayerClient";
import { initialCaptionBand } from "@/lib/story/story-caption-band";

const COVER = "/stories/ep-39/01.jpg";

describe("StoryPlayerSkeleton（看板 3-1：播放器載入前先有圖）", () => {
  it("第一張插圖照播放器的 picture 輸出：AVIF、WebP、JPG 退路，高優先、立即載入", () => {
    const html = renderToStaticMarkup(<StoryPlayerSkeleton image={COVER} color="#B7DF9B" />);
    expect(html).toContain('role="region"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-label="載入播放器中"');
    // 手機版要排第一個：<picture> 用第一個符合的 source。
    expect(html).toContain(
      '<source type="image/avif" media="(max-width: 599px), (max-height: 499px)" srcSet="/stories/ep-39/01-mobile.avif"/>' +
        '<source type="image/avif" srcSet="/stories/ep-39/01.avif"/>',
    );
    expect(html).toContain('<source type="image/webp" srcSet="/stories/ep-39/01.webp"/>');
    expect(html).toMatch(/<img[^>]*src="\/stories\/ep-39\/01\.jpg"/);
    expect(html).toMatch(/<img[^>]*fetchPriority="high"/);
    expect(html).toMatch(/<img[^>]*loading="eager"/);
    // 骨架裡的圖只是先顯示，讀屏仍以「載入播放器中」為準，不重複念插圖名稱。
    expect(html).toMatch(/<img[^>]*alt=""/);
    expect(html).toContain("--ambient:#B7DF9B");
  });

  it("不是預生成現代格式的插圖只輸出 img", () => {
    const html = renderToStaticMarkup(<StoryPlayerSkeleton image="/mascot.png" />);
    expect(html).not.toContain("<source");
    expect(html).toMatch(/<img[^>]*src="\/mascot\.png"/);
  });

  it("沒有插圖時只有空舞台", () => {
    const html = renderToStaticMarkup(<StoryPlayerSkeleton />);
    expect(html).not.toContain("<img");
  });

  it("字幕帶照傳進來的值讓，預設不讓", () => {
    expect(renderToStaticMarkup(<StoryPlayerSkeleton image={COVER} captionBand="md" />)).toContain('data-captions="md"');
    expect(renderToStaticMarkup(<StoryPlayerSkeleton image={COVER} />)).toContain('data-captions="off"');
  });
});

describe("StoryPlayerClient 伺服器輸出", () => {
  it("初始 HTML 就有第一張插圖，不必等播放器的 JS", () => {
    const html = renderToStaticMarkup(
      <StoryPlayerClient
        slug="ep-39"
        title="雙胞胎消防車"
        color="#B7DF9B"
        images={[COVER]}
        audio="/stories/ep-39/audio.mp3"
      />,
    );
    // 沒有字幕的集數：播放器不讓字幕帶，骨架也不讓。
    expect(html).toContain('data-captions="off"');
    expect(html).toMatch(/<img[^>]*src="\/stories\/ep-39\/01\.jpg"[^>]*fetchPriority="high"|<img[^>]*fetchPriority="high"[^>]*src="\/stories\/ep-39\/01\.jpg"/);
  });

  it("有字幕的集數：骨架跟播放器第一次畫面一樣讓出 md 字幕帶（桌機接手時插圖不縮）", () => {
    const html = renderToStaticMarkup(
      <StoryPlayerClient
        slug="ep-39"
        title="雙胞胎消防車"
        color="#B7DF9B"
        images={[COVER]}
        audio="/stories/ep-39/audio.mp3"
        subtitles={[{ t: 0, text: "我們一起出發去" }]}
      />,
    );
    expect(html).toContain('data-captions="md"');
  });
});

describe("initialCaptionBand", () => {
  it("逐句字幕或非空白場景字幕才讓字幕帶", () => {
    expect(initialCaptionBand([{ t: 0, text: "a" }], undefined)).toBe("md");
    expect(initialCaptionBand(undefined, ["", "第一句"])).toBe("md");
    expect(initialCaptionBand([], ["  ", ""])).toBe("off");
    expect(initialCaptionBand(undefined, undefined)).toBe("off");
  });
});

describe("播放器接手時不閃載入畫面", () => {
  const css = readFileSync(join(import.meta.dirname, "StoryPlayer.module.css"), "utf8");
  const block = (selector: string, from = 0) => {
    const start = css.indexOf(selector, from);
    return css.slice(start, css.indexOf("}", start));
  };

  it("載入遮罩延遲一小段才出現：圖已經在快取裡時，播放器接手不會先蓋一層再掀開", () => {
    const skeleton = block(".skeleton {");
    expect(skeleton).toMatch(/--skeleton-reveal-delay:\s*\d+ms/);
    expect(skeleton).toMatch(/animation:[^;]*skeletonReveal var\(--skeleton-reveal-delay\) step-end both/);
    expect(css).toMatch(/@keyframes skeletonReveal\s*\{[^}]*visibility:\s*hidden/);
  });

  it("減少動態只關脈動，延遲照留（遮罩最後仍會出現）", () => {
    const reduced = block(".skeleton {", css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduced).toMatch(/animation:\s*skeletonReveal var\(--skeleton-reveal-delay\) step-end both;/);
    expect(reduced).not.toContain("pulse");
  });

  it("骨架的夜間底色跟播放器夜間同一條規則，直接看 <html data-theme>", () => {
    expect(css).toMatch(/--player-night-background:\s*radial-gradient/);
    expect(css).toMatch(/\.playerNight \{[^}]*background: var\(--player-night-background\);/);
    expect(css).toMatch(/:global\(html\[data-theme="night"\]\) \.playerSkeleton \{\s*background: var\(--player-night-background\);/);
  });
});
