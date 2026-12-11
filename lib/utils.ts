import type { AppData, Grade, Learner, User } from "./types";

export const ksh = (n: number) => "KSh " + Math.round(n).toLocaleString("en-KE");

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-KE", { day: "2-digit", month: "short", year: "numeric" });

export const todayISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export const uid = (p = "id") => p + "-" + Math.random().toString(36).slice(2, 9);

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

/**
 * KNEC Junior School 8-point performance scale (CBE).
 * Kept in one place so it can be changed if KNEC revises the bands.
 */
export const PERFORMANCE_SCALE = [
  { code: "EE1", min: 90, max: 100, points: 8, label: "Exceptional", tone: "green" },
  { code: "EE2", min: 75, max: 89, points: 7, label: "Very Good", tone: "green" },
  { code: "ME1", min: 58, max: 74, points: 6, label: "Good", tone: "blue" },
  { code: "ME2", min: 41, max: 57, points: 5, label: "Fair", tone: "blue" },
  { code: "AE1", min: 31, max: 40, points: 4, label: "Needs Improvement", tone: "amber" },
  { code: "AE2", min: 21, max: 30, points: 3, label: "Below Average", tone: "amber" },
  { code: "BE1", min: 11, max: 20, points: 2, label: "Well Below Average", tone: "red" },
  { code: "BE2", min: 0, max: 10, points: 1, label: "Minimal", tone: "red" },
] as const;

export type Level = (typeof PERFORMANCE_SCALE)[number];

export function levelOf(score: number): Level {
  const s = Math.round(score);
  return PERFORMANCE_SCALE.find((l) => s >= l.min && s <= l.max) ?? PERFORMANCE_SCALE[7];
}

export function remarkFor(score: number): string {
  const l = levelOf(score);
  if (l.points >= 7) return "Excellent work, keep it up.";
  if (l.points >= 5) return "Good progress, aim higher.";
  if (l.points >= 3) return "More effort and practice needed.";
  return "Requires close support and follow-up.";
}

export function streamLabel(data: AppData, streamId: string) {
  const s = data.streams.find((x) => x.id === streamId);
  return s ? `Grade ${s.grade} ${s.name}` : "—";
}

export function gradeOf(data: AppData, l: Learner): Grade {
  return data.streams.find((s) => s.id === l.streamId)?.grade ?? 7;
}

export function termFee(data: AppData, grade: Grade) {
  return data.feeItems.reduce((a, f) => a + (f.amounts[grade] ?? 0), 0);
}

export function paidBy(data: AppData, learnerId: string) {
  const { currentTerm, currentYear } = data.settings;
  return data.payments
    .filter((p) => p.learnerId === learnerId && p.term === currentTerm && p.year === currentYear)
    .reduce((a, p) => a + p.amount, 0);
}

export function balanceOf(data: AppData, l: Learner) {
  return termFee(data, gradeOf(data, l)) - paidBy(data, l.id);
}

export function childrenOf(data: AppData, user: User | null) {
  if (!user?.guardianId) return [];
  return data.learners.filter((l) => l.guardianIds.includes(user.guardianId!) && l.status === "active");
}

export function myAssignments(data: AppData, user: User | null) {
  if (!user?.staffId) return [];
  return data.assignments.filter((a) => a.teacherId === user.staffId);
}

export function myStreamIds(data: AppData, user: User | null) {
  const ids = new Set(myAssignments(data, user).map((a) => a.streamId));
  data.streams.filter((s) => s.classTeacherId === user?.staffId).forEach((s) => ids.add(s.id));
  return [...ids];
}

export function subjectName(data: AppData, id: string) {
  return data.subjects.find((s) => s.id === id)?.name ?? id;
}

export function staffName(data: AppData, id?: string) {
  return data.staff.find((s) => s.id === id)?.name ?? "—";
}

export function downloadCSV(filename: string, rows: (string | number)[][]) {
  const csv = rows
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function mpesaRef() {
  const c = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789";
  let s = "T";
  for (let i = 0; i < 9; i++) s += c[Math.floor(Math.random() * c.length)];
  return s;
}
