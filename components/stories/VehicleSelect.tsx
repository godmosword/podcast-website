"use client";

import { displayLabel } from "@/lib/i18n/i18n";
import { fill } from "@/lib/i18n/locale";
import { useI18n } from "@/lib/i18n/LocaleProvider";
import VehicleClayIcon from "./VehicleClayIcon";
import Icon from "../ui/Icon";
import FilterSelect, { type FilterSelectOption } from "./FilterSelect";

const ALL_VEHICLES_VALUE = "__all__";

type VehicleSelectProps = {
  vehicles: string[];
  value: string | null;
  onChange: (vehicle: string | null) => void;
};

export default function VehicleSelect({
  vehicles,
  value,
  onChange,
}: VehicleSelectProps) {
  const { dict } = useI18n();
  const t = dict.stories;
  const labelFor = (vehicle: string) => displayLabel(dict.vehicles, vehicle);
  const currentKey = value ?? ALL_VEHICLES_VALUE;

  const options: FilterSelectOption[] = [
    {
      value: ALL_VEHICLES_VALUE,
      label: t.vehicleAll,
      // 其他選項是車種封面小圖；「全部」用線條小車區隔
      icon: <Icon name="car" size={22} />,
    },
    ...vehicles.map((v) => ({
      value: v,
      label: labelFor(v),
      icon: <VehicleClayIcon vehicle={v} size={26} />,
    })),
  ];

  return (
    <FilterSelect
      options={options}
      value={currentKey}
      onChange={(key) =>
        onChange(key === ALL_VEHICLES_VALUE ? null : key)
      }
      ariaLabel={fill(t.vehicleSelect, { current: value ? labelFor(value) : t.vehicleAll })}
      listLabel={t.vehicleList}
    />
  );
}
