import type { Action, Room, Status, TaskInput } from "./types";
import { isDate } from "./dates";

/** 使う人にそのまま見せるエラー */
export class UserError extends Error {}

export const newId = () => Math.random().toString(36).slice(2, 10);

const fail = (m: string): never => {
  throw new UserError(m);
};
export function text(v: unknown, label: string, max: number, required = true): string {
  const s = typeof v === "string" ? v.trim() : "";
  if (required && !s) fail(`${label}を入力してください`);
  if (s.length > max) fail(`${label}は${max}字までです`);
  return s;
}
const STATUSES: Status[] = ["todo", "doing", "stuck", "done"];

/** 担当が一番少ない人を選ぶ。同じ数の人が何人かいたら、その中からランダム */
export function pickLeastBusy(memberIds: string[], assigned: (string | null)[]): string {
  const counts = memberIds.map((id) => assigned.filter((a) => a === id).length);
  const min = Math.min(...counts);
  const c = memberIds.filter((_, i) => counts[i] === min);
  return c[Math.floor(Math.random() * c.length)];
}

/** 部屋に1つの操作を加えて、新しい部屋を返す */
export function applyAction(room: Room, a: Action): Room {
  const isMember = (id: unknown) => room.members.some((m) => m.id === id);
  const task = (id: string) =>
    room.tasks.find((t) => t.id === id) ?? fail("このタスクは、ほかの人が削除したようです");
  const patch = (id: string, p: Partial<Room["tasks"][number]>): Room => {
    task(id);
    return { ...room, tasks: room.tasks.map((t) => (t.id === id ? { ...t, ...p } : t)) };
  };
  const checkTask = (t: TaskInput): TaskInput => {
    const stage = room.stages.find((s) => s.id === t.stageId);
    if (!stage) return fail("段階を選んでください");
    if (t.memberId !== null && !isMember(t.memberId)) fail("担当を選び直してください");
    return {
      stageId: stage.id,
      title: text(t.title, "やること", 60),
      memberId: t.memberId,
      due: isDate(t.due) ? t.due : stage.due,
    };
  };

  switch (a.type) {
    case "setRoles": {
      if (!Array.isArray(a.roles) || a.roles.length !== room.members.length)
        fail("役割は人数と同じ数にしてください");
      if (new Set(a.roles.map((r) => r.memberId)).size !== room.members.length || !a.roles.every((r) => isMember(r.memberId)))
        fail("全員に1つずつ役割を割り当ててください");
      const roles = a.roles.map((r, i) => ({
        id: `role${i + 1}`,
        name: text(r.name, "役割の名前", 20),
        tip: text(r.tip, "やること", 100),
        memberId: r.memberId,
      }));
      return { ...room, roles, setup: room.setup === "roles" ? "issue" : room.setup };
    }
    case "setIssue":
      return {
        ...room,
        issue: {
          target: text(a.issue?.target, "ターゲット", 100),
          goal: text(a.issue?.goal, "目標", 100),
          purpose: text(a.issue?.purpose, "目的", 100),
        },
        setup: room.setup === "issue" ? "schedule" : room.setup,
      };
    case "setSchedule": {
      if (!isDate(a.deadline)) fail("最終締切を選んでください");
      if (!Array.isArray(a.stages) || a.stages.length < 1 || a.stages.length > 8)
        fail("段階は1〜8個にしてください");
      const stages = a.stages.map((s) => {
        const name = text(s.name, "段階の名前", 12);
        if (!isDate(s.due)) fail(`「${name}」の期限を選んでください`);
        if (s.due > a.deadline) fail(`「${name}」の期限が最終締切より後です`);
        return { id: text(s.id, "段階", 40), name, goal: text(s.goal, "ゴール", 60, false), due: s.due };
      });
      if (stages.some((s, i) => i > 0 && s.due < stages[i - 1].due)) fail("期限は段階の順番どおりにしてください");
      const ids = new Set(stages.map((s) => s.id));
      if (ids.size !== stages.length) fail("段階をもう一度作り直してください");
      if (room.setup === "done") {
        if (room.currentStageId && !ids.has(room.currentStageId)) fail("今の段階は削除できません");
        if (room.tasks.some((t) => !ids.has(t.stageId))) fail("タスクが残っている段階は削除できません");
      }
      // 期限を変えたら、段階の期限のままだったタスクも一緒に動かす
      const tasks = room.tasks.map((t) => {
        const old = room.stages.find((s) => s.id === t.stageId);
        const now = stages.find((s) => s.id === t.stageId);
        return old && now && t.due === old.due ? { ...t, due: now.due } : t;
      });
      return {
        ...room, stages, tasks, deadline: a.deadline,
        currentStageId: room.setup === "done" ? room.currentStageId : stages[0].id,
        setup: room.setup === "schedule" ? "done" : room.setup,
      };
    }
    case "addTask":
      if (room.tasks.length >= 200) fail("タスクが多すぎます");
      return { ...room, tasks: [...room.tasks, { id: newId(), status: "todo", ...checkTask(a.task) }] };
    case "updateTask":
      return patch(a.id, checkTask(a.task));
    case "deleteTask":
      return { ...room, tasks: room.tasks.filter((t) => t.id !== a.id) };
    case "claimTask":
      if (!isMember(a.memberId)) fail("名前を選び直してください");
      if (task(a.id).memberId) fail("ほかの人が先に担当になりました");
      return patch(a.id, { memberId: a.memberId });
    case "setStatus":
      if (!STATUSES.includes(a.status)) fail("状態を選び直してください");
      return patch(a.id, { status: a.status });
    case "assignRest": {
      const tasks = room.tasks.map((t) => ({ ...t }));
      const now = tasks.filter((t) => t.stageId === room.currentStageId);
      const ids = room.members.map((m) => m.id);
      for (const t of now) if (!t.memberId) t.memberId = pickLeastBusy(ids, now.map((x) => x.memberId));
      return { ...room, tasks };
    }
    case "moveStage": {
      // 2人が同時に押しても、1段階しか進まないようにする
      if (a.from !== room.currentStageId) return room;
      const i = a.from === null ? room.stages.length : room.stages.findIndex((s) => s.id === a.from);
      const to = i + (a.dir === 1 ? 1 : -1);
      if (to < 0 || to > room.stages.length) return room;
      return { ...room, currentStageId: room.stages[to]?.id ?? null };
    }
    case "setMeeting":
      if (a.at !== "" && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(a.at)) fail("次の集まりの日時を選び直してください");
      return { ...room, nextMeeting: a.at };
    case "setSlideUrl": {
      const url = text(a.url, "URL", 500, false);
      if (url && !(URL.canParse(url) && new URL(url).protocol === "https:")) fail("https:// から始まるURLを貼ってください");
      return { ...room, slideUrl: url };
    }
    default:
      return fail("この操作はできません");
  }
}
