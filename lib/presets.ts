import type { Role, Stage } from "./types";
import { addDays, diffDays } from "./dates";

/** 役割名と「やること」。文章を変えたい時はここを直す */
export const ROLE_PRESETS: { name: string; tip: string }[] = [
  { name: "進行", tip: "話が止まったら「次は何を決めようか？」と聞く" },
  { name: "書記", tip: "出た意見を3つにまとめて「この3つで合ってますか？」と聞く" },
  { name: "タイムキーパー", tip: "残り時間の半分で「あと○分です」と知らせる" },
  { name: "発表", tip: "「一言でいうと何を伝えたい？」と聞いて、話の要点をメモする" },
  { name: "質問係", tip: "わからない言葉が出たら「それってどういう意味？」と聞く" },
  { name: "資料係", tip: "話に出た数字や事例を調べて「こんな資料がありました」と見せる" },
  { name: "確認係", tip: "決まったことを「○○で決定でいいですか？」と全員に確認する" },
  { name: "聞き役", tip: "まだ話していない人に「どう思いますか？」と声をかける" },
];
export const DEFAULT_TIP = "この役割でやることを、最初に班で1つ決める";
export const tipOf = (name: string) =>
  ROLE_PRESETS.find((r) => r.name === name)?.tip ?? DEFAULT_TIP;

export const STAGE_PRESETS = [
  { name: "テーマ決め", goal: "目的と目標を1文で言える" },
  { name: "調べる", goal: "根拠になる資料を3つ集める" },
  { name: "まとめる", goal: "伝えたいことを3つに絞る" },
  { name: "スライド作成", goal: "全ページが埋まっている" },
  { name: "発表練習", goal: "時間内に通しで話せる" },
];

export const defaultRoles = (count: number): Role[] =>
  ROLE_PRESETS.slice(0, count).map((r, i) => ({ id: `role${i + 1}`, ...r, memberId: null }));

export const defaultStages = (): Stage[] =>
  STAGE_PRESETS.map((s, i) => ({ id: `stage${i + 1}`, ...s, due: "" }));

/** 今日から最終締切までを段階の数で均等に割って、期限を入れる */
export function spreadDues(stages: Stage[], today: string, deadline: string): Stage[] {
  const days = Math.max(0, diffDays(today, deadline));
  return stages.map((s, i) => ({
    ...s,
    due: addDays(today, Math.round((days * (i + 1)) / stages.length)),
  }));
}
