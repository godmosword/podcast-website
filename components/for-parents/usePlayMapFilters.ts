"use client";

import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  listPlaygrounds,
  PLAYGROUND_TYPES,
  type PlaygroundType,
} from "@/data/playgrounds";
import {
  formatPlaceDistanceLabel,
  sortPlaygrounds,
  type LatLng,
} from "@/lib/play-map/playground-distance";
import {
  buildPlayMapQueryString,
  countByCity,
  countByType,
  filterPlaygrounds,
  type PlaygroundBounds,
  type PlayMapQuery,
} from "@/lib/play-map/playgrounds-query";
import {
  coverageHeadline,
  DEFAULT_PLAY_MAP_CENTER,
  listCityCoverage,
} from "@/lib/play-map/playground-coverage";
import { usePlayMapBrowseModel } from "./usePlayMapBrowseModel";
import {
  SPLIT_MIN_WIDTH_PX,
  VISIBLE_STEP,
  type BrowseView,
  type EnvironmentFilter,
  type GeoStatus,
  type SelectSource,
  type SheetVariant,
} from "./PlayMapContract";
import {
  resolvePlayMapEditorialPick,
  type PlayMapEditorialScope,
} from "@/lib/play-map/play-map-editorial";
import type { PlayMapEditorialIntent } from "@/data/play-map-editorial-picks";
import { EXHIBIT_TYPE } from "@/lib/play-map/play-map-scenarios";
import { usePlayMapScenarios } from "./usePlayMapScenarios";

function usePrefersReducedMotion(): boolean {
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  return reduce;
}

function useMinWidth(px: number): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(`(min-width: ${px}px)`);
    const sync = () => setMatches(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, [px]);

  return matches;
}

export type UsePlayMapFiltersOptions = {
  initialCity: string | null;
  initialType: PlaygroundType | null;
  initialIndoorOnly: boolean;
  initialOutdoorOnly: boolean;
  initialFreeOnly: boolean;
  initialRainyDayOnly: boolean;
  initialParkingOnly: boolean;
  initialStrollerFriendlyOnly: boolean;
  initialHighEnergyOnly: boolean;
  initialView: BrowseView;
  viewportBounds: PlaygroundBounds | null;
};

/**
 * play-map 的全部狀態、衍生資料與 handlers。
 *
 * 子元件一律純 render；hooks 只存在於此，避免拆檔後 rerender 邊界改變。
 */
