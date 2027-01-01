/** 《多多壽司屋》難度檔位：每單料數與提示節奏。不加選單、不加存檔欄位、不動星星。 */

export type OrderTier = "easy" | "normal" | "advanced";

/** 每單幾樣料。一般檔就是原本的 1、1、2、2、3（視覺測試的 seed 7 不變）。 */
export const TIER_SIZES: Record<OrderTier, readonly number[]> = {
  easy: [1, 1, 1, 2, 2],
  normal: [1, 1, 2, 2, 3],
  advanced: [2, 2, 3, 3, 3],
};

/** 閒置多久亮下一步提示（一般與輕鬆）。 */
export const BASE_IDLE_HINT_MS = 4_500;
const ADVANCED_IDLE_HINT_MS = 7_000;

/** 進階等久一點才亮提示。 */
export function idleHintMs(tier: OrderTier): number {
  return tier === "advanced" ? ADVANCED_IDLE_HINT_MS : BASE_IDLE_HINT_MS;
}

/** 首單教學手指只在一般以下出現。 */
export function teachesFirstOrder(tier: OrderTier): boolean {
  return tier !== "advanced";
}
