import { Fragment } from "react";
import type { I18n } from "@/lib/i18n/i18n";

const CJK_RUN = /([\u3400-\u9fff]+)/;

/**
 * 英文頁裡夾的中文（品牌名、中文角色名）標上 `lang="zh-Hant"`，讀屏才會用中文語音念；
 * 同時不讓它在字中間斷行。中文頁原樣輸出。
 * `aria-label`、alt 等屬性沒辦法標語言，那裡只能寫英文。
 */
export default function LangText({ text, i18n }: { text: string; i18n: I18n }) {
  if (i18n.locale === "zh" || !CJK_RUN.test(text)) return text;
  return text.split(CJK_RUN).map((part, index) =>
    index % 2 === 1 ? (
      <span key={index} lang="zh-Hant" style={{ whiteSpace: "nowrap" }}>
        {part}
      </span>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}
