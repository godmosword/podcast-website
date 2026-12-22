"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { htmlLang, localeFromPath } from "@/lib/i18n/locale";

/**
 * 站內換頁進出 `/en` 時更新 `<html lang>`。首次載入由 `LOCALE_INIT_SCRIPT` 在繪製前處理；
 * 沒有 JS 時，英文頁仍有自己的 `lang="en"` 容器。
 */
export default function HtmlLangSync() {
  const lang = htmlLang(localeFromPath(usePathname()));
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return null;
}
