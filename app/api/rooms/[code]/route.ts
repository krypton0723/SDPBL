import { UserError } from "@/lib/actions";
import { getRoom, updateRoom } from "@/lib/store";
import type { Action } from "@/lib/types";

type Ctx = { params: Promise<{ code: string }> };
const notFound = () => Response.json({ error: "この部屋コードは見つかりません" }, { status: 404 });

export async function GET(_req: Request, { params }: Ctx) {
  const room = await getRoom((await params).code.toUpperCase());
  return room ? Response.json(room) : notFound();
}

export async function POST(req: Request, { params }: Ctx) {
  try {
    const action = (await req.json()) as Action;
    const room = await updateRoom((await params).code.toUpperCase(), action);
    return room ? Response.json(room) : notFound();
  } catch (e) {
    if (e instanceof UserError) return Response.json({ error: e.message }, { status: 400 });
    console.error(e);
    return Response.json({ error: "保存できませんでした。もう一度試してください" }, { status: 500 });
  }
}
