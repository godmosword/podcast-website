import { modernRasterPaths } from "@/lib/modern-image-src";
import { zhI18n, type I18n } from "@/lib/i18n/i18n";
import styles from "./SiteHeader.module.css";

/**
 * 內頁 Hero 首圖（LCP；非首頁 segment-stories*）。不加署名，直接用原圖。
 *
 * 紅線：換圖、裁切、加字或移位置都要先得到 Michael 同意（2026-12-31，見
 * docs/AGENT-DOMAIN.md「紅線」）。中文版固定用「陪孩子，成長的路上」這張；
 * 英文版沿用沒有中文字的 v2。
 */
const HERO = {
  zh: {
    paths: modernRasterPaths("/hero-home.jpg"),
    mobileAvif: "/hero-home-mobile.avif",
    width: 1135,
    height: 1386,
  },
  en: {
    paths: modernRasterPaths("/hero-home-v2.jpg"),
    mobileAvif: "/hero-home-v2-mobile.avif",
    width: 1024,
    height: 1280,
  },
} as const;

/** 首頁次級連結：以環境變數設定，未設定則不渲染。 */
const ACTION_DEFS = [
  {
    label: "合作聯繫",
    envKey: "NEXT_PUBLIC_CONTACT_FORM_URL",
    bg: "var(--c-sky)",
  },
  {
    label: "許願投稿",
    envKey: "NEXT_PUBLIC_WISH_FORM_URL",
    bg: "var(--c-yellow)",
  },
  {
    label: "留言給我",
    envKey: "NEXT_PUBLIC_FEEDBACK_FORM_URL",
    bg: "var(--c-mint)",
  },
] as const;

function visibleActions() {
  return ACTION_DEFS.flatMap((def) => {
    const href = process.env[def.envKey]?.trim();
    if (!href) return [];
    return [{ label: def.label, href, bg: def.bg }];
  });
}

type SiteHeaderProps = {
  /**
   * 大圖不在第一屏時設 true（/picture-books 把它排到列表之後）：
   * 不搶 LCP 的下載優先權，捲到附近才載入。
   */
  deferred?: boolean;
  /** 語系；英文頁由頁面傳入，中文頁不必傳。 */
  i18n?: I18n;
};

export default function SiteHeader({ deferred = false, i18n = zhI18n }: SiteHeaderProps) {
  // 三個表單按鈕連到中文表單，英文版不放。
  const actions = i18n.locale === "zh" ? visibleActions() : [];
  const hero = HERO[i18n.locale];

  return (
    <header className={styles.header}>
      <div className={styles.scene}>
        <picture>
          <source
            media="(max-width: 640px)"
            type="image/avif"
            srcSet={`${hero.mobileAvif} 768w`}
          />
          <source type="image/avif" srcSet={hero.paths.avif} />
          <source type="image/webp" srcSet={hero.paths.webp} />
          <img
            data-protected="image"
            draggable={false}
            src={hero.paths.jpg}
            alt={i18n.dict.stories.brandHeroAlt}
            className={styles.heroImage}
            width={hero.width}
            height={hero.height}
            {...(deferred
              ? { loading: "lazy" as const }
              : { fetchPriority: "high" as const })}
            decoding="async"
            sizes="(max-width: 640px) 100vw, 640px"
          />
        </picture>
      </div>

      <p className="sr-only">{i18n.dict.nav.brand}</p>

      {actions.length > 0 && (
        <nav className={styles.actions} aria-label="聯絡與互動">
          {actions.map((a) => {
            const external = /^https?:/i.test(a.href);
            return (
              <a
                key={a.label}
                href={a.href}
                className={styles.actionBtn}
                style={{ "--btn": a.bg } as React.CSSProperties}
                {...(external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
              >
                {a.label}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}
