"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { Badge, Card, Empty, Guard, LevelBadge, Modal, PageHeader, Tabs } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { childrenOf, downloadCSV, levelOf, myStreamIds, remarkFor, staffName, streamLabel } from "@/lib/utils";
import type { AppData, Learner } from "@/lib/types";

export default function ResultsPage() {
  return <Guard perms={["results.viewAll", "results.viewOwnClasses", "results.viewChildren"]}><Results /></Guard>;
}

function Results() {
  const { can } = useStore();
  if (can("results.viewChildren") && !can("results.viewAll", "results.viewOwnClasses")) return <ParentResults />;
  return <Broadsheet />;
}

/** Only approved mark lists are visible to parents; staff see provisional ones too. */
function scoreOf(d: AppData, learner: Learner, subjectId: string, assessmentId: string, approvedOnly: boolean) {
  if (approvedOnly) {
    const sub = d.submissions.find((s) => s.streamId === learner.streamId && s.subjectId === subjectId && s.assessmentId === assessmentId);
    if (sub?.status !== "approved") return undefined;
  }
  return d.marks.find((m) => m.learnerId === learner.id && m.subjectId === subjectId && m.assessmentId === assessmentId)?.score;
}

function Broadsheet() {
  const { data, user, can } = useStore();
  const allowed = can("results.viewAll") ? data.streams.map((s) => s.id) : myStreamIds(data, user);
  const [streamId, setStreamId] = useState(allowed[0] ?? "");
  const [assessmentId, setAssessmentId] = useState("t3-mid");
  const [card, setCard] = useState<Learner | null>(null);
  const subjects = data.subjects.filter((s) => s.core && s.active);

  const rows = useMemo(() => {
    const ls = data.learners.filter((l) => l.streamId === streamId && l.status === "active");
    const r = ls.map((l) => {
      const scores = subjects.map((s) => scoreOf(data, l, s.id, assessmentId, false));
      const got = scores.filter((x): x is number => x !== undefined);
      const total = got.reduce((a, b) => a + b, 0);
      const points = got.reduce((a, b) => a + levelOf(b).points, 0);
      return { l, scores, total, mean: got.length ? total / got.length : undefined, points };
    });
    r.sort((a, b) => b.total - a.total);
    return r;
  }, [data, streamId, assessmentId, subjects]);

  const subjMeans = subjects.map((_, i) => {
    const v = rows.map((r) => r.scores[i]).filter((x): x is number => x !== undefined);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : undefined;
  });

  if (!allowed.length) return <Card><Empty>No classes allocated to you.</Empty></Card>;

  const exportCsv = () => downloadCSV(`broadsheet-${streamId}-${assessmentId}.csv`, [
    ["Rank", "Adm No", "Name", ...subjects.map((s) => s.name), "Total", "Mean", "Level", "Points"],
    ...rows.map((r, i) => [i + 1, r.l.admNo, r.l.name, ...r.scores.map((s) => s ?? ""), r.total, r.mean?.toFixed(1) ?? "", r.mean !== undefined ? levelOf(r.mean).code : "", r.points]),
  ]);

  return (
    <>
      <PageHeader title="Results & broadsheet" subtitle="Click a learner to open the CBE report card" actions={<button className="btn" onClick={exportCsv}><Icon name="download" size={16} /> Export CSV</button>} />
      <Card
        title={<div className="row gap wrap">
          <select style={{ width: 180 }} value={streamId} onChange={(e) => setStreamId(e.target.value)}>{allowed.map((id) => <option key={id} value={id}>{streamLabel(data, id)}</option>)}</select>
          <select style={{ width: 200 }} value={assessmentId} onChange={(e) => setAssessmentId(e.target.value)}>{data.assessments.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
        </div>}
        pad={false}
      >
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {data.settings.showRanking && <th>Pos</th>}
                <th>Learner</th>
                {subjects.map((s) => <th key={s.id} className="num" title={s.name}>{s.name.split(" ")[0].slice(0, 6)}</th>)}
                <th className="num">Total</th><th className="num">Mean</th><th>Level</th><th className="num">Pts /72</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.l.id} style={{ cursor: "pointer" }} onClick={() => setCard(r.l)}>
                  {data.settings.showRanking && <td>{i + 1}</td>}
                  <td className="strong">{r.l.name}<div className="small muted">{r.l.admNo}</div></td>
                  {r.scores.map((s, j) => <td key={j} className="num">{s ?? <span className="muted">—</span>}</td>)}
                  <td className="num strong">{r.total}</td>
                  <td className="num">{r.mean?.toFixed(1) ?? "—"}</td>
                  <td><LevelBadge score={r.mean} /></td>
                  <td className="num">{r.points}</td>
                </tr>
              ))}
              <tr>
                {data.settings.showRanking && <td></td>}
                <td className="strong">Subject mean</td>
                {subjMeans.map((m, j) => <td key={j} className="num strong">{m?.toFixed(1) ?? "—"}</td>)}
                <td colSpan={4}></td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
      <Modal open={!!card} onClose={() => setCard(null)} title="Report card" width={820}>
        {card && <ReportCard learner={card} assessmentId={assessmentId} approvedOnly={false} />}
      </Modal>
    </>
  );
}

