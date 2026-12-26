"use client";

import { useEffect } from "react";

const PROTECTED = "[data-protected]";
const PROTECTED_IMAGE = '[data-protected="image"]';
const EDITABLE = "input, textarea, select, [contenteditable]";
const EVENTS = ["contextmenu", "dragstart", "copy", "cut"] as const;

/** 從頁面其他地方開始選、一路選到受保護的內容（例如全選）時，事件目標常是 body，要看選取範圍。 */
function selectionTouchesProtected(): boolean {
  const selection = document.getSelection();
  if (!selection || selection.isCollapsed) return false;
  // 不用 selection.containsNode：Chrome 會把緊鄰、但沒選到的節點也算進去。
  const range = selection.getRangeAt(0);
  return [...document.querySelectorAll(PROTECTED)].some((node) => range.intersectsNode(node));
}

function shouldBlock(event: Event): boolean {
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest(EDITABLE)) return false;
  // 右鍵選單只在圖片上擋；文字留著，才能用瀏覽器的翻譯和朗讀。
  if (event.type === "contextmenu") return Boolean(target?.closest(PROTECTED_IMAGE));
  return Boolean(target?.closest(PROTECTED)) || selectionTouchesProtected();
}

function protect(event: Event): void {
  if (shouldBlock(event)) event.preventDefault();
}

/** 只擋有 `data-protected` 標記的原創圖文，不碰快捷鍵、連結分享和表單。 */
export default function ContentProtection() {
  useEffect(() => {
    for (const type of EVENTS) document.addEventListener(type, protect, true);
    return () => {
      for (const type of EVENTS) document.removeEventListener(type, protect, true);
    };
  }, []);
  return null;
}
