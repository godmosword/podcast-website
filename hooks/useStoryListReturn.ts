import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { storiesSearchQuery, type StoriesSearchState } from "@/lib/stories-search";
import { clickedStoryPlace, restoreStoryPlace } from "@/lib/story-list-position";
import {
  clearStoryListReturn,
  pendingStoryListReturn,
  saveStoryListReturn,
  type StoryListReturn,
} from "@/lib/story-list-return";

/**
 * 正要返回這一頁時，第一次 render 就拿得到先前的狀態，清單不會先閃一次未篩選的樣子。
 * 只有站內換頁才有值；整頁載入時記憶體是空的，和伺服器輸出一致。
 */
export function usePendingStoryListReturn(path: string): StoryListReturn | null {
  const [pending] = useState(() => pendingStoryListReturn(path));
  return pending;
}

/** 列表頁：記下點了哪張卡，返回時放回原位。`anchor` 是列表頁 `<main>` 裡的任一元素。 */
export function useStoryListReturn(
  anchor: RefObject<HTMLElement | null>,
  path: string,
  filters: StoriesSearchState,
  pending: StoryListReturn | null,
): void {
  const latest = useRef({ path, filters });
  useEffect(() => {
    latest.current = { path, filters };
  }, [path, filters]);

  useLayoutEffect(() => {
    const root = anchor.current?.closest("main");
    clearStoryListReturn();
    return root && pending ? restoreStoryPlace(root, pending) : undefined;
  }, [anchor, pending]);

  useEffect(() => {
    const root = anchor.current?.closest("main");
    if (!root) return;
    const remember = (event: MouseEvent) => {
      const place = clickedStoryPlace(event);
      if (!place) return;
      const { path: listPath, filters: current } = latest.current;
      saveStoryListReturn({
        ...place,
        path: listPath,
        filters: current,
        search: storiesSearchQuery(current.vehicle, current.tag, current.query),
      });
    };
    root.addEventListener("click", remember, true);
    return () => root.removeEventListener("click", remember, true);
  }, [anchor]);
}
