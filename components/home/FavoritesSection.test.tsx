// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import FavoritesSection from "./FavoritesSection";

vi.stubGlobal("React", React);

const favorites = vi.hoisted(() => ({ slugs: [] as string[] }));
vi.mock("@/lib/favorites", () => ({ getFavorites: () => favorites.slugs }));
vi.mock("../story/StoryCard", () => ({
  default: ({ story }: { story: { slug: string } }) => <span>{story.slug}</span>,
}));

afterEach(() => {
  cleanup();
  favorites.slugs = [];
});

describe("FavoritesSection", () => {
  test("沒有收藏：整段不出現，也不出現目錄標題", () => {
    const { container } = render(<FavoritesSection catalogHeading="全部 42 則故事" />);
    expect(container.innerHTML).toBe("");
  });

  // /stories 把常聽的故事排在選單和目錄之間：沒有標題的話，目錄第一張卡看起來像收藏的下一張。
  test("有收藏又給 catalogHeading：收藏之後接目錄標題，提示不再重複總數", () => {
    favorites.slugs = ["ep-1"];
    render(<FavoritesSection catalogHeading="全部 42 則故事" />);
    expect(screen.getByRole("heading", { name: "常聽的故事" })).toBeTruthy();
    const catalog = screen.getByRole("heading", { name: "全部 42 則故事" });
    expect(catalog.compareDocumentPosition(screen.getByText("ep-1")) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    expect(screen.getByText("在故事頁點「加入最愛」即可收藏。")).toBeTruthy();
  });

  test("沒給 catalogHeading：維持原本的提示與總數", () => {
    favorites.slugs = ["ep-1"];
    render(<FavoritesSection />);
    expect(screen.queryByRole("heading", { name: /則故事/ })).toBeNull();
    expect(screen.getByText(/在故事頁點「加入最愛」即可收藏。共 \d+ 則故事可探索。/)).toBeTruthy();
  });
});
