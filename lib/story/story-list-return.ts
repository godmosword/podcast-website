import type { StoriesSearchState } from "@/lib/story/stories-search";

/**
 * 從故事列表點進單集時記下「剛剛在哪裡」，按「回故事屋」才回得到同一排。
 *
 * 只放在這個分頁的記憶體：整頁重載、新分頁、直接開連結都沒有資料，一律退回完整列表；
 * 不寫 storage，所以不留搜尋紀錄，也不會被別的分頁影響。
 */
export type StoryListReturn = {
  /** 列表頁路徑：`/stories`、`/en/stories`、`/picture-books`。 */
  readonly path: string;
  /** 已驗證過的篩選 query，不含 `?`；沒有篩選是空字串。 */
  readonly search: string;
  readonly filters: StoriesSearchState;
  /** 點的那張卡的 href。 */
  readonly href: string;
  /** 卡片在哪一區（`data-story-list`）；同一集可能同時在收藏與目錄。最新一集不在區內，是 null。 */
  readonly list: string | null;
  /** 點下去時卡片頂端離視窗頂端幾 px。 */
  readonly top: number;
};

let saved: StoryListReturn | null = null;
/** 已經按下「回故事屋」，正要回 `saved` 那一頁。 */
let returning = false;
const listeners = new Set<() => void>();

function update(next: StoryListReturn | null, nextReturning: boolean): void {
  const changed = next !== saved;
  saved = next;
  returning = nextReturning;
  if (changed) listeners.forEach((listener) => listener());
}

export function saveStoryListReturn(next: StoryListReturn): void {
  update(next, false);
}

export function getStoryListReturn(): StoryListReturn | null {
  return saved;
}

export function subscribeStoryListReturn(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function startStoryListReturn(): void {
  update(saved, saved !== null);
}

export function isReturningToStoryList(): boolean {
  return returning;
}

/** 正要回 `path` 這一頁時才有值；從選單、連結或瀏覽器上一頁進來的都沒有。 */
export function pendingStoryListReturn(path: string | null): StoryListReturn | null {
  return returning && saved?.path === path ? saved : null;
}

export function clearStoryListReturn(): void {
  update(null, false);
}

/** 單集頁與播放頁（中英文）。在這些頁面之間走動，都還算「從那個列表出來」。 */
export function isStoryPath(path: string | null): boolean {
  return /^(?:\/en)?\/story\//.test(path ?? "");
}

export function storyListReturnHref({ path, search }: StoryListReturn): string {
  return search ? `${path}?${search}` : path;
}
