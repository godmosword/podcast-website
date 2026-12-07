// @vitest-environment jsdom
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

vi.stubGlobal("React", React);

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
    ...rest
  }: {
    href: string;
    children?: React.ReactNode;
    className?: string;
  } & Record<string, string>) => (
    <a href={href} className={className} {...rest}>
      {children}
    </a>
  ),
}));

describe("遊樂園海報招牌", () => {
  test("四塊招牌各是一條有名稱的遊戲連結", async () => {
    const { HubSigns } = await import("./HubSigns");
    const html = renderToStaticMarkup(<HubSigns />);
    expect(html).toContain('data-testid="hub-signs"');
    for (const [label, href] of [
      ["繪本塗塗鴉", "/games/coloring-book"],
      ["車車消消樂", "/games/candy-match"],
      ["多多壽司屋", "/games/dino-sushi"],
      ["小橘特快車", "/games/orange-express"],
    ] as const) {
      expect(html).toContain(`aria-label="${label}"`);
      expect(html).toContain(`href="${href}"`);
    }
  });

  test("熱區至少 48px、透明、鍵盤焦點有環，手機圓牌下移、桌機小橘不超出右緣", () => {
    const css = readFileSync(join(import.meta.dirname, "HubSigns.module.css"), "utf8");
    expect(css).toMatch(/width:\s*max\(48px,\s*19%\)/);
    expect(css).toMatch(/background:\s*transparent/);
    expect(css).toMatch(/\.sign:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--focus-ring\)/);
    expect(css).toMatch(/data-sign="orange-express"\]\s*\{[^}]*left:\s*88%[^}]*width:\s*max\(48px,\s*16%\)/);
    const mobile = css.slice(css.indexOf("@media (max-width: 640px)"));
    expect(mobile).toContain("top: 57%");
    expect(mobile).toMatch(/data-sign="orange-express"\]\s*\{[^}]*left:\s*84%/);
  });
});
