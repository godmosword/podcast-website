"use client";

import { createContext, useContext, type ReactNode } from "react";
import { zhI18n, type I18n } from "./i18n";

const LocaleContext = createContext<I18n>(zhI18n);

/** `/en` 的 layout 用它把英文字典傳給底下的 Client 元件。中文頁不必掛，預設就是中文。 */
export function LocaleProvider({ i18n, children }: { i18n: I18n; children: ReactNode }) {
  return <LocaleContext.Provider value={i18n}>{children}</LocaleContext.Provider>;
}

export function useI18n(): I18n {
  return useContext(LocaleContext);
}
