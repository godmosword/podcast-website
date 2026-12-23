import type { Locale } from "./locale";
import { zh, type Dict } from "./zh";

/**
 * 元件拿語系的方式：
 * - `"use client"` 元件用 `useI18n()`（lib/i18n/LocaleProvider.tsx），不收 prop。
 * - 其他元件收 `i18n` 參數，預設 `zhI18n`。它們可能同時被 Server 與 Client 引用，不能用 context。
 */
export type I18n = { locale: Locale; dict: Dict };

export const zhI18n: I18n = { locale: "zh", dict: zh };

/** 中文 key（車種、主題）→ 顯示文字；沒有對照就顯示 key。 */
export function displayLabel(map: Readonly<Record<string, string>>, key: string): string {
  return map[key] ?? key;
}
