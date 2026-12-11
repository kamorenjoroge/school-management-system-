"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { Badge, Card, Field, Guard, Modal, PageHeader, Tabs } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { PERFORMANCE_SCALE, staffName, streamLabel, subjectName, uid } from "@/lib/utils";
import type { Grade } from "@/lib/types";

type Tab = "subjects" | "classes" | "allocation" | "scale";

export default function AcademicsPage() {
  return <Guard perms={["academics.view"]}><Academics /></Guard>;
}

function Academics() {
  const [tab, setTab] = useState<Tab>("subjects");
  return (
    <>
      <PageHeader title="Academics" subtitle="Learning areas, classes, teacher allocation and the KNEC performance scale" />
      <Tabs<Tab> tabs={[{ id: "subjects", label: "Learning areas" }, { id: "classes", label: "Classes & streams" }, { id: "allocation", label: "Teacher allocation" }, { id: "scale", label: "Performance scale" }]} value={tab} onChange={setTab} />
      {tab === "subjects" && <Subjects />}
      {tab === "classes" && <Classes />}
      {tab === "allocation" && <Allocation />}
      {tab === "scale" && <Scale />}
    </>
  );
}

function Subjects() {
  const { data, update, can, toast } = useStore();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", code: "", lessons: "2" });
  const manage = can("subjects.manage");
  const total = data.subjects.filter((s) => s.active).reduce((a, s) => a + s.lessonsPerWeek, 0);
  const core = data.subjects.filter((s) => s.core).reduce((a, s) => a + s.lessonsPerWeek, 0);

  const add = () => {
    if (!f.name.trim()) return toast("Enter a name");
    update((d) => ({ ...d, subjects: [...d.subjects, { id: uid("S").toUpperCase(), code: f.code || "X" + (d.subjects.length + 1), name: f.name, lessonsPerWeek: Number(f.lessons) || 1, core: false, active: true }] }));
    toast("Learning area added");
    setF({ name: "", code: "", lessons: "2" });
    setOpen(false);
  };

  return (
    <>
      <div className="callout" style={{ marginBottom: 16 }}>
        <strong>Ministry of Education:</strong> Junior School has <strong>9 compulsory core learning areas</strong> ({core} lessons/week; the national cap is 40). The core list is locked. A school may add <em>extra</em> subjects or clubs (e.g. French, coding) below.
      </div>
      <Card title={`Learning areas · ${total} lessons/week active`} action={manage && <button className="btn primary sm" onClick={() => setOpen(true)}><Icon name="plus" size={14} /> Add extra subject</button>} pad={false}>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Code</th><th>Learning area</th><th>Type</th><th>Options</th><th className="num">Lessons/week</th><th>Status</th>{manage && <th></th>}</tr></thead>
            <tbody>
              {data.subjects.map((s) => (
                <tr key={s.id}>
                  <td>{s.code}</td>
                  <td className="strong">{s.name}</td>
                  <td>{s.core ? <Badge tone="green"><Icon name="lock" size={12} /> Core (MoE)</Badge> : <Badge tone="blue">School extra</Badge>}</td>
                  <td>{s.options?.join(" / ") ?? "—"}</td>
                  <td className="num">
                    {manage && !s.core ? (
                      <input className="score-input" type="number" min={1} max={10} value={s.lessonsPerWeek} onChange={(e) => update((d) => ({ ...d, subjects: d.subjects.map((x) => x.id === s.id ? { ...x, lessonsPerWeek: Number(e.target.value) } : x) }))} />
                    ) : s.lessonsPerWeek}
                  </td>
                  <td>{s.active ? <Badge tone="green">Active</Badge> : <Badge>Inactive</Badge>}</td>
                  {manage && (
                    <td>
                      {!s.core && (
                        <div className="row gap">
                          <button className="btn sm" onClick={() => update((d) => ({ ...d, subjects: d.subjects.map((x) => x.id === s.id ? { ...x, active: !x.active } : x) }))}>{s.active ? "Deactivate" : "Activate"}</button>
                          <button className="btn sm danger" onClick={() => { update((d) => ({ ...d, subjects: d.subjects.filter((x) => x.id !== s.id), assignments: d.assignments.filter((a) => a.subjectId !== s.id) })); toast("Removed"); }}>Delete</button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="Add extra subject / activity">
        <div className="form-grid">
          <Field label="Name" full><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. German, Chess Club, Coding" /></Field>
          <Field label="Code"><input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} /></Field>
          <Field label="Lessons per week"><input type="number" value={f.lessons} onChange={(e) => setF({ ...f, lessons: e.target.value })} /></Field>
        </div>
        <div className="row gap mt" style={{ justifyContent: "flex-end" }}><button className="btn" onClick={() => setOpen(false)}>Cancel</button><button className="btn primary" onClick={add}>Add</button></div>
      </Modal>
    </>
  );
}

function Classes() {
  const { data, update, can, toast } = useStore();
  const manage = can("academics.manage");
  const teachers = data.staff.filter((s) => s.category === "teaching");
  const [grade, setGrade] = useState<Grade>(7);
  const [name, setName] = useState("");
  return (
    <Card title="Classes & streams" pad={false} action={manage && (
      <div className="row gap">
        <select style={{ width: 110 }} value={grade} onChange={(e) => setGrade(Number(e.target.value) as Grade)}><option value={7}>Grade 7</option><option value={8}>Grade 8</option><option value={9}>Grade 9</option></select>
        <input style={{ width: 130 }} placeholder="Stream e.g. North" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn sm primary" onClick={() => { if (!name.trim()) return; update((d) => ({ ...d, streams: [...d.streams, { id: uid("st"), grade, name: name.trim() }] })); setName(""); toast("Stream added"); }}>Add stream</button>
      </div>
    )}>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Class</th><th className="num">Learners</th><th className="num">Boys</th><th className="num">Girls</th><th>Class teacher</th><th className="num">Learning areas allocated</th></tr></thead>
          <tbody>
            {data.streams.map((s) => {
              const ls = data.learners.filter((l) => l.streamId === s.id && l.status === "active");
              return (
                <tr key={s.id}>
                  <td className="strong">Grade {s.grade} {s.name}</td>
                  <td className="num">{ls.length}</td>
                  <td className="num">{ls.filter((l) => l.gender === "M").length}</td>
                  <td className="num">{ls.filter((l) => l.gender === "F").length}</td>
                  <td>
                    {manage ? (
                      <select value={s.classTeacherId ?? ""} onChange={(e) => update((d) => ({ ...d, streams: d.streams.map((x) => x.id === s.id ? { ...x, classTeacherId: e.target.value || undefined } : x) }))}>
                        <option value="">— none —</option>
                        {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                    ) : staffName(data, s.classTeacherId)}
                  </td>
                  <td className="num">{data.assignments.filter((a) => a.streamId === s.id).length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Allocation() {
  const { data, update, can, toast } = useStore();
  const manage = can("academics.manage");
  const [streamId, setStreamId] = useState(data.streams[0]?.id ?? "");
  const teachers = data.staff.filter((s) => s.category === "teaching");
  const subjects = data.subjects.filter((s) => s.active);

  const setTeacher = (subjectId: string, teacherId: string) => {
    update((d) => {
      const rest = d.assignments.filter((a) => !(a.streamId === streamId && a.subjectId === subjectId));
      return { ...d, assignments: teacherId ? [...rest, { id: uid("a"), streamId, subjectId, teacherId }] : rest };
    });
    toast("Allocation updated");
  };

  return (
    <>
      <div className="callout" style={{ marginBottom: 16 }}>
        The <strong>Head Teacher</strong> allocates each teacher to a <strong>class + learning area</strong>. A teacher can only enter marks, take the register and post assignments for the classes and learning areas allocated here.
      </div>
      <Card title="Teacher allocation" action={<select style={{ width: 180 }} value={streamId} onChange={(e) => setStreamId(e.target.value)}>{data.streams.map((s) => <option key={s.id} value={s.id}>Grade {s.grade} {s.name}</option>)}</select>} pad={false}>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Learning area</th><th>Teacher</th><th>Qualified?</th></tr></thead>
            <tbody>
              {subjects.map((s) => {
                const a = data.assignments.find((x) => x.streamId === streamId && x.subjectId === s.id);
                const t = data.staff.find((x) => x.id === a?.teacherId);
                return (
                  <tr key={s.id}>
                    <td className="strong">{s.name}</td>
                    <td style={{ minWidth: 260 }}>
                      {manage ? (
                        <select value={a?.teacherId ?? ""} onChange={(e) => setTeacher(s.id, e.target.value)}>
                          <option value="">— not allocated —</option>
                          {teachers.map((x) => <option key={x.id} value={x.id}>{x.name}{x.subjectIds.includes(s.id) ? " ✓" : ""}</option>)}
                        </select>
                      ) : (t?.name ?? <Badge tone="red">Not allocated</Badge>)}
                    </td>
                    <td>{t ? (t.subjectIds.includes(s.id) ? <Badge tone="green">Yes</Badge> : <Badge tone="amber">Not in profile</Badge>) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title="Teacher workload (lessons per week)" className="mt">
        <div className="list">
          {teachers.map((t) => {
            const as = data.assignments.filter((a) => a.teacherId === t.id);
            const lessons = as.reduce((sum, a) => sum + (data.subjects.find((s) => s.id === a.subjectId)?.lessonsPerWeek ?? 0), 0);
            return (
              <div key={t.id} className="list-item">
                <span style={{ width: 220 }} className="strong">{t.name}</span>
                <span className="small muted" style={{ flex: 1 }}>{as.map((a) => `${streamLabel(data, a.streamId).replace("Grade ", "G")} ${subjectName(data, a.subjectId).split(" ")[0]}`).join(" · ") || "No allocation"}</span>
                <Badge tone={lessons > 28 ? "red" : lessons > 22 ? "amber" : "green"}>{lessons} lessons</Badge>
              </div>
            );
          })}
        </div>
      </Card>
    </>
  );
}

function Scale() {
  return (
    <Card title="KNEC Junior School performance levels (8-point scale)" pad={false}>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Level</th><th>Score range (%)</th><th className="num">Points</th><th>Descriptor</th></tr></thead>
          <tbody>
            {PERFORMANCE_SCALE.map((l) => (
              <tr key={l.code}><td><Badge tone={l.tone}>{l.code}</Badge></td><td>{l.min} – {l.max}</td><td className="num">{l.points}</td><td>{l.label}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small" style={{ padding: "0 16px 12px" }}>EE = Exceeding, ME = Meeting, AE = Approaching, BE = Below Expectation. Defined in <code>lib/utils.ts</code> so it can be updated if KNEC revises the bands.</p>
    </Card>
  );
}
