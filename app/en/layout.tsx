import type { Metadata } from "next";
import type { ReactNode } from "react";
import { EN_HOME, EN_SITE_NAME } from "@/data/en/site";
import { enI18n } from "@/lib/i18n/en-i18n";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";
import { pageSocialMetadata } from "@/lib/page-social-metadata";

export const metadata: Metadata = {
  title: { default: EN_SITE_NAME, template: `%s · ${EN_SITE_NAME}` },
  description: EN_HOME.description,
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: EN_SITE_NAME },
  ...pageSocialMetadata({
    title: EN_SITE_NAME,
    description: EN_HOME.description,
    url: "/en",
    type: "website",
    locale: "en",
  }),
};

/**
 * 英文版的共用外框。`<html lang>` 由根 layout 的 script 切換；這裡的 `lang="en"`
 * 由伺服器輸出，沒有 JS 也正確。導覽列在根 layout，自己看網址判斷語系。
 */
export default function EnglishLayout({ children }: { children: ReactNode }) {
  return (
    <div lang="en">
      <LocaleProvider i18n={enI18n}>{children}</LocaleProvider>
    </div>
  );
}
