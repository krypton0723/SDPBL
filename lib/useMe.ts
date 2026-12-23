"use client";
import { useCallback, useSyncExternalStore } from "react";

// タブごとに別の人になれるように sessionStorage を先に見る（1台のPCで4人分を試せる）。
// 次に開いた時のために、最後に選んだ名前は localStorage にも残す。
const listeners = new Set<() => void>();
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};
const read = (key: string) => {
  try {
    return sessionStorage.getItem(key) ?? localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
};

/** この端末を使っている人のメンバーID。まだ選んでいなければ空 */
export function useMe(code: string): [string, (id: string) => void] {
  const key = `groupwork:${code}`;
  const me = useSyncExternalStore(subscribe, () => read(key), () => "");
  const setMe = useCallback(
    (id: string) => {
      try {
        sessionStorage.setItem(key, id);
        if (id) localStorage.setItem(key, id);
        else localStorage.removeItem(key);
      } catch {}
      listeners.forEach((f) => f());
    },
    [key],
  );
  return [me, setMe];
}
