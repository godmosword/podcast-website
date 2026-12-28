import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";

vi.stubGlobal("React", React);

describe("SiteHeader", () => {
  test("renders a clean home hero without the audience badge", async () => {
    const { default: SiteHeader } = await import("./SiteHeader");

    const html = renderToStaticMarkup(<SiteHeader />);

    // 年齡徽章已移除，讓首屏更乾淨
    expect(html).not.toContain("給 3-7 歲孩子，適合看圖聽故事");
    expect(html).not.toContain("marker marker-mint");
    expect(html).not.toContain("audiencePill");
    expect(html).not.toContain("用車車故事陪伴孩子成長");
    // 主題切換已移到頁尾，不應再出現在 header
    expect(html).not.toContain("主題模式");
    // 品牌名改為 sr-only 段落，避免與頁面 h1 重複
    expect(html).toContain('class="sr-only"');
    expect(html).not.toMatch(/<h1/);
  });

  test("主圖用沒有署名的原圖", async () => {
    const { default: SiteHeader } = await import("./SiteHeader");
    const html = renderToStaticMarkup(<SiteHeader />);
    expect(html).toContain('src="/hero-home-v2.jpg"');
    expect(html).not.toContain("/marked/");
  });

  test("預設大圖在第一屏：優先下載、不 lazy", async () => {
    const { default: SiteHeader } = await import("./SiteHeader");
    const html = renderToStaticMarkup(<SiteHeader />);
    expect(html).toMatch(/fetchPriority="high"/i);
    expect(html).not.toContain('loading="lazy"');
  });

  test("deferred：大圖不在第一屏時改 lazy，不搶優先權", async () => {
    const { default: SiteHeader } = await import("./SiteHeader");
    const html = renderToStaticMarkup(<SiteHeader deferred />);
    expect(html).toContain('loading="lazy"');
    expect(html).not.toMatch(/fetchPriority="high"/i);
  });
});
