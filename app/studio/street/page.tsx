import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CarStreet, { type StreetResident } from "@/components/street/CarStreet";
import { STREET_CAST } from "@/components/street/street-cast";
import { getStory } from "@/data/content";
import { isOfficialEdition } from "@/lib/site-edition";
import { storyDisplayTitle } from "@/lib/story-title";
import { storyAudioUrl, storyCoverPath } from "@/lib/story-utils";

/** 原型：給孩子試玩用，不連結、不進索引；官網 build 會刪掉 /studio，這裡再擋一次。 */
export const metadata: Metadata = {
  title: "車車大街（原型）",
  robots: { index: false, follow: false },
};

export default function CarStreetPage() {
  if (isOfficialEdition()) notFound();

  const residents: StreetResident[] = STREET_CAST.map(({ slugs, ...resident }) => ({
    ...resident,
    stories: slugs.flatMap((slug) => {
      const story = getStory(slug);
      return story
        ? [
            {
              slug,
              title: storyDisplayTitle(story),
              cover: storyCoverPath(slug),
              audio: storyAudioUrl(slug, story.audio),
            },
          ]
        : [];
    }),
  }));

  return (
    <main>
      <h1 className="sr-only">車車大街：點一位車車朋友，聽他的故事</h1>
      <CarStreet residents={residents} />
    </main>
  );
}
