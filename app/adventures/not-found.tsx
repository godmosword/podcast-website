import SegmentNotFound from "@/components/errors/SegmentNotFound";

export default function UniverseMapNotFound() {
  return (
    <SegmentNotFound
      title="找不到這座島"
      message="找不到這座島。按下面可以回樂園地圖。"
      backHref="/adventures"
      backLabel="回樂園地圖"
    />
  );
}
