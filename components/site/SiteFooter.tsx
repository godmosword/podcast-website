import Link from "next/link";
import ConnectHub from "@/components/site/ConnectHub";
import { contactHref, isContactExternal } from "@/lib/contact";
import { zhI18n, type I18n } from "@/lib/i18n/i18n";
import { fill, localePath } from "@/lib/i18n/locale";
import { isOfficialEdition } from "@/lib/site-edition";
import Doodle from "@/components/decor/Doodle";
import decor from "@/components/decor/decor.module.css";
import Icon from "@/components/ui/Icon";
import LangText from "@/components/site/LangText";
import styles from "./SiteFooter.module.css";

// 贊助 / 支持連結（選填）。
const SUPPORT_URL = "";

type SiteFooterProps = {
  compact?: boolean;
  /** 首頁：較緊的頁尾間距（遊樂園改走導覽，不再放頁尾入口） */
  layout?: "default" | "home";
  /** 非首頁：頁尾是否顯示收聽平台 */
  showPlatformSubscribe?: boolean;
  /** utm_campaign：單集 slug；傳給 ConnectHub */
  campaign?: string;
  /**
   * 頁尾給家長的一句話。預設不顯示；
   * 工具頁（如親子遊樂地圖）可傳入覆寫。
   */
  parentNote?: string | null;
  /** 語系；英文頁由頁面傳入，中文頁不必傳。 */
  i18n?: I18n;
};

export default function SiteFooter({
  compact = false,
  layout = "default",
  showPlatformSubscribe = true,
  campaign,
  parentNote = null,
  i18n = zhI18n,
}: SiteFooterProps) {
  const { locale, dict } = i18n;
  const t = dict.footer;
  const isHome = layout === "home";
  const showPlatforms = isHome || showPlatformSubscribe;
  const contactLink = contactHref();
  const contactExternal = isContactExternal(contactLink);

  return (
    <footer
      className={`${styles.footer} ${compact ? styles.compact : ""} ${
        isHome ? styles.home : ""
      }`}
    >
      {/* 克制點綴：Footer 最多 2 個極淡塗鴉 */}
      <Doodle
        kind="dots"
        size={26}
        color="var(--c-sky)"
        className={`${decor.doodle}`}
        style={{ right: "10px", top: "12px", opacity: 0.45 }}
      />
      {/* 英文頁尾最後多一行字，左下角的塗鴉會疊到字上。 */}
      {i18n.locale === "en" ? null : (
        <Doodle
          kind="loop"
          size={28}
          color="var(--c-yellow)"
          className={`${decor.doodle} ${styles.loopDoodle}`}
          style={{ left: "10px", bottom: "8px", opacity: 0.4 }}
        />
      )}
      {parentNote ? (
        <p className={styles.parentNote}>{parentNote}</p>
      ) : null}

      <div className={styles.footerConnect}>
        <ConnectHub
          id={showPlatforms ? "connect" : undefined}
          showPlatforms={showPlatforms}
          campaign={campaign}
        />
      </div>

      <div className={styles.bottomBar}>
        <nav className={styles.metaStrip} aria-label={t.links}>
          <Link href={localePath(locale, "/about")} className={styles.metaLink}>
            {t.about}
          </Link>
          <span className={styles.metaSep} aria-hidden>
            ·
          </span>
          <a
            href={contactLink}
            className={styles.metaLink}
            {...(contactExternal
              ? {
                  target: "_blank",
                  rel: "noopener noreferrer",
                  "aria-label": fill(dict.common.newWindow, { label: t.contact }),
                }
              : {})}
          >
            {t.contact}
          </a>
          {/* 節目數據是中文的內部頁，英文版不連。 */}
          {isOfficialEdition() || locale === "en" ? null : (
            <>
              <span className={styles.metaSep} aria-hidden>
                ·
              </span>
              <Link href="/studio" className={styles.metaLink}>
                節目數據
              </Link>
            </>
          )}
          {/* 美術審 L1：法律連結獨立一段，≤480 自成一行（不再讓「·」孤懸在行尾）；
              >480 的分隔點由 CSS ::before 掛在它自己身上，不會被換行拆開。 */}
          {/* 條款只有中文版，兩種語系都連同一頁；英文字樣已標明 (in Chinese)。 */}
          <Link href="/privacy" className={`${styles.metaLink} ${styles.metaLegal}`}>
            {t.legal}
          </Link>
        </nav>
        <p className={styles.copyright}>{t.copyright}</p>
        <p className={styles.redistribution}>
          <LangText text={t.brandNotice} i18n={i18n} />
        </p>
        {t.languageNote ? <p className={styles.redistribution}>{t.languageNote}</p> : null}
      </div>

      {SUPPORT_URL.trim() !== "" && (
        <a
          href={SUPPORT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.support}
        >
          <Icon name="heart" size={18} className={styles.supportIcon} />
          {t.support}
        </a>
      )}
    </footer>
  );
}
