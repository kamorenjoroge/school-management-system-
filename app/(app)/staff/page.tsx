"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { Badge, Card, Field, Guard, Modal, PageHeader, Tabs } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { fmtDate, streamLabel, subjectName, uid } from "@/lib/utils";
import type { Staff } from "@/lib/types";

export default function StaffPage() {
  return <Guard perms={["staff.view"]}><StaffList /></Guard>;
}

function StaffList() {
  const { data, can } = useStore();
  const [tab, setTab] = useState<"teaching" | "non-teaching">("teaching");
  const [open, setOpen] = useState(false);
  const list = data.staff.filter((s) => s.category === tab);

  return (
    <>
      <PageHeader
        title="Staff"
        subtitle={`${data.staff.length} staff members`}
        actions={can("staff.manage") && <button className="btn primary" onClick={() => setOpen(true)}><Icon name="plus" size={16} /> Add staff</button>}
      />
      <Tabs tabs={[{ id: "teaching", label: "Teaching staff" }, { id: "non-teaching", label: "Non-teaching staff" }]} value={tab} onChange={setTab} />
      <Card pad={false}>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Title</th>{tab === "teaching" && <th>TSC No.</th>}<th>Employer</th>{tab === "teaching" && <><th>Learning areas</th><th>Classes</th></>}<th>Phone</th><th>Joined</th></tr></thead>
            <tbody>
              {list.map((s) => {
                const cls = [...new Set(data.assignments.filter((a) => a.teacherId === s.id).map((a) => a.streamId))];
                const ct = data.streams.find((x) => x.classTeacherId === s.id);
                return (
                  <tr key={s.id}>
                    <td className="strong">{s.name}<div className="small muted">{s.email}</div></td>
                    <td>{s.title} {ct && <Badge tone="blue">CT {streamLabel(data, ct.id).replace("Grade ", "G")}</Badge>}</td>
                    {tab === "teaching" && <td>{s.tscNo ?? "—"}</td>}
                    <td><Badge tone={s.employer === "TSC" ? "green" : "gray"}>{s.employer}</Badge></td>
                    {tab === "teaching" && <>
                      <td>{s.subjectIds.map((id) => subjectName(data, id).split(" ")[0]).join(", ")}</td>
                      <td>{cls.map((c) => streamLabel(data, c).replace("Grade ", "G")).join(", ") || "—"}</td>
                    </>}
                    <td>{s.phone}</td>
                    <td>{fmtDate(s.joined)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <AddStaff open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function AddStaff({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, update, toast } = useStore();
  const blank: Omit<Staff, "id"> = { name: "", title: "Teacher", category: "teaching", tscNo: "", employer: "BOM", phone: "", email: "", subjectIds: [], idNo: "", joined: new Date().toISOString().slice(0, 10) };
  const [f, setF] = useState(blank);
  const save = () => {
    if (!f.name.trim() || !f.phone.trim()) return toast("Name and phone are required");
    update((d) => ({ ...d, staff: [...d.staff, { ...f, id: uid("t") }] }));
    toast(`${f.name} added`);
    setF(blank);
    onClose();
  };
  const toggleSubj = (id: string) => setF((x) => ({ ...x, subjectIds: x.subjectIds.includes(id) ? x.subjectIds.filter((s) => s !== id) : [...x.subjectIds, id] }));
  return (
    <Modal open={open} onClose={onClose} title="Add staff member" width={680}>
      <div className="form-grid">
        <Field label="Full name"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Category"><select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as Staff["category"] })}><option value="teaching">Teaching</option><option value="non-teaching">Non-teaching</option></select></Field>
        <Field label="Title / position"><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Employer"><select value={f.employer} onChange={(e) => setF({ ...f, employer: e.target.value as Staff["employer"] })}><option>TSC</option><option>BOM</option></select></Field>
        {f.category === "teaching" && <Field label="TSC number"><input value={f.tscNo} onChange={(e) => setF({ ...f, tscNo: e.target.value })} /></Field>}
        <Field label="National ID"><input value={f.idNo} onChange={(e) => setF({ ...f, idNo: e.target.value })} /></Field>
        <Field label="Phone"><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="Email"><input value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        {f.category === "teaching" && (
          <Field label="Learning areas qualified to teach" full>
            <div className="row gap wrap">
              {data.subjects.filter((s) => s.active).map((s) => (
                <label key={s.id} className="row gap" style={{ gap: 6 }}><input type="checkbox" checked={f.subjectIds.includes(s.id)} onChange={() => toggleSubj(s.id)} />{s.name}</label>
              ))}
            </div>
          </Field>
        )}
      </div>
      <div className="row gap mt" style={{ justifyContent: "flex-end" }}>
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" onClick={save}>Save</button>
      </div>
    </Modal>
  );
}
