"use client";
import { useEffect, useRef, useState } from "react";
import type { Issue, Member, Role, Room, Stage } from "@/lib/types";
import type { Act } from "@/lib/useRoom";
import { ROLE_PRESETS, spreadDues, tipOf } from "@/lib/presets";
import { today } from "@/lib/dates";

// 最初の設定と、後からの変更の両方で使うフォーム
type Props = { room: Room; act: Act; label: string; onDone: () => void };

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function RolesForm({ room, act, label, onDone }: Props) {
  const { members } = room;
  const [roles, setRoles] = useState<Role[]>(room.roles);
  const [spin, setSpin] = useState<Record<string, Member> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const rest = members.filter((m) => !roles.some((r) => r.memberId === m.id));
  const change = (id: string, p: Partial<Role>) => setRoles((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)));

  const roulette = () => {
    const open = roles.filter((r) => !r.memberId);
    const result = shuffle(rest);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let n = 0;
    const step = () => {
      if (still || n >= 22) {
        setSpin(null);
        setRoles((rs) => rs.map((r) => {
          const i = open.findIndex((o) => o.id === r.id);
          return i < 0 ? r : { ...r, memberId: result[i].id };
        }));
        return;
      }
      setSpin(Object.fromEntries(open.map((o, i) => [o.id, rest[(n + i) % rest.length]])));
      n++;
      timer.current = setTimeout(step, 60 + n * n * 0.5); // だんだん遅くする
    };
    step();
  };

  return (
    <form onSubmit={async (e) => { e.preventDefault(); if (await act({ type: "setRoles", roles })) onDone(); }}>
      <h1>役割を決める</h1>
      <p className="sub">やりたい役割がある人は選ぶ。決まらない分はルーレットで決める。</p>
      <datalist id="role-names">{ROLE_PRESETS.map((r) => <option key={r.name} value={r.name} />)}</datalist>
      {roles.map((r, i) => (
        <div className={`role ${spin?.[r.id] ? "spinning" : ""}`} key={r.id}>
          <input aria-label={`${i + 1}つ目の役割の名前`} list="role-names" maxLength={20} value={r.name} required
            onChange={(e) => change(r.id, { name: e.target.value, tip: tipOf(e.target.value) })} />
          {spin?.[r.id] ? (
            <span className="spin-name">{spin[r.id].name}さん</span>
          ) : (
            <select aria-label={`${r.name}の担当`} value={r.memberId ?? ""} disabled={!!spin}
              onChange={(e) => change(r.id, { memberId: e.target.value || null })}>
              <option value="">まだ決めない</option>
              {members.filter((m) => m.id === r.memberId || rest.includes(m)).map((m) => (
                <option key={m.id} value={m.id}>{m.name}さん</option>
              ))}
            </select>
          )}
          <p className="sub">{r.tip}</p>
        </div>
      ))}
      <div className="actions">
        <button type="button" className="btn warm" disabled={!!spin || rest.length === 0} onClick={roulette}>
          残りをルーレットで決める
        </button>
        <button type="button" className="btn" disabled={!!spin} onClick={() => setRoles((rs) => rs.map((r) => ({ ...r, memberId: null })))}>
          担当を空に戻す
        </button>
        <button className="btn primary end" disabled={!!spin || rest.length > 0}>{label}</button>
      </div>
    </form>
  );
}

const QUESTIONS: { key: keyof Issue; label: string; hint: string }[] = [
  { key: "target", label: "ターゲット：誰に幸せになってほしい？", hint: "例：グループワークで動けない学生" },
  { key: "goal", label: "目標：最終的にどんな状態になっていたい？", hint: "例：自分の役割を持って参加できる" },
  { key: "purpose", label: "目的：なぜこの課題を解決したい？", hint: "例：全員の力で作業の質を上げるため" },
];

export function IssueForm({ room, act, label, onDone }: Props) {
  const [issue, setIssue] = useState(room.issue);
  return (
    <form onSubmit={async (e) => { e.preventDefault(); if (await act({ type: "setIssue", issue })) onDone(); }}>
      <h1>課題を決める</h1>
      {QUESTIONS.map((q) => (
        <label className="field" key={q.key}>
          {q.label}
          <input value={issue[q.key]} placeholder={q.hint} maxLength={100} required
            onChange={(e) => setIssue({ ...issue, [q.key]: e.target.value })} />
        </label>
      ))}
      <div className="actions"><button className="btn primary end">{label}</button></div>
    </form>
  );
}

export function ScheduleForm({ room, act, label, onDone }: Props) {
  const [deadline, setDeadline] = useState(room.deadline);
  const [stages, setStages] = useState<Stage[]>(room.stages);
  const first = room.setup !== "done";
  const change = (id: string, p: Partial<Stage>) => setStages((ss) => ss.map((s) => (s.id === id ? { ...s, ...p } : s)));
  const spread = (list: Stage[], d: string) => (d ? spreadDues(list, today(), d) : list);

  return (
    <form onSubmit={async (e) => { e.preventDefault(); if (await act({ type: "setSchedule", deadline, stages })) onDone(); }}>
      <h1>スケジュールを決める</h1>
      <label className="field">
        最終締切
        <input type="date" value={deadline} min={first ? today() : undefined} required
          onChange={(e) => { setDeadline(e.target.value); if (first) setStages((s) => spread(s, e.target.value)); }} />
      </label>
      <p className="sub">{first ? "最終締切を選ぶと、各段階の期限が自動で入る。後から直してもよい。" : "期限を入れ直したい時は「均等に割り直す」を押す。"}</p>
      {stages.map((s, i) => (
        <fieldset className="stage-edit" key={s.id}>
          <legend>段階 {i + 1}</legend>
          <input aria-label="段階の名前" value={s.name} maxLength={12} required placeholder="段階の名前" onChange={(e) => change(s.id, { name: e.target.value })} />
          <input aria-label="ゴール" value={s.goal} maxLength={60} placeholder="ゴール（何ができたら終わり？）" onChange={(e) => change(s.id, { goal: e.target.value })} />
          <input aria-label="期限" type="date" value={s.due} required onChange={(e) => change(s.id, { due: e.target.value })} />
          <button type="button" className="btn small" disabled={stages.length === 1} aria-label={`${s.name || `段階${i + 1}`}を削除`}
            onClick={() => setStages((ss) => ss.filter((x) => x.id !== s.id))}>削除</button>
        </fieldset>
      ))}
      <div className="actions">
        <button type="button" className="btn" disabled={stages.length >= 8}
          onClick={() => setStages((ss) => [...ss, { id: `stage${Date.now()}`, name: "", goal: "", due: deadline }])}>段階を追加</button>
        <button type="button" className="btn" disabled={!deadline} onClick={() => setStages((s) => spread(s, deadline))}>均等に割り直す</button>
        <button className="btn primary end">{label}</button>
      </div>
    </form>
  );
}
