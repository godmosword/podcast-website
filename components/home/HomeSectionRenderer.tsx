import { Fragment } from "react";
import type { Story } from "@/data/content";
import { HOME_SECTION_IDS, type HomeSectionId } from "@/data/home-sections";
import { zhI18n, type I18n } from "@/lib/i18n/i18n";
import { fill } from "@/lib/i18n/locale";
import FavoritesSection from "@/components/home/FavoritesSection";
import LatestHero from "@/components/home/LatestHero";
import {
  StoryFilterHost,
} from "@/components/stories/StoryFilter";

export type HomeSectionProps = {
  latest: Story | undefined;
  listStories: Story[];
  vehicles: string[];
  tags: string[];
  /** 語系；英文頁由頁面傳入，中文頁不必傳。 */
  i18n?: I18n;
};

function storyFilterProps(props: HomeSectionProps) {
  return {
    stories: props.listStories,
    vehicles: props.vehicles,
    tags: props.tags,
  };
}

function renderSection(id: HomeSectionId, props: HomeSectionProps) {
  const i18n = props.i18n ?? zhI18n;
  switch (id) {
    case "latestHero":
      return props.latest ? <LatestHero story={props.latest} i18n={i18n} /> : null;
    case "storyFilter": {
      const filterProps = storyFilterProps(props);
      return (
        <StoryFilterHost
          {...filterProps}
          beforeList={
            <FavoritesSection
              catalogHeading={fill(i18n.dict.stories.catalogHeading, { n: props.listStories.length })}
              stories={i18n.locale === "zh" ? undefined : props.listStories}
            />
          }
        />
      );
    }
    default:
      return null;
  }
}

export function HomeSectionList({ props }: { props: HomeSectionProps }) {
  return (
    <>
      {HOME_SECTION_IDS.map((id) => (
        <Fragment key={id}>
          {renderSection(id, props)}
        </Fragment>
      ))}
    </>
  );
}
