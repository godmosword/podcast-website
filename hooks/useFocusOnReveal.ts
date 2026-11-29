import { useEffect, type RefObject } from "react";

/**
 * 按鈕展開一塊內容、按鈕本身隨即消失時，把焦點移到新內容的標題，焦點才不會掉回頁首。
 *
 * 只在 `active` 由使用者動作打開時傳 true（預設展開的不搶焦點）。內容可能是動態載入的
 * （播放完成頁的反思元件），所以標題還沒出現時用 MutationObserver 等它長出來再聚焦。
 * 標題要自己帶 `tabIndex={-1}` 才收得到焦點。
 */
export function useFocusOnReveal(
  containerRef: RefObject<HTMLElement | null>,
  active: boolean,
  selector = "h2, h3",
): void {
  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;

    const focusTarget = (): boolean => {
      const target = container.querySelector<HTMLElement>(selector);
      if (!target) return false;
      target.focus();
      return true;
    };

    if (focusTarget()) return;
    const observer = new MutationObserver(() => {
      if (focusTarget()) observer.disconnect();
    });
    observer.observe(container, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [active, containerRef, selector]);
}
