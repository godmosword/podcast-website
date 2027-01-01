import { afterEach, describe, expect, test, vi } from "vitest";
import {
  clearStoryListReturn,
  getStoryListReturn,
  isStoryPath,
  pendingStoryListReturn,
  saveStoryListReturn,
  startStoryListReturn,
  storyListReturnHref,
  subscribeStoryListReturn,
  type StoryListReturn,
} from "./story-list-return";

const habits: StoryListReturn = {
  path: "/stories",
  search: "tag=habits",
  filters: { vehicle: null, tag: "habits", query: "" },
  href: "/story/ep-15",
  list: "catalog",
  top: 280,
};

afterEach(clearStoryListReturn);

describe("story-list-return", () => {
  test("只有按了「回故事屋」，而且回的是同一頁，才算正要返回", () => {
    saveStoryListReturn(habits);
    expect(pendingStoryListReturn("/stories")).toBeNull();
    startStoryListReturn();
    expect(pendingStoryListReturn("/stories")).toBe(habits);
    expect(pendingStoryListReturn("/picture-books")).toBeNull();
    expect(pendingStoryListReturn("/en/stories")).toBeNull();
  });

  test("沒有紀錄時按返回不會卡在「正要返回」；之後記下的新卡也不算", () => {
    startStoryListReturn();
    saveStoryListReturn(habits);
    expect(pendingStoryListReturn("/stories")).toBeNull();
  });

  test("清掉後什麼都不留，訂閱者會收到通知", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeStoryListReturn(listener);
    saveStoryListReturn(habits);
    clearStoryListReturn();
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    saveStoryListReturn(habits);
    expect(listener).toHaveBeenCalledTimes(2);
    clearStoryListReturn();
    expect(getStoryListReturn()).toBeNull();
  });

  test("返回網址：有篩選才帶 query", () => {
    expect(storyListReturnHref(habits)).toBe("/stories?tag=habits");
    expect(storyListReturnHref({ ...habits, search: "" })).toBe("/stories");
  });

  test.each([
    ["/story/ep-15", true],
    ["/story/ep-15/play", true],
    ["/en/story/ep-4", true],
    ["/stories", false],
    ["/characters", false],
    [null, false],
  ])("isStoryPath(%s) → %s", (path, expected) => {
    expect(isStoryPath(path)).toBe(expected);
  });
});
