"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { Badge, Card, Field, Guard, Modal, PageHeader } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { fmtDate, todayISO, uid } from "@/lib/utils";
import type { Notice } from "@/lib/types";

export default function NoticesPage() {
  return <Guard perms={["notices.view"]}><Notices /></Guard>;
}

function Notices() {
  const { data, user, can, update, toast } = useStore();
  const send = can("notices.send");
  const aud = user?.role === "parent" ? ["Everyone", "Parents"] : user?.role === "teacher" ? ["Everyone", "Staff"] : ["Everyone", "Staff", "Parents"];
  const list = data.notices.filter((n) => aud.includes(n.audience)).sort((a, b) => b.date.localeCompare(a.date));
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<{ title: string; body: string; audience: Notice["audience"]; channel: Notice["channel"] }>({ title: "", body: "", audience: "Everyone", channel: ["App", "SMS"] });

  const toggle = (c: "App" | "SMS" | "Email") => setF((x) => ({ ...x, channel: x.channel.includes(c) ? x.channel.filter((y) => y !== c) : [...x.channel, c] }));

  const publish = () => {
    if (!f.title.trim() || !f.body.trim()) return toast("Enter a title and message");
    update((d) => ({ ...d, notices: [...d.notices, { ...f, id: uid("n"), date: todayISO(), author: user?.name ?? "" }] }));
    const recipients = f.audience === "Staff" ? data.staff.length : f.audience === "Parents" ? data.guardians.length : data.staff.length + data.guardians.length;
    toast(`Sent to ${recipients} recipients via ${f.channel.join(", ")}`);
    setF({ title: "", body: "", audience: "Everyone", channel: ["App", "SMS"] });
    setOpen(false);
  };

  return (
    <>
      <PageHeader title="Notices & communication" subtitle={`SMS sender ID: ${data.settings.smsSenderId}`} actions={send && <button className="btn primary" onClick={() => setOpen(true)}><Icon name="plus" size={16} /> New notice</button>} />
      <div className="grid">
        {list.map((n) => (
          <Card key={n.id} title={n.title} action={<div className="row gap"><Badge tone={n.audience === "Staff" ? "blue" : n.audience === "Parents" ? "amber" : "green"}>{n.audience}</Badge>{n.channel.map((c) => <Badge key={c}>{c}</Badge>)}</div>}>
            <p style={{ margin: 0 }}>{n.body}</p>
            <div className="small muted mt">{fmtDate(n.date)} · {n.author}</div>
          </Card>
        ))}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="New notice">
        <div className="form-grid">
          <Field label="Title" full><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <Field label="Message" full hint={`${f.body.length} characters · ${Math.max(1, Math.ceil(f.body.length / 160))} SMS`}><textarea rows={5} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field>
          <Field label="Audience"><select value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value as Notice["audience"] })}><option>Everyone</option><option>Staff</option><option>Parents</option></select></Field>
          <Field label="Channels"><div className="row gap">{(["App", "SMS", "Email"] as const).map((c) => <label key={c} className="row gap" style={{ gap: 5 }}><input type="checkbox" checked={f.channel.includes(c)} onChange={() => toggle(c)} />{c}</label>)}</div></Field>
        </div>
        <div className="row gap mt" style={{ justifyContent: "flex-end" }}><button className="btn" onClick={() => setOpen(false)}>Cancel</button><button className="btn primary" onClick={publish}>Send</button></div>
      </Modal>
    </>
  );
}