export function usePlayMapFilters({
  initialCity,
  initialType,
  initialIndoorOnly,
  initialOutdoorOnly,
  initialFreeOnly,
  initialRainyDayOnly,
  initialParkingOnly,
  initialStrollerFriendlyOnly,
  initialHighEnergyOnly,
  initialView,
  viewportBounds,
}: UsePlayMapFiltersOptions) {
  const coverage = useMemo(() => listCityCoverage(), []);
  const allPlaces = useMemo(() => listPlaygrounds(), []);
  const reduceMotion = usePrefersReducedMotion();
  const splitLayout = useMinWidth(SPLIT_MIN_WIDTH_PX);

  /*
   * 年齡在 toolbar 講一次（卡片層已移除重複標籤）。
   * 依實際資料推導而非寫死：資料一旦偏斜，寫死的文案就會系統性說謊。
   */
  const ageHeadline = useMemo(() => {
    if (allPlaces.length === 0) return null;
    let low = Number.POSITIVE_INFINITY;
    let high = Number.NEGATIVE_INFINITY;
    for (const place of allPlaces) {
      low = Math.min(low, place.ageRange[0]);
      high = Math.max(high, place.ageRange[1]);
    }
    return `適合 ${low}–${high} 歲`;
  }, [allPlaces]);
  const pathname = usePathname();

  const [city, setCity] = useState<string | null>(initialCity);
  const [typeFilter, setTypeFilter] = useState<PlaygroundType | null>(
    initialType,
  );
  const [indoorOnly, setIndoorOnly] = useState(initialIndoorOnly);
  const [outdoorOnly, setOutdoorOnly] = useState(initialOutdoorOnly);
  const [freeOnly, setFreeOnly] = useState(initialFreeOnly);
  const [rainyDayOnly, setRainyDayOnly] = useState(initialRainyDayOnly);
  const [parkingOnly, setParkingOnly] = useState(initialParkingOnly);
  const [strollerFriendlyOnly, setStrollerFriendlyOnly] = useState(
    initialStrollerFriendlyOnly,
  );
  const [highEnergyOnly, setHighEnergyOnly] = useState(initialHighEnergyOnly);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredPlaceId, setHoveredPlaceId] = useState<string | null>(null);
  const [browseView, setBrowseView] = useState<BrowseView>(() =>
    initialView === "map" && initialCity === null ? "cards" : initialView,
  );
  const [sheetVariant, setSheetVariant] = useState<SheetVariant>("full");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [userLatLng, setUserLatLng] = useState<LatLng | null>(null);
  const [geoStatus, setGeoStatus] = useState<GeoStatus>("idle");
  const [visibleCount, setVisibleCount] = useState(VISIBLE_STEP);

  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const cardListTopRef = useRef<HTMLDivElement>(null);
  const userClosedSheetRef = useRef(false);

  /*
   * 篩選面板（類型、好停車、推車 OK、戶外）預設收摺（含桌機），避免首屏被篩選佔滿。
   * 縣市不在面板裡，只在位置選擇器。
   */

  const filtered = useMemo(() => {
    const raw = filterPlaygrounds({
      city: city ?? undefined,
      indoorOnly,
      outdoorOnly,
      freeOnly,
      rainyDayOnly,
      parkingOnly,
      strollerFriendlyOnly,
      highEnergyOnly,
      type: typeFilter ?? undefined,
      bounds: viewportBounds ?? undefined,
    });
    return sortPlaygrounds(raw, userLatLng);
  }, [
    city,
    indoorOnly,
    outdoorOnly,
    freeOnly,
    rainyDayOnly,
    parkingOnly,
    strollerFriendlyOnly,
    highEnergyOnly,
    typeFilter,
    userLatLng,
    viewportBounds,
  ]);

  const matchedIds = useMemo(
    () => new Set(filtered.map((place) => place.id)),
    [filtered],
  );

  const unmatchedPlaces = useMemo(
    () => allPlaces.filter((place) => !matchedIds.has(place.id)),
    [allPlaces, matchedIds],
  );

  const editorialScope: PlayMapEditorialScope =
    userLatLng !== null
      ? "nearby"
      : viewportBounds !== null
        ? "viewport"
        : city !== null
          ? "city"
          : "national";
  const editorialIntents = useMemo<readonly PlayMapEditorialIntent[]>(() => {
    const intents: PlayMapEditorialIntent[] = [];
    if (rainyDayOnly) intents.push("rainy-day");
    if (freeOnly) intents.push("free");
    if (highEnergyOnly) intents.push("high-energy");
    if (indoorOnly) intents.push("indoor");
    if (parkingOnly) intents.push("easy-parking");
    return intents;
  }, [freeOnly, highEnergyOnly, indoorOnly, parkingOnly, rainyDayOnly]);
  const editorialPick = useMemo(
    () => {
      const resolved = resolvePlayMapEditorialPick({
        finalResults: filtered,
        scope: editorialScope,
        activeIntents: editorialIntents,
        userLatLng,
      });
      return resolved
        ? { place: resolved.place, reason: resolved.pick.reason }
        : null;
    },
    [editorialIntents, editorialScope, filtered, userLatLng],
  );

  /** 目前縣市＋進階開關下，各類型還剩幾筆。 */
  const typeCounts = useMemo(
    () =>
      countByType({
        city: city ?? undefined,
        indoorOnly,
        outdoorOnly,
        freeOnly,
        rainyDayOnly,
        parkingOnly,
        strollerFriendlyOnly,
        highEnergyOnly,
        bounds: viewportBounds ?? undefined,
      }),
    [
      city,
      indoorOnly,
      outdoorOnly,
      freeOnly,
      rainyDayOnly,
      parkingOnly,
      strollerFriendlyOnly,
      highEnergyOnly,
      viewportBounds,
    ],
  );

  const points = useMemo(
    (): Array<[number, number]> =>
      filtered.map((place) => [place.lat, place.lng]),
    [filtered],
  );

  const selected = selectedId
    ? (filtered.find((place) => place.id === selectedId) ?? null)
    : null;

  const cityCounts = useMemo(
    () =>
      countByCity({
        indoorOnly,
        outdoorOnly,
        freeOnly,
        rainyDayOnly,
        parkingOnly,
        strollerFriendlyOnly,
        highEnergyOnly,
        type: typeFilter ?? undefined,
      }),
    [
      indoorOnly,
      outdoorOnly,
      freeOnly,
      rainyDayOnly,
      parkingOnly,
      strollerFriendlyOnly,
      highEnergyOnly,
      typeFilter,
    ],
  );

  const cityPlaces = useMemo(
    () => filterPlaygrounds({ city: city ?? undefined }),
    [city],
  );

  const cityCenter = useMemo((): [number, number] => {
    const first = cityPlaces[0] ?? filtered[0];
    if (first) return [first.lat, first.lng];
    return DEFAULT_PLAY_MAP_CENTER;
  }, [cityPlaces, filtered]);

  const hasExtraFilters =
    typeFilter !== null ||
    indoorOnly ||
    outdoorOnly ||
    freeOnly ||
    rainyDayOnly ||
    parkingOnly ||
    strollerFriendlyOnly ||
    highEnergyOnly;

  /** 磚牆／分組／結果句都是篩選狀態的純投影，統一在 browse model 算。 */
  const browse = usePlayMapBrowseModel({
    filtered,
    cityCounts,
    city,
    userLatLng,
    viewportSearchActive: viewportBounds !== null,
    freeOnly,
    indoorOnly,
    outdoorOnly,
    rainyDayOnly,
    parkingOnly,
    strollerFriendlyOnly,
    highEnergyOnly,
    typeFilter,
  });

  const syncUrl = useCallback(
    (next: Partial<PlayMapQuery>) => {
      const qs = buildPlayMapQueryString({
        city,
        type: typeFilter,
        indoorOnly,
        outdoorOnly,
        freeOnly,
        rainyDayOnly,
        parkingOnly,
        strollerFriendlyOnly,
        highEnergyOnly,
        view: browseView,
        ...next,
      });
      // Keep App Router history.state (`__NA`). Passing `null` lets Next.js 16
      // patch replaceState into ACTION_RESTORE, which would refresh
      // useSearchParams and re-run the initial* sync effect.
      window.history.replaceState(
        window.history.state,
        "",
        qs ? `${pathname}?${qs}` : pathname,
      );
    },
    [
      city,
      typeFilter,
      indoorOnly,
      outdoorOnly,
      freeOnly,
      rainyDayOnly,
      parkingOnly,
      strollerFriendlyOnly,
      highEnergyOnly,
      browseView,
      pathname,
    ],
  );

  const didNormalizeUnscopedMapRef = useRef(false);
  useEffect(() => {
    if (didNormalizeUnscopedMapRef.current) return;
    didNormalizeUnscopedMapRef.current = true;
    if (initialView !== "map" || initialCity !== null) return;
    syncUrl({ view: "cards" });
  }, [initialCity, initialView, syncUrl]);

  /**
   * 一次改多個篩選欄位：所有 setter 在同一個事件裡排入、再寫一次網址。
   * 情境切換一定要走這支——連續呼叫 toggle 會用到閉包裡的舊值，網址可能混入前一個情境。
   */
  const applyFilterPatch = useCallback(
    (patch: Partial<Omit<PlayMapQuery, "view">>) => {
      if ("city" in patch) setCity(patch.city ?? null);
      if ("type" in patch) setTypeFilter(patch.type ?? null);
      if (patch.indoorOnly !== undefined) setIndoorOnly(patch.indoorOnly);
      if (patch.outdoorOnly !== undefined) setOutdoorOnly(patch.outdoorOnly);
      if (patch.freeOnly !== undefined) setFreeOnly(patch.freeOnly);
      if (patch.rainyDayOnly !== undefined) setRainyDayOnly(patch.rainyDayOnly);
      if (patch.parkingOnly !== undefined) setParkingOnly(patch.parkingOnly);
      if (patch.strollerFriendlyOnly !== undefined) {
        setStrollerFriendlyOnly(patch.strollerFriendlyOnly);
      }
      if (patch.highEnergyOnly !== undefined) setHighEnergyOnly(patch.highEnergyOnly);
      syncUrl(patch);
    },
    [syncUrl],
  );

  const scenarios = usePlayMapScenarios({
    city,
    indoorOnly,
    outdoorOnly,
    parkingOnly,
    strollerFriendlyOnly,
    viewportBounds,
    rainyDayOnly,
    highEnergyOnly,
    freeOnly,
    typeFilter,
    applyFilterPatch,
  });

  const handleSelectCity = useCallback(
    (nextCity: string | null) => {
      setCity(nextCity);
      syncUrl({ city: nextCity });
    },
    [syncUrl],
  );

  const handleSelectType = useCallback(
    (nextType: PlaygroundType | null) => {
      setTypeFilter(nextType);
      syncUrl({ type: nextType });
    },
    [syncUrl],
  );

  /** 室內（快捷列）與戶外（篩選面板）互斥：一律走這支，不分開 toggle。 */
  const handleSelectEnvironment = useCallback(
    (next: EnvironmentFilter) => {
      const nextIndoor = next === "indoor";
      const nextOutdoor = next === "outdoor";
      setIndoorOnly(nextIndoor);
      setOutdoorOnly(nextOutdoor);
      syncUrl({ indoorOnly: nextIndoor, outdoorOnly: nextOutdoor });
    },
    [syncUrl],
  );

  const handleToggleParking = useCallback(() => {
    const next = !parkingOnly;
    setParkingOnly(next);
    syncUrl({ parkingOnly: next });
  }, [parkingOnly, syncUrl]);

  const handleToggleStrollerFriendly = useCallback(() => {
    const next = !strollerFriendlyOnly;
    setStrollerFriendlyOnly(next);
    syncUrl({ strollerFriendlyOnly: next });
  }, [strollerFriendlyOnly, syncUrl]);

  const handleHoverPlace = useCallback((id: string) => {
    setHoveredPlaceId(id);
  }, []);

  const handleBlurPlace = useCallback((id: string) => {
    setHoveredPlaceId((current) => (current === id ? null : current));
  }, []);

  const handleNearMe = useCallback(() => {
    if (userLatLng) {
      setUserLatLng(null);
      setGeoStatus("idle");
      return;
    }
    if (!navigator.geolocation) {
      setGeoStatus("denied");
      return;
    }
    setGeoStatus("pending");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLatLng({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setGeoStatus("ready");
      },
      () => {
        setUserLatLng(null);
        setGeoStatus("denied");
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  }, [userLatLng]);

  const handleSelectView = useCallback(
    (next: BrowseView) => {
      /*
       * 手機 Map → List：清掉 marker 選取，否則 compact preview 會蓋在名單上。
       * 只在 !splitLayout 時做；桌面並排沒有「返回名單」，選取／hover 契約維持原樣。
       */
      const leavingMobileMap =
        !splitLayout && browseView === "map" && next === "cards";
      if (leavingMobileMap) {
        userClosedSheetRef.current = false;
        setSelectedId(null);
        setHoveredPlaceId(null);
      }
      setBrowseView(next);
      syncUrl({ view: next });
    },
    [browseView, splitLayout, syncUrl],
  );

  const handleClearFilters = useCallback(() => {
    setTypeFilter(null);
    setIndoorOnly(false);
    setOutdoorOnly(false);
    setFreeOnly(false);
    setRainyDayOnly(false);
    setParkingOnly(false);
    setStrollerFriendlyOnly(false);
    setHighEnergyOnly(false);
    syncUrl({
      type: null,
      indoorOnly: false,
      outdoorOnly: false,
      freeOnly: false,
      rainyDayOnly: false,
      parkingOnly: false,
      strollerFriendlyOnly: false,
      highEnergyOnly: false,
    });
  }, [syncUrl]);

  const handleSelect = useCallback(
    (id: string, trigger: HTMLElement, source: SelectSource) => {
      lastTriggerRef.current = trigger;
      setSelectedId(id);
      setSheetVariant(source === "map" ? "compact" : "full");
    },
    [],
  );

  const handleSelectFromCard = useCallback(
    (id: string, trigger: HTMLElement) => {
      handleSelect(id, trigger, "card");
    },
    [handleSelect],
  );

  const handleSelectFromMap = useCallback(
    (id: string, trigger: HTMLElement) => {
      handleSelect(id, trigger, "map");
    },
    [handleSelect],
  );

  const handleShowOnMap = useCallback(
    (id: string, trigger: HTMLElement) => {
      lastTriggerRef.current = trigger;
      const place = allPlaces.find((item) => item.id === id);
      const nextCity = city === null && place ? place.city : city;
      if (nextCity !== city) {
        setCity(nextCity);
      }
      setSelectedId(id);
      setSheetVariant("compact");
      // 「在地圖看」一律切到地圖分頁；桌面並排會同時留著名單，視覺結果不變。
      setBrowseView("map");
      syncUrl({ city: nextCity, view: "map" });
    },
    [allPlaces, city, syncUrl],
  );

  const handleCloseSheet = useCallback(() => {
    userClosedSheetRef.current = true;
    setSelectedId(null);
  }, []);

  const handleExpandSheet = useCallback(() => {
    setSheetVariant("full");
  }, []);

  const handleToggleFilters = useCallback(() => {
    setFiltersOpen((open) => !open);
  }, []);

  const handleLoadMore = useCallback(() => {
    setVisibleCount((n) => n + VISIBLE_STEP);
  }, []);

  /*
   * 篩選條件變更＝新查詢，批次歸零。
   * 定位授權造成的重排**不**歸零（保留使用者已展開的筆數），
   * 但需捲回列表頂端並播報，否則盯著中段卡片的人會看到內容整批突變。
   */
  useEffect(() => {
    setVisibleCount(VISIBLE_STEP);
  }, [
    city,
    typeFilter,
    indoorOnly,
    outdoorOnly,
    freeOnly,
    rainyDayOnly,
    parkingOnly,
    strollerFriendlyOnly,
    highEnergyOnly,
  ]);

  /*
   * 定位授權成功會讓整批卡片重排（前 N 筆整批換人）。
   * 保留 visibleCount，但必須捲回列表頂端，否則盯著中段的人會看到內容突變。
   */
  useEffect(() => {
    if (!userLatLng) return;
    cardListTopRef.current?.scrollIntoView({ block: "start" });
  }, [userLatLng]);

  useEffect(() => {
    if (selectedId && !filtered.some((place) => place.id === selectedId)) {
      setSelectedId(null);
    }
    if (
      hoveredPlaceId &&
      !filtered.some((place) => place.id === hoveredPlaceId)
    ) {
      setHoveredPlaceId(null);
    }
  }, [filtered, hoveredPlaceId, selectedId]);

  useEffect(() => {
    if (selected) return;
    if (!userClosedSheetRef.current) return;
    lastTriggerRef.current?.focus();
    userClosedSheetRef.current = false;
  }, [selected]);

  /*
   * 網址由 history.replaceState 就地更新；syncUrl 會原樣寫回 history.state
   * （含 Next App Router 的 __NA），所以不會觸發 useSearchParams restore。
   * 這個 effect 只在「真的換頁」時才會跑（例如從導覽列再點一次親子景點）。
   * 五個值同源於一次 parsePlayMapQuery 快照，一起同步才不會出現半套狀態。
   */
  useEffect(() => {
    setCity(initialCity);
    setTypeFilter(initialType);
    setIndoorOnly(initialIndoorOnly);
    setOutdoorOnly(initialOutdoorOnly);
    setFreeOnly(initialFreeOnly);
    setRainyDayOnly(initialRainyDayOnly);
    setParkingOnly(initialParkingOnly);
    setStrollerFriendlyOnly(initialStrollerFriendlyOnly);
    setHighEnergyOnly(initialHighEnergyOnly);
    setBrowseView(
      initialView === "map" && initialCity === null ? "cards" : initialView,
    );
  }, [
    initialCity,
    initialType,
    initialIndoorOnly,
    initialOutdoorOnly,
    initialFreeOnly,
    initialRainyDayOnly,
    initialParkingOnly,
    initialStrollerFriendlyOnly,
    initialHighEnergyOnly,
    initialView,
  ]);

  const shownCount = Math.min(visibleCount, filtered.length);
  const canLoadMore = shownCount < filtered.length;
  const visibleCountLabel = `已看 ${shownCount}／${filtered.length}`;
  const loadMoreLabel = `再看 ${Math.min(VISIBLE_STEP, filtered.length - shownCount)} 個`;

  const visibleTypeOptions = PLAYGROUND_TYPES.filter((item) => {
    const count = typeCounts.get(item) ?? 0;
    return count > 0 || typeFilter === item;
  });

  /**
   * 「更多條件」徽章只數面板裡的條件。情境卡（雨天／放電／看展覽／免費）本身就看得到
   * 選中狀態，位置（縣市／附近）有自己的控制，都不算，避免同一件事被數兩次。
   * 類型＝博物館是「看展覽」情境的欄位，不算進更多條件。
   */
  const panelFilterCount = [
    typeFilter !== null && typeFilter !== EXHIBIT_TYPE,
    indoorOnly,
    outdoorOnly,
    parkingOnly,
    strollerFriendlyOnly,
  ].filter(Boolean).length;

  /**
   * v2 起地圖是**次要分頁**：view=cards（預設，含桌面）任何寬度都不掛 Leaflet，
   * 首屏零 tile 請求。桌面並排只在 view=map 時成立，hover 關聯也跟著它走。
   */
  const splitActive = splitLayout && browseView === "map";
  const showMap = browseView === "map";
  const showCards = browseView === "cards" || splitActive;
  const selectedDistanceLabel = selected
    ? formatPlaceDistanceLabel(selected, userLatLng)
    : null;

  return {
    coverageLabel: [ageHeadline, coverageHeadline(coverage)]
      .filter(Boolean)
      .join(" · "),
    editorialPick,
    reduceMotion,
    splitLayout,
    splitActive,
    viewportSearchActive: viewportBounds !== null,
    showCards,
    showMap,
    selectedDistanceLabel,
    city,
    typeFilter,
    indoorOnly,
    outdoorOnly,
    freeOnly,
    rainyDayOnly,
    parkingOnly,
    strollerFriendlyOnly,
    highEnergyOnly,
    panelFilterCount,
    selectedId,
    hoveredPlaceId,
    browseView,
    sheetVariant,
    filtersOpen,
    userLatLng,
    geoStatus,
    sheetRef,
    cardListTopRef,
    filtered,
    unmatchedPlaces,
    typeCounts,
    points,
    selected,
    cityCounts,
    cityCenter,
    hasExtraFilters,
    ...browse,
    visibleCount,
    canLoadMore,
    visibleCountLabel,
    loadMoreLabel,
    handleLoadMore,
    visibleTypeOptions,
    handleSelectCity,
    ...scenarios,
    handleSelectType,
    handleSelectEnvironment,
    handleToggleParking,
    handleToggleStrollerFriendly,
    handleHoverPlace,
    handleBlurPlace,
    handleNearMe,
    handleSelectView,
    handleClearFilters,
    handleSelectFromCard,
    handleSelectFromMap,
    handleShowOnMap,
    handleCloseSheet,
    handleExpandSheet,
    handleToggleFilters,
  };
}
