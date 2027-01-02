import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { storiesSearchQuery, type StoriesSearchState } from "@/lib/story/stories-search";
import { clickedStoryPlace, restoreStoryPlace, showFilterResults } from "@/lib/story/story-list-position";
import {
  clearStoryListReturn,
  pendingStoryListReturn,
  saveStoryListReturn,
  type StoryListReturn,
} from "@/lib/story/story-list-return";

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

const SHOWN_KEY = "storyFilterShown";

/**
 * 從「好習慣故事」這類連結進來，或在頁面上選了主題／車車：直接看到符合的故事。
 *
 * 看過的篩選記在這一筆瀏覽紀錄（history.state）：按上一頁、下一頁或重新整理時，
 * 位置交給瀏覽器還原，不再拉回「找故事」。「回故事屋」由 useStoryListReturn 還原，這裡只做記號。
 */
export function useShowFilterResults(
  anchor: RefObject<HTMLElement | null>,
  filters: StoriesSearchState,
  pending: StoryListReturn | null,
): void {
  const returning = useRef(pending !== null);
  const search = storiesSearchQuery(filters.vehicle, filters.tag, filters.query);

  useLayoutEffect(() => {
    const isReturn = returning.current;
    returning.current = false;
    if (!search || window.history.state?.[SHOWN_KEY] === search) return;
    window.history.replaceState({ ...window.history.state, [SHOWN_KEY]: search }, "");
    const root = anchor.current?.closest("main");
    return root && !isReturn ? showFilterResults(root) : undefined;
  }, [anchor, search]);
}
