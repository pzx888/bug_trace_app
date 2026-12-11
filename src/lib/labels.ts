import type { Severity, Status } from "./constants";

export const SEVERITY_LABEL: Record<Severity, string> = {
  low: "低",
  medium: "中",
  high: "高",
  critical: "紧急",
};

export const STATUS_LABEL: Record<Status, string> = {
  open: "待处理",
  in_progress: "处理中",
  resolved: "已解决",
  closed: "已关闭",
};

export const ERROR_TEXT: Record<string, string> = {
  title: "请填写标题，不超过 120 个字。",
  description: "请填写描述，不超过 5000 个字。",
  steps: "复现步骤请控制在 5000 个字以内。",
  severity: "请选择严重程度。",
  status: "请选择有效的状态。",
  note: "备注请控制在 2000 个字以内。",
  empty_update: "请更改状态，或写一条备注。",
  not_found: "没有找到这条缺陷。",
  invalid_json: "提交的内容无法读取。",
  too_large: "提交的内容过长。",
  cross_site: "这个请求被拒绝了。",
  save_failed: "没有保存成功，请再试一次。",
  unauthorized: "需要登录后才能继续。",
};

export function errorText(code: unknown): string {
  if (typeof code === "string" && ERROR_TEXT[code]) return ERROR_TEXT[code];
  return "没有完成这次操作，请再试一次。";
}

export function displayName(viewer: { name: string; email: string; kind: "person" | "key" }): string {
  const name = viewer.name.trim();
  const email = viewer.email.trim();
  const base = name || email || (viewer.kind === "key" ? "API 密钥" : "未命名成员");
  return Array.from(base).slice(0, 80).join("");
}

export function bugNumber(id: number): string {
  return `#${id.toString().padStart(3, "0")}`;
}

export function eventSummary(event: {
  kind: "created" | "status_changed" | "comment";
  fromStatus: Status | null;
  toStatus: Status | null;
}): string {
  if (event.kind === "created") return "提交了这条缺陷";
  if (event.kind === "comment") return "添加了备注";
  if (event.kind === "status_changed" && event.fromStatus && event.toStatus) {
    return `把状态从「${STATUS_LABEL[event.fromStatus]}」改为「${STATUS_LABEL[event.toStatus]}」`;
  }
  return "更新了这条缺陷";
}
