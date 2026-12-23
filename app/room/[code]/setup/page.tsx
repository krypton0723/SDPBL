"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { ErrorText, Frame, Loading, Turn } from "@/components/ui";
import { IssueForm, RolesForm, ScheduleForm } from "@/components/forms";
import { useRoom } from "@/lib/useRoom";
import type { Room } from "@/lib/types";

const STEPS = ["roles", "issue", "schedule"] as const;

export default function Setup() {
  const code = String(useParams().code).toUpperCase();
  const { room, notFound, offline, error, act } = useRoom(code);
  // 「戻る」で前の画面を見ている時だけ入る
  const [back, setBack] = useState<(typeof STEPS)[number] | null>(null);
  if (!room) return <Loading notFound={notFound} offline={offline} />;
  if (room.setup === "done") return <Finished room={room} />;

  const step = back ?? room.setup;
  const i = STEPS.indexOf(step);
  const next = () => setBack(back && STEPS[i + 1] !== room.setup ? STEPS[i + 1] : null);
  const props = { room, act, onDone: next, label: step === "schedule" ? "完成" : "次へ" };
  return (
    <Frame title={room.name} code={code}>
      <div className="narrow">
        <div className="row"><span className="sub">最初の設定 {i + 2}/4</span>
          {i > 0 && <button className="link" onClick={() => setBack(STEPS[i - 1])}>前の画面に戻る</button>}</div>
        <Turn members={room.members} index={i + 1} />
        {error && <ErrorText>{error}</ErrorText>}
        {step === "roles" && <RolesForm {...props} />}
        {step === "issue" && <IssueForm {...props} />}
        {step === "schedule" && <ScheduleForm {...props} />}
      </div>
    </Frame>
  );
}

function Finished({ room }: { room: Room }) {
  const router = useRouter();
  const url = `${window.location.origin}/room/${room.code}`;
  const local = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  const [qr, setQr] = useState("");
  const [note, setNote] = useState("");
  useEffect(() => {
    QRCode.toDataURL(url, { width: 440, margin: 2 }).then(setQr);
  }, [url]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setNote("コピーしました");
    } catch {
      setNote("コピーできませんでした。上のURLを選んでコピーしてください");
    }
  };
  return (
    <Frame title={room.name} code={room.code}>
      <div className="narrow finished">
        <h1>部屋が完成しました</h1>
        <p>部屋コード</p>
        <p className="code">{room.code}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr && !local && <img src={qr} alt="部屋を開くQRコード" width={220} height={220} />}
        <p className="url">{url}</p>
        {local && <p className="notice">このURLは、この端末でしか開けません。ほかの端末から参加する方法はREADMEにあります。</p>}
        <div className="actions center"><button className="btn" onClick={copy}>URLをコピー</button>
          <button className="btn primary" onClick={() => router.push(`/room/${room.code}`)}>この端末でも参加する</button></div>
        <p className="sub" aria-live="polite">{note}</p>
      </div>
    </Frame>
  );
}
