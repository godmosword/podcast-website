"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import ThemeToggle from "@/components/ThemeToggle";
import ConnectMenu from "@/components/landing/SubscribeMenu";
import Icon from "@/components/ui/Icon";
import type { IconName } from "@/data/icons";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useModalLayer } from "@/hooks/useModalLayer";
import { useLandingFooterNavSolid } from "@/hooks/useLandingFooterNavSolid";
import { feedbackHref, isContactExternal } from "@/lib/contact";
import { chromeI18n } from "@/lib/i18n/chrome";
import { LocaleProvider, useI18n } from "@/lib/i18n/LocaleProvider";
import { counterpartPath, localeFromPath, localePath, type Locale } from "@/lib/i18n/locale";
import type { Dict } from "@/lib/i18n/zh";
import { isGameAreaRoute, isImmersiveRoute } from "@/lib/is-story-play-route";
import { dismissIntroGate, isIntroGateOpen } from "@/lib/intro-gate";
import {
  LANDING_FIRST_ANCHOR_ID,
  LANDING_SCROLL_ROOT_ATTR,
  transitionLandingToAnchor,
} from "@/lib/landing-scroll";
import {
  PARENT_SECTION_ITEMS,
  type ParentSectionId,
} from "@/lib/parent-sections";
import { startDeferredBrandFonts } from "@/lib/deferred-brand-font";
import styles from "./SiteNavBar.module.css";

type NavItemId =
  | "home"
  | "stories"
  | "characters"
  | "games"
  | "adventures"
  | "about"
  | "play-map"
  | "feedback"
  | ParentSectionId;

type NavItem = {
  id: NavItemId;
  label: string;
  href: string;
};

/** 抽屜家長組 id（小標「給爸媽」落在實際首個可見項）。 */
const MOBILE_PARENT_GROUP_IDS = new Set<NavItemId>(["play-map"]);

/**
 * 抽屜主列：探索 5 ＋家長 1（著色本在遊樂園內）。給爸媽小字不佔主列。
 * 「親子指南」（/for-parents）2026-10-18 併進關於頁，已不在選單。
 * 「親子進度」已移除。
 * 圖示用全站線條 Icon（不用 emoji：各裝置長相不同、夜間只能降飽和，和頁面配色對不上）。
 */
const MENU_ROWS: readonly {
  id: NavItemId;
  icon: IconName;
}[] = [
  { id: "stories", icon: "book" },
  { id: "characters", icon: "car" },
  { id: "games", icon: "ferris-wheel" },
  { id: "adventures", icon: "map" },
  { id: "about", icon: "heart" },
  { id: "play-map", icon: "map-pin" },
] as const;

/** 英文版抽屜。遊樂園、宇宙地圖與留言還沒有英文版；給爸媽那一組是台灣在地內容，不做英文。 */
const EN_MENU_ROWS = MENU_ROWS.filter((row) =>
  (["stories", "characters", "about"] as NavItemId[]).includes(row.id),
);

/** 桌面常駐主列的斷點，與 CSS `@media (min-width: 980px)` 必須一致。 */
const DESKTOP_QUERY = "(min-width: 980px)";

function navItems(locale: Locale, t: Dict["nav"]): NavItem[] {
  // 全站一致的次級導覽；filter／key 一律用穩定 id。
  const shared: NavItem[] = [
    { id: "home", label: t.home, href: localePath(locale, "/") },
    { id: "stories", label: t.allStories, href: localePath(locale, "/stories") },
    { id: "characters", label: t.characters, href: localePath(locale, "/characters") },
    { id: "about", label: t.about, href: localePath(locale, "/about") },
  ];
  if (locale === "en") return shared;
  return [
    ...shared,
    { id: "games", label: "遊樂園", href: "/games" },
    { id: "adventures", label: "宇宙地圖", href: "/adventures" },
    { id: "play-map", label: "親子景點", href: "/for-parents/play-map" },
    ...PARENT_SECTION_ITEMS.map((item) => ({
      id: item.id,
      label: item.label,
      href: item.href,
    })),
    { id: "feedback", label: "留言", href: feedbackHref() },
  ];
}

/** 英文首頁是 `/en`，前綴比對會命中每一個英文頁，所以只認完全相同。中文首頁 `/` 沒有這個問題，見下。 */
const EN_HOME = localePath("en", "/");

function matchesPath(pathname: string, href: string): boolean {
  if (!href.startsWith("/")) return false;
  if (pathname === href) return true;
  return href !== EN_HOME && pathname.startsWith(`${href}/`);
}

