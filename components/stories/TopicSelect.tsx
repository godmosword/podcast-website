"use client";

import { STORY_FINDER_THEMES } from "@/data/episode-themes";
import { displayLabel } from "@/lib/i18n/i18n";
import { fill } from "@/lib/i18n/locale";
import { useI18n } from "@/lib/i18n/LocaleProvider";
import FilterSelect, { type FilterSelectOption } from "./FilterSelect";
import TopicIcon from "./TopicIcon";

const ALL_TOPICS_VALUE = "__all__";

type TopicSelectProps = {
  /** 要列出的主題。英文頁只傳目前有故事的；預設七個全列。 */
  tags?: readonly string[];
  value: string | null;
  onChange: (tag: string | null) => void;
};

export default function TopicSelect({
  tags = STORY_FINDER_THEMES,
  value,
  onChange,
}: TopicSelectProps) {
  const { dict } = useI18n();
  const t = dict.stories;
  const labelFor = (tag: string) => displayLabel(dict.themes, tag);
  const currentKey = value ?? ALL_TOPICS_VALUE;

  const options: FilterSelectOption[] = [
    {
      value: ALL_TOPICS_VALUE,
      label: t.themeAll,
      icon: <TopicIcon tag={null} />,
    },
    ...tags.map((tag) => ({
      value: tag,
      label: labelFor(tag),
      icon: <TopicIcon tag={tag} />,
    })),
  ];

  return (
    <FilterSelect
      options={options}
      value={currentKey}
      onChange={(key) => onChange(key === ALL_TOPICS_VALUE ? null : key)}
      ariaLabel={fill(t.themeSelect, { current: value ? labelFor(value) : t.themeAll })}
      listLabel={t.themeList}
      bareIcon
    />
  );
}
