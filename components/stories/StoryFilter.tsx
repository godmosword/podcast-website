"use client";

import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Story } from "@/data/content";
import DuduMoment from "../dudu/DuduMoment";
import StoriesViewToggle from "./StoriesViewToggle";
import StoryCard from "../story/StoryCard";
import VehicleSelect from "./VehicleSelect";
import TopicSelect from "./TopicSelect";
import { filterStories } from "./story-filtering";
import { fill } from "@/lib/i18n/locale";
import { useI18n } from "@/lib/i18n/LocaleProvider";
import { playSfx } from "@/lib/sfx";
import { useCompletedStories } from "@/hooks/useCompletedStories";
import { usePendingStoryListReturn, useShowFilterResults, useStoryListReturn } from "@/hooks/useStoryListReturn";
import {
  parseStoriesSearchParams,
  storiesFilterBase,
  storiesSearchQuery,
} from "@/lib/story/stories-search";
import styles from "./StoryFilter.module.css";

export type StoryFilterDataProps = {
  stories: Story[];
  vehicles: string[];
  tags: string[];
  /**
   * 排在選單與目錄之間（/stories 放「常聽的故事」）。只在沒有篩選時顯示，篩選結果直接接在選單下。
   * 它在 hydration 後才出現，放這裡只會推動目錄，不會推動已經在第一屏的選單（看板 3-3）。
   */
  beforeList?: ReactNode;
};

type StoryFilterProps = StoryFilterDataProps & {
  vehicle: string | null;
  tag: string | null;
  query: string;
};

export function StoryFilter({
  stories,
  vehicles,
  tags,
  beforeList,
  vehicle,
  tag,
  query,
}: StoryFilterProps) {
  const router = useRouter();
  const i18n = useI18n();
  const t = i18n.dict.stories;
  const filterBase = storiesFilterBase(usePathname());
  const completedStories = useCompletedStories();

  function pushFilters(
    nextVehicle: string | null,
    nextTag: string | null,
    nextQuery: string,
  ) {
    const qs = storiesSearchQuery(nextVehicle, nextTag, nextQuery);
    router.replace(qs ? `${filterBase}?${qs}` : filterBase, { scroll: false });
  }

  function updateVehicle(nextVehicle: string | null) {
    pushFilters(nextVehicle, tag, query);
  }

  function updateTag(nextTag: string | null) {
    pushFilters(vehicle, nextTag, query);
  }

  function clearFilters() {
    playSfx("tap");
    router.replace(filterBase, { scroll: false });
  }

  const filtered = useMemo(
    () => filterStories(stories, { vehicle, tag, query }),
    [stories, vehicle, tag, query],
  );

  const hasFilter = Boolean(vehicle || tag || query.trim());

  return (
    <section className={styles.section} aria-label={t.finder}>
      <div className={styles.filterBar} data-story-finder>
        <div className={styles.titleRow}>
          <h2 className={styles.filterTitle}>{t.finder}</h2>
          <StoriesViewToggle />
        </div>

        <div className={styles.filterGrid} data-story-pickers>
          <div className={styles.filterField}>
            <VehicleSelect
              vehicles={vehicles}
              value={vehicle}
              onChange={updateVehicle}
            />
          </div>
          <div className={styles.filterField}>
            <TopicSelect tags={tags} value={tag} onChange={updateTag} />
          </div>
        </div>

        <div className={styles.footer}>
          {query.trim() ? (
            <p className={styles.query} title={query.trim()}>
              {fill(t.search, { q: query.trim() })}
            </p>
          ) : null}
          <p className={styles.count}>{fill(filtered.length === 1 ? t.countOne : t.count, { n: filtered.length })}</p>
          {hasFilter && (
            <button
              className={styles.clear}
              onClick={clearFilters}
              type="button"
            >
              {t.clear}
            </button>
          )}
        </div>
      </div>

      {hasFilter ? null : beforeList}

      {filtered.length > 0 ? (
        <ul className={`${styles.list} ${styles.catalog}`} data-story-list="catalog">
          {filtered.map((story, i) => (
            <li key={story.slug} className={styles.listItem}>
              <StoryCard
                story={story}
                index={i}
                hideMeta
                catalog
                completedStories={completedStories}
                i18n={i18n}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className={styles.empty} role="status">
          <DuduMoment variant="badge" emotion="surprised" label={t.emptyDudu} />
          <p className={styles.emptyText}>
            {t.empty}
          </p>
          {hasFilter ? (
            <button
              className={`${styles.clear} ${styles.emptyClear}`}
              onClick={clearFilters}
              type="button"
            >
              {t.clear}
            </button>
          ) : null}
        </div>
      )}
    </section>
  );
}

type ParsedFilters = { vehicle: string | null; tag: string | null; query: string };

const EMPTY_FILTERS: ParsedFilters = { vehicle: null, tag: null, query: "" };

/**
 * 唯一讀 URL 的小島。`useSearchParams` 在靜態預渲染時會 suspend，所以它必須
 * 在自己的 Suspense 裡；它什麼都不渲染，只把解析結果推給外層。
 */
function StoryFilterUrlSync({
  vehicles,
  tags,
  onParams,
}: Pick<StoryFilterDataProps, "vehicles" | "tags"> & {
  onParams: (next: ParsedFilters) => void;
}) {
  const searchParams = useSearchParams();
  const parsed = parseStoriesSearchParams(searchParams, vehicles, tags);
  useEffect(() => {
    onParams(parsed);
    // parsed 每次 render 都是新物件；以三個欄位當依賴才不會無限觸發。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parsed.vehicle, parsed.tag, parsed.query, onParams]);
  return null;
}

/**
 * 找故事區塊的宿主：頁面保持靜態，但**清單不放在 Suspense 裡**。
 *
 * 舊做法是 `<Suspense fallback={<未篩選清單>}><讀 URL 後渲染清單/></Suspense>`。
 * Suspense 從 fallback 切到內容不是 reconcile 而是整棵換掉——28 張卡在 hydration
 * 時被卸載再重新 mount，6× CPU 下是一次 187ms 的 layout（dirty 208/232），
 * 也是 /stories 過不了 200ms 長任務門檻的主因。
 *
 * 現在清單由本元件的 state 驅動，SSR 與首次 hydration 都是未篩選（跟舊 fallback
 * 一模一樣），URL 小島 resolve 後只更新 state，同一個 <StoryFilter> 實例原地
 * re-render，卡片走 reconcile；沒有篩選參數時 DOM 一個節點都不動。
 */
export function StoryFilterHost(props: StoryFilterDataProps) {
  const listPath = storiesFilterBase(usePathname());
  const pending = usePendingStoryListReturn(listPath);
  const [params, setParams] = useState<ParsedFilters>(pending?.filters ?? EMPTY_FILTERS);
  const anchor = useRef<HTMLSpanElement>(null);
  useStoryListReturn(anchor, listPath, params, pending);
  useShowFilterResults(anchor, params, pending);
  return (
    <>
      <span ref={anchor} hidden />
      <StoryFilter {...props} {...params} />
      <Suspense fallback={null}>
        <StoryFilterUrlSync
          vehicles={props.vehicles}
          tags={props.tags}
          onParams={setParams}
        />
      </Suspense>
    </>
  );
}
