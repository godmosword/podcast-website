import { describe, expect, it } from "vitest";
import { dropSignedLinkEvents } from "./analytics-privacy";

const pageview = (url: string) => ({ type: "pageview" as const, url });

describe("dropSignedLinkEvents", () => {
  it.each([
    "https://carcarplayground.com/feedback/moderate?id=12&action=published&exp=1&sig=abc",
    "https://carcarplayground.com/feedback/moderate/?sig=abc",
    "https://carcarplayground.com/feedback/moderate",
    "/feedback/moderate?sig=abc",
  ])("審核確認頁的事件整筆不送：%s", (url) => {
    expect(dropSignedLinkEvents(pageview(url))).toBeNull();
    expect(dropSignedLinkEvents({ type: "event", url })).toBeNull();
  });

  it.each([
    "https://carcarplayground.com/feedback",
    "https://carcarplayground.com/feedback/moderated",
    "https://carcarplayground.com/story/ep-1?utm_source=line",
  ])("其他頁照常送、內容不變：%s", (url) => {
    const event = pageview(url);
    expect(dropSignedLinkEvents(event)).toBe(event);
  });
});
