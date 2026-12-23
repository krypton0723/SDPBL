import { addDays } from "./dates";

const base = "https://calendar.google.com/calendar/render?action=TEMPLATE";
const make = (title: string, dates: string, details: string) =>
  `${base}&text=${encodeURIComponent(title)}&dates=${dates}&details=${encodeURIComponent(details)}&ctz=Asia/Tokyo`;

/** タスクの締切（終日の予定） */
export function taskCalendarUrl(title: string, due: string, roomName: string) {
  const d = (x: string) => x.replaceAll("-", "");
  return make(`【締切】${title}`, `${d(due)}/${d(addDays(due, 1))}`, roomName);
}

/** 次の集まり（1時間の予定） */
export function meetingCalendarUrl(at: string, roomName: string) {
  const start = Date.parse(`${at}:00Z`);
  const f = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace(/[-:]/g, "");
  return make(`${roomName} 集まり`, `${f(start)}/${f(start + 3600000)}`, roomName);
}
