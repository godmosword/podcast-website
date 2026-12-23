// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getStory } from "@/data/content";
import CarStreet, { type StreetResident } from "./CarStreet";
import { STREET_CAST, pickStory } from "./street-cast";

let completed = new Set<string>();
vi.mock("@/hooks/useZoneProgress", () => ({ useCompletedSlugs: () => completed }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("next/image", () => ({ default: () => <span /> }));
vi.mock("@/lib/sfx", () => ({ playSfx: vi.fn() }));

const residents: StreetResident[] = [
  {
    id: "a",
    name: "小紅賽車",
    sticker: "/a.webp",
    scene: "park",
    stories: ["ep-34", "ep-3"].map((slug) => ({
      slug,
      title: `故事 ${slug}`,
      cover: "/c.jpg",
      audio: "/a.mp3",
    })),
  },
];

describe("車車大街原型", () => {
  beforeEach(() => {
    completed = new Set();
    // jsdom 沒有實作 dialog 的開關
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
  });
  afterEach(cleanup);

  it("每位角色的集數都存在", () => {
    for (const { name, slugs } of STREET_CAST) {
      for (const slug of slugs) expect(getStory(slug), `${name} ${slug}`).toBeTruthy();
    }
  });

  it("先給沒聽過的；都聽過回到第一集", () => {
    const stories = [{ slug: "x" }, { slug: "y" }];
    expect(pickStory(stories, new Set(["x"]))?.slug).toBe("y");
    expect(pickStory(stories, new Set(["x", "y"]))?.slug).toBe("x");
    expect(pickStory([], new Set())).toBeUndefined();
  });

  it("點角色就出現一張可以直接播放的故事卡", () => {
    completed = new Set(["ep-34"]);
    render(<CarStreet residents={residents} />);
    fireEvent.click(screen.getByRole("button", { name: "找小紅賽車聽故事，已經聽完 1 個" }));
    expect(screen.getByRole("dialog", { name: "小紅賽車的故事" })).toBeTruthy();
    expect(screen.getByRole("link").getAttribute("href")).toBe("/story/ep-3/play");
    fireEvent.click(screen.getByRole("button", { name: "關閉" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
