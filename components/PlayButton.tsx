import StoryPlayLink from "@/components/story/StoryPlayLink";
import Icon from "@/components/ui/Icon";
import { zhI18n, type I18n } from "@/lib/i18n/i18n";
import styles from "./PlayButton.module.css";

type PlayButtonProps = {
  href: string;
  slug: string;
  audioSrc: string;
  children?: React.ReactNode;
  inline?: boolean;
  className?: string;
  /** 螢幕閱讀器用的明確標籤（覆寫可見文字）。 */
  label?: string;
  /** 語系；英文頁由頁面傳入，中文頁不必傳。 */
  i18n?: I18n;
};

export default function PlayButton({
  href,
  slug,
  audioSrc,
  children,
  inline = false,
  className = "",
  label,
  i18n = zhI18n,
}: PlayButtonProps) {
  return (
    <StoryPlayLink
      href={href}
      slug={slug}
      audioSrc={audioSrc}
      aria-label={label}
      className={`${styles.button} press-squash ${inline ? styles.inline : ""} ${className}`.trim()}
    >
      {children ?? (
        <>
          <Icon name="play" size={18} />
          <span>{i18n.dict.story.play}</span>
        </>
      )}
    </StoryPlayLink>
  );
}
