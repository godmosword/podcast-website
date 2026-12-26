import { describe, expect, it } from "vitest";
import { markedImage } from "./marked-image";

describe("markedImage", () => {
  it.each([
    ["/stories/ep-3/01.jpg", "/stories/ep-3/marked/01.jpg"],
    ["/landing/segment-stories.jpg", "/marked/landing/segment-stories.jpg"],
    ["/hero-home-v2.jpg", "/marked/hero-home-v2.jpg"],
  ])("%s → %s", (src, expected) => {
    expect(markedImage(src)).toBe(expected);
    expect(markedImage(expected)).toBe(expected);
  });

  it("外部網址不動", () => {
    expect(markedImage("https://example.com/a.jpg")).toBe("https://example.com/a.jpg");
  });
});
