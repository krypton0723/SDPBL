"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorText, Frame } from "@/components/ui";

export default function NewRoom() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [members, setMembers] = useState(["", "", "", ""]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const n = members.length;

  const create = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/rooms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, members }) });
      const body = await res.json();
      if (res.ok) return router.push(`/room/${body.code}/setup`);
      setError(body.error);
    } catch {
      setError("つながりません。通信を確認してください");
    }
    setBusy(false);
  };
  return (
    <Frame>
      <form className="narrow" onSubmit={(e) => { e.preventDefault(); create(); }}>
        <p className="turn">最初の設定は、みんなで1台の端末を見ながら進めよう</p>
        <h1>部屋を作る</h1>
        <label className="field">部屋の名前
          <input value={name} maxLength={30} required placeholder="例：SDPBL 1班" onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="row field"><span>人数</span>
          <span className="counter">
            <button type="button" className="btn" aria-label="1人減らす" disabled={n <= 2} onClick={() => setMembers(members.slice(0, -1))}>−</button>
            <output>{n}人</output>
            <button type="button" className="btn" aria-label="1人増やす" disabled={n >= 8} onClick={() => setMembers([...members, ""])}>＋</button>
          </span>
        </div>
        <fieldset className="names"><legend>全員の名前（ニックネームでもOK）</legend>
          {members.map((m, i) => (
            <input key={i} aria-label={`${i + 1}人目の名前`} placeholder={`${i + 1}人目`} value={m} maxLength={12} required
              onChange={(e) => setMembers(members.map((x, j) => (j === i ? e.target.value : x)))} />
          ))}
        </fieldset>
        {error && <ErrorText>{error}</ErrorText>}
        <div className="actions"><button className="btn primary end" disabled={busy}>次へ</button></div>
      </form>
    </Frame>
  );
}
