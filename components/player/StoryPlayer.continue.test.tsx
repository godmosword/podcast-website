// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/components/site/ThemeProvider";
import { loadContinue, saveContinue } from "@/lib/player/continue-playback";
import { getProgressSync, PROGRESS_STORAGE_KEY } from "@/lib/progress-store";
import StoryPlayer from "./StoryPlayer";

vi.mock("next/navigation", () => ({
  usePathname: () => "/story/ep-43/play",
  useRouter: () => ({ push: () => {}, replace: () => {}, prefetch: () => {} }),
}));
vi.mock("@/lib/sfx", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/sfx")>()),
  playSfx: () => {},
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const DURATION = 400;
const props = {
  slug: "ep-43",
  title: "單封面集",
  color: "#88aacc",
  images: ["/stories/ep-43/01.jpg"],
  audio: "/stories/ep-43/audio.mp3",
  backHref: "/story/ep-43",
  nextStorySlug: "ep-42",
  nextStoryTitle: "上一集",
};

/** jsdom 沒有真的媒體播放：補上時間、暫停狀態與事件，行為照瀏覽器的順序。 */
function fakeAudio() {
  const el = document.querySelector("audio")!;
  let paused = true;
  let time = el.currentTime;
  let readyState = 0;
  Object.defineProperties(el, {
    paused: { configurable: true, get: () => paused },
    duration: { configurable: true, get: () => DURATION },
    readyState: { configurable: true, get: () => readyState },
    currentTime: { configurable: true, get: () => time, set: (v: number) => void (time = v) },
  });
  el.play = () => {
    paused = false;
    readyState = 4;
    fireEvent(el, new Event("play"));
    return Promise.resolve();
  };
  el.pause = () => {
    if (paused) return;
    paused = true;
    // 瀏覽器的 pause 事件是排進佇列才發。
    queueMicrotask(() => act(() => void el.dispatchEvent(new Event("pause"))));
  };
  return {
    el,
    playTo(seconds: number) {
      time = seconds;
      fireEvent(el, new Event("timeupdate"));
    },
    async end() {
      time = DURATION;
      fireEvent(el, new Event("timeupdate"));
      paused = true;
      fireEvent(el, new Event("pause"));
      fireEvent(el, new Event("ended"));
      await act(async () => {});
    },
  };
}

function mountPlayer(overrides: Partial<typeof props> = {}) {
  const view = render(
    <ThemeProvider>
      <StoryPlayer {...props} {...overrides} />
    </ThemeProvider>,
  );
  return { ...view, audio: fakeAudio() };
}

const press = async (name: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
  await act(async () => {});
};

function hidePage() {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
  fireEvent(document, new Event("visibilitychange"));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
  localStorage.clear();
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete (document as { visibilityState?: unknown }).visibilityState;
});

describe("單封面集的播放進度（PLAY-01）", () => {
  it("按暫停就記下目前秒數", async () => {
    const { audio } = mountPlayer();
    await press("播放");
    audio.playTo(97);
    await press("暫停");
    expect(loadContinue()).toMatchObject({ slug: "ep-43", page: 0, time: 97 });
  });

  it.each([
    ["關掉分頁", () => fireEvent(window, new Event("pagehide"))],
    ["切到背景", hidePage],
  ])("%s 時立刻記下", async (_name, leave) => {
    const { audio } = mountPlayer();
    await press("播放");
    audio.playTo(97);
    // 同一個 5 秒內又往前播：離開時要記最新的，不是上一次節流寫的。
    audio.playTo(99);
    leave();
    expect(loadContinue()?.time).toBe(99);
  });

  it("站內換頁（元件卸載）時記下", async () => {
    const { audio, unmount } = mountPlayer();
    await press("播放");
    audio.playTo(97);
    audio.playTo(98);
    unmount();
    expect(loadContinue()?.time).toBe(98);
  });

  it("播放中約每 5 秒寫一次，不是每個 timeupdate 都寫", async () => {
    const { audio } = mountPlayer();
    await press("播放");
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    for (let i = 1; i <= 40; i += 1) {
      vi.advanceTimersByTime(250);
      audio.playTo(i / 4);
    }
    const writes = setItem.mock.calls.filter(([key]) => key === PROGRESS_STORAGE_KEY);
    expect(writes).toHaveLength(2);
    expect(loadContinue()?.time).toBe(10);
  });

  it("重新打開會跳回上次的秒數", () => {
    saveContinue({ slug: "ep-43", page: 0, time: 97 });
    const { audio } = mountPlayer();
    expect(audio.el.currentTime).toBe(97);
  });

  it("只打開、沒播就離開：不蓋掉別集的進度", () => {
    saveContinue({ slug: "ep-6", page: 1, time: 95 });
    const { unmount } = mountPlayer();
    fireEvent(window, new Event("pagehide"));
    unmount();
    expect(loadContinue()).toMatchObject({ slug: "ep-6", time: 95 });
  });

  it("聽完就清掉進度，之後離開也不會再寫回結尾", async () => {
    const { audio, unmount } = mountPlayer();
    await press("播放");
    await audio.end();
    fireEvent(window, new Event("pagehide"));
    unmount();
    expect(loadContinue()).toBeNull();
    expect(getProgressSync().engagement.storiesCompleted).toEqual(["ep-43"]);
  });

  it("按停止＝回到開頭，不留舊秒數", async () => {
    const { audio, unmount } = mountPlayer();
    await press("播放");
    audio.playTo(97);
    await press("停止");
    unmount();
    expect(loadContinue()).toBeNull();
  });

  it("儲存空間滿了也不中斷播放", async () => {
    const { audio } = mountPlayer();
    await press("播放");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    expect(() => {
      audio.playTo(97);
      fireEvent(window, new Event("pagehide"));
    }).not.toThrow();
  });
});

