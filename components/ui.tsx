"use client";
import Link from "next/link";
import type { Member } from "@/lib/types";

const COLORS = ["#c2492f", "#7a4fb5", "#0f7a6b", "#a85a12", "#1f66c1", "#a83a6b", "#4d6b1f", "#55606b"];

export function Person({ member, members }: { member: Member; members: Member[] }) {
  const i = members.findIndex((m) => m.id === member.id);
  return (
    <span className="person">
      <span className="avatar" style={{ background: COLORS[i % COLORS.length] }} aria-hidden>
        {[...member.name][0]}
      </span>
      {member.name}さん
    </span>
  );
}

/** 入力係を順番に回すための表示 */
export function Turn({ members, index }: { members: Member[]; index: number }) {
  return (
    <p className="turn">
      ここは <Person member={members[index % members.length]} members={members} /> が入力しよう
    </p>
  );
}

export function ErrorText({ children }: { children: string }) {
  return (
    <p className="error" role="alert">
      {children}
    </p>
  );
}

export function Frame({ title, code, children }: { title?: string; code?: string; children: React.ReactNode }) {
  return (
    <>
      <header className="bar">
        <Link href={code ? `/room/${code}` : "/"}>{title ?? "グループワークアプリ（仮）"}</Link>
        {code && <span>部屋コード {code}</span>}
      </header>
      <main>{children}</main>
    </>
  );
}

/** 読み込み中・見つからない時の画面 */
export function Loading({ notFound, offline }: { notFound: boolean; offline: boolean }) {
  return (
    <Frame>
      <div className="narrow">
        {notFound ? (
          <>
            <h1>この部屋は見つかりません</h1>
            <p>部屋コードが合っているか確認してください。</p>
            <p><Link className="btn primary" href="/">トップに戻る</Link></p>
          </>
        ) : (
          <p>{offline ? "つながりません。通信を確認してください" : "読み込んでいます…"}</p>
        )}
      </div>
    </Frame>
  );
}
