"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorText, Frame } from "@/components/ui";

export default function Top() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const join = async () => {
    const c = code.normalize("NFKC").trim().toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(c)) return setError("部屋コードは4文字の英数字です");
    try {
      const res = await fetch(`/api/rooms/${c}`, { cache: "no-store" });
      if (res.ok) router.push(`/room/${c}`);
      else setError((await res.json()).error);
    } catch {
      setError("つながりません。通信を確認してください");
    }
  };
  return (
    <Frame>
      <div className="narrow top">
        <h1>グループワークアプリ（仮）</h1>
        <p>役割も、計画も、今どこまで進んだかも、1つの部屋で。</p>
        <Link className="btn primary big" href="/new">部屋を作る</Link>
        <form className="join" noValidate onSubmit={(e) => { e.preventDefault(); join(); }}>
          <label htmlFor="code">部屋コードを持っている人</label>
          <div><input id="code" value={code} placeholder="A7K2" autoComplete="off" onChange={(e) => { setCode(e.target.value); setError(""); }} />
            <button className="btn">参加する</button></div>
          {error && <ErrorText>{error}</ErrorText>}
        </form>
      </div>
    </Frame>
  );
}
