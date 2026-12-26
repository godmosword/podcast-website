// @vitest-environment jsdom
/* eslint-disable @next/next/no-img-element -- 只測事件，不載入圖片 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import ContentProtection from "./ContentProtection";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLElement;
let root: Root;

/** 回傳瀏覽器原生動作有沒有被保留。 */
function allowed(id: string, type: string): boolean {
  return document.getElementById(id)!.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
}

function select(from: string, to: string): void {
  const range = document.createRange();
  range.setStartBefore(document.getElementById(from)!);
  range.setEndAfter(document.getElementById(to)!);
  const selection = document.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
}

beforeEach(() => {
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  act(() =>
    root.render(
      <>
        <ContentProtection />
        <p id="before">家長工具</p>
        <img id="image" data-protected="image" alt="" />
        <p data-protected="text"><span id="story">故事正文</span></p>
        <p id="after">分享連結</p>
        <p id="end">結尾</p>
        <textarea id="field" />
      </>,
    ),
  );
});

afterEach(() => {
  document.getSelection()?.removeAllRanges();
  act(() => root.unmount());
  host.remove();
});

describe("ContentProtection", () => {
  it("圖片擋右鍵選單與拖曳", () => {
    expect(allowed("image", "contextmenu")).toBe(false);
    expect(allowed("image", "dragstart")).toBe(false);
  });

  it("故事文字擋複製與剪下，右鍵選單留給翻譯和朗讀", () => {
    expect(allowed("story", "copy")).toBe(false);
    expect(allowed("story", "cut")).toBe(false);
    expect(allowed("story", "contextmenu")).toBe(true);
  });

  it("選取範圍跨到故事文字時也擋複製，沒跨到就放行", () => {
    select("before", "after");
    expect(allowed("before", "copy")).toBe(false);
    select("after", "end");
    expect(allowed("after", "copy")).toBe(true);
    select("before", "before");
    expect(allowed("before", "copy")).toBe(true);
  });

  it("沒標記的內容與表單不受影響", () => {
    for (const type of ["contextmenu", "copy", "cut", "dragstart"]) {
      expect(allowed("after", type)).toBe(true);
      expect(allowed("field", type)).toBe(true);
    }
  });

  it("卸載後不再攔截", () => {
    act(() => root.render(<img id="image" data-protected="image" alt="" />));
    expect(allowed("image", "contextmenu")).toBe(true);
  });
});
