import { markedImage } from "@/lib/marked-image";
import Image from "next/image";
import { getStoryBlurDataUrl } from "@/lib/story/story-image-blur";

type StoryImageProps = {
  src: string;
  large?: boolean;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  priority?: boolean;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  onError?: () => void;
};

export default function StoryImage({
  src,
  large = false,
  alt,
  className,
  style,
  priority = false,
  fill = false,
  width,
  height,
  sizes = "(max-width: 640px) 100vw, 640px",
  onError,
}: StoryImageProps) {
  const blurDataURL = getStoryBlurDataUrl(src);
  const placeholder = blurDataURL ? "blur" : undefined;

  const protection = { "data-protected": "image", draggable: false };
  const displaySrc = large ? markedImage(src) : src;

  if (fill) {
    return (
      <Image
        {...protection}
        src={displaySrc}
        alt={alt}
        fill
        className={className}
        style={style}
        priority={priority}
        sizes={sizes}
        placeholder={placeholder}
        blurDataURL={blurDataURL}
        onError={onError}
      />
    );
  }

  return (
    <Image
      {...protection}
      src={displaySrc}
      alt={alt}
      width={width ?? 640}
      height={height ?? 480}
      className={className}
      style={style}
      priority={priority}
      sizes={sizes}
      placeholder={placeholder}
      blurDataURL={blurDataURL}
      onError={onError}
    />
  );
}
