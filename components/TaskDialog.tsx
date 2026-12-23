"use client";
import { useEffect, useRef, useState } from "react";
import type { Room, Task, TaskInput } from "@/lib/types";
import type { Act } from "@/lib/useRoom";
import { ErrorText } from "./ui";

/** タスクの追加・編集の小窓。task がなければ追加 */
export function TaskDialog({ room, act, error, task, stageId, onClose }: {
  room: Room; act: Act; error: string; task?: Task; stageId: string; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const dueOf = (id: string) => room.stages.find((s) => s.id === id)?.due ?? "";
  const [t, setT] = useState<TaskInput>(task ?? { stageId, title: "", memberId: null, due: dueOf(stageId) });
  const [tried, setTried] = useState(false);
  useEffect(() => ref.current?.showModal(), []);

  const save = async () => {
    setTried(true);
    if (await act(task ? { type: "updateTask", id: task.id, task: t } : { type: "addTask", task: t })) onClose();
  };
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="task-title">
      <form onSubmit={(e) => { e.preventDefault(); save(); }}>
        <h2 id="task-title">{task ? "タスクを編集" : "タスクを追加"}</h2>
        <label className="field">やること
          <input autoFocus value={t.title} maxLength={60} required placeholder="例：先行研究を探す" onChange={(e) => setT({ ...t, title: e.target.value })} />
        </label>
        <label className="field">段階
          <select value={t.stageId} onChange={(e) => setT({ ...t, stageId: e.target.value, due: t.due === dueOf(t.stageId) ? dueOf(e.target.value) : t.due })}>
            {room.stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label className="field">担当
          <select value={t.memberId ?? ""} onChange={(e) => setT({ ...t, memberId: e.target.value || null })}>
            <option value="">まだ決めない</option>
            {room.members.map((m) => <option key={m.id} value={m.id}>{m.name}さん</option>)}
          </select>
        </label>
        <label className="field">締切
          <input type="date" value={t.due} required onChange={(e) => setT({ ...t, due: e.target.value })} />
        </label>
        {tried && error && <ErrorText>{error}</ErrorText>}
        <div className="actions">
          {task && <button type="button" className="btn" onClick={async () => {
            if (confirm(`「${task.title}」を削除しますか？`)) { setTried(true); if (await act({ type: "deleteTask", id: task.id })) onClose(); }
          }}>削除</button>}
          <button type="button" className="btn end" onClick={onClose}>やめる</button>
          <button className="btn primary">保存</button>
        </div>
      </form>
    </dialog>
  );
}
