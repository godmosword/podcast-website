import type { Breadcrumb } from "@sentry/core";

/**
 * Sentry 送出前的文字清理（O1：設 DSN 前收緊）。
 * `dataCollection` 只管 SDK 自己收的欄位；錯誤訊息、tags、contexts、breadcrumbs 裡的字串
 * 是程式或瀏覽器組出來的，可能夾帶網址參數或 Email，要在這裡再清一次。
 */

// 量詞都有上限：沒有上限時，一長串沒有 @ 或 ? 的文字會讓每個起點都掃到底（平方時間）。
const EMAIL = /[A-Z0-9._%+-]{1,64}@[A-Z0-9.-]{1,253}\.[A-Z]{2,24}/gi;
/** 網址或站內路徑後面的 `?…`、`#…`：參數裡可能有搜尋字、token 或孩子的名字。 */
const URL_TAIL = /((?:https?:\/\/|\/)[^\s?#"'<>]{0,2048})[?#][^\s"'<>]*/gi;

export const REDACTED_EMAIL = "[email]";
/** 超過這個長度先截掉再清（Sentry 本來也會截）；截在空白處，不留半個 Email 或網址。 */
export const MAX_REDACT_LENGTH = 8_192;
export const TRUNCATED_MARK = "…[truncated]";

function capLength(text: string): string {
  if (text.length <= MAX_REDACT_LENGTH) return text;
  return `${text.slice(0, MAX_REDACT_LENGTH).replace(/\S*$/, "")}${TRUNCATED_MARK}`;
}

/** 拿掉網址參數與片段、把 Email 換成 `[email]`；太長的先截掉。 */
export function redactText(text: string): string {
  return capLength(text).replace(URL_TAIL, "$1").replace(EMAIL, REDACTED_EMAIL);
}

/** 只截掉 `?`、`#` 之後（確定是網址的欄位用）。 */
export function stripQuery(value: string): string {
  return value.replace(/[?#].*$/s, "");
}

/** 字串一律清理，陣列與物件往下走；其他型別原樣。 */
export function redactDeep(value: unknown): unknown {
  if (typeof value === "string") return redactText(value);
  if (Array.isArray(value)) return value.map(redactDeep);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, redactDeep(inner)]));
  }
  return value;
}

/**
 * 留得下來的 contexts：裝置、執行環境、追蹤編號這類診斷資訊。其他（例如 `response`、`state`
 * 或之後誰用 `setContext` 塞進來的）一律不送。留下來的字串也再清一次。
 */
export const ALLOWED_SENTRY_CONTEXTS = new Set([
  "app",
  "browser",
  "cloud_resource",
  "culture",
  "device",
  "nextjs",
  "os",
  "react",
  "runtime",
  "trace",
]);

export function redactContexts<T extends Record<string, unknown>>(contexts: T | undefined): T | undefined {
  if (!contexts) return contexts;
  return Object.fromEntries(
    Object.entries(contexts)
      .filter(([key]) => ALLOWED_SENTRY_CONTEXTS.has(key))
      .map(([key, value]) => [key, redactDeep(value)]),
  ) as T;
}

/** 這幾個 breadcrumb 欄位一定是網址，整段截掉參數。 */
const URL_DATA_KEYS = new Set(["url", "from", "to"]);
/**
 * breadcrumb `data` 只留這些鍵（fetch／xhr／http 的方法、狀態、大小，換頁的 from／to）。
 * 其他鍵（之後誰 `addBreadcrumb` 塞了暱稱或表單內容）一律不送。
 */
export const ALLOWED_BREADCRUMB_DATA_KEYS = new Set([
  "from",
  "http.method",
  "method",
  "request_body_size",
  "response_body_size",
  "status_code",
  "to",
  "url",
]);

/**
 * 瀏覽器與伺服器的 breadcrumbs：console 整類不送（印出來的東西什麼都可能有），
 * 其他保留種類與動作，但網址去參數、文字去 Email。
 */
function sanitizeBreadcrumbData(data: NonNullable<Breadcrumb["data"]>): NonNullable<Breadcrumb["data"]> {
  return Object.fromEntries(
    Object.entries(data)
      .filter(([key]) => ALLOWED_BREADCRUMB_DATA_KEYS.has(key))
      .map(([key, value]) => [
        key,
        URL_DATA_KEYS.has(key) && typeof value === "string" ? redactText(stripQuery(value)) : redactDeep(value),
      ]),
  );
}

export function sanitizeSentryBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb | null {
  if (breadcrumb.category === "console") return null;
  const data = breadcrumb.data ? sanitizeBreadcrumbData(breadcrumb.data) : undefined;
  return {
    ...breadcrumb,
    ...(breadcrumb.message === undefined ? {} : { message: redactText(breadcrumb.message) }),
    ...(data === undefined ? {} : { data }),
  };
}
