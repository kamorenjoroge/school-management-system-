"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { ROLE_LABEL, type Permission } from "@/lib/rbac";
import { Badge, Bar, Card, LevelBadge, PageHeader, Stat } from "@/components/ui";
import {
  balanceOf, childrenOf, fmtDate, gradeOf, ksh, levelOf, myAssignments, paidBy, staffName,
  streamLabel, subjectName, termFee, todayISO,
} from "@/lib/utils";
import type { AppData, User } from "@/lib/types";

/**
 * ONE universal dashboard. Each widget declares the permission it needs;
 * the page simply renders the widgets the signed-in role is allowed to see.
 */
interface Widget {
  id: string;
  perms: Permission[];
  span?: 1 | 2;
  render: (d: AppData, u: User) => React.ReactNode;
}

const WIDGETS: Widget[] = [
  { id: "school-stats", perms: ["learners.view"], span: 2, render: (d) => <SchoolStats d={d} /> },
  { id: "finance-stats", perms: ["fees.viewAll"], span: 2, render: (d) => <FinanceByGrade d={d} /> },
  { id: "teacher-stats", perms: ["marks.enter"], span: 2, render: (d, u) => <TeacherOverview d={d} u={u} /> },
  { id: "children", perms: ["fees.viewChildren"], span: 2, render: (d, u) => <ChildrenOverview d={d} u={u} /> },
  { id: "approvals", perms: ["marks.approve"], render: (d) => <PendingApprovals d={d} /> },
  { id: "recent-payments", perms: ["fees.viewAll"], render: (d) => <RecentPayments d={d} /> },
  { id: "attendance", perms: ["attendance.viewAll"], render: (d) => <AttendanceToday d={d} /> },
  { id: "kemis", perms: ["reports.view"], render: (d) => <KemisReadiness d={d} /> },
  { id: "homework", perms: ["homework.manage", "homework.viewChildren"], render: (d, u) => <HomeworkWidget d={d} u={u} /> },
  { id: "notices", perms: ["notices.view"], render: (d, u) => <NoticesWidget d={d} u={u} /> },
];

export default function DashboardPage() {
  const { data, user, can } = useStore();
  if (!user) return null;
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const visible = WIDGETS.filter((w) => can(...w.perms));

  return (
    <>
      <PageHeader
        title={`${greet}, ${user.name.split(" ")[0]}`}
        subtitle={`${ROLE_LABEL[user.role]} · Term ${data.settings.currentTerm}, ${data.settings.currentYear} · ${new Date().toLocaleDateString("en-KE", { weekday: "long", day: "numeric", month: "long" })}`}
      />
      <div className="grid g2">
        {visible.map((w) => (
          <div key={w.id} className={w.span === 2 ? "span2" : ""}>{w.render(data, user)}</div>
        ))}
      </div>
    </>
  );
}

/* ---------------- widgets ---------------- */

function SchoolStats({ d }: { d: AppData }) {
  const active = d.learners.filter((l) => l.status === "active");
  const teachers = d.staff.filter((s) => s.category === "teaching");
  const billed = active.reduce((a, l) => a + termFee(d, gradeOf(d, l)), 0);
  const collected = active.reduce((a, l) => a + paidBy(d, l.id), 0);
  const lastDay = [...new Set(d.attendance.map((a) => a.date))].sort().pop();
  const rec = d.attendance.filter((a) => a.date === lastDay);
  const present = rec.filter((a) => a.status !== "A").length;
  return (
    <div className="grid g4">
      <Stat label="Learners enrolled" value={active.length} sub={`${active.filter((l) => l.gender === "F").length} girls · ${active.filter((l) => l.gender === "M").length} boys`} icon="users" />
      <Stat label="Teaching staff" value={teachers.length} sub={`${teachers.filter((t) => t.employer === "TSC").length} TSC · ${teachers.filter((t) => t.employer === "BOM").length} BOM`} icon="briefcase" tone="blue" />
      <Stat label="Fees collected (term)" value={ksh(collected)} sub={`${Math.round((collected / billed) * 100)}% of ${ksh(billed)}`} icon="wallet" tone="green" />
      <Stat label="Attendance (last day)" value={rec.length ? `${Math.round((present / rec.length) * 100)}%` : "—"} sub={lastDay ? fmtDate(lastDay) : ""} icon="check" tone="amber" />
    </div>
  );
}

