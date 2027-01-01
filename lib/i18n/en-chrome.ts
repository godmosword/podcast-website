import type { Dict } from "./zh";

/**
 * 導覽列與日夜切換的英文。`SiteNavBar` 在根 layout，中文頁也會下載它，
 * 所以只放這兩塊用得到的字，不要從這裡 import 整份英文字典。
 */
export const enChrome: Pick<Dict, "nav" | "theme"> = {
  nav: {
    brand: "Car Car Playground",
    home: "Home",
    stories: "Stories",
    allStories: "All Stories",
    characters: "Characters",
    about: "About",
    mainLinks: "Main links",
    menu: "Menu",
    siteMenu: "Site menu",
    language: "Language",
    skipToContent: "Skip to main content",
  },
  theme: {
    label: "Appearance",
    system: "Match my device",
    light: "Day mode",
    night: "Night mode",
    systemShort: "Auto",
    lightShort: "Day",
    nightShort: "Night",
    current: "Current: {mode}. Tap to change.",
  },
};
