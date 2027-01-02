/**
 * 家長按下播放時，故事要出聲。
 * 音效開關若是關的，這一按會一併打開，避免以為沒聲音、還要再找「開啟聲音」。
 * 之後仍可用喇叭鈕關掉；瀏覽器若擋住播放，由播放器顯示再試一次。
 */
export function applyUserPlayAudible(
  el: { muted: boolean; volume: number },
  sfxEnabled: boolean,
  enableSfx: (on: boolean) => void,
): void {
  if (!sfxEnabled) enableSfx(true);
  el.muted = false;
  if (!(el.volume > 0)) el.volume = 1;
}

export const PLAYER_LOADING_LABEL = "正在載入故事…";
export const PLAYER_LOAD_ERROR_LABEL = "故事沒有載入成功。請檢查網路後再試一次。";
export const PLAYER_BLOCKED_LABEL = "這次沒有播出聲音。請再按一次播放。";
export const PLAYER_IMAGE_ERROR_LABEL = "插圖沒有載入成功。請稍後再試，或回上一頁。";
export const PLAYER_RETRY_LABEL = "重新嘗試";