/**
 * 最長匹配獨佔 active：同一路徑被兩個導覽項前綴命中時，只標最長那個，
 * 避免出現兩個高亮與兩個 `aria-current="page"`。
 *
 * `href="/"` 不需特判：`matchesPath("/x", "/")` 比對的是 `"//"`，不會全站誤命中。
 * 著色本是遊樂園子頁，不再佔獨立導覽列，因此 `/games/coloring-book` 歸「遊樂園」。
 */
export function isInternalPathActive(
  pathname: string,
  href: string,
  siblings: readonly string[] = [],
): boolean {
  if (!matchesPath(pathname, href)) return false;
  return !siblings.some(
    (other) =>
      other.length > href.length && matchesPath(pathname, other),
  );
}

/** 頂欄「留言」：站內 `/feedback` 走 next/link＋aria-current。 */
function renderFeedbackLink(
  href: string,
  label: string,
  className: string,
  onClose: () => void,
  current: boolean,
) {
  if (href.startsWith("/")) {
    return (
      <Link
        href={href}
        className={className}
        aria-current={current ? "page" : undefined}
        onClick={onClose}
      >
        {label}
      </Link>
    );
  }
  const external = isContactExternal(href);
  return (
    <a
      href={href}
      className={className}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      onClick={onClose}
    >
      {label}
    </a>
  );
}

/**
 * 英文頂欄在 `Home` 之後的兩個連結。頻道、社群與留言不放頂欄，收聽平台與社群在頁尾。
 * 「中文」用一般 `<a>` 整頁載入：站內換頁會讓導覽列換語系重繪，被點的連結隨之消失，焦點會遺失。
 */
function EnglishNavLinks({
  pathname,
  label,
  current,
  onNavigate,
}: {
  pathname: string;
  label: string;
  current: boolean;
  onNavigate: () => void;
}) {
  return (
    <>
      <Link
        href={localePath("en", "/stories")}
        className={styles.navLink}
        aria-current={current ? "page" : undefined}
        onClick={onNavigate}
      >
        {label}
      </Link>
      <a
        href={counterpartPath(pathname)}
        className={styles.navLink}
        hrefLang="zh-Hant"
        lang="zh-Hant"
        onClick={onNavigate}
      >
        中文
      </a>
    </>
  );
}

/**
 * 抽屜最上面的語言切換：靠右小列，離兒童的主列遠一點，避免誤點。
 * 和頂欄的「中文」一樣用一般 `<a>` 整頁載入，理由同上。
 */
function LanguageRow({
  pathname,
  locale,
  englishSlugs = [],
  onNavigate,
}: {
  pathname: string;
  locale: Locale;
  englishSlugs?: readonly string[];
  onNavigate: () => void;
}) {
  const target = locale === "en" ? "zh-Hant" : "en";
  return (
    <div className={styles.languageRow}>
      <a
        href={counterpartPath(pathname, englishSlugs)}
        className={styles.languageLink}
        hrefLang={target}
        lang={target}
        onClick={onNavigate}
      >
        {target === "en" ? "English" : "中文"}
      </a>
    </div>
  );
}

/** 同時只允許一個浮層開著——兩個 focus trap 同時 active 會互搶 Tab。 */
type OpenMenu = "none" | "channels" | "socials" | "nav";


/**
 * 抽屜清單的最後一列是否還在可視範圍外（被黏在底部的日夜切換擋住或還沒捲到）。
 * 視窗較矮時面板要捲動，macOS 的捲軸平常藏著；切口剛好落在兩列之間時看不出還能捲。
 */
function useMoreBelow(
  open: boolean,
  panelRef: { current: HTMLElement | null },
  listEndRef: { current: HTMLElement | null },
  themeSlotRef: { current: HTMLElement | null },
): boolean {
  const [moreBelow, setMoreBelow] = useState(false);
  // 日夜切換的高度會隨字級縮放、safe-area 改變；變了就重建下面的 IntersectionObserver。
  const [slotHeight, setSlotHeight] = useState<number | null>(null);

  useEffect(() => {
    const slot = themeSlotRef.current;
    if (!open || !slot || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      setSlotHeight(Math.round(entry.borderBoxSize?.[0]?.blockSize ?? slot.offsetHeight));
    });
    observer.observe(slot);
    return () => observer.disconnect();
  }, [open, themeSlotRef]);

  useEffect(() => {
    const root = panelRef.current;
    const end = listEndRef.current;
    if (!open || !root || !end || typeof IntersectionObserver === "undefined") return;
    // 日夜切換黏在面板底、蓋住最下面那一段，可視範圍要扣掉它的高度。
    const covered = slotHeight ?? themeSlotRef.current?.offsetHeight ?? 0;
    const observer = new IntersectionObserver(
      ([entry]) => setMoreBelow(!entry.isIntersecting),
      { root, rootMargin: `0px 0px -${covered}px 0px` },
    );
    observer.observe(end);
    return () => {
      observer.disconnect();
      // 關閉後不留舊狀態：下次打開、觀察結果回來之前不會先閃一下提示
      setMoreBelow(false);
    };
  }, [open, slotHeight, panelRef, listEndRef, themeSlotRef]);

  return moreBelow;
}

