// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createImagePreload, PRELOAD_MAX_WAIT_MS, waitForPreload } from "./image-preload";

type FakeImage = { src: string; decoding: string; decode: () => Promise<void>; settle: (ok: boolean) => void };

const created: FakeImage[] = [];

beforeEach(() => {
  created.length = 0;
  vi.stubGlobal(
    "Image",
    class {
      src = "";
      decoding = "auto";
      private done!: (ok: boolean) => void;
      private readonly promise = new Promise<void>((resolve, reject) => {
        this.done = (ok) => (ok ? resolve() : reject(new Error("broken")));
      });
      constructor() {
        created.push(this as unknown as FakeImage);
      }
      decode() {
        return this.promise;
      }
      settle(ok: boolean) {
        this.done(ok);
      }
    },
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("createImagePreload（看板 3-2：壽司屋素材延後預載）", () => {
  it("建立時不抓圖；start 才開始，重複 start 不重抓", () => {
    const preload = createImagePreload({ essential: ["/a.webp", "/b.webp"] });
    expect(created).toHaveLength(0);
    preload.start();
    preload.start();
    expect(created.map((img) => img.src)).toEqual(["/a.webp", "/b.webp"]);
    expect(created.every((img) => img.decoding === "async")).toBe(true);
  });

  it("全部解碼完才算好；有一張壞掉也算好（不把遊戲卡住）", async () => {
    const preload = createImagePreload({ essential: ["/a.webp", "/b.webp"] });
    preload.start();
    expect(preload.isReady()).toBe(false);
    created[0]!.settle(true);
    await Promise.resolve();
    expect(preload.isReady()).toBe(false);
    created[1]!.settle(false);
    await preload.ready();
    expect(preload.isReady()).toBe(true);
  });

  it("沒有 decode() 的舊瀏覽器：等 load／error 也算結束", async () => {
    vi.stubGlobal(
      "Image",
      class {
        src = "";
        decoding = "auto";
        complete = false;
        onload: (() => void) | null = null;
        onerror: (() => void) | null = null;
        constructor() {
          created.push(this as unknown as FakeImage);
        }
      },
    );
    const preload = createImagePreload({ essential: ["/a.webp", "/b.webp"] });
    preload.start();
    (created[0] as unknown as { onload: () => void }).onload();
    expect(preload.isReady()).toBe(false);
    (created[1] as unknown as { onerror: () => void }).onerror();
    await preload.ready();
    expect(preload.isReady()).toBe(true);
  });

  it("只等必要的圖；晚點才用的一起開抓但不等", async () => {
    const preload = createImagePreload({ essential: ["/shop.webp"], extra: ["/brush.webp"] });
    preload.start();
    expect(created.map((img) => img.src)).toEqual(["/shop.webp", "/brush.webp"]);
    created[0]!.settle(true);
    await preload.ready();
    expect(preload.isReady()).toBe(true);
  });

  it("dispose 清掉 src，取消還沒下載完的圖", () => {
    const preload = createImagePreload({ essential: ["/a.webp"] });
    preload.start();
    preload.dispose();
    expect(created[0]!.src).toBe("");
  });

  it("dispose 讓還在等的 ready 結束，但不算素材好了", async () => {
    const preload = createImagePreload({ essential: ["/a.webp"] });
    preload.start();
    preload.dispose();
    await preload.ready();
    expect(preload.isReady()).toBe(false);
  });

  it("dispose 之後 start 不再抓（上限計時晚到也一樣）", () => {
    const preload = createImagePreload({ essential: ["/a.webp"] });
    preload.dispose();
    preload.start();
    expect(created).toHaveLength(0);
  });
});

describe("waitForPreload", () => {
  it("素材好了就放行", async () => {
    const preload = createImagePreload({ essential: ["/a.webp"] });
    const waiting = waitForPreload(preload);
    created[0]!.settle(true);
    await expect(waiting).resolves.toBe("ready");
  });

  it("等太久也放行，孩子不會一直卡在標題頁", async () => {
    vi.useFakeTimers();
    const preload = createImagePreload({ essential: ["/a.webp"] });
    const waiting = waitForPreload(preload);
    // 按開始時還沒開始抓的話，順便開始。
    expect(created).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(PRELOAD_MAX_WAIT_MS);
    await expect(waiting).resolves.toBe("timeout");
  });
});
