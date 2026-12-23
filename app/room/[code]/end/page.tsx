"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ErrorText, Frame, Loading, Person } from "@/components/ui";
import { TaskDialog } from "@/components/TaskDialog";
import { useMe } from "@/lib/useMe";
import { useRoom } from "@/lib/useRoom";
import { meetingCalendarUrl, taskCalendarUrl } from "@/lib/calendar";
import { short, today } from "@/lib/dates";
import type { Task } from "@/lib/types";

export default function EndMeeting() {
  const code = String(useParams().code).toUpperCase();
  const { room, notFound, offline, error, act } = useRoom(code);
  const [me] = useMe(code);
  const [dialog, setDialog] = useState<{ task?: Task } | null>(null);
  if (!room) return <Loading notFound={notFound} offline={offline} />;

  const stage = room.stages.find((s) => s.id === room.currentStageId);
  const tasks = room.tasks.filter((t) => t.stageId === room.currentStageId && t.status !== "done");
  const open = tasks.filter((t) => !t.memberId).length;
  const mine = tasks.filter((t) => t.memberId === me);
  return (
    <Frame title={room.name} code={code}>
      <div className="narrow">
        <h1>集まりを終える</h1>
        {error && !dialog && <ErrorText>{error}</ErrorText>}
        <label className="field">1. 次の集まりを決める
          <input key={room.nextMeeting} type="datetime-local" defaultValue={room.nextMeeting} min={`${today()}T00:00`}
            onBlur={(e) => e.target.value !== room.nextMeeting && act({ type: "setMeeting", at: e.target.value })} />
        </label>

        <h2>2. 次回までの担当を決める</h2>
        {stage ? <>
          <p className="sub">今の段階：{stage.name}（{short(stage.due)}まで）</p>
          {tasks.length === 0 && <p className="empty">残っているタスクはありません。次回までにやることがあれば追加しよう。</p>}
          <ul className="tasks">
            {tasks.map((t) => {
              const who = room.members.find((m) => m.id === t.memberId);
              return <li key={t.id}><button className="task-name" aria-label={`${t.title}を編集`} onClick={() => setDialog({ task: t })}>{t.title}</button>
                <span className="who">{who ? <Person member={who} members={room.members} /> : "担当なし"}<span className="status">{short(t.due)}まで</span></span></li>;
            })}
          </ul>
          <div className="actions"><button className="btn" onClick={() => setDialog({})}>タスクを追加</button>
            <button className="btn warm" disabled={open === 0} onClick={() => act({ type: "assignRest" })}>残り{open}個を割り当てる</button></div>
          <p className="sub">担当の少ない人から順に割り当てます。タスクの名前を押すと、後から変えられます。</p>
        </> : <p>全部の段階が終わっています。</p>}

        <h2>3. 自分のカレンダーに追加する</h2>
        <p className="sub">開いた画面で「保存」を押すと登録されます。ここは全員、自分の端末で押そう。</p>
        <div className="stack">
          {room.nextMeeting && <a className="btn" href={meetingCalendarUrl(room.nextMeeting, room.name)} target="_blank" rel="noreferrer">次の集まりを追加</a>}
          {mine.map((t) => <a className="btn" key={t.id} href={taskCalendarUrl(t.title, t.due, room.name)} target="_blank" rel="noreferrer">「{t.title}」の締切を追加</a>)}
          {!room.nextMeeting && mine.length === 0 && <p className="empty">日時か自分のタスクが決まると、ここにボタンが出ます。</p>}
        </div>
        <div className="actions"><Link className="btn primary end" href={`/room/${code}`}>ホームに戻る</Link></div>
      </div>
      {dialog && stage && <TaskDialog room={room} act={act} error={error} task={dialog.task} stageId={stage.id} onClose={() => setDialog(null)} />}
    </Frame>
  );
}
