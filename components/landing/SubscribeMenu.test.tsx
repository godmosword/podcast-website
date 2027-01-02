import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";

vi.stubGlobal("React", React);

describe("ConnectMenu", () => {
  test("收聽觸發器帶下拉，文案不是訂閱", async () => {
    const { default: ConnectMenu } = await import("./SubscribeMenu");
    const html = renderToStaticMarkup(
      <ConnectMenu kind="listen" open onOpenChange={() => {}} />,
    );
    expect(html).toContain("收聽");
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain("Spotify");
    expect(html).not.toContain("訂閱");
    expect(html).not.toContain("訂閱收聽");
  });

  test("四個平台都是「標誌＋看得到的名稱」，YouTube 用圖示、不再用完整字標", async () => {
    const { default: ConnectMenu } = await import("./SubscribeMenu");
    const html = renderToStaticMarkup(
      <ConnectMenu kind="listen" open onOpenChange={() => {}} />,
    );
    expect(html).not.toContain("sr-only");
    for (const name of ["Apple Podcasts", "Spotify", "KKBOX", "YouTube"]) {
      expect(html).toMatch(new RegExp(`<span class="[^"]*label[^"]*">${name}</span>`));
    }
    expect(html).toContain('src="/brand/youtube-icon-red.png"');
    expect(html).not.toContain("youtube-logo");
  });

  test("「收聽」分兩組：平台在前、社群在後（只有 IG／Threads／Facebook）", async () => {
    const { default: ConnectMenu } = await import("./SubscribeMenu");
    const html = renderToStaticMarkup(
      <ConnectMenu kind="listen" open onOpenChange={() => {}} />,
    );
    expect(html.match(/role="group"/g)).toHaveLength(2);
    expect(html.indexOf("在這裡收聽")).toBeLessThan(html.indexOf("Spotify"));
    expect(html.indexOf("YouTube")).toBeLessThan(html.indexOf("追蹤我們"));
    for (const name of ["Instagram", "Threads", "Facebook"]) expect(html).toContain(name);
    expect(html).not.toContain("mailto:");
    expect(html).not.toContain("Email");
  });

  test("平台清單為空時收聽不消失，退為站內 /subscribe", async () => {
    vi.resetModules();
    vi.doMock("@/lib/platforms", () => ({ visiblePlatforms: () => [] }));
    const { default: ConnectMenu } = await import("./SubscribeMenu");
    const html = renderToStaticMarkup(<ConnectMenu kind="listen" />);
    expect(html).toContain('href="/subscribe"');
    expect(html).toContain("收聽");
    vi.doUnmock("@/lib/platforms");
    vi.resetModules();
  });

  test("社群清單為空時只剩收聽平台一組", async () => {
    vi.resetModules();
    vi.doMock("@/lib/social", () => ({
      visibleSocials: () => [],
      visibleNavSocials: () => [],
    }));
    const { default: ConnectMenu } = await import("./SubscribeMenu");
    const html = renderToStaticMarkup(
      <ConnectMenu kind="listen" open onOpenChange={() => {}} />,
    );
    expect(html).toContain("Spotify");
    expect(html).not.toContain("追蹤我們");
    vi.doUnmock("@/lib/social");
    vi.resetModules();
  });
});
