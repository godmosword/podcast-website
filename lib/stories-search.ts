import { localeFromPath, localePath, stripLocalePrefix } from "@/lib/i18n/locale";

export type StoriesSearchState = {
  vehicle: string | null;
  tag: string | null;
  query: string;
};

/** 從 URL search params 讀出合法篩選；非法值忽略，避免污染狀態。 */
export function parseStoriesSearchParams(
  params: Pick<URLSearchParams, "get">,
  vehicles: readonly string[],
  tags: readonly string[],
): StoriesSearchState {
  const vehicleRaw = params.get("vehicle");
  const tagRaw = params.get("tag");
  const queryRaw = params.get("q") ?? "";
  return {
    vehicle: vehicleRaw && vehicles.includes(vehicleRaw) ? vehicleRaw : null,
    tag: tagRaw && tags.includes(tagRaw) ? tagRaw : null,
    query: queryRaw.trim(),
  };
}

/**
 * 改篩選時要留在哪一頁。列表頁留在自己的路徑；首頁若再掛這塊，仍回到首頁。
 * 英文列表頁留在 `/en/stories`，不會跳回中文站。
 */
export function storiesFilterBase(pathname: string | null): string {
  const base = stripLocalePrefix(pathname ?? "/");
  return localePath(
    localeFromPath(pathname),
    base === "/stories" || base === "/picture-books" ? base : "/",
  );
}

/** 組出可分享的 `/stories` query（空則回空字串）。 */
export function storiesSearchQuery(
  vehicle: string | null,
  tag: string | null,
  query: string,
): string {
  const params = new URLSearchParams();
  if (vehicle) params.set("vehicle", vehicle);
  if (tag) params.set("tag", tag);
  const trimmed = query.trim();
  if (trimmed) params.set("q", trimmed);
  return params.toString();
}