describe("睡前定時到點（PLAY-02）", () => {
  async function stopByTimer(overrides: Partial<typeof props> = {}) {
    const { audio, unmount } = mountPlayer(overrides);
    await press("播放");
    audio.playTo(97);
    await press("睡前定時");
    fireEvent.click(screen.getByRole("menuitemradio", { name: "睡前 15 分" }));
    await act(async () => void vi.advanceTimersByTime(15 * 60_000 + 1000));
    return { audio, unmount };
  }

  it("不算聽完、進度留在停下的地方", async () => {
    const { audio, unmount } = await stopByTimer();
    expect(audio.el.paused).toBe(true);
    unmount();
    expect(getProgressSync().engagement.storiesCompleted).toEqual([]);
    expect(loadContinue()).toMatchObject({ slug: "ep-43", time: 97 });
  });

  it("顯示晚安畫面：沒有「聽完囉」、下一集與聊聊", async () => {
    await stopByTimer();
    expect(screen.getByText(/晚安/)).toBeTruthy();
    expect(screen.queryByText(/故事聽完/)).toBeNull();
    expect(screen.queryByText(/^接著聽：/)).toBeNull();
    expect(screen.queryByRole("button", { name: "再聽一次" })).toBeNull();
  });

  it("按「繼續聽」從停下的地方接著播，聽到最後才算聽完", async () => {
    const { audio } = await stopByTimer();
    await press("繼續聽");
    expect(audio.el.paused).toBe(false);
    expect(audio.el.currentTime).toBe(97);
    expect(screen.queryByText(/晚安/)).toBeNull();
    await audio.end();
    expect(getProgressSync().engagement.storiesCompleted).toEqual(["ep-43"]);
  });

  it("鍵盤空白鍵（同鎖屏播放鍵）也接著播，不從頭", async () => {
    const { audio } = await stopByTimer();
    fireEvent.keyDown(window, { key: " " });
    await act(async () => {});
    expect(audio.el.paused).toBe(false);
    expect(audio.el.currentTime).toBe(97);
  });

  it.each([
    ["按「繼續聽」", () => press("繼續聽")],
    [
      "空白鍵（同鎖屏播放鍵）",
      async () => {
        fireEvent.keyDown(window, { key: " " });
        await act(async () => {});
      },
    ],
  ])("%s 會重開同樣長度的定時，到點再停一次", async (_name, resume) => {
    const { audio } = await stopByTimer();
    await resume();
    expect(screen.getByRole("button", { name: "睡前定時" }).textContent).toContain("15:00");
    await act(async () => void vi.advanceTimersByTime(14 * 60_000));
    expect(audio.el.paused).toBe(false);
    await act(async () => void vi.advanceTimersByTime(61_000));
    expect(audio.el.paused).toBe(true);
    expect(screen.getByText(/晚安/)).toBeTruthy();
    expect(getProgressSync().engagement.storiesCompleted).toEqual([]);
  });

  it("重開的定時可以照常取消", async () => {
    const { audio } = await stopByTimer();
    await press("繼續聽");
    await press("睡前定時");
    await press("取消定時");
    await act(async () => void vi.advanceTimersByTime(20 * 60_000));
    expect(audio.el.paused).toBe(false);
    expect(screen.queryByText(/晚安/)).toBeNull();
  });

  it("焦點移到晚安標題，讀屏才知道故事為什麼停", async () => {
    await stopByTimer();
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1, name: /晚安/ }));
  });

  it("按「繼續聽」後焦點接到暫停鈕，不掉到頁面最外層", async () => {
    await stopByTimer();
    await press("繼續聽");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "暫停" }));
  });

  it("晚安畫面上按方向鍵不會改掉續播點（多圖集）", async () => {
    const { audio } = await stopByTimer({ images: ["/a.jpg", "/b.jpg", "/c.jpg"] });
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(audio.el.currentTime).toBe(97);
  });

  it("故事先播完、定時後到：維持聽完畫面，只記一次", async () => {
    const { audio } = mountPlayer();
    await press("播放");
    await press("睡前定時");
    fireEvent.click(screen.getByRole("menuitemradio", { name: "睡前 15 分" }));
    await audio.end();
    await act(async () => void vi.advanceTimersByTime(15 * 60_000 + 1000));
    expect(screen.getByRole("button", { name: "再聽一次" })).toBeTruthy();
    expect(screen.queryByText(/晚安/)).toBeNull();
    expect(getProgressSync().engagement.storiesCompleted).toEqual(["ep-43"]);
  });
});
