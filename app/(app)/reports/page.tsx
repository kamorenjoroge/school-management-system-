"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { Badge, Card, Guard, PageHeader, Stat, Tabs } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { downloadCSV, gradeOf, ksh, paidBy, streamLabel, termFee } from "@/lib/utils";

export default function ReportsPage() {
  return <Guard perms={["reports.view"]}><Reports /></Guard>;
}

function Reports() {
  const [tab, setTab] = useState<"knec" | "enrol" | "finance">("knec");
  return (
    <>
      <PageHeader title="Reports, KEMIS & KNEC" subtitle="Data checks that protect capitation and KJSEA registration" />
      <Tabs tabs={[{ id: "knec", label: "KJSEA readiness (Grade 9)" }, { id: "enrol", label: "Enrolment (KEMIS)" }, { id: "finance", label: "Finance summary" }]} value={tab} onChange={setTab} />
      {tab === "knec" && <Knec />}
      {tab === "enrol" && <Enrolment />}
      {tab === "finance" && <Finance />}
    </>
  );
}

function Knec() {
  const { data } = useStore();
  const g9 = data.learners.filter((l) => l.status === "active" && gradeOf(data, l) === 9);
  const ok = g9.filter((l) => l.upi && l.kpseaNo && l.sbaComplete);
  const Yes = ({ v }: { v: boolean }) => (v ? <Badge tone="green">✓</Badge> : <Badge tone="red">Missing</Badge>);
  return (
    <>
      <div className="callout" style={{ marginBottom: 16 }}>
        To sit KJSEA, a Grade 9 learner must be in the Grade 9 database, have a KPSEA result, and have SBA scores for Grade 7 and 8 in all learning areas. The final score is <strong>60% KJSEA + 20% SBA (Grade 7 & 8) + 20% KPSEA</strong>.
      </div>
      <div className="grid g3" style={{ marginBottom: 16 }}>
        <Stat label="Grade 9 learners" value={g9.length} icon="users" />
        <Stat label="Ready for KJSEA" value={ok.length} icon="check" tone="green" />
        <Stat label="Need action" value={g9.length - ok.length} icon="bell" tone="red" />
      </div>
      <Card pad={false} action={<button className="btn sm" onClick={() => downloadCSV("kjsea-readiness.csv", [["Adm No", "Name", "Class", "UPI", "KPSEA No", "SBA complete"], ...g9.map((l) => [l.admNo, l.name, streamLabel(data, l.streamId), l.upi, l.kpseaNo, l.sbaComplete ? "Yes" : "No"])])}><Icon name="download" size={14} /> Export</button>} title="Grade 9 checklist">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Adm No</th><th>Learner</th><th>Class</th><th>KEMIS UPI</th><th>KPSEA record</th><th>SBA Gr 7 & 8</th><th>Status</th></tr></thead>
            <tbody>
              {g9.map((l) => {
                const ready = !!(l.upi && l.kpseaNo && l.sbaComplete);
                return (
                  <tr key={l.id}>
                    <td>{l.admNo}</td><td className="strong">{l.name}</td><td>{streamLabel(data, l.streamId)}</td>
                    <td><Yes v={!!l.upi} /></td><td><Yes v={!!l.kpseaNo} /></td><td><Yes v={l.sbaComplete} /></td>
                    <td>{ready ? <Badge tone="green">Ready</Badge> : <Badge tone="amber">Fix before deadline</Badge>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

function Enrolment() {
  const { data } = useStore();
  const active = data.learners.filter((l) => l.status === "active");
  const rows = data.streams.map((s) => {
    const ls = active.filter((l) => l.streamId === s.id);
    return { s, b: ls.filter((l) => l.gender === "M").length, g: ls.filter((l) => l.gender === "F").length, sne: ls.filter((l) => l.specialNeeds).length, noUpi: ls.filter((l) => !l.upi).length };
  });
  return (
    <Card title={`Enrolment by class · KEMIS code ${data.settings.kemisCode}`} pad={false} action={<button className="btn sm" onClick={() => downloadCSV("enrolment.csv", [["Class", "Boys", "Girls", "Total", "SNE", "Missing UPI"], ...rows.map((r) => [`Grade ${r.s.grade} ${r.s.name}`, r.b, r.g, r.b + r.g, r.sne, r.noUpi])])}><Icon name="download" size={14} /> Export</button>}>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Class</th><th className="num">Boys</th><th className="num">Girls</th><th className="num">Total</th><th className="num">Special needs</th><th className="num">Missing UPI</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.s.id}><td className="strong">Grade {r.s.grade} {r.s.name}</td><td className="num">{r.b}</td><td className="num">{r.g}</td><td className="num strong">{r.b + r.g}</td><td className="num">{r.sne}</td><td className="num">{r.noUpi ? <Badge tone="red">{r.noUpi}</Badge> : 0}</td></tr>
            ))}
            <tr><td className="strong">TOTAL</td><td className="num strong">{rows.reduce((a, r) => a + r.b, 0)}</td><td className="num strong">{rows.reduce((a, r) => a + r.g, 0)}</td><td className="num strong">{active.length}</td><td className="num">{rows.reduce((a, r) => a + r.sne, 0)}</td><td className="num">{rows.reduce((a, r) => a + r.noUpi, 0)}</td></tr>
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Finance() {
  const { data } = useStore();
  const active = data.learners.filter((l) => l.status === "active");
  const methods = ["M-Pesa", "Bank", "Cash"] as const;
  return (
    <div className="grid g2">
      <Card title="Collection by grade" pad={false}>
        <table>
          <thead><tr><th>Grade</th><th className="num">Billed</th><th className="num">Collected</th><th className="num">Balance</th></tr></thead>
          <tbody>
            {([7, 8, 9] as const).map((g) => {
              const ls = active.filter((l) => gradeOf(data, l) === g);
              const b = ls.length * termFee(data, g);
              const c = ls.reduce((a, l) => a + paidBy(data, l.id), 0);
              return <tr key={g}><td className="strong">Grade {g}</td><td className="num">{ksh(b)}</td><td className="num">{ksh(c)}</td><td className="num">{ksh(b - c)}</td></tr>;
            })}
          </tbody>
        </table>
      </Card>
      <Card title="Collection by payment method" pad={false}>
        <table>
          <thead><tr><th>Method</th><th className="num">Transactions</th><th className="num">Amount</th></tr></thead>
          <tbody>
            {methods.map((m) => {
              const ps = data.payments.filter((p) => p.method === m);
              return <tr key={m}><td className="strong">{m}</td><td className="num">{ps.length}</td><td className="num">{ksh(ps.reduce((a, p) => a + p.amount, 0))}</td></tr>;
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
