// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/components/site/ThemeProvider";
import StoryPlayer from "./StoryPlayer";
import styles from "./StoryPlayer.module.css";

vi.mock("next/navigation", () => ({
  usePathname: () => "/story/ep-43/play",
  useRouter: () => ({ push: () => {}, replace: () => {}, prefetch: () => {} }),
}));

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("載入畫面", () => {
  it("首圖出來就收掉；音檔的 loadstart 比圖晚到，也不會再蓋回去", () => {
    const { container } = render(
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
    const overlay = () => container.querySelector(`.${styles.skeleton}`);
    expect(overlay()).not.toBeNull();

    fireEvent.load(screen.getByRole("img", { name: /單封面集/ }));
    expect(overlay()).toBeNull();

    fireEvent.loadStart(container.querySelector("audio")!);
    expect(overlay()).toBeNull();
  });
});
