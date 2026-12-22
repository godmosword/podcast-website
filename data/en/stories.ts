import "server-only";
import type { EnglishStoryEntry } from "./types";

/**
 * 已審定的英文集數。這裡沒有的集數，英文版就不存在（列表不列、單集頁 404）。
 *
 * `server-only`：Client 元件 import 這份會讓中文頁也下載整份英文稿，所以直接擋 build。
 * Client 元件要用的欄位由頁面當參數傳進去。
 */
export const ENGLISH_STORIES: readonly EnglishStoryEntry[] = [];
