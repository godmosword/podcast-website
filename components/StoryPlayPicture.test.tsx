// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import StoryPlayPicture from "./StoryPlayPicture";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SRC = "/stories/ep-39/01.jpg";
const picture = (modern = true) => <StoryPlayPicture src={SRC} modern={modern} alt="封面" />;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** 記下每次給 <img> 設 src 時，它是不是已經在 <picture> 裡、來源也齊了。 */
function recordSrcSets() {
  const seen: { inPicture: boolean; sources: number }[] = [];
  const record = (el: Element) => {
    const parent = el.parentElement;
    seen.push({ inPicture: parent?.tagName === "PICTURE", sources: parent?.querySelectorAll("source").length ?? 0 });
  };
  const setAttribute = Element.prototype.setAttribute;
  vi.spyOn(Element.prototype, "setAttribute").mockImplementation(function (this: Element, name: string, value: string) {
    if (this.tagName === "IMG" && name === "src") record(this);
    setAttribute.call(this, name, value);
  });
  const { set } = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src")!;
  vi.spyOn(HTMLImageElement.prototype, "src", "set").mockImplementation(function (this: HTMLImageElement, value: string) {
    record(this);
    set!.call(this, value);
  });
  return seen;
}

describe("StoryPlayPicture", () => {
  it("在瀏覽器裡新建：<img> 放進 <picture> 之後才給 src（WebKit 才不會白抓 JPG）", () => {
    const seen = recordSrcSets();
    const { container } = render(picture());
    expect(container.querySelector("img")!.getAttribute("src")).toBe(SRC);
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every(({ inPicture, sources }) => inPicture && sources === 3)).toBe(true);
  });

  it("伺服器 HTML 就有 src；接手時不重設、也沒有對不上的警告", async () => {
    const host = document.createElement("div");
    host.innerHTML = renderToString(picture());
    expect(host.querySelector("img")!.getAttribute("src")).toBe(SRC);
    const seen = recordSrcSets();
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const root = await act(async () => hydrateRoot(host, picture()));
    expect(host.querySelector("img")!.getAttribute("src")).toBe(SRC);
    expect(seen).toEqual([]);
    expect(error).not.toHaveBeenCalled();
    await act(async () => root.unmount());
  });

  it("現代格式載入失敗（modern 變 false）：拿掉 source，由 JPG 接手", () => {
    const { container, rerender } = render(picture());
    rerender(picture(false));
    expect(container.querySelectorAll("source")).toHaveLength(0);
    expect(container.querySelector("img")!.getAttribute("src")).toBe(SRC);
  });
});
