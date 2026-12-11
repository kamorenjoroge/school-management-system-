"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { Badge, Bar, Card, Empty, Guard, PageHeader } from "@/components/ui";
import { fmtDate, myStreamIds, streamLabel, todayISO } from "@/lib/utils";
import type { AttendanceRecord } from "@/lib/types";

export default function AttendancePage() {
  return <Guard perms={["attendance.mark", "attendance.viewAll"]}><Attendance /></Guard>;
}

function Attendance() {
  const { can } = useStore();
  return (
    <>
      <PageHeader title="Attendance register" subtitle="Daily class register. Parents of absent learners can be notified by SMS." />
      {can("attendance.mark") && <MarkRegister />}
      {can("attendance.viewAll") && <Summary />}
    </>
  );
}

function MarkRegister() {
  const { data, user, update, toast } = useStore();
  const streams = myStreamIds(data, user);
  const [streamId, setStreamId] = useState(streams[0] ?? "");
  const [date, setDate] = useState(todayISO());
  const [notify, setNotify] = useState(true);
  const learners = useMemo(() => data.learners.filter((l) => l.streamId === streamId && l.status === "active").sort((a, b) => a.name.localeCompare(b.name)), [data.learners, streamId]);
  const existing = (lid: string) => data.attendance.find((a) => a.date === date && a.learnerId === lid)?.status;
  const [marks, setMarks] = useState<Record<string, AttendanceRecord["status"]>>({});
  const get = (lid: string) => marks[lid] ?? existing(lid) ?? "P";

  if (!streams.length) return <Card><Empty>No classes allocated to you.</Empty></Card>;

  const save = () => {
    const recs: AttendanceRecord[] = learners.map((l) => ({ date, streamId, learnerId: l.id, status: get(l.id) }));
    update((d) => ({ ...d, attendance: [...d.attendance.filter((a) => !(a.date === date && a.streamId === streamId)), ...recs] }));
    const absent = recs.filter((r) => r.status === "A").length;
    setMarks({});
    toast(`Register saved${notify && absent ? ` · SMS sent to ${absent} parent(s)` : ""}`);
  };

  const counts = { P: 0, A: 0, L: 0 };
  learners.forEach((l) => counts[get(l.id)]++);

  return (
    <Card
      title={<div className="row gap wrap">
        <select style={{ width: 180 }} value={streamId} onChange={(e) => { setStreamId(e.target.value); setMarks({}); }}>{streams.map((id) => <option key={id} value={id}>{streamLabel(data, id)}</option>)}</select>
        <input type="date" style={{ width: 170 }} value={date} onChange={(e) => { setDate(e.target.value); setMarks({}); }} />
        <Badge tone="green">{counts.P} present</Badge><Badge tone="red">{counts.A} absent</Badge><Badge tone="amber">{counts.L} late</Badge>
      </div>}
      pad={false}
    >
      <div className="table-wrap">
        <table>
          <thead><tr><th>#</th><th>Adm No</th><th>Learner</th><th>Status</th></tr></thead>
          <tbody>
            {learners.map((l, i) => (
              <tr key={l.id}>
                <td>{i + 1}</td><td>{l.admNo}</td><td className="strong">{l.name}</td>
                <td>
                  <div className="seg">
                    {(["P", "A", "L"] as const).map((s) => (
                      <button key={s} className={get(l.id) === s ? `on-${s}` : ""} onClick={() => setMarks((m) => ({ ...m, [l.id]: s }))}>{s === "P" ? "Present" : s === "A" ? "Absent" : "Late"}</button>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="row gap" style={{ padding: 14, borderTop: "1px solid var(--border)" }}>
        <label className="row gap"><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> SMS parents of absent learners</label>
        <span className="spacer" />
        <button className="btn primary" onClick={save}>Save register</button>
      </div>
    </Card>
  );
}

function Summary() {
  const { data } = useStore();
  const dates = [...new Set(data.attendance.map((a) => a.date))].sort().reverse().slice(0, 10);
  return (
    <Card title="School attendance – last 10 school days" className="mt" pad={false}>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Date</th>{data.streams.map((s) => <th key={s.id} className="num">G{s.grade} {s.name}</th>)}<th style={{ width: 200 }}>School</th></tr></thead>
          <tbody>
            {dates.map((dt) => {
              const day = data.attendance.filter((a) => a.date === dt);
              const p = day.filter((a) => a.status !== "A").length;
              return (
                <tr key={dt}>
                  <td className="strong">{fmtDate(dt)}</td>
                  {data.streams.map((s) => {
                    const r = day.filter((a) => a.streamId === s.id);
                    const pr = r.filter((a) => a.status !== "A").length;
                    return <td key={s.id} className="num">{r.length ? `${pr}/${r.length}` : <span className="muted">not marked</span>}</td>;
                  })}
                  <td><div className="row gap"><div style={{ flex: 1 }}><Bar value={p} max={day.length || 1} /></div><span className="small">{day.length ? Math.round((p / day.length) * 100) : 0}%</span></div></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
