"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import BrandMark from "@/components/site/BrandMark";
import type { IconName } from "@/data/icons";
import type { BrandMarkId } from "@/lib/brand-marks";
import { trackPlatformClick } from "@/lib/analytics";
import { appendPlatformUtm } from "@/lib/platform-utm";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { visiblePlatforms } from "@/lib/platforms";
import { visibleNavSocials } from "@/lib/social";
import Icon from "@/components/ui/Icon";
import styles from "./SubscribeMenu.module.css";

type ParentLink = { id: string; label: string; href: string; icon: IconName; current: boolean };

/** 受控開闔：由 `SiteNavBar` 統一管理，確保同時只有一個浮層開著
 * （兩個 focus trap 同時 active 會互搶 Tab）。
 *
 * `open` 與 `onOpenChange` **必須成對**——只傳 `open` 會讓觸發器呼叫 setter
 * 卻永遠改不動受控值（半受控陷阱）；型別層直接禁止該組合。 */
type ConnectMenuProps = (
  | { kind: "listen"; links?: undefined }
  | { kind: "parents"; links: readonly ParentLink[] }
) & (
  | { open: boolean; onOpenChange: (open: boolean) => void }
  | { open?: undefined; onOpenChange?: undefined }
);

type ConnectItem = {
  key: string;
  label: string;
  href: string;
  ariaLabel: string;
  mark: BrandMarkId;
  onSelect?: () => void;
};

type ConnectGroup = { id: string; label: string; items: ConnectItem[] };

/** 「收聽」分兩組：收聽平台在前，社群追蹤在後；空的那組不顯示。 */
function listenGroups(): ConnectGroup[] {
  return [
    {
      id: "platforms",
      label: "在這裡收聽",
      items: visiblePlatforms().map((platform) => ({
        key: platform.label,
        label: platform.label,
        href: appendPlatformUtm(platform.url, { source: "nav-dropdown" }),
        ariaLabel: `在 ${platform.label} 收聽`,
        mark: platform.icon,
        onSelect: () => trackPlatformClick(platform.label, "nav-dropdown"),
      })),
    },
    {
      id: "socials",
      label: "追蹤我們",
      items: visibleNavSocials().map((social) => ({
        key: social.label,
        label: social.label,
        href: social.url,
        ariaLabel: `前往 ${social.label}`,
        mark: social.icon,
      })),
    },
  ].filter((group) => group.items.length > 0);
}

/** 頂欄「收聽」「給爸媽」下拉。檔名沿用 SubscribeMenu：樣式契約與 ≤480 錨點測仍綁這份 CSS。 */
export default function ConnectMenu({
  kind,
  links,
  open: controlledOpen,
  onOpenChange,
}: ConnectMenuProps) {
  const menuId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLUListElement>(null);
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : uncontrolledOpen;
  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange],
  );
  const groups = kind === "listen" ? listenGroups() : [];
  const label = kind === "listen" ? "收聽" : "給爸媽";

  useFocusTrap(open, dropdownRef);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);

  function handleMenuKeyDown(event: ReactKeyboardEvent<HTMLUListElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;

    const menuItems = Array.from(
      event.currentTarget.querySelectorAll<HTMLAnchorElement>('[role="menuitem"]'),
    );
    const index = menuItems.findIndex((item) => item === event.target);
    if (index === -1) return;

    event.preventDefault();
    const direction = event.key === "ArrowDown" ? 1 : -1;
    const nextIndex = (index + direction + menuItems.length) % menuItems.length;
    menuItems[nextIndex].focus();
  }

  if (kind === "listen" && !groups.some((group) => group.id === "platforms")) {
    // 收聽是版面契約，平台清單空時不得整顆消失，退為站內 /subscribe。
    return (
      <Link href="/subscribe" className={styles.trigger}>
        {label}
      </Link>
    );
  }

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="menu"
        // 不寫 "page"：目前頁是下拉裡的那一列，這裡只表示「在這一組」
        aria-current={links?.some((link) => link.current) ? "true" : undefined}
        onClick={() => setOpen(!open)}
      >
        {label}
        <Icon name="chevron-down" size={14} className={styles.chevron} />
      </button>
      {open ? (
        <ul
          id={menuId}
          ref={dropdownRef}
          className={styles.dropdown}
          role="menu"
          onKeyDown={handleMenuKeyDown}
        >
          {links?.map((link) => (
            <li key={link.id} role="none">
              <Link
                href={link.href}
                className={styles.option}
                role="menuitem"
                aria-current={link.current ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                <Icon name={link.icon} size={22} className={styles.optionIcon} />
                <span className={styles.label}>{link.label}</span>
              </Link>
            </li>
          ))}
          {groups.map((group) => (
            <li key={group.id} role="none" className={styles.group}>
              <p id={`${menuId}-${group.id}`} className={styles.groupLabel}>
                {group.label}
              </p>
              <ul role="group" aria-labelledby={`${menuId}-${group.id}`} className={styles.groupList}>
                {group.items.map((item) => (
                  <li key={item.key} role="none">
                    <a
                      href={item.href}
                      className={styles.option}
                      role="menuitem"
                      aria-label={item.ariaLabel}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        item.onSelect?.();
                        setOpen(false);
                      }}
                    >
                      <span className={styles.badge}>
                        <BrandMark id={item.mark} surface="row" />
                      </span>
                      <span className={styles.label}>{item.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
