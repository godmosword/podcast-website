import { zh } from "@/lib/i18n/zh";
import { GeoSrOnlyLede } from "@/lib/geo/geo-sr-only-lede";

type StoriesIndexHeaderProps = {
  lede: string;
  titleClassName: string;
  title?: string;
  /** 標題下看得到的一句話，只有英文版有。 */
  note?: string;
  noteClassName?: string;
};

/** 故事列表頁可見標題 + 螢幕閱讀器／GEO 用 catalog 導言。 */
export function StoriesIndexHeader({
  lede,
  titleClassName,
  title = zh.stories.title,
  note,
  noteClassName,
}: StoriesIndexHeaderProps) {
  return (
    <>
      <h1 className={titleClassName}>{title}</h1>
      {note ? <p className={noteClassName}>{note}</p> : null}
      <GeoSrOnlyLede>{lede}</GeoSrOnlyLede>
    </>
  );
}
