/**
 * 同步時推斷不出車種，`vehicle` 會落在這個預設值（見
 * scripts/lib/apple-sync-profile.ts）。它是資料 fallback，不是真的車種，
 * 單集頁不畫成 chip。
 */
export const FALLBACK_VEHICLE = "其他";

export function isFallbackVehicle(vehicle: string | null | undefined): boolean {
  return !vehicle || vehicle === FALLBACK_VEHICLE;
}
