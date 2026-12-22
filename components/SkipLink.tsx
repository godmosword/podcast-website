"use client";

import { usePathname } from "next/navigation";
import { chromeI18n } from "@/lib/i18n/chrome";
import { localeFromPath } from "@/lib/i18n/locale";

/** 「跳到主內容」。在根 layout，語系由網址判斷。 */
export default function SkipLink() {
  const { locale, dict } = chromeI18n(localeFromPath(usePathname()));
  return (
    <a href="#main-content" className="skip-link" lang={locale === "en" ? "en" : undefined}>
      {dict.nav.skipToContent}
    </a>
  );
}
