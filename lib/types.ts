export type Status = "todo" | "doing" | "stuck" | "done";

export type Member = { id: string; name: string };
export type Role = { id: string; name: string; tip: string; memberId: string | null };
export type Stage = { id: string; name: string; goal: string; due: string };
export type Issue = { target: string; goal: string; purpose: string };
export type Task = {
  id: string;
  stageId: string;
  title: string;
  memberId: string | null;
  due: string;
  status: Status;
};

export type Room = {
  code: string;
  name: string;
  members: Member[];
  roles: Role[];
  issue: Issue;
  deadline: string;
  stages: Stage[];
  /** 今の段階。全部終わったら null */
  currentStageId: string | null;
  tasks: Task[];
  /** "2027-01-02T13:00" の形。未定なら空 */
  nextMeeting: string;
  slideUrl: string;
  /** 最初の設定がどこまで進んだか */
  setup: "roles" | "issue" | "schedule" | "done";
};

export type TaskInput = Pick<Task, "stageId" | "title" | "memberId" | "due">;

/** 部屋への操作は全部ここに集める。サーバー側の lib/actions.ts が処理する */
export type Action =
  | { type: "setRoles"; roles: Role[] }
  | { type: "setIssue"; issue: Issue }
  | { type: "setSchedule"; deadline: string; stages: Stage[] }
  | { type: "addTask"; task: TaskInput }
  | { type: "updateTask"; id: string; task: TaskInput }
  | { type: "deleteTask"; id: string }
  | { type: "claimTask"; id: string; memberId: string }
  | { type: "setStatus"; id: string; status: Status }
  | { type: "assignRest" }
  | { type: "moveStage"; from: string | null; dir: 1 | -1 }
  | { type: "setMeeting"; at: string }
  | { type: "setSlideUrl"; url: string };