function FinanceByGrade({ d }: { d: AppData }) {
  const grades = [7, 8, 9] as const;
  return (
    <Card title="Fee collection by grade" action={<Link className="btn sm" href="/fees">Open fees</Link>}>
      <div className="grid g3">
        {grades.map((g) => {
          const ls = d.learners.filter((l) => l.status === "active" && gradeOf(d, l) === g);
          const billed = ls.length * termFee(d, g);
          const paid = ls.reduce((a, l) => a + paidBy(d, l.id), 0);
          const cleared = ls.filter((l) => balanceOf(d, l) <= 0).length;
          return (
            <div key={g}>
              <div className="row"><strong>Grade {g}</strong><span className="spacer" /><span className="muted small">{Math.round((paid / billed) * 100)}%</span></div>
              <div style={{ margin: "8px 0" }}><Bar value={paid} max={billed} /></div>
              <div className="small muted">{ksh(paid)} of {ksh(billed)}</div>
              <div className="small muted">{cleared}/{ls.length} learners fully paid · Balance {ksh(billed - paid)}</div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function TeacherOverview({ d, u }: { d: AppData; u: User }) {
  const mine = myAssignments(d, u);
  const cls = d.streams.filter((s) => s.classTeacherId === u.staffId);
  const current = d.assessments[d.assessments.length - 1];
  const status = (streamId: string, subjectId: string) =>
    d.submissions.find((s) => s.streamId === streamId && s.subjectId === subjectId && s.assessmentId === current.id)?.status ?? "not started";
  const pending = mine.filter((a) => status(a.streamId, a.subjectId) !== "approved" && status(a.streamId, a.subjectId) !== "submitted").length;
  return (
    <div className="grid g2">
      <Card title="My teaching allocation" action={<Link className="btn sm primary" href="/marks">Enter marks</Link>} pad={false}>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Class</th><th>Learning area</th><th>{current.name}</th></tr></thead>
            <tbody>
              {mine.map((a) => {
                const st = status(a.streamId, a.subjectId);
                return (
                  <tr key={a.id}>
                    <td>{streamLabel(d, a.streamId)}</td>
                    <td>{subjectName(d, a.subjectId)}</td>
                    <td><Badge tone={st === "approved" ? "green" : st === "submitted" ? "blue" : st === "draft" ? "amber" : "gray"}>{st}</Badge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="grid">
        <Stat label="Marks lists still to submit" value={pending} sub={current.name} icon="edit" tone={pending ? "amber" : "green"} />
        <Stat label="Class teacher of" value={cls.map((c) => `G${c.grade} ${c.name}`).join(", ") || "—"} sub={cls.length ? `${d.learners.filter((l) => cls.some((c) => c.id === l.streamId)).length} learners` : "Not a class teacher"} icon="users" tone="blue" />
        {cls.length > 0 && (
          <Link href="/attendance" className="btn">Mark today&apos;s register ({fmtDate(todayISO())})</Link>
        )}
      </div>
    </div>
  );
}

function ChildrenOverview({ d, u }: { d: AppData; u: User }) {
  const kids = childrenOf(d, u);
  // Parents only see marks the Head Teacher has approved
  const approved = (streamId: string, subjectId: string, assessmentId: string) =>
    d.submissions.some((s) => s.streamId === streamId && s.subjectId === subjectId && s.assessmentId === assessmentId && s.status === "approved");
  const visibleMarks = d.marks.filter((m) => {
    const k = kids.find((x) => x.id === m.learnerId);
    return k && approved(k.streamId, m.subjectId, m.assessmentId);
  });
  const latest = [...d.assessments].reverse().find((a) => kids.every((k) => d.subjects.filter((s) => s.core).every((s) => approved(k.streamId, s.id, a.id))));
  const total = kids.reduce((a, k) => a + Math.max(0, balanceOf(d, k)), 0);
  return (
    <Card title={`My children (${kids.length})`} action={<Link className="btn sm primary" href="/fees">Pay fees · {ksh(total)}</Link>}>
      <div className="grid g2">
        {kids.map((k) => {
          const ms = visibleMarks.filter((m) => m.learnerId === k.id && m.assessmentId === latest?.id);
          const mean = ms.length ? ms.reduce((a, m) => a + m.score, 0) / ms.length : undefined;
          const att = d.attendance.filter((a) => a.learnerId === k.id);
          const pres = att.filter((a) => a.status !== "A").length;
          const bal = balanceOf(d, k);
          return (
            <div key={k.id} className="child-card">
              <div className="row gap">
                <div className="avatar">{k.name[0]}</div>
                <div><strong>{k.name}</strong><div className="small muted">{streamLabel(d, k.streamId)} · {k.admNo}</div></div>
              </div>
              <dl className="kv mt">
                <dt>Fee balance</dt><dd style={{ color: bal > 0 ? "var(--red)" : "var(--green)" }}>{bal > 0 ? ksh(bal) : "Cleared"}</dd>
                <dt>{latest?.name ?? "Results"}</dt><dd>{mean !== undefined ? <>{mean.toFixed(1)}% <LevelBadge score={mean} /> <span className="muted small">{levelOf(mean).label}</span></> : "—"}</dd>
                <dt>Attendance</dt><dd>{att.length ? `${Math.round((pres / att.length) * 100)}% (${att.length} days)` : "—"}</dd>
              </dl>
              <div className="row gap mt"><Link href="/results" className="btn sm">Report card</Link><Link href="/homework" className="btn sm">Assignments</Link></div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function PendingApprovals({ d }: { d: AppData }) {
  const pend = d.submissions.filter((s) => s.status === "submitted");
  return (
    <Card title="Marks awaiting approval" action={<Link className="btn sm" href="/marks">Review</Link>}>
      {pend.length === 0 ? <p className="muted">Nothing pending. 🎉</p> : (
        <div className="list">
          {pend.slice(0, 6).map((s, i) => (
            <div key={i} className="list-item">
              <Badge tone="blue">{streamLabel(d, s.streamId).replace("Grade ", "G")}</Badge>
              <div style={{ flex: 1 }}><div className="strong">{subjectName(d, s.subjectId)}</div><div className="small muted">{staffName(d, s.teacherId)} · {d.assessments.find((a) => a.id === s.assessmentId)?.name}</div></div>
            </div>
          ))}
          {pend.length > 6 && <div className="small muted mt">+{pend.length - 6} more</div>}
        </div>
      )}
    </Card>
  );
}

function RecentPayments({ d }: { d: AppData }) {
  const ps = [...d.payments].sort((a, b) => b.date.localeCompare(a.date) || b.receiptNo.localeCompare(a.receiptNo)).slice(0, 6);
  return (
    <Card title="Recent payments" action={<Link className="btn sm" href="/fees">All</Link>}>
      <div className="list">
        {ps.map((p) => {
          const l = d.learners.find((x) => x.id === p.learnerId);
          return (
            <div key={p.id} className="list-item">
              <Badge tone={p.method === "M-Pesa" ? "green" : p.method === "Bank" ? "blue" : "gray"}>{p.method}</Badge>
              <div style={{ flex: 1 }}><div className="strong">{l?.name}</div><div className="small muted">{p.ref} · {fmtDate(p.date)}</div></div>
              <strong>{ksh(p.amount)}</strong>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function AttendanceToday({ d }: { d: AppData }) {
  const lastDay = [...new Set(d.attendance.map((a) => a.date))].sort().pop();
  return (
    <Card title={`Attendance by class · ${lastDay ? fmtDate(lastDay) : ""}`}>
      <div className="list">
        {d.streams.map((s) => {
          const rec = d.attendance.filter((a) => a.date === lastDay && a.streamId === s.id);
          const p = rec.filter((a) => a.status !== "A").length;
          return (
            <div key={s.id} className="list-item">
              <span style={{ width: 110 }}>Grade {s.grade} {s.name}</span>
              <div style={{ flex: 1 }}><Bar value={p} max={rec.length || 1} /></div>
              <span className="small muted" style={{ width: 70, textAlign: "right" }}>{p}/{rec.length}</span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function KemisReadiness({ d }: { d: AppData }) {
  const active = d.learners.filter((l) => l.status === "active");
  const noUpi = active.filter((l) => !l.upi).length;
  const g9 = active.filter((l) => gradeOf(d, l) === 9);
  const notReady = g9.filter((l) => !l.upi || !l.kpseaNo || !l.sbaComplete).length;
  return (
    <Card title="KEMIS & KNEC readiness" action={<Link className="btn sm" href="/reports">Details</Link>}>
      <div className="list">
        <div className="list-item"><span style={{ flex: 1 }}>Learners missing KEMIS UPI</span><Badge tone={noUpi ? "red" : "green"}>{noUpi}</Badge></div>
        <div className="list-item"><span style={{ flex: 1 }}>Grade 9 not KJSEA-ready (UPI / KPSEA / SBA)</span><Badge tone={notReady ? "amber" : "green"}>{notReady} of {g9.length}</Badge></div>
        <div className="list-item"><span style={{ flex: 1 }}>School KNEC code</span><strong>{d.settings.knecCode}</strong></div>
      </div>
    </Card>
  );
}

function HomeworkWidget({ d, u }: { d: AppData; u: User }) {
  const kids = childrenOf(d, u);
  const items = u.role === "parent"
    ? d.homework.filter((h) => kids.some((k) => k.streamId === h.streamId))
    : d.homework.filter((h) => h.teacherId === u.staffId);
  return (
    <Card title={u.role === "parent" ? "Assignments for my children" : "My assignments"} action={<Link className="btn sm" href="/homework">Open</Link>}>
      {items.length === 0 ? <p className="muted">No assignments.</p> : (
        <div className="list">
          {items.slice(0, 5).map((h) => (
            <div key={h.id} className="list-item">
              <Badge tone="blue">{subjectName(d, h.subjectId).split(" ")[0]}</Badge>
              <div style={{ flex: 1 }}><div className="strong">{h.title}</div><div className="small muted">{streamLabel(d, h.streamId)} · due {fmtDate(h.due)}</div></div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function NoticesWidget({ d, u }: { d: AppData; u: User }) {
  const aud = u.role === "parent" ? ["Everyone", "Parents"] : ["Everyone", "Staff"];
  const list = d.notices.filter((n) => aud.includes(n.audience)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
  return (
    <Card title="Notice board" action={<Link className="btn sm" href="/notices">All notices</Link>}>
      <div className="list">
        {list.map((n) => (
          <div key={n.id} className="list-item" style={{ alignItems: "flex-start" }}>
            <div style={{ flex: 1 }}>
              <div className="strong">{n.title}</div>
              <div className="small muted">{n.body.slice(0, 110)}{n.body.length > 110 ? "…" : ""}</div>
              <div className="small muted">{fmtDate(n.date)} · {n.author}</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
