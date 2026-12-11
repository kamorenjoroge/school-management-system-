"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { Badge, Card, Empty, Field, Guard, Modal, PageHeader } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { childrenOf, fmtDate, myAssignments, staffName, streamLabel, subjectName, todayISO, uid } from "@/lib/utils";

export default function HomeworkPage() {
  return <Guard perms={["homework.manage", "homework.viewChildren"]}><Homework /></Guard>;
}

function Homework() {
  const { data, user, can, update, toast } = useStore();
  const manage = can("homework.manage");
  const mine = myAssignments(data, user);
  const kids = childrenOf(data, user);
  const items = (manage ? data.homework.filter((h) => h.teacherId === user?.staffId) : data.homework.filter((h) => kids.some((k) => k.streamId === h.streamId)))
    .sort((a, b) => b.created.localeCompare(a.created));
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ asg: mine[0]?.id ?? "", title: "", description: "", due: todayISO() });

  const save = () => {
    const a = mine.find((x) => x.id === f.asg);
    if (!a || !f.title.trim()) return toast("Choose a class and enter a title");
    update((d) => ({ ...d, homework: [...d.homework, { id: uid("h"), streamId: a.streamId, subjectId: a.subjectId, teacherId: a.teacherId, title: f.title, description: f.description, due: f.due, created: todayISO() }] }));
    toast("Assignment posted · parents notified");
    setF({ ...f, title: "", description: "" });
    setOpen(false);
  };

  return (
    <>
      <PageHeader
        title="Assignments & projects"
        subtitle={manage ? "Post assignments to classes you teach. Parents see them on their portal." : "Assignments given to your children"}
        actions={manage && mine.length > 0 && <button className="btn primary" onClick={() => setOpen(true)}><Icon name="plus" size={16} /> New assignment</button>}
      />
      {items.length === 0 ? <Card><Empty>No assignments yet.</Empty></Card> : (
        <div className="grid g2">
          {items.map((h) => {
            const overdue = h.due < todayISO();
            const child = kids.find((k) => k.streamId === h.streamId);
            return (
              <Card key={h.id} title={h.title} action={<Badge tone={overdue ? "gray" : "amber"}>{overdue ? "Closed" : `Due ${fmtDate(h.due)}`}</Badge>}>
                <div className="row gap wrap" style={{ marginBottom: 8 }}>
                  <Badge tone="blue">{subjectName(data, h.subjectId)}</Badge>
                  <Badge>{streamLabel(data, h.streamId)}</Badge>
                  {child && <Badge tone="green">{child.name.split(" ")[0]}</Badge>}
                </div>
                <p style={{ margin: 0 }}>{h.description}</p>
                <div className="small muted mt">Posted {fmtDate(h.created)} by {staffName(data, h.teacherId)}</div>
                {manage && <button className="btn sm danger mt" onClick={() => update((d) => ({ ...d, homework: d.homework.filter((x) => x.id !== h.id) }))}>Delete</button>}
              </Card>
            );
          })}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="New assignment">
        <div className="form-grid">
          <Field label="Class & learning area" full><select value={f.asg} onChange={(e) => setF({ ...f, asg: e.target.value })}>{mine.map((a) => <option key={a.id} value={a.id}>{streamLabel(data, a.streamId)} · {subjectName(data, a.subjectId)}</option>)}</select></Field>
          <Field label="Title" full><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <Field label="Instructions" full><textarea rows={4} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
          <Field label="Due date"><input type="date" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></Field>
        </div>
        <div className="row gap mt" style={{ justifyContent: "flex-end" }}><button className="btn" onClick={() => setOpen(false)}>Cancel</button><button className="btn primary" onClick={save}>Post</button></div>
      </Modal>
    </>
  );
}
