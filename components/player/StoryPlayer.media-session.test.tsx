// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/components/site/ThemeProvider";
import StoryPlayer from "./StoryPlayer";

vi.mock("next/navigation", () => ({
  usePathname: () => "/story/ep-43/play",
  useRouter: () => ({ push: () => {}, replace: () => {}, prefetch: () => {} }),
}));

type Metadata = { title: string; artwork?: { src: string }[] };
const session: { metadata: Metadata | null; playbackState: string; setActionHandler: () => void } = {
  metadata: null,
  playbackState: "none",
  setActionHandler: () => {},
};

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  vi.stubGlobal(
    "MediaMetadata",
    class {
      constructor(init: Metadata) {
        Object.assign(this, init);
      }
    },
  );
  Object.defineProperty(navigator, "mediaSession", { configurable: true, value: session });
});
afterEach(() => {
  cleanup();
  Reflect.deleteProperty(navigator, "mediaSession");
  vi.unstubAllGlobals();
});

describe("鎖屏資訊", () => {
  it("標題一開始就有；封面等首圖出來才加（Safari 會立刻去抓那張 JPG），播放狀態不受影響；離開時清掉", () => {
    const { unmount } = render(
      <ThemeProvider>
        <StoryPlayer
          slug="ep-43"
          title="單封面集"
          color="#88aacc"
          images={["/stories/ep-43/01.jpg"]}
          audio="/stories/ep-43/audio.mp3"
          backHref="/story/ep-43"
        />
      </ThemeProvider>,
    );
    expect(session.metadata?.title).toBe("單封面集");
    expect(session.metadata?.artwork).toBeUndefined();
    expect(session.playbackState).toBe("paused");

    session.playbackState = "playing";
    fireEvent.load(screen.getByRole("img", { name: /單封面集/ }));
    expect(session.metadata?.title).toBe("單封面集");
    expect(session.metadata?.artwork?.map(({ src }) => src)).toEqual(["/stories/ep-43/01.jpg", "/stories/ep-43/01.jpg"]);
    expect(session.playbackState).toBe("playing");

    unmount();
    expect(session.metadata).toBeNull();
    expect(session.playbackState).toBe("none");
  });

  it("多頁故事：隔壁頁的圖先載完不算，要等目前這頁的圖", () => {
    render(
      <ThemeProvider>
        <StoryPlayer
          slug="ep-3"
          title="多頁集"
          color="#88aacc"
          images={["/stories/ep-3/01.jpg", "/stories/ep-3/02.jpg"]}
          audio="/stories/ep-3/audio.mp3"
          backHref="/story/ep-3"
        />
      </ThemeProvider>,
    );
    const [current, next] = screen.getAllByRole("img", { name: /多頁集/, hidden: true });
    fireEvent.load(next);
    expect(session.metadata?.artwork).toBeUndefined();
    fireEvent.load(current);
    expect(session.metadata?.artwork?.[0].src).toBe("/stories/ep-3/01.jpg");
  });
});
