import { Fragment } from "react";
import { storyTitleBreakParts } from "@/lib/story/story-title";

/**
 * 可見故事標題。詞與詞之間放 `<wbr>`，CSS 再用 keep-all，
 * 手機才不會在「吵／架」這種詞中間斷行。一行裝得下時不會換行。
 */
export function StoryTitleText({ text }: { text: string }) {
  // 英文本來就只在空白處換行，不必拆詞。
  if (!/[\u3400-\u9fff]/.test(text)) return text;
  const parts = storyTitleBreakParts(text);
  if (parts.length < 2) return text;
  return parts.map((part, index) => (
    <Fragment key={`${index}-${part}`}>
      {index > 0 ? <wbr /> : null}
      {part}
    </Fragment>
  ));
}
