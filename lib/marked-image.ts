/** 故事留在原集數目錄，沿用離線快取與下架規則。 */
export function markedImage(src: string): string {
  if (!src.startsWith("/") || src.includes("/marked/")) return src;
  const episode = src.match(/^\/stories\/[^/]+\//)?.[0] ?? "/";
  return episode + "marked/" + src.slice(episode.length);
}
