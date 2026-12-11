import { Fragment } from "react";
import type { Story } from "@/data/content";
import { HOME_SECTION_IDS, type HomeSectionId } from "@/data/home-sections";
import FavoritesSection from "@/components/FavoritesSection";
import LatestHero from "@/components/LatestHero";
import {
  StoryFilterHost,
} from "@/components/StoryFilter";

export type HomeSectionProps = {
  latest: Story | undefined;
  listStories: Story[];
  vehicles: string[];
  tags: string[];
  /** 最新一集排在第一屏時，封面優先下載（此時品牌大圖要設 deferred）。 */
  latestPriority?: boolean;
};

function storyFilterProps(props: HomeSectionProps) {
  return {
    stories: props.listStories,
    vehicles: props.vehicles,
    tags: props.tags,
  };
}

function renderSection(id: HomeSectionId, props: HomeSectionProps) {
  switch (id) {
    case "latestHero":
      return props.latest ? <LatestHero story={props.latest} priority={props.latestPriority} /> : null;
    case "storyFilter": {
      const filterProps = storyFilterProps(props);
      return (
        <StoryFilterHost
          {...filterProps}
          beforeList={<FavoritesSection catalogHeading={`全部 ${props.listStories.length} 則故事`} />}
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
