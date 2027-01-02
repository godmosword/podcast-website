// @vitest-environment jsdom
import React, { useEffect, type ReactNode } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CandyMatchGameHost from "@/app/games/candy-match/CandyMatchGameHost";
import DinoSushiGameHost from "@/app/games/dino-sushi/DinoSushiGameHost";
import OrangeExpressGameHost from "@/app/games/orange-express/OrangeExpressGameHost";
import { GamePageShell } from "@/components/games/GamePageShell";
import { GamePlayChromeProvider, GamePlayHeader } from "@/components/games/GamePlayChromeSlot";
import { gameBySlug } from "@/data/games";
import type { GameAdapter, GameInstance } from "@/lib/gamekit/adapter";
import GameHost from "./GameHost";

vi.stubGlobal("React", React);
vi.mock("@/components/site/ThemeToggle", () => ({ default: () => null }));

const GAMES = [
  ["candy-match", CandyMatchGameHost],
  ["dino-sushi", DinoSushiGameHost],
  ["orange-express", OrangeExpressGameHost],
] as const;

const page = (id: (typeof GAMES)[number][0], Host: () => ReactNode) => (
  <GamePageShell title={id} gameId={id}>
    <Host />
  </GamePageShell>
);

const POSTER = '[data-testid="game-title-poster"]';
const coverImages = (root: ParentNode, id: string) =>
  [...root.querySelectorAll("img")].filter((img) =>
    decodeURIComponent(img.getAttribute("src") ?? "").includes(gameBySlug(id as "candy-match").art.cover),
  );

beforeEach(() => {
  const store = new Map<string, string>();
  const memory = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  };
  Object.defineProperty(window, "localStorage", { value: memory, configurable: true });
  vi.stubGlobal("localStorage", memory);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  window.matchMedia ??= ((q: string) =>
    ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false }) as MediaQueryList);
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

/** 慢速連線時，JS 跑完前孩子看到的就是伺服器 HTML；那裡面沒有封面就是一整塊空白。 */
describe.each(GAMES)("%s 的伺服器 HTML", (id, Host) => {
  const serverDom = () => {
    const box = document.createElement("div");
    box.innerHTML = renderToString(page(id, Host));
    return box;
  };

  it("有封面與「準備中」，沒有按了沒反應的東西", () => {
    const box = serverDom();
    const poster = box.querySelector(POSTER);
    expect(poster).toBeTruthy();
    expect(coverImages(poster!, id)).toHaveLength(1);
    expect(poster!.textContent).toContain("遊戲準備中");
    expect(poster!.querySelector("button, a, [tabindex]")).toBeNull();
    expect(box.querySelector('[data-play-hints="off"]')).toBeTruthy();
  });

  it("遊戲區裡沒有工具列：之後移進抬頭會把封面往上推", () => {
    expect(serverDom().querySelector("#game-play button")).toBeNull();
  });

  it("hydration 沒有不一致；遊戲好了封面換成標題，而且是同一份圖片設定", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const recoverable: unknown[] = [];
    const box = serverDom();
    document.body.append(box);
    const [before] = coverImages(box, id);
    const settings = (img?: Element) => ["srcset", "sizes", "loading", "fetchpriority"].map((name) => img?.getAttribute(name));
    const posterSettings = settings(before);
    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(box, page(id, Host), { onRecoverableError: (error) => recoverable.push(error) });
    });
    expect(recoverable).toEqual([]);
    expect(errors.mock.calls.filter(([message]) => /hydrat|did not match/i.test(String(message)))).toEqual([]);
    expect(box.querySelector(POSTER)).toBeNull();
    const covers = coverImages(box, id);
    expect(covers).toHaveLength(1);
    expect(settings(covers[0])).toEqual(posterSettings);
    await act(async () => root?.unmount());
  });
});

describe("GameHost 的 poster 切換", () => {
  const instance = (extra: Partial<GameInstance> = {}): GameInstance =>
    ({
      getStatus: () => "ready",
      getScore: () => 0,
      start() {},
      pause() {},
      resume() {},
      restart() {},
      setAction() {},
      dispose: vi.fn(),
      ...extra,
    }) as unknown as GameInstance;
  const adapter = (make: () => GameInstance): GameAdapter =>
    ({ id: "candy-match", create: make }) as unknown as GameAdapter;
  const poster = <p>準備中的封面</p>;

  it("instance 建立後一定換掉：ref 改了不會重畫，要靠 state", () => {
    render(<GameHost adapter={adapter(() => instance({ renderOverlay: () => <p>標題</p> }))} poster={poster} />);
    expect(screen.queryByText("準備中的封面")).toBeNull();
    expect(screen.getByText("標題")).toBeTruthy();
  });

  it("從來沒有一次畫面是兩個都在或兩個都不在", () => {
    const frames: string[] = [];
    function Probe() {
      useEffect(() => {
        const look = () => frames.push(`${Boolean(screen.queryByText("準備中的封面"))}/${Boolean(screen.queryByText("標題"))}`);
        const observer = new MutationObserver(look);
        look();
        observer.observe(document.body, { childList: true, subtree: true });
        return () => observer.disconnect();
      }, []);
      return null;
    }
    render(
      <>
        <Probe />
        <GameHost adapter={adapter(() => instance({ renderOverlay: () => <p>標題</p> }))} poster={poster} />
      </>,
    );
    expect(frames[0]).toBe("true/false");
    expect(frames).not.toContain("true/true");
    expect(frames).not.toContain("false/false");
  });

  it("沒有 renderOverlay 的畫布遊戲也會收掉 poster", () => {
    render(<GameHost adapter={adapter(() => instance({ fixedUpdate: () => {} }))} poster={poster} />);
    expect(screen.queryByText("準備中的封面")).toBeNull();
    expect(screen.getByRole("img", { name: "遊戲畫面" })).toBeTruthy();
  });

  it("卸載會清掉 instance，重新掛載再走一次", () => {
    const made: GameInstance[] = [];
    const source = adapter(() => {
      const next = instance({ renderOverlay: () => <p>標題</p> });
      made.push(next);
      return next;
    });
    const first = render(<GameHost adapter={source} poster={poster} />);
    first.unmount();
    expect(made[0]!.dispose).toHaveBeenCalledOnce();
    render(<GameHost adapter={source} poster={poster} />);
    expect(made).toHaveLength(2);
    expect(screen.getByText("標題")).toBeTruthy();
  });
});

describe("GameHost 的工具列位置", () => {
  const source = {
    id: "candy-match",
    create: () => ({ getStatus: () => "ready", getScore: () => 0, dispose() {}, renderOverlay: () => <p>標題</p> }),
  } as unknown as GameAdapter;

  it("沒有外框時照舊畫在遊戲區", () => {
    render(<GameHost adapter={source} />);
    expect(screen.getByRole("button", { name: /聲音|音效|靜音/ })).toBeTruthy();
  });

  it("有外框但抬頭比較晚出現：先不畫，不會先出現在遊戲區再移走", () => {
    const tree = (header: boolean) => (
      <GamePlayChromeProvider>
        {header ? <GamePlayHeader playTitle="消消樂" /> : null}
        <div data-testid="area">
          <GameHost adapter={source} />
        </div>
      </GamePlayChromeProvider>
    );
    const view = render(tree(false));
    expect(screen.getByTestId("area").querySelector("button")).toBeNull();
    view.rerender(tree(true));
    expect(screen.getByTestId("game-chrome-slot").querySelector("button")).toBeTruthy();
    expect(screen.getByTestId("area").querySelector("button")).toBeNull();
  });
});
