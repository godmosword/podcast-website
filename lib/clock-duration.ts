/**
 * 把資料層的時長（`9:38` 或 `1:02:03`）換成秒。
 * 分:秒的分鐘可以超過 59（例如 `90:00`）；解析不了就回 0。
 */
export function clockDurationSeconds(value: string | undefined): number {
  if (!value) return 0;
  const parts = value.trim().split(":").map((part) => Number(part));
  if (parts.length < 2 || parts.length > 3) return 0;
  if (parts.some((n) => !Number.isInteger(n) || n < 0)) return 0;

  let hours = 0;
  let minutes = 0;
  let seconds = 0;
  if (parts.length === 2) {
    [minutes, seconds] = parts;
    if (seconds > 59) return 0;
  } else {
    [hours, minutes, seconds] = parts;
    if (minutes > 59 || seconds > 59) return 0;
  }

  const total = hours * 3600 + minutes * 60 + seconds;
  return total > 0 ? total : 0;
}
