import { describe, expect, it, vi } from "vitest";
import type { Story } from "@/data/content";
import { filterStories } from "./story-filtering";

vi.mock("@/data/episode-themes", () => ({
  episodeFinderThemes: (slug: string) => {
    if (slug === "ep-11") return ["成長勇氣"];
    if (slug === "ep-12") return ["交友與合作助人", "情緒管理"];
    return [];
  },
}));

function story(
  slug: string,
  vehicle: string,
  tags: string[] = [],
): Story {
  return {
    slug,
    vehicle,
    kind: "story",
    title: slug,
    date: "2026-06-16",
    emoji: "🚗",
    color: "#339af0",
    ep: Number(slug.replace("ep-", "")),
    audio: "audio.mp3",
    pageCount: 1,
    tags,
  };
}

describe("filterStories", () => {
  const stories = [
    story("ep-12", "警車", ["合作"]),
    story("ep-11", "賽車", ["勇氣"]),
    story("ep-10", "其他", ["成長"]),
  ];

  it("未篩選時仍保留最新一集", () => {
    expect(
      filterStories(stories, { vehicle: null, tag: null }).map((s) => s.slug),
    ).toEqual(["ep-12", "ep-11", "ep-10"]);
  });

  it("filters by vehicle", () => {
    expect(
      filterStories(stories, { vehicle: "警車", tag: null }).map((s) => s.slug),
    ).toEqual(["ep-12"]);
  });

  it("filters by the episode theme map, not the old tags", () => {
    expect(
      filterStories(stories, { vehicle: null, tag: "成長勇氣" }).map((s) => s.slug),
    ).toEqual(["ep-11"]);
    expect(filterStories(stories, { vehicle: null, tag: "勇氣" })).toEqual([]);
  });

  it("副主題也找得到同一集", () => {
    for (const tag of ["交友與合作助人", "情緒管理"]) {
      expect(filterStories(stories, { vehicle: null, tag }).map((s) => s.slug), tag).toEqual(["ep-12"]);
    }
  });

  it("filters by free-text query", () => {
    expect(
      filterStories(stories, {
        vehicle: null,
        tag: null,
        query: "警車",
      }).map((s) => s.slug),
    ).toEqual(["ep-12"]);
  });

  it("combines vehicle and tag filters", () => {
    expect(
      filterStories(stories, {
        vehicle: "警車",
        tag: "交友與合作助人",
      }).map((s) => s.slug),
    ).toEqual(["ep-12"]);
  });
});
