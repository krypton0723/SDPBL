// 日付は "2026-12-23" の文字で扱う（時差で1日ずれるのを防ぐため）
const toMs = (d: string) => Date.parse(`${d}T00:00:00Z`);
const DAY = 86400000;

export const isDate = (d: unknown): d is string =>
  typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(toMs(d));
export const addDays = (d: string, n: number) =>
  new Date(toMs(d) + n * DAY).toISOString().slice(0, 10);
export const diffDays = (from: string, to: string) => Math.round((toMs(to) - toMs(from)) / DAY);

/** 使っている端末の「今日」 */
export function today() {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
}

/** 2026-12-29 → 12/29 */
export const short = (d: string) => (d ? `${+d.slice(5, 7)}/${+d.slice(8, 10)}` : "未定");
/** 2027-01-02T13:00 → 1/2 13:00 */
export const shortTime = (d: string) => (d ? `${short(d.slice(0, 10))} ${d.slice(11, 16)}` : "未定");
