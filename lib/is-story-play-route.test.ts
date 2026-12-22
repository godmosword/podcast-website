import { describe, expect, test } from "vitest";
import {
  isGameAreaRoute,
  isGamePlayRoute,
  isImmersiveRoute,
  isStoryPlayRoute,
} from "./is-story-play-route";

describe("isStoryPlayRoute", () => {
  test("matches story play routes", () => {
    expect(isStoryPlayRoute("/story/ep-14/play")).toBe(true);
    expect(isStoryPlayRoute("/story/ep-14/play/")).toBe(true);
  });

  test("英文版播放頁也算，否則導覽列會蓋住關閉鈕", () => {
    expect(isStoryPlayRoute("/en/story/ep-4/play")).toBe(true);
    expect(isStoryPlayRoute("/en/story/ep-4/play/")).toBe(true);
    expect(isImmersiveRoute("/en/story/ep-4/play")).toBe(true);
    expect(isStoryPlayRoute("/en/story/ep-4")).toBe(false);
    expect(isStoryPlayRoute("/english/story/ep-4/play")).toBe(false);
  });

  test("rejects non-play routes", () => {
    expect(isStoryPlayRoute("/story/ep-14")).toBe(false);
    expect(isStoryPlayRoute("/stories")).toBe(false);
    expect(isStoryPlayRoute(null)).toBe(false);
  });
});

describe("isGamePlayRoute", () => {
  test("matches single game pages", () => {
    expect(isGamePlayRoute("/games/candy-match")).toBe(true);
    expect(isGamePlayRoute("/games/candy-match/")).toBe(true);
    expect(isGamePlayRoute("/games/block-drop")).toBe(true);
  });

  test("hub 本身保留全站導覽", () => {
    expect(isGamePlayRoute("/games")).toBe(false);
    expect(isGamePlayRoute("/games/")).toBe(false);
  });

  test("著色本已改走同款 sticky 抬頭（G-M7 翻 D5-A），納入沉浸模式", () => {
    expect(isGamePlayRoute("/games/coloring-book")).toBe(true);
    expect(isGamePlayRoute("/games/coloring-book/")).toBe(true);
  });

  test("巢狀路徑不誤判", () => {
    expect(isGamePlayRoute("/games/candy-match/level/3")).toBe(false);
    expect(isGamePlayRoute("/games/a/b")).toBe(false);
  });

  test("rejects unrelated routes", () => {
    expect(isGamePlayRoute("/stories")).toBe(false);
    expect(isGamePlayRoute(null)).toBe(false);
  });
});

describe("isGameAreaRoute", () => {
  test("遊樂園目錄與各遊戲頁都算遊戲區", () => {
    expect(isGameAreaRoute("/games")).toBe(true);
    expect(isGameAreaRoute("/games/")).toBe(true);
    expect(isGameAreaRoute("/games/candy-match")).toBe(true);
    expect(isGameAreaRoute("/games/coloring-book/")).toBe(true);
  });

  test("故事與首頁不是遊戲區", () => {
    expect(isGameAreaRoute("/")).toBe(false);
    expect(isGameAreaRoute("/stories")).toBe(false);
    expect(isGameAreaRoute("/story/ep-3")).toBe(false);
    expect(isGameAreaRoute(null)).toBe(false);
  });
});

describe("isImmersiveRoute", () => {
  test("涵蓋故事播放器與單一遊戲頁", () => {
    expect(isImmersiveRoute("/story/ep-14/play")).toBe(true);
    expect(isImmersiveRoute("/games/block-drop")).toBe(true);
  });

  test("不涵蓋瀏覽頁", () => {
    expect(isImmersiveRoute("/games")).toBe(false);
    expect(isImmersiveRoute("/stories")).toBe(false);
    expect(isImmersiveRoute("/")).toBe(false);
  });
});
