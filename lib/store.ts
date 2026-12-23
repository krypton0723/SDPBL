import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { Action, Room } from "./types";
import { applyAction } from "./actions";
import { defaultRoles, defaultStages } from "./presets";

/**
 * データの保存場所。今は手元のファイル data/rooms.json に保存する。
 * Supabaseに替える時は、このファイルの3つの関数の中身だけを書き換える。
 */
const FILE = path.join(process.cwd(), "data", "rooms.json");
type Rooms = Record<string, Room>;

function load(): Rooms {
  return fs.existsSync(FILE) ? (JSON.parse(fs.readFileSync(FILE, "utf8")) as Rooms) : {};
}
function save(rooms: Rooms) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(`${FILE}.tmp`, JSON.stringify(rooms, null, 2));
  fs.renameSync(`${FILE}.tmp`, FILE);
}

// 読み間違えやすい文字（0とO、1とI）は使わない
const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () =>
  Array.from({ length: 4 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join("");

export async function createRoom(name: string, memberNames: string[]): Promise<Room> {
  const rooms = load();
  let code = newCode();
  while (rooms[code]) code = newCode();
  const room: Room = {
    code,
    name,
    members: memberNames.map((n, i) => ({ id: `m${i + 1}`, name: n })),
    roles: defaultRoles(memberNames.length),
    issue: { target: "", goal: "", purpose: "" },
    deadline: "",
    stages: defaultStages(),
    currentStageId: null,
    tasks: [],
    nextMeeting: "",
    slideUrl: "",
    setup: "roles",
  };
  save({ ...rooms, [code]: room });
  return room;
}

export async function getRoom(code: string): Promise<Room | null> {
  const rooms = load();
  return Object.hasOwn(rooms, code) ? rooms[code] : null;
}

export async function updateRoom(code: string, action: Action): Promise<Room | null> {
  const rooms = load();
  if (!Object.hasOwn(rooms, code)) return null;
  const room = applyAction(rooms[code], action);
  save({ ...rooms, [code]: room });
  return room;
}