/**
 * 全站導覽。它在根 layout，不在 `/en` 的 layout 底下，所以自己看網址判斷語系，
 * 並替裡面的日夜切換補上語系。
 * `englishSlugs` 是有英文版的集數；英文版沒有輸出時不傳，中文抽屜就沒有 `English`。
 */
export default function SiteNavBar({ englishSlugs }: { englishSlugs?: readonly string[] }) {
  return (
    <LocaleProvider i18n={chromeI18n(localeFromPath(usePathname()))}>
      <SiteNavBarContent englishSlugs={englishSlugs} />
    </LocaleProvider>
  );
}

function SiteNavBarContent({ englishSlugs }: { englishSlugs?: readonly string[] }) {
  const { locale, dict } = useI18n();
  const t = dict.nav;
  const pathname = usePathname();
  const homeHref = localePath(locale, "/");
  const playMode = isImmersiveRoute(pathname);
  /** 遊戲區不放「頻道」：那一列連到 YouTube 等站外，孩子從遊樂園不該走出去。 */
  const hideChannels = isGameAreaRoute(pathname);
  const menuId = useId();
  const parentLabelId = useId();
  const [openMenu, setOpenMenu] = useState<OpenMenu>("none");
  const panelRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const listEndRef = useRef<HTMLSpanElement>(null);
  const themeSlotRef = useRef<HTMLDivElement>(null);
  const open = openMenu === "nav";
  const moreBelow = useMoreBelow(open, panelRef, listEndRef, themeSlotRef);

  const items = navItems(locale, t);
  const byId = new Map(items.map((item) => [item.id, item]));
  // 供 active 判定做最長匹配（巢狀路徑只標最長的那一項）
  const internalHrefs = items
    .filter((item) => item.href.startsWith("/"))
    .map((item) => item.href);
  const feedbackItem = byId.get("feedback");

  // 開著時觸發器就是關閉鈕，Tab 環繞要繞得到它；焦點返還交給 useModalLayer（一律回觸發器）。
  useFocusTrap(open, panelRef, { initialFocus: "first", returnFocus: false, include: [menuBtnRef] });

  const onLandingHome = pathname === homeHref;
  const navSolid = useLandingFooterNavSolid(onLandingHome);

  const closeAll = useCallback(() => {
    setOpenMenu("none");
    // 開場期間點頂欄連結＝離開開場；否則閘門屬性會留在下一頁。
    if (isIntroGateOpen()) dismissIntroGate();
  }, []);

  /*
   * 選單抽屜是完整模態（兩個斷點都是）：背景 inert、讀屏讀不到，html 與首頁自己的捲動區都鎖住，
   * Esc／點遮罩／換頁／跨 980 斷點都會關，關了焦點回觸發器。抽屜留在膠囊裡（錨定要用），
   * 所以不 portal，由 useModalLayer 從抽屜往上把每一層的兄弟設 inert。
   */
  useModalLayer({
    open,
    onClose: closeAll,
    keepRefs: [panelRef, menuBtnRef, scrimRef],
    returnFocusRef: menuBtnRef,
    extraScrollLockSelector: `[${LANDING_SCROLL_ROOT_ATTR}]`,
  });

  // 換頁就關（抽屜裡的連結、瀏覽器上一頁都算）；首次掛載不算換頁。
  const lastPathname = useRef(pathname);
  useEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    setOpenMenu("none");
  }, [pathname]);

  /** 品牌／首頁：關浮層，並把 Landing 內部 snap 捲回第一屏。
   *  已在首頁時必須 preventDefault——`href="/"`（英文 `/en`）會被 Next 當成導航並還原
   *  捲動位置，內部容器就停在後面幾段。 */
  const goLandingHome = useCallback((e: MouseEvent<HTMLAnchorElement>) => {
    closeAll();
    if (!document.querySelector(`[${LANDING_SCROLL_ROOT_ATTR}]`)) return;
    e.preventDefault();
    void transitionLandingToAnchor(LANDING_FIRST_ANCHOR_ID);
  }, [closeAll]);

  /** 點浮層外部關閉：`pointerdown` 早於 `click`，若讓 focus trap 把焦點歸還觸發器，
   * 會從使用者正要點的元素手上搶走。先把焦點移出面板再關，trap 的歸還就不會生效
   * （`previouslyFocused.focus()` 仍會執行，但此時使用者的點擊會在其後接手）。 */
  const closeFromOutside = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    setOpenMenu("none");
  }, []);

  // Esc 關閉
  useEffect(() => {
    if (openMenu === "none") return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeAll();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openMenu, closeAll]);

  // 點浮層外部關閉（與 ConnectMenu 行為一致；原本只有訂閱有）
  useEffect(() => {
    if (openMenu === "none") return;
    function onPointerDown(e: PointerEvent) {
      if (!barRef.current?.contains(e.target as Node)) closeFromOutside();
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [openMenu, closeFromOutside]);

  // 跨越桌面斷點時關閉抽屜。舊碼在 979→980 會留下 open=true 卻不可見的面板，
  // focus trap 抓到空陣列、焦點掉到 body，且 data-menu-open 卡住。
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mql = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => closeAll();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [closeAll]);

  // 品牌字型等瀏覽器閒下來、第一屏的圖到了才抓，抓齊後一次換好。
  useEffect(() => {
    return startDeferredBrandFonts(document.querySelector<HTMLElement>("main[data-deferred-brand-font]"));
  }, [pathname]);

  if (playMode || pathname === "/intro") return null;

  const exploreRows =
    locale === "en" ? EN_MENU_ROWS : MENU_ROWS.filter((r) => !MOBILE_PARENT_GROUP_IDS.has(r.id));
  const parentRows = MENU_ROWS.filter((r) => MOBILE_PARENT_GROUP_IDS.has(r.id));

  const renderRow = (row: (typeof MENU_ROWS)[number]) => {
    const item = byId.get(row.id);
    if (!item) return null;
    const active = isInternalPathActive(pathname, item.href, internalHrefs);
    const inner = (
      <>
        <Icon name={row.icon} size={24} className={styles.menuIcon} />
        <span>{item.label}</span>
      </>
    );

    // 非站內路徑（留言可能是 mailto 或外部表單）不走 next/link 預抓
    if (!item.href.startsWith("/")) {
      const external = isContactExternal(item.href);
      return (
        <li key={item.id}>
          <a
            href={item.href}
            className={styles.menuLink}
            {...(external
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
            onClick={closeAll}
          >
            {inner}
          </a>
        </li>
      );
    }

    return (
      <li key={item.id}>
        <Link
          href={item.href}
          className={styles.menuLink}
          aria-current={active ? "page" : undefined}
          onClick={closeAll}
        >
          {inner}
        </Link>
      </li>
    );
  };

  /** 給爸媽小字（育兒文章、電子報等）：與主列同一套圖示格，最長匹配避免跟其他家長項搶 active。 */
  const renderNote = (note: (typeof PARENT_SECTION_ITEMS)[number]) => {
    const item = byId.get(note.id);
    if (!item) return null;
    const active = isInternalPathActive(pathname, item.href, internalHrefs);
    return (
      <li key={item.id}>
        <Link
          href={item.href}
          className={styles.menuLink}
          aria-current={active ? "page" : undefined}
          onClick={closeAll}
        >
          <Icon name={note.icon} size={24} className={styles.menuIcon} />
          <span>{item.label}</span>
        </Link>
      </li>
    );
  };

  return (
    <header
      ref={barRef}
      className={styles.bar}
      data-testid="site-nav-bar"
      // 根 layout 的 <html lang> 是中文；英文導覽列自己標語言。
      lang={locale === "en" ? "en" : undefined}
      {...(open ? { "data-menu-open": "true" as const } : {})}
      {...(navSolid ? { "data-nav-solid": "true" as const } : {})}
    >
      <div className={styles.inner}>
        {/* 不加 aria-label：可見字標即可及名稱，加了會覆寫並破壞既有 e2e 契約 */}
        <Link href={homeHref} className={styles.brand} onClick={goLandingHome}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/mascot.png" alt="" width={36} height={28} aria-hidden />
          <span className={styles.brandText}>{t.brand}</span>
        </Link>

        <div className={styles.actions} role="group" aria-label={t.mainLinks}>
          {/* 兩斷點同構：首頁文字入口（窄屏品牌字 sr-only 後仍有一個可見「回家」詞） */}
          <Link
            href={homeHref}
            className={`${styles.navLink} ${styles.homeAction}`}
            aria-current={
              isInternalPathActive(pathname, homeHref, internalHrefs)
                ? "page"
                : undefined
            }
            onClick={goLandingHome}
          >
            {t.home}
          </Link>
          {locale === "en" ? (
            <EnglishNavLinks
              pathname={pathname}
              label={t.stories}
              current={isInternalPathActive(pathname, localePath("en", "/stories"), internalHrefs)}
              onNavigate={closeAll}
            />
          ) : (
            <>
              {hideChannels ? null : (
                <ConnectMenu
                  kind="channels"
                  open={openMenu === "channels"}
                  onOpenChange={(next) => setOpenMenu(next ? "channels" : "none")}
                />
              )}
              <ConnectMenu
                kind="socials"
                open={openMenu === "socials"}
                onOpenChange={(next) => setOpenMenu(next ? "socials" : "none")}
              />
            </>
          )}
          {feedbackItem
            ? renderFeedbackLink(
                feedbackItem.href,
                feedbackItem.label,
                styles.navLink,
                closeAll,
                isInternalPathActive(pathname, feedbackItem.href, internalHrefs),
              )
            : null}
        </div>

        {/* 最右、不進「常用」組；可見文字已刪，可及名稱只靠 aria-label */}
        <button
          type="button"
          ref={menuBtnRef}
          className={styles.menuBtn}
          aria-expanded={open}
          aria-controls={menuId}
          // 名稱固定，開關狀態只靠 aria-expanded；開關各換一個名稱會跟 expanded 重複播報
          aria-label={t.menu}
          onClick={() => setOpenMenu(open ? "none" : "nav")}
        >
          <Icon name={open ? "menu-close" : "menu"} size={20} />
        </button>

        {/* 抽屜連結**常駐 DOM**、以 CSS `display: none` 隱藏：`{open && …}` 會讓
            關閉態的 server HTML 完全沒有站內連結。常駐後 HTML 一定含這些連結
            （搜尋引擎是否採計 hidden link 由它決定，這裡只保證連結存在）。
            關閉時另加 `inert`：`display: none` 已排除聚焦與 AT，`inert` 是
            防止日後有人把隱藏手法改成 opacity／visibility 時破口重開的保險。
            **必須是 `.inner` 的子節點**——`.inner` 有 `container-type: inline-size`
            （即 containing block），放在外面會改錨定到 `.bar`，桌面就變全寬下拉。 */}
        <nav
          id={menuId}
          ref={panelRef}
          className={styles.panel}
          aria-label={t.siteMenu}
          data-open={open ? "true" : "false"}
          {...(open && moreBelow ? { "data-more-below": "true" } : {})}
          {...(open ? {} : { inert: true })}
        >
          {locale === "en" || englishSlugs ? (
            <LanguageRow
              pathname={pathname}
              locale={locale}
              englishSlugs={englishSlugs}
              onNavigate={closeAll}
            />
          ) : null}
          {/* 兩個 list：`list-style: none` 在 Safari/VoiceOver 會移除清單語意，
            故顯式 `role="list"`；家長組另以 `aria-labelledby` 綁小標，
            讓 AT 拿到與視覺分組對等的語意（磁貼牆同一作法）。 */}
        <ul className={styles.menuList} role="list">
          {exploreRows.map((row) => renderRow(row))}
        </ul>

        {locale === "en" ? null : (
          <div className={styles.menuGroupStart}>
            <p id={parentLabelId} className={styles.menuGroupLabel}>
              給爸媽
            </p>
            <ul
              className={styles.menuList}
              role="list"
              aria-labelledby={parentLabelId}
            >
              {PARENT_SECTION_ITEMS.map((note) => renderNote(note))}
              {parentRows.map((row) => renderRow(row))}
            </ul>
          </div>
        )}

        {/* 清單最後一列的下緣：還沒捲進可視範圍時，日夜切換上方淡出，提示還能往下捲 */}
        <span ref={listEndRef} className={styles.listEnd} aria-hidden />

        <div ref={themeSlotRef} className={styles.themeSlot}>
            {/* 還能往下捲時才顯示（CSS 依 data-more-below 切換）；切口落在兩列之間時淡出看不出來，靠這個箭頭 */}
            <Icon name="chevron-down" size={18} className={styles.moreHint} />
            <ThemeToggle compact />
          </div>
        </nav>
      </div>
      {/* 遮罩不能放進 .inner：.inner 是 container（含 layout containment），fixed 會被關在膠囊裡。
          排在 .inner 後面（負 z-index，順序不影響畫面），header 的第一個子節點仍是膠囊。 */}
      {open ? (
        <div ref={scrimRef} className={styles.scrim} data-nav-scrim="" aria-hidden onClick={closeAll} />
      ) : null}
    </header>
  );
}
