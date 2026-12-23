"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Action, Room } from "./types";

const POLL_MS = 3000;

/** 部屋を読み込み、3秒ごとに読み直して、ほかの人の変更を反映する */
export function useRoom(code: string) {
  const [room, setRoom] = useState<Room | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState("");
  // 保存より前に始まった読み直しの結果で、画面が古い状態に戻るのを防ぐ
  const seq = useRef(0);

  useEffect(() => {
    let stop = false;
    const read = async () => {
      const mine = seq.current;
      try {
        const res = await fetch(`/api/rooms/${code}`, { cache: "no-store" });
        if (stop || mine !== seq.current) return;
        if (res.status === 404) return setNotFound(true);
        if (!res.ok) return setOffline(true);
        const next = (await res.json()) as Room;
        if (stop || mine !== seq.current) return;
        setOffline(false);
        setRoom((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
      } catch {
        if (!stop) setOffline(true);
      }
    };
    read();
    const timer = setInterval(() => document.visibilityState === "visible" && read(), POLL_MS);
    document.addEventListener("visibilitychange", read);
    return () => {
      stop = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", read);
    };
  }, [code]);

  /** 操作を保存する。成功したら新しい部屋、失敗したら null を返す */
  const act = useCallback(
    async (action: Action): Promise<Room | null> => {
      seq.current++;
      setError("");
      try {
        const res = await fetch(`/api/rooms/${code}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(action),
        });
        const body = await res.json();
        seq.current++;
        if (!res.ok) {
          setError(body.error);
          return null;
        }
        setRoom(body);
        return body;
      } catch {
        setError("保存できませんでした。通信を確認して、もう一度押してください");
        return null;
      }
    },
    [code],
  );

  return { room, notFound, offline, error, act };
}
export type Act = ReturnType<typeof useRoom>["act"];
