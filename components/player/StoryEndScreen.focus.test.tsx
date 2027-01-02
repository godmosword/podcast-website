// @vitest-environment jsdom
import React, { type ComponentProps } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import StoryEndScreen from "./StoryEndScreen";

vi.stubGlobal("React", React);
vi.mock("@/components/dudu/DuduMoment", () => ({ default: () => null }));
vi.mock("@/lib/celebration", () => ({ requestCelebration: () => undefined }));
vi.mock("next/link", () => ({
  default: ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

afterEach(cleanup);

type ReflectionProps = ComponentProps<NonNullable<
  ComponentProps<typeof StoryEndScreen>["ReflectionComponent"]
>>;

function FakeReflectionPrompt({ child }: ReflectionProps) {
  return (
    <section>
      <h2 tabIndex={-1}>一起想想看</h2>
      <p>{child}</p>
    </section>
  );
}

const props = {
  slug: "quiet-story",
  title: "安靜聽故事",
  backHref: "/stories",
  onReplay: () => undefined,
  reflectionPrompt: { child: "你最喜歡哪一段？", parentFollowUp: "自由說一句就好。" },
  ReflectionComponent: FakeReflectionPrompt,
};

describe("StoryEndScreen 想聊一下焦點", () => {
  it("按下後按鈕消失，焦點移到「一起想想看」", () => {
    render(<StoryEndScreen {...props} />);
    const toggle = screen.getByRole("button", { name: "想聊一下" });
    toggle.focus();
    fireEvent.click(toggle);
    expect(screen.queryByRole("button", { name: "想聊一下" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "一起想想看" }));
  });

  it("預設展開時不搶焦點", () => {
    render(<StoryEndScreen {...props} initialReflectionOpen />);
    expect(document.activeElement).not.toBe(screen.getByRole("heading", { name: "一起想想看" }));
  });
});
