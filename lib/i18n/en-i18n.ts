import { en } from "./en";
import type { I18n } from "./i18n";

/** `/en` 頁面傳給共用元件的語系；引用限制同 `./en`。 */
export const enI18n: I18n = { locale: "en", dict: en };
