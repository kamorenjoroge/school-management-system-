"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { Badge, Card, Field, Guard, Modal, PageHeader } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { balanceOf, downloadCSV, fmtDate, gradeOf, ksh, streamLabel, uid } from "@/lib/utils";
import type { Guardian, Learner } from "@/lib/types";

export default function LearnersPage() {
  return <Guard perms={["learners.view"]}><Learners /></Guard>;
}

function Learners() {
  const { data, can } = useStore();
  const [q, setQ] = useState("");
  const [stream, setStream] = useState("all");
  const [admitOpen, setAdmitOpen] = useState(false);
  const [view, setView] = useState<Learner | null>(null);

  const rows = useMemo(() => {
    const s = q.toLowerCase();
    return data.learners
      .filter((l) => l.status === "active")
      .filter((l) => stream === "all" || l.streamId === stream)
      .filter((l) => !s || l.name.toLowerCase().includes(s) || l.admNo.toLowerCase().includes(s) || l.upi.toLowerCase().includes(s))
      .sort((a, b) => a.admNo.localeCompare(b.admNo));
  }, [data.learners, q, stream]);

  const exportCsv = () =>
    downloadCSV("learners.csv", [
      ["Adm No", "Name", "Gender", "DOB", "Class", "UPI", "KPSEA No", "Birth Cert", "Religion", "Guardian", "Phone"],
      ...rows.map((l) => {
        const g = data.guardians.find((x) => x.id === l.guardianIds[0]);
        return [l.admNo, l.name, l.gender, l.dob, streamLabel(data, l.streamId), l.upi, l.kpseaNo, l.birthCertNo, l.religion, g?.name ?? "", g?.phone ?? ""];
      }),
    ]);

  return (
    <>
      <PageHeader
        title="Learners"
        subtitle={`${rows.length} learners shown · Grade 7–9`}
        actions={<>
          <button className="btn" onClick={exportCsv}><Icon name="download" size={16} /> Export (KEMIS format)</button>
          {can("learners.admit") && <button className="btn primary" onClick={() => setAdmitOpen(true)}><Icon name="plus" size={16} /> Admit learner</button>}
        </>}
      />
      <Card pad={false}>
        <div className="row gap wrap" style={{ padding: 14 }}>
          <div className="search"><Icon name="search" size={16} /><input placeholder="Search name, admission no. or UPI" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <select style={{ width: 180 }} value={stream} onChange={(e) => setStream(e.target.value)}>
            <option value="all">All classes</option>
            {data.streams.map((s) => <option key={s.id} value={s.id}>Grade {s.grade} {s.name}</option>)}
          </select>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Adm No</th><th>Name</th><th>Gender</th><th>Class</th><th>UPI</th><th>Guardian</th><th className="num">Fee balance</th><th></th></tr></thead>
            <tbody>
              {rows.map((l) => {
                const g = data.guardians.find((x) => x.id === l.guardianIds[0]);
                const sibs = data.learners.filter((x) => x.id !== l.id && x.guardianIds.some((id) => l.guardianIds.includes(id))).length;
                const bal = balanceOf(data, l);
                return (
                  <tr key={l.id}>
                    <td className="strong">{l.admNo}</td>
                    <td>{l.name} {l.specialNeeds && <Badge tone="amber">SNE</Badge>}</td>
                    <td>{l.gender}</td>
                    <td>{streamLabel(data, l.streamId)}</td>
                    <td>{l.upi || <Badge tone="red">Missing</Badge>}</td>
                    <td>{g?.name} {sibs > 0 && <Badge tone="blue">+{sibs} sibling</Badge>}<div className="small muted">{g?.phone}</div></td>
                    <td className="num" style={{ color: bal > 0 ? "var(--red)" : "var(--green)" }}>{bal > 0 ? ksh(bal) : "Cleared"}</td>
                    <td><button className="btn sm" onClick={() => setView(l)}>View</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <AdmitModal open={admitOpen} onClose={() => setAdmitOpen(false)} />
      <LearnerModal learner={view} onClose={() => setView(null)} />
    </>
  );
}

function LearnerModal({ learner, onClose }: { learner: Learner | null; onClose: () => void }) {
  const { data } = useStore();
  if (!learner) return null;
  const gs = data.guardians.filter((g) => learner.guardianIds.includes(g.id));
  return (
    <Modal open onClose={onClose} title={learner.name} width={640}>
      <dl className="kv">
        <dt>Admission No.</dt><dd>{learner.admNo}</dd>
        <dt>Class</dt><dd>{streamLabel(data, learner.streamId)} · {learner.boarding}</dd>
        <dt>Gender / DOB</dt><dd>{learner.gender === "M" ? "Male" : "Female"} · {fmtDate(learner.dob)}</dd>
        <dt>KEMIS UPI</dt><dd>{learner.upi || "Not assigned"}</dd>
        <dt>KPSEA Assessment No.</dt><dd>{learner.kpseaNo || "Missing"}</dd>
        <dt>Birth Certificate</dt><dd>{learner.birthCertNo}</dd>
        <dt>Religious Education</dt><dd>{learner.religion}</dd>
        <dt>Language</dt><dd>{learner.language}</dd>
        <dt>Special needs / medical</dt><dd>{learner.specialNeeds ?? "None"}</dd>
        <dt>Admitted</dt><dd>{fmtDate(learner.admittedOn)}</dd>
        {gradeOf(data, learner) === 9 && <><dt>SBA (Gr 7 & 8)</dt><dd>{learner.sbaComplete ? "Complete" : "Incomplete"}</dd></>}
      </dl>
      <h3 className="mt">Parents / guardians</h3>
      {gs.map((g) => {
        const kids = data.learners.filter((l) => l.guardianIds.includes(g.id));
        return (
          <div key={g.id} className="child-card mt">
            <strong>{g.name}</strong> <Badge>{g.relationship}</Badge>
            <div className="small muted">{g.phone} · {g.email} · ID {g.idNo} · {g.occupation}</div>
            <div className="small mt">Children in school: {kids.map((k) => `${k.name} (${streamLabel(data, k.streamId)})`).join(", ")}</div>
          </div>
        );
      })}
    </Modal>
  );
}

function AdmitModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, update, toast } = useStore();
  const blank = { name: "", gender: "F" as "M" | "F", dob: "2014-01-01", streamId: "g7e", upi: "", kpseaNo: "", birthCertNo: "", religion: "CRE" as Learner["religion"], boarding: "Day" as Learner["boarding"], specialNeeds: "", guardianMode: "new", guardianId: "", gName: "", gPhone: "", gEmail: "", gId: "", gRel: "Mother" as Guardian["relationship"] };
  const [f, setF] = useState(blank);
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));

  const submit = () => {
    if (!f.name.trim()) return toast("Enter the learner's name");
    if (f.guardianMode === "new" && (!f.gName.trim() || !f.gPhone.trim())) return toast("Enter guardian name and phone");
    if (f.guardianMode === "existing" && !f.guardianId) return toast("Select an existing parent");
    const year = data.settings.currentYear;
    const count = data.learners.filter((l) => l.admNo.includes(`/${year}/`)).length + 1;
    const admNo = `MJS/${year}/${String(count).padStart(3, "0")}`;
    const gid = f.guardianMode === "existing" ? f.guardianId : uid("g");
    update((d) => ({
      ...d,
      guardians: f.guardianMode === "new" ? [...d.guardians, { id: gid, name: f.gName, phone: f.gPhone, email: f.gEmail, idNo: f.gId, relationship: f.gRel }] : d.guardians,
      learners: [...d.learners, {
        id: uid("l"), admNo, name: f.name.trim(), gender: f.gender, dob: f.dob, streamId: f.streamId, upi: f.upi.toUpperCase(),
        kpseaNo: f.kpseaNo, birthCertNo: f.birthCertNo, guardianIds: [gid], religion: f.religion, language: "Kiswahili",
        specialNeeds: f.specialNeeds || undefined, status: "active", admittedOn: new Date().toISOString().slice(0, 10), boarding: f.boarding, sbaComplete: true,
      }],
    }));
    toast(`${f.name} admitted as ${admNo}`);
    setF(blank);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Admit new learner" width={720}>
      <div className="form-grid">
        <Field label="Full name" full><input value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Cynthia Achieng Otieno" /></Field>
        <Field label="Gender"><select value={f.gender} onChange={(e) => set("gender", e.target.value)}><option value="F">Female</option><option value="M">Male</option></select></Field>
        <Field label="Date of birth"><input type="date" value={f.dob} onChange={(e) => set("dob", e.target.value)} /></Field>
        <Field label="Class"><select value={f.streamId} onChange={(e) => set("streamId", e.target.value)}>{data.streams.map((s) => <option key={s.id} value={s.id}>Grade {s.grade} {s.name}</option>)}</select></Field>
        <Field label="Day / Boarding"><select value={f.boarding} onChange={(e) => set("boarding", e.target.value)}><option>Day</option><option>Boarding</option></select></Field>
        <Field label="Birth certificate no."><input value={f.birthCertNo} onChange={(e) => set("birthCertNo", e.target.value)} /></Field>
        <Field label="KEMIS UPI" hint="Leave blank if not yet assigned"><input value={f.upi} onChange={(e) => set("upi", e.target.value)} /></Field>
        <Field label="KPSEA assessment no."><input value={f.kpseaNo} onChange={(e) => set("kpseaNo", e.target.value)} /></Field>
        <Field label="Religious Education"><select value={f.religion} onChange={(e) => set("religion", e.target.value)}><option>CRE</option><option>IRE</option><option>HRE</option></select></Field>
        <Field label="Special needs / medical" full><input value={f.specialNeeds} onChange={(e) => set("specialNeeds", e.target.value)} placeholder="Optional" /></Field>
      </div>
      <h3 className="mt">Parent / guardian</h3>
      <div className="row gap mt">
        <label className="row gap"><input type="radio" checked={f.guardianMode === "new"} onChange={() => set("guardianMode", "new")} /> New parent</label>
        <label className="row gap"><input type="radio" checked={f.guardianMode === "existing"} onChange={() => set("guardianMode", "existing")} /> Existing parent (sibling already in school)</label>
      </div>
      <div className="form-grid mt">
        {f.guardianMode === "existing" ? (
          <Field label="Select parent" full>
            <select value={f.guardianId} onChange={(e) => set("guardianId", e.target.value)}>
              <option value="">— choose —</option>
              {data.guardians.map((g) => <option key={g.id} value={g.id}>{g.name} · {g.phone}</option>)}
            </select>
          </Field>
        ) : (
          <>
            <Field label="Name"><input value={f.gName} onChange={(e) => set("gName", e.target.value)} /></Field>
            <Field label="Relationship"><select value={f.gRel} onChange={(e) => set("gRel", e.target.value)}><option>Mother</option><option>Father</option><option>Guardian</option></select></Field>
            <Field label="Phone (M-Pesa)"><input value={f.gPhone} onChange={(e) => set("gPhone", e.target.value)} placeholder="07XX XXX XXX" /></Field>
            <Field label="National ID"><input value={f.gId} onChange={(e) => set("gId", e.target.value)} /></Field>
            <Field label="Email" full><input value={f.gEmail} onChange={(e) => set("gEmail", e.target.value)} /></Field>
          </>
        )}
      </div>
      <div className="row gap mt" style={{ justifyContent: "flex-end" }}>
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" onClick={submit}>Admit learner</button>
      </div>
    </Modal>
  );
}
