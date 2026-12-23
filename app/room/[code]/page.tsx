"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Frame, Loading } from "@/components/ui";
import { Home } from "@/components/Home";
import { useMe } from "@/lib/useMe";
import { useRoom } from "@/lib/useRoom";

export default function RoomPage() {
  const code = String(useParams().code).toUpperCase();
  const { room, notFound, offline, error, act } = useRoom(code);
  const [me, setMe] = useMe(code);
  const [pick, setPick] = useState("");

  if (!room) return <Loading notFound={notFound} offline={offline} />;
  if (room.setup !== "done")
    return (
      <Frame title={room.name} code={code}><div className="narrow">
        <h1>この部屋は、まだ設定の途中です</h1>
        <p>設定が終わると、この画面は自動で切り替わります。</p>
        <p><Link className="btn primary" href={`/room/${code}/setup`}>設定の続きをする</Link></p>
      </div></Frame>
    );
  if (!room.members.some((m) => m.id === me))
    return (
      <Frame title={room.name} code={code}><div className="narrow">
        <h1>自分の名前を選ぶ</h1>
        <div className="pick">
          {room.members.map((m) => <button key={m.id} className={`btn ${pick === m.id ? "good" : ""}`} aria-pressed={pick === m.id} onClick={() => setPick(m.id)}>{m.name}さん</button>)}
        </div>
        <button className="btn primary big" disabled={!pick} onClick={() => setMe(pick)}>この名前で入る</button>
      </div></Frame>
    );
  return (
    <Frame title={room.name} code={code}>
      {offline && <p className="notice">つながっていません。表示が古いかもしれません。</p>}
      <Home room={room} act={act} error={error} meId={me} onChangeMe={() => { setPick(""); setMe(""); }} />
    </Frame>
  );
}
