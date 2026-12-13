/** HTMLMediaElement.HAVE_FUTURE_DATA。緩衝夠繼續播，不必再等下一幀。 */
export const MEDIA_HAVE_FUTURE_DATA = 3;

export function playbackHasFutureData(readyState: number): boolean {
  return readyState >= MEDIA_HAVE_FUTURE_DATA;
}

/**
 * 按下播放或「重新嘗試」時，要不要把載入提示打開。
 * 音檔已經在播、而且緩衝還夠，就不該再卡在「正在載入故事…」。
 */
export function shouldHoldAudioBusyOnPlayRequest(input: {
  paused: boolean;
  readyState: number;
}): boolean {
  return input.paused || !playbackHasFutureData(input.readyState);
}

/**
 * `stalled` 只代表下載暫時停住。緩衝還夠繼續播時，不當成播放卡住。
 * `waiting` 不走這裡：那個事件表示播放真的在等資料。
 */
export function shouldMarkBusyOnStalled(input: {
  wantsPlay: boolean;
  paused: boolean;
  readyState: number;
}): boolean {
  if (!input.wantsPlay || input.paused) return false;
  return !playbackHasFutureData(input.readyState);
}
