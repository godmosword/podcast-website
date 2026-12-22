import { enChrome } from "./en-chrome";
import { zhI18n, type I18n } from "./i18n";
import type { Locale } from "./locale";
import { zh } from "./zh";

const enChromeI18n: I18n = { locale: "en", dict: { ...zh, ...enChrome } };

/**
 * 根 layout 裡的元件（導覽列、跳到主內容）用的語系。它們在 `/en` 的 layout 之外，拿不到完整的英文字典；
 * 英文只有 `nav` 與 `theme` 兩塊，其他欄位仍是中文，不要在導覽列以外使用。
 */
export function chromeI18n(locale: Locale): I18n {
  return locale === "en" ? enChromeI18n : zhI18n;
}
