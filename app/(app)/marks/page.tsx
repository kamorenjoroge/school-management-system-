"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { Badge, Card, Empty, Guard, LevelBadge, PageHeader, Tabs } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { myAssignments, staffName, streamLabel, subjectName } from "@/lib/utils";
import type { SubmissionStatus } from "@/lib/types";

export default function MarksPage() {
  return <Guard perms={["marks.enter", "marks.approve"]}><Marks /></Guard>;
}

function Marks() {
  const { can } = useStore();
  const both = can("marks.enter") && can("marks.approve");
  const [tab, setTab] = useState<"enter" | "approve">(can("marks.enter") ? "enter" : "approve");
  return (
    <>
      <PageHeader title="Marks entry" subtitle="Teachers can only enter marks for the classes and learning areas the Head Teacher allocated to them" />
      {both && <Tabs tabs={[{ id: "enter", label: "Enter marks" }, { id: "approve", label: "Approve submissions" }]} value={tab} onChange={setTab} />}
      {tab === "enter" ? <Entry /> : <Approvals />}
    </>
  );
}

const tone = (s?: SubmissionStatus) => (s === "approved" ? "green" : s === "submitted" ? "blue" : s === "draft" ? "amber" : "gray");

function Entry() {
  const { data, user, update, toast } = useStore();
  const mine = myAssignments(data, user);
  const [asgId, setAsgId] = useState(mine[0]?.id ?? "");
  const [assessmentId, setAssessmentId] = useState(data.assessments[data.assessments.length - 1].id);
  const asg = mine.find((a) => a.id === asgId);

  const learners = useMemo(() => data.learners.filter((l) => l.streamId === asg?.streamId && l.status === "active").sort((a, b) => a.name.localeCompare(b.name)), [data.learners, asg]);
  const sub = data.submissions.find((s) => s.streamId === asg?.streamId && s.subjectId === asg?.subjectId && s.assessmentId === assessmentId);
  const locked = sub?.status === "submitted" || sub?.status === "approved";

  const saved = (lid: string) => data.marks.find((m) => m.learnerId === lid && m.subjectId === asg?.subjectId && m.assessmentId === assessmentId)?.score;
  const [draft, setDraft] = useState<Record<string, string>>({});
  const val = (lid: string) => draft[lid] ?? (saved(lid)?.toString() ?? "");

  if (!mine.length) return <Card><Empty>You have no class or learning area allocated. Ask the Head Teacher to allocate you.</Empty></Card>;

  const persist = (status: SubmissionStatus) => {
    if (!asg) return;
    const entries = learners.map((l) => ({ l, v: val(l.id) })).filter((x) => x.v !== "");
    if (entries.some((x) => isNaN(Number(x.v)) || Number(x.v) < 0 || Number(x.v) > 100)) return toast("Scores must be between 0 and 100");
    if (status === "submitted" && entries.length < learners.length) return toast(`Enter scores for all ${learners.length} learners before submitting`);
    update((d) => {
      const others = d.marks.filter((m) => !(m.subjectId === asg.subjectId && m.assessmentId === assessmentId && learners.some((l) => l.id === m.learnerId)));
      const newMarks = entries.map((x) => ({ learnerId: x.l.id, subjectId: asg.subjectId, assessmentId, score: Number(x.v) }));
      const subs = d.submissions.filter((s) => !(s.streamId === asg.streamId && s.subjectId === asg.subjectId && s.assessmentId === assessmentId));
      return { ...d, marks: [...others, ...newMarks], submissions: [...subs, { streamId: asg.streamId, subjectId: asg.subjectId, assessmentId, status, teacherId: asg.teacherId, updated: new Date().toISOString() }] };
    });
    setDraft({});
    toast(status === "submitted" ? "Submitted to Head Teacher for approval" : "Draft saved");
  };

  const filled = learners.filter((l) => val(l.id) !== "").length;

  return (
    <Card
      title={<div className="row gap wrap">
        <select style={{ width: 300 }} value={asgId} onChange={(e) => { setAsgId(e.target.value); setDraft({}); }}>
          {mine.map((a) => <option key={a.id} value={a.id}>{streamLabel(data, a.streamId)} · {subjectName(data, a.subjectId)}</option>)}
        </select>
        <select style={{ width: 200 }} value={assessmentId} onChange={(e) => { setAssessmentId(e.target.value); setDraft({}); }}>
          {data.assessments.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <Badge tone={tone(sub?.status)}>{sub?.status ?? "not started"}</Badge>
      </div>}
      pad={false}
    >
      {locked && <div className="callout" style={{ margin: 14 }}><Icon name="lock" size={14} /> This list is {sub?.status}. It is locked for editing{sub?.status === "submitted" ? " until the Head Teacher approves or returns it" : ""}.</div>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>#</th><th>Adm No</th><th>Learner</th><th className="num">Score (%)</th><th>Level</th></tr></thead>
          <tbody>
            {learners.map((l, i) => {
              const v = val(l.id);
              return (
                <tr key={l.id}>
                  <td>{i + 1}</td>
                  <td>{l.admNo}</td>
                  <td className="strong">{l.name}</td>
                  <td className="num"><input className="score-input" inputMode="numeric" disabled={locked} value={v} onChange={(e) => setDraft((d) => ({ ...d, [l.id]: e.target.value.replace(/[^0-9]/g, "").slice(0, 3) }))} /></td>
                  <td><LevelBadge score={v === "" ? undefined : Number(v)} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="row gap" style={{ padding: 14, borderTop: "1px solid var(--border)" }}>
        <span className="muted small">{filled}/{learners.length} entered</span>
        <span className="spacer" />
        <button className="btn" disabled={locked} onClick={() => persist("draft")}>Save draft</button>
        <button className="btn primary" disabled={locked} onClick={() => persist("submitted")}>Submit for approval</button>
      </div>
    </Card>
  );
}

function Approvals() {
  const { data, update, toast } = useStore();
  const [filter, setFilter] = useState<"submitted" | "all">("submitted");
  const list = data.submissions
    .filter((s) => filter === "all" || s.status === "submitted")
    .sort((a, b) => b.updated.localeCompare(a.updated));

  const setStatus = (i: typeof list[number], status: SubmissionStatus) => {
    update((d) => ({ ...d, submissions: d.submissions.map((s) => (s === i ? { ...s, status, updated: new Date().toISOString() } : s)) }));
    toast(status === "approved" ? "Approved and published to parents" : "Returned to teacher for correction");
  };

  const approveAll = () => {
    update((d) => ({ ...d, submissions: d.submissions.map((s) => (s.status === "submitted" ? { ...s, status: "approved" } : s)) }));
    toast("All submitted lists approved");
  };

  return (
    <Card
      title="Mark lists"
      action={<div className="row gap">
        <select style={{ width: 170 }} value={filter} onChange={(e) => setFilter(e.target.value as "submitted" | "all")}><option value="submitted">Awaiting approval</option><option value="all">All lists</option></select>
        <button className="btn sm primary" onClick={approveAll}>Approve all</button>
      </div>}
      pad={false}
    >
      {list.length === 0 ? <Empty>No mark lists awaiting approval.</Empty> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Class</th><th>Learning area</th><th>Assessment</th><th>Teacher</th><th className="num">Mean</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {list.slice(0, 80).map((s, i) => {
                const ms = data.marks.filter((m) => m.subjectId === s.subjectId && m.assessmentId === s.assessmentId && data.learners.some((l) => l.id === m.learnerId && l.streamId === s.streamId));
                const mean = ms.length ? ms.reduce((a, m) => a + m.score, 0) / ms.length : undefined;
                return (
                  <tr key={i}>
                    <td>{streamLabel(data, s.streamId)}</td>
                    <td className="strong">{subjectName(data, s.subjectId)}</td>
                    <td>{data.assessments.find((a) => a.id === s.assessmentId)?.name}</td>
                    <td>{staffName(data, s.teacherId)}</td>
                    <td className="num">{mean?.toFixed(1) ?? "—"} <LevelBadge score={mean} /></td>
                    <td><Badge tone={tone(s.status)}>{s.status}</Badge></td>
                    <td>
                      {s.status === "submitted" && <div className="row gap"><button className="btn sm primary" onClick={() => setStatus(s, "approved")}>Approve</button><button className="btn sm" onClick={() => setStatus(s, "draft")}>Return</button></div>}
                      {s.status === "approved" && <button className="btn sm" onClick={() => setStatus(s, "draft")}>Unlock</button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
