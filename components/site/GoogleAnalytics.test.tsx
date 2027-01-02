import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.stubGlobal("React", React);

vi.mock("next/script", () => ({
  default: function MockScript({
    src,
    strategy,
    children,
    id,
  }: {
    src?: string;
    strategy?: string;
    children?: string;
    id?: string;
  }) {
    return (
      <script data-src={src} data-strategy={strategy} data-id={id}>
        {children}
      </script>
    );
  },
}));

describe("GoogleAnalytics", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("沒設 NEXT_PUBLIC_GA_ID 時不輸出 GA 程式", async () => {
    vi.stubEnv("NEXT_PUBLIC_GA_ID", "");
    const { default: GoogleAnalytics } = await import("./GoogleAnalytics");
    expect(renderToStaticMarkup(<GoogleAnalytics />)).toBe("");
  });

  it("有 ID 時用 lazyOnload，並帶兩個 false 參數", async () => {
    vi.stubEnv("NEXT_PUBLIC_GA_ID", "G-XT9ZFNHD8X");
    const { default: GoogleAnalytics } = await import("./GoogleAnalytics");
    const html = renderToStaticMarkup(<GoogleAnalytics />);
    expect(html).toContain(
      'data-src="https://www.googletagmanager.com/gtag/js?id=G-XT9ZFNHD8X"',
    );
    expect(html).toContain('data-strategy="lazyOnload"');
    expect(html).toContain("allow_google_signals");
    expect(html).toContain("allow_ad_personalization_signals");
    expect(html).toContain("false");
  });
});
