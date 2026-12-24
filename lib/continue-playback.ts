import type { ContinueState } from "@/lib/progress-store";
import {
  clearContinueInStore,
  loadContinueFromStore,
  saveContinueInStore,
} from "@/lib/progress-store";

export type { ContinueState };

/** 儲存空間滿了或被瀏覽器擋住時，只是下次不能接著聽；不能讓播放跟著中斷。 */
function ignoreStorageFailure(write: () => void): void {
  try {
    write();
  } catch {
    // 見上：進度寫不進去時照常播放。
  }
}

export function saveContinue(state: Omit<ContinueState, "updatedAt">): void {
  if (typeof window === "undefined") return;
  ignoreStorageFailure(() => saveContinueInStore(state));
}

export function loadContinue(): ContinueState | null {
  if (typeof window === "undefined") return null;
  return loadContinueFromStore();
}

export function clearContinue(): void {
  if (typeof window === "undefined") return;
  ignoreStorageFailure(clearContinueInStore);
}
