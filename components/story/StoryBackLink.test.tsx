// @vitest-environment jsdom
import React, { StrictMode } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, test, vi } from "vitest";
import StoryListReturnGuard from "@/components/stories/StoryListReturnGuard";
import {
  clearStoryListReturn,
  getStoryListReturn,
  saveStoryListReturn,
  startStoryListReturn,
} from "@/lib/story/story-list-return";
import StoryBackLink from "./StoryBackLink";

vi.stubGlobal("React", React);

const nav = vi.hoisted(() => ({ pathname: "/story/ep-15" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));
vi.mock("next/link", () => ({
  default: ({ href, scroll, children }: { href: string; scroll?: boolean; children: React.ReactNode }) => (
    <a href={href} data-scroll={String(scroll)}>
      {children}
    </a>
  ),
}));

const save = (path = "/stories") =>
  saveStoryListReturn({
    path,
    search: "tag=habits",
    filters: { vehicle: null, tag: "habits", query: "" },
    href: "/story/ep-15",
    list: "catalog",
    top: 280,
  });

afterEach(() => {
  cleanup();
  clearStoryListReturn();
  nav.pathname = "/story/ep-15";
});

describe("StoryBackLink", () => {
  const link = () => screen.getByRole("link", { name: "回故事屋" });

  test("沒有來源：回完整列表，照平常捲到最上面", () => {
    render(<StoryBackLink fallbackHref="/stories">回故事屋</StoryBackLink>);
    expect(link().getAttribute("href")).toBe("/stories");
    expect(link().dataset.scroll).toBe("true");
  });

  test("從列表來：帶著篩選回去，捲動交給列表頁", () => {
    save();
    render(<StoryBackLink fallbackHref="/stories">回故事屋</StoryBackLink>);
    expect(link().getAttribute("href")).toBe("/stories?tag=habits");
    expect(link().dataset.scroll).toBe("false");
  });

  test("中途換了語系：不串到另一個語系的列表", () => {
    save();
    render(<StoryBackLink fallbackHref="/en/stories">回故事屋</StoryBackLink>);
    expect(link().getAttribute("href")).toBe("/en/stories");
  });

  test("伺服器輸出固定是完整列表", () => {
    save();
    expect(renderToStaticMarkup(<StoryBackLink fallbackHref="/stories">回</StoryBackLink>)).toContain('href="/stories"');
  });
});

describe("StoryListReturnGuard", () => {
  const visit = (pathnames: string[]) => {
    const view = render(<StoryListReturnGuard />, { wrapper: StrictMode });
    for (const pathname of pathnames) {
      nav.pathname = pathname;
      act(() => view.rerender(<StoryListReturnGuard />));
    }
  };

  test("單集、播放、相關故事之間走動都記得", () => {
    save();
    visit(["/story/ep-15/play", "/story/ep-15", "/story/ep-35"]);
    expect(getStoryListReturn()).not.toBeNull();
  });

  test("去了別的地方就忘掉", () => {
    save();
    visit(["/characters"]);
    expect(getStoryListReturn()).toBeNull();
  });

  test("按了回故事屋、正要到那個列表時不能先清掉", () => {
    save();
    startStoryListReturn();
    visit(["/stories"]);
    expect(getStoryListReturn()).not.toBeNull();
  });
});
