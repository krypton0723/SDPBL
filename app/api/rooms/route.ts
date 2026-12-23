import { text, UserError } from "@/lib/actions";
import { createRoom } from "@/lib/store";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = text(body?.name, "部屋の名前", 30);
    const list: unknown[] = Array.isArray(body?.members) ? body.members : [];
    if (list.length < 2 || list.length > 8) throw new UserError("人数は2〜8人にしてください");
    const members = list.map((m, i) => text(m, `${i + 1}人目の名前`, 12));
    if (new Set(members).size !== members.length) throw new UserError("同じ名前の人がいます。区別できる名前にしてください");
    return Response.json(await createRoom(name, members));
  } catch (e) {
    if (e instanceof UserError) return Response.json({ error: e.message }, { status: 400 });
    console.error(e);
    return Response.json({ error: "部屋を作れませんでした。もう一度試してください" }, { status: 500 });
  }
}
