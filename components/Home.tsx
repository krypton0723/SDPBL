"use client";
import Link from "next/link";
import { useState } from "react";
import type { Room, Status, Task } from "@/lib/types";
import type { Act } from "@/lib/useRoom";
import { diffDays, short, shortTime, today } from "@/lib/dates";
import { taskCalendarUrl } from "@/lib/calendar";
import { ErrorText, Person } from "./ui";
import { TaskDialog } from "./TaskDialog";

const LABEL: Record<Status, string> = { todo: "未着手", doing: "作業中", stuck: "困ってる", done: "完了" };

export function Home({ room, act, error, meId, onChangeMe }: {
  room: Room; act: Act; error: string; meId: string; onChangeMe: () => void;
}) {
  const now = room.currentStageId === null ? room.stages.length : room.stages.findIndex((s) => s.id === room.currentStageId);
  const [picked, setPicked] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ task?: Task } | null>(null);
  const me = room.members.find((m) => m.id === meId)!;
  const role = room.roles.find((r) => r.memberId === meId);
  const view = room.stages.find((s) => s.id === picked) ?? room.stages[Math.min(now, room.stages.length - 1)];
  const inStage = (id: string | null) => room.tasks.filter((t) => t.stageId === id);
  const tasks = inStage(view.id);
  const mine = room.tasks.filter((t) => t.memberId === meId && t.stageId === room.currentStageId);
  const stuck = inStage(room.currentStageId).filter((t) => t.status === "stuck" && t.memberId !== meId);
  const left = inStage(room.currentStageId).filter((t) => t.status !== "done").length;
  const allDone = inStage(room.currentStageId).length > 0 && left === 0;
  const days = diffDays(today(), room.deadline);

  const move = async (dir: 1 | -1) => {
    if (dir === 1 && left > 0 && !confirm(`完了していないタスクが${left}個あります。次の段階へ進みますか？`)) return;
    if (dir === -1 && !confirm("前の段階に戻しますか？ 全員の画面が戻ります。")) return;
    if (await act({ type: "moveStage", from: room.currentStageId, dir })) setPicked(null);
  };

  return (
    <>
      <div className="row head">
        <h1>{room.name}</h1>
        <p><strong>最終締切まで {days > 0 ? `あと${days}日` : days === 0 ? "今日" : `${-days}日過ぎています`}</strong>
          <br /><span className="sub">次の集まり {shortTime(room.nextMeeting)}</span></p>
      </div>
      {error && !dialog && <ErrorText>{error}</ErrorText>}

      <section className="card" aria-label="チームの進捗">
        <h2>チームの進捗</h2>
        <div className="stages">
          {room.stages.map((s, i) => {
            const list = inStage(s.id);
            return (
              <button key={s.id} aria-pressed={s.id === view.id} className={i < now ? "past" : i === now ? "now" : ""} onClick={() => setPicked(s.id)}>
                <b>{i < now ? "✓ " : ""}{s.name}</b>
                <small>{i < now ? "完了" : i === now ? `今ここ ${list.filter((t) => t.status === "done").length}/${list.length}` : `〜${short(s.due)}`}</small>
              </button>
            );
          })}
        </div>
        {now === room.stages.length && <p className="notice good">全部の段階が終わりました。おつかれさまでした！</p>}
        {stuck.map((t) => <p className="notice" key={t.id}>「{t.title}」で困っている人がいます。一緒に見てみよう</p>)}
      </section>

      <div className="cols">
        <section className="card">
          <div className="row"><h2>{view.id === room.currentStageId ? "今の段階：" : ""}{view.name}</h2><span className="sub">{short(view.due)}まで</span></div>
          {view.goal && <p className="sub">ゴール：{view.goal}</p>}
          {tasks.length === 0 && <p className="empty">まだタスクがありません。「タスクを追加」から、やることを書き出そう。</p>}
          <ul className="tasks">
            {tasks.map((t) => {
              const who = room.members.find((m) => m.id === t.memberId);
              return (
                <li key={t.id} className={t.status === "done" ? "done" : ""}>
                  <button className="task-name" onClick={() => setDialog({ task: t })} aria-label={`${t.title}を編集`}>
                    {t.status === "done" && "✓ "}{t.title}
                  </button>
                  {who ? <span className="who"><Person member={who} members={room.members} />
                    {/* 「困ってる」は一覧では出さず、名指しに見えないようにする */}
                    <span className="status">{LABEL[t.status === "stuck" ? "doing" : t.status]}</span></span>
                    : <button className="btn primary small" onClick={() => act({ type: "claimTask", id: t.id, memberId: meId })}>やる</button>}
                </li>
              );
            })}
          </ul>
          <div className="actions">
            <button className="btn" onClick={() => setDialog({})}>タスクを追加</button>
            {view.id === room.currentStageId && <button className={`btn ${allDone ? "good" : ""}`} onClick={() => move(1)}>{now === room.stages.length - 1 ? "全部完了にする" : "次の段階へ進む"}</button>}
            {now > 0 && <button className="btn quiet" onClick={() => move(-1)}>前の段階に戻す</button>}
          </div>
        </section>

        <div className="side">
          <section className="card">
            <h2>あなたのタスク</h2>
            {mine.length === 0 && <p className="empty">今の段階では、まだありません。「やる」から選べます。</p>}
            {mine.map((t) => (
              <div className="mine" key={t.id}>
                <b>{t.title}</b> <span className="sub">{short(t.due)}まで</span>
                <div className="statuses">
                  {(Object.keys(LABEL) as Status[]).map((s) => (
                    <button key={s} aria-pressed={t.status === s} className={`btn small s-${s}`} onClick={() => act({ type: "setStatus", id: t.id, status: s })}>{LABEL[s]}</button>
                  ))}
                </div>
                {t.status === "stuck" && <p className="sub">ほかの人の画面に、タスクの名前だけ知らせています。</p>}
                {t.status !== "done" && <a className="sub" href={taskCalendarUrl(t.title, t.due, room.name)} target="_blank" rel="noreferrer">締切をカレンダーに追加</a>}
              </div>
            ))}
          </section>
          {role && <section className="card"><p className="sub">集まりの時の、{me.name}さんの役割</p><h2>{role.name}</h2><p>{role.tip}</p></section>}
          <section className="card stack">
            {room.slideUrl ? <a className="btn" href={room.slideUrl} target="_blank" rel="noreferrer">スライドを開く</a>
              : <Link className="btn" href={`/room/${room.code}/settings`}>スライドを登録する</Link>}
            <Link className="btn primary" href={`/room/${room.code}/end`}>集まりを終える</Link>
          </section>
        </div>
      </div>

      <details className="card"><summary>この班の課題</summary>
        <dl><dt>ターゲット</dt><dd>{room.issue.target}</dd><dt>目標</dt><dd>{room.issue.goal}</dd><dt>目的</dt><dd>{room.issue.purpose}</dd></dl>
      </details>
      <p className="foot"><Link href={`/room/${room.code}/settings`}>部屋の設定</Link>
        <button className="link" onClick={onChangeMe}>{me.name}さんではない（名前を選び直す）</button></p>
      {dialog && <TaskDialog room={room} act={act} error={error} task={dialog.task} stageId={view.id} onClose={() => setDialog(null)} />}
    </>
  );
}