function ParentResults() {
  const { data, user } = useStore();
  const kids = childrenOf(data, user);
  const [kid, setKid] = useState(kids[0]?.id ?? "");
  const [assessmentId, setAssessmentId] = useState("t3-mid");
  const learner = kids.find((k) => k.id === kid);
  if (!kids.length) return <Card><Empty>No learners linked to your account.</Empty></Card>;
  return (
    <>
      <PageHeader title="Results" subtitle="Report cards for your children" actions={<button className="btn" onClick={() => window.print()}><Icon name="printer" size={16} /> Print</button>} />
      <Tabs tabs={kids.map((k) => ({ id: k.id, label: `${k.name.split(" ")[0]} · ${streamLabel(data, k.streamId)}` }))} value={kid} onChange={setKid} />
      <div className="row gap no-print" style={{ marginBottom: 12 }}>
        <select style={{ width: 220 }} value={assessmentId} onChange={(e) => setAssessmentId(e.target.value)}>{data.assessments.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
      </div>
      <Card>{learner && <ReportCard learner={learner} assessmentId={assessmentId} approvedOnly />}</Card>
    </>
  );
}

function ReportCard({ learner, assessmentId, approvedOnly }: { learner: Learner; assessmentId: string; approvedOnly: boolean }) {
  const { data } = useStore();
  const s = data.settings;
  const subjects = data.subjects.filter((x) => x.active && data.assignments.some((a) => a.streamId === learner.streamId && a.subjectId === x.id));
  const assessment = data.assessments.find((a) => a.id === assessmentId);
  const rows = subjects.map((sub) => ({ sub, score: scoreOf(data, learner, sub.id, assessmentId, approvedOnly), teacher: staffName(data, data.assignments.find((a) => a.streamId === learner.streamId && a.subjectId === sub.id)?.teacherId) }));
  const got = rows.filter((r) => r.score !== undefined && r.sub.core);
  const mean = got.length ? got.reduce((a, r) => a + (r.score ?? 0), 0) / got.length : undefined;
  const points = got.reduce((a, r) => a + levelOf(r.score!).points, 0);
  const ct = data.streams.find((x) => x.id === learner.streamId)?.classTeacherId;
  const att = data.attendance.filter((a) => a.learnerId === learner.id);

  return (
    <div>
      <div className="row gap" style={{ borderBottom: "2px solid var(--accent)", paddingBottom: 12, marginBottom: 14 }}>
        <div className="logo">{s.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</div>
        <div style={{ flex: 1 }}>
          <h2>{s.name}</h2>
          <div className="small muted">{s.postalAddress} · {s.phone} · {s.email}</div>
        </div>
        <div className="right"><strong>LEARNER PROGRESS REPORT</strong><div className="small muted">{assessment?.name} · {s.currentYear}</div></div>
      </div>
      <dl className="kv" style={{ gridTemplateColumns: "130px 1fr 130px 1fr" }}>
        <dt>Name</dt><dd>{learner.name}</dd><dt>Adm No.</dt><dd>{learner.admNo}</dd>
        <dt>Class</dt><dd>{streamLabel(data, learner.streamId)}</dd><dt>UPI</dt><dd>{learner.upi || "—"}</dd>
      </dl>
      <div className="table-wrap mt">
        <table>
          <thead><tr><th>Learning area</th><th className="num">Score</th><th>Level</th><th className="num">Points</th><th>Remark</th><th>Teacher</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.sub.id}>
                <td className="strong">{r.sub.name}{r.sub.id === "REL" ? ` (${learner.religion})` : ""}{r.sub.id === "KIS" && learner.language === "KSL" ? " (KSL)" : ""}{!r.sub.core && <Badge tone="blue">extra</Badge>}</td>
                <td className="num">{r.score ?? "—"}</td>
                <td>{r.score !== undefined ? <><LevelBadge score={r.score} /> <span className="small muted">{levelOf(r.score).label}</span></> : <span className="muted small">{approvedOnly ? "Pending approval" : "Not entered"}</span>}</td>
                <td className="num">{r.score !== undefined ? levelOf(r.score).points : "—"}</td>
                <td className="small">{r.score !== undefined ? remarkFor(r.score) : ""}</td>
                <td className="small muted">{r.teacher}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid g3 mt">
        <div className="child-card"><div className="small muted">Mean score</div><div className="stat-value">{mean?.toFixed(1) ?? "—"}%</div>{mean !== undefined && <LevelBadge score={mean} />}</div>
        <div className="child-card"><div className="small muted">Total points (core)</div><div className="stat-value">{points} / {got.length * 8 || 72}</div></div>
        <div className="child-card"><div className="small muted">Attendance this term</div><div className="stat-value">{att.length ? Math.round((att.filter((a) => a.status !== "A").length / att.length) * 100) : "—"}%</div><div className="small muted">{att.filter((a) => a.status === "A").length} days absent</div></div>
      </div>
      <div className="grid g2 mt">
        <div className="child-card"><div className="small muted">Class teacher&apos;s remarks — {staffName(data, ct)}</div><p style={{ margin: "6px 0 0" }}>{mean !== undefined ? remarkFor(mean) + " Shows good values of responsibility and respect." : "—"}</p></div>
        <div className="child-card"><div className="small muted">Head teacher&apos;s remarks — {s.principal}</div><p style={{ margin: "6px 0 0" }}>{mean !== undefined ? (mean >= 58 ? "A commendable performance. Keep it up." : "Work harder with support from home and school.") : "—"}</p></div>
      </div>
      <p className="small muted mt">Core competencies assessed: Communication & Collaboration, Critical Thinking & Problem Solving, Creativity & Imagination, Citizenship, Digital Literacy, Learning to Learn, Self-Efficacy. Term {s.currentTerm} closes {s.termEnd}.</p>
    </div>
  );
}
