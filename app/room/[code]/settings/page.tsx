"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ErrorText, Frame, Loading } from "@/components/ui";
import { IssueForm, RolesForm, ScheduleForm } from "@/components/forms";
import { useRoom } from "@/lib/useRoom";

const TEMPLATE = process.env.NEXT_PUBLIC_SLIDE_TEMPLATE_URL;

export default function Settings() {
  const code = String(useParams().code).toUpperCase();
  const { room, notFound, offline, error, act } = useRoom(code);
  const [part, setPart] = useState<"roles" | "issue" | "schedule" | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [note, setNote] = useState("");
  if (!room) return <Loading notFound={notFound} offline={offline} />;

  const props = { room, act, label: "保存", onDone: () => { setPart(null); setNote("保存しました"); } };
  return (
    <Frame title={room.name} code={code}>
      <div className="narrow">
        {error && <ErrorText>{error}</ErrorText>}
        {part === "roles" && <RolesForm {...props} />}
        {part === "issue" && <IssueForm {...props} />}
        {part === "schedule" && <ScheduleForm {...props} />}
        {part ? <button className="link" onClick={() => setPart(null)}>保存せずに戻る</button> : <>
          <h1>部屋の設定</h1>
          <p className="saved" aria-live="polite">{note}</p>
          <h2>スライド</h2>
          {TEMPLATE && <p><a className="btn" href={TEMPLATE} target="_blank" rel="noreferrer">ひな形からスライドを作る</a></p>}
          <form onSubmit={async (e) => { e.preventDefault(); setNote(""); if (await act({ type: "setSlideUrl", url: url ?? room.slideUrl })) { setUrl(null); setNote("保存しました"); } }}>
            <label className="field">スライドの共有URL
              <input type="url" value={url ?? room.slideUrl} placeholder="https://docs.google.com/presentation/…" onChange={(e) => setUrl(e.target.value)} />
            </label>
            <p className="sub">スライドは、班の全員が編集できるように共有しておこう。</p>
            <div className="actions"><button className="btn primary end">URLを保存</button></div>
          </form>
          <h2>最初に決めたこと</h2>
          <div className="stack">
            <button className="btn" onClick={() => { setNote(""); setPart("roles"); }}>役割を変更</button>
            <button className="btn" onClick={() => { setNote(""); setPart("issue"); }}>課題を変更</button>
            <button className="btn" onClick={() => { setNote(""); setPart("schedule"); }}>スケジュールを変更</button>
          </div>
          <p className="foot"><Link href={`/room/${code}`}>ホームに戻る</Link><Link href={`/room/${code}/setup`}>部屋コードを表示</Link></p>
        </>}
      </div>
    </Frame>
  );
}
