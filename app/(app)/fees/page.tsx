"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { Badge, Card, Field, Guard, Modal, PageHeader, Stat, Tabs } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { balanceOf, childrenOf, downloadCSV, fmtDate, gradeOf, ksh, mpesaRef, paidBy, streamLabel, termFee, uid } from "@/lib/utils";
import type { Grade, Payment } from "@/lib/types";

export default function FeesPage() {
  const { can } = useStore();
  return (
    <Guard perms={["fees.viewAll", "fees.viewChildren"]}>
      {can("fees.viewAll") ? <SchoolFees /> : <ParentFees />}
    </Guard>
  );
}

/* ============ Secretary / Bursar / Director ============ */

function SchoolFees() {
  const { data, can } = useStore();
  const [tab, setTab] = useState<"balances" | "payments" | "structure">("balances");
  const [payOpen, setPayOpen] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const [q, setQ] = useState("");
  const [only, setOnly] = useState<"all" | "owing" | "cleared">("all");

  const active = data.learners.filter((l) => l.status === "active");
  const billed = active.reduce((a, l) => a + termFee(data, gradeOf(data, l)), 0);
  const collected = active.reduce((a, l) => a + paidBy(data, l.id), 0);
  const mpesa = data.payments.filter((p) => p.method === "M-Pesa" && p.term === data.settings.currentTerm).reduce((a, p) => a + p.amount, 0);

  const rows = useMemo(() => active
    .filter((l) => !q || l.name.toLowerCase().includes(q.toLowerCase()) || l.admNo.toLowerCase().includes(q.toLowerCase()))
    .map((l) => ({ l, fee: termFee(data, gradeOf(data, l)), paid: paidBy(data, l.id), bal: balanceOf(data, l) }))
    .filter((r) => only === "all" || (only === "owing" ? r.bal > 0 : r.bal <= 0))
    .sort((a, b) => b.bal - a.bal), [data, q, only, active]);

  return (
    <>
      <PageHeader
        title="Fees & payments"
        subtitle={`Term ${data.settings.currentTerm}, ${data.settings.currentYear} · M-Pesa Paybill ${data.settings.paybill}, account = admission number`}
        actions={can("fees.collect") && <button className="btn primary" onClick={() => setPayOpen("")}><Icon name="plus" size={16} /> Receive payment</button>}
      />
      <div className="grid g4" style={{ marginBottom: 16 }}>
        <Stat label="Total billed" value={ksh(billed)} icon="file" />
        <Stat label="Collected" value={ksh(collected)} sub={`${Math.round((collected / billed) * 100)}%`} icon="wallet" tone="green" />
        <Stat label="Outstanding" value={ksh(billed - collected)} sub={`${rows.filter((r) => r.bal > 0).length} learners owing`} icon="bell" tone="red" />
        <Stat label="Via M-Pesa" value={ksh(mpesa)} sub="auto-reconciled" icon="phone" tone="blue" />
      </div>
      <Tabs tabs={[{ id: "balances", label: "Balances" }, { id: "payments", label: "Payments" }, { id: "structure", label: "Fee structure" }]} value={tab} onChange={setTab} />

      {tab === "balances" && (
        <Card pad={false}>
          <div className="row gap wrap" style={{ padding: 14 }}>
            <div className="search"><Icon name="search" size={16} /><input placeholder="Search learner" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <select style={{ width: 160 }} value={only} onChange={(e) => setOnly(e.target.value as typeof only)}><option value="all">All</option><option value="owing">With balance</option><option value="cleared">Cleared</option></select>
            <span className="spacer" />
            <button className="btn" onClick={() => downloadCSV("fee-balances.csv", [["Adm No", "Name", "Class", "Billed", "Paid", "Balance"], ...rows.map((r) => [r.l.admNo, r.l.name, streamLabel(data, r.l.streamId), r.fee, r.paid, r.bal])])}><Icon name="download" size={16} /> Export</button>
            <button className="btn" onClick={() => alert(`Demo: SMS reminder would be sent to ${rows.filter((r) => r.bal > 0).length} parents via sender ID ${data.settings.smsSenderId}.`)}><Icon name="bell" size={16} /> SMS reminders</button>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Adm No</th><th>Learner</th><th>Class</th><th className="num">Billed</th><th className="num">Paid</th><th className="num">Balance</th><th></th></tr></thead>
              <tbody>
                {rows.map(({ l, fee, paid, bal }) => (
                  <tr key={l.id}>
                    <td>{l.admNo}</td><td className="strong">{l.name}</td><td>{streamLabel(data, l.streamId)}</td>
                    <td className="num">{ksh(fee)}</td><td className="num">{ksh(paid)}</td>
                    <td className="num">{bal > 0 ? <Badge tone="red">{ksh(bal)}</Badge> : <Badge tone="green">Cleared{bal < 0 ? ` (+${ksh(-bal)})` : ""}</Badge>}</td>
                    <td>{can("fees.collect") && <button className="btn sm" onClick={() => setPayOpen(l.id)}>Receive</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === "payments" && (
        <Card pad={false}>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Receipt</th><th>Date</th><th>Learner</th><th>Method</th><th>Reference</th><th>Received by</th><th className="num">Amount</th><th></th></tr></thead>
              <tbody>
                {[...data.payments].sort((a, b) => b.date.localeCompare(a.date) || b.receiptNo.localeCompare(a.receiptNo)).map((p) => (
                  <tr key={p.id}>
                    <td className="strong">{p.receiptNo}</td><td>{fmtDate(p.date)}</td>
                    <td>{data.learners.find((l) => l.id === p.learnerId)?.name}</td>
                    <td><Badge tone={p.method === "M-Pesa" ? "green" : p.method === "Bank" ? "blue" : "gray"}>{p.method}</Badge></td>
                    <td>{p.ref}</td><td className="small muted">{p.receivedBy}</td>
                    <td className="num strong">{ksh(p.amount)}</td>
                    <td><button className="btn sm" onClick={() => setReceipt(p)}>Receipt</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === "structure" && <Structure />}

      <ReceiveModal learnerId={payOpen} onClose={() => setPayOpen(null)} onDone={(p) => { setPayOpen(null); setReceipt(p); }} />
      <ReceiptModal payment={receipt} onClose={() => setReceipt(null)} />
    </>
  );
}

function Structure() {
  const { data, update, can, toast } = useStore();
  const edit = can("fees.manageStructure");
  const [name, setName] = useState("");
  const setAmt = (id: string, g: Grade, v: number) => update((d) => ({ ...d, feeItems: d.feeItems.map((f) => (f.id === id ? { ...f, amounts: { ...f.amounts, [g]: v } } : f)) }));
  return (
    <Card title={`Fee structure per term · Term ${data.settings.currentTerm}`} pad={false} action={edit && (
      <div className="row gap"><input style={{ width: 200 }} placeholder="New vote head" value={name} onChange={(e) => setName(e.target.value)} /><button className="btn sm primary" onClick={() => { if (!name.trim()) return; update((d) => ({ ...d, feeItems: [...d.feeItems, { id: uid("f"), name, amounts: { 7: 0, 8: 0, 9: 0 } }] })); setName(""); toast("Vote head added"); }}>Add</button></div>
    )}>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Vote head</th>{([7, 8, 9] as Grade[]).map((g) => <th key={g} className="num">Grade {g}</th>)}{edit && <th></th>}</tr></thead>
          <tbody>
            {data.feeItems.map((f) => (
              <tr key={f.id}>
                <td className="strong">{f.name}</td>
                {([7, 8, 9] as Grade[]).map((g) => (
                  <td key={g} className="num">{edit ? <input className="score-input" style={{ width: 100 }} type="number" value={f.amounts[g]} onChange={(e) => setAmt(f.id, g, Number(e.target.value))} /> : ksh(f.amounts[g])}</td>
                ))}
                {edit && <td><button className="btn sm danger" onClick={() => update((d) => ({ ...d, feeItems: d.feeItems.filter((x) => x.id !== f.id) }))}>Remove</button></td>}
              </tr>
            ))}
            <tr><td className="strong">TOTAL PER TERM</td>{([7, 8, 9] as Grade[]).map((g) => <td key={g} className="num strong">{ksh(termFee(data, g))}</td>)}{edit && <td></td>}</tr>
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function ReceiveModal({ learnerId, onClose, onDone }: { learnerId: string | null; onClose: () => void; onDone: (p: Payment) => void }) {
  const { data, user, update, toast } = useStore();
  const [lid, setLid] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<Payment["method"]>("M-Pesa");
  const [ref, setRef] = useState("");
  const open = learnerId !== null;
  const current = lid || learnerId || "";
  const l = data.learners.find((x) => x.id === current);

  const save = () => {
    const amt = Number(amount);
    if (!l) return toast("Select a learner");
    if (!amt || amt <= 0) return toast("Enter a valid amount");
    if (method !== "Cash" && !ref.trim()) return toast("Enter the transaction reference");
    const num = Math.max(...data.payments.map((p) => Number(p.receiptNo.split("-")[1]) || 0), 4000) + 1;
    const p: Payment = { id: uid("p"), receiptNo: `RCT-${num}`, learnerId: l.id, amount: amt, method, ref: method === "Cash" ? "CASH" : ref.toUpperCase(), date: new Date().toISOString().slice(0, 10), receivedBy: user?.name ?? "", term: data.settings.currentTerm, year: data.settings.currentYear };
    update((d) => ({ ...d, payments: [...d.payments, p] }));
    toast(`${ksh(amt)} received · ${p.receiptNo}`);
    setLid(""); setAmount(""); setRef("");
    onDone(p);
  };

  return (
    <Modal open={open} onClose={() => { setLid(""); onClose(); }} title="Receive fee payment">
      <div className="form-grid">
        <Field label="Learner" full>
          <select value={current} onChange={(e) => setLid(e.target.value)}>
            <option value="">— select learner —</option>
            {data.learners.filter((x) => x.status === "active").map((x) => <option key={x.id} value={x.id}>{x.admNo} · {x.name} · {streamLabel(data, x.streamId)}</option>)}
          </select>
        </Field>
        {l && <div className="field full callout">Current balance: <strong>{ksh(balanceOf(data, l))}</strong></div>}
        <Field label="Amount (KSh)"><input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <Field label="Method"><select value={method} onChange={(e) => setMethod(e.target.value as Payment["method"])}><option>M-Pesa</option><option>Bank</option><option>Cash</option></select></Field>
        {method !== "Cash" && <Field label={method === "M-Pesa" ? "M-Pesa transaction code" : "Bank slip reference"} full><input value={ref} onChange={(e) => setRef(e.target.value)} placeholder={method === "M-Pesa" ? "e.g. TKL4H7XQ2P" : ""} /></Field>}
      </div>
      <div className="row gap mt" style={{ justifyContent: "flex-end" }}><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>Save & issue receipt</button></div>
    </Modal>
  );
}

function ReceiptModal({ payment, onClose }: { payment: Payment | null; onClose: () => void }) {
  const { data } = useStore();
  if (!payment) return null;
  const l = data.learners.find((x) => x.id === payment.learnerId)!;
  const s = data.settings;
  return (
    <Modal open onClose={onClose} title={`Receipt ${payment.receiptNo}`} width={480}>
      <div style={{ textAlign: "center", borderBottom: "1px dashed var(--border)", paddingBottom: 12 }}>
        <h3>{s.name}</h3>
        <div className="small muted">{s.postalAddress}<br />{s.phone} · {s.email}</div>
      </div>
      <dl className="kv mt">
        <dt>Receipt No.</dt><dd>{payment.receiptNo}</dd>
        <dt>Date</dt><dd>{fmtDate(payment.date)}</dd>
        <dt>Learner</dt><dd>{l.name}</dd>
        <dt>Adm No. / Class</dt><dd>{l.admNo} · {streamLabel(data, l.streamId)}</dd>
        <dt>Method</dt><dd>{payment.method} {payment.ref !== "CASH" && `(${payment.ref})`}</dd>
        <dt>Amount</dt><dd style={{ fontSize: 18 }}>{ksh(payment.amount)}</dd>
        <dt>Balance now</dt><dd>{ksh(balanceOf(data, l))}</dd>
        <dt>Served by</dt><dd>{payment.receivedBy}</dd>
      </dl>
      <div className="row gap mt" style={{ justifyContent: "flex-end" }}><button className="btn" onClick={() => window.print()}><Icon name="printer" size={16} /> Print</button><button className="btn primary" onClick={onClose}>Done</button></div>
    </Modal>
  );
}

/* ============ Parent ============ */

function ParentFees() {
  const { data, user, update, toast } = useStore();
  const kids = childrenOf(data, user);
  const guardian = data.guardians.find((g) => g.id === user?.guardianId);
  const [open, setOpen] = useState(false);
  const [kid, setKid] = useState(kids[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState(guardian?.phone ?? "");
  const [stage, setStage] = useState<"form" | "waiting">("form");
  const total = kids.reduce((a, k) => a + Math.max(0, balanceOf(data, k)), 0);
  const payments = data.payments.filter((p) => kids.some((k) => k.id === p.learnerId)).sort((a, b) => b.date.localeCompare(a.date));

  const pay = () => {
    const amt = Number(amount);
    if (!amt || amt < 10) return toast("Enter an amount of at least KSh 10");
    setStage("waiting");
    setTimeout(() => {
      const num = Math.max(...data.payments.map((p) => Number(p.receiptNo.split("-")[1]) || 0), 4000) + 1;
      update((d) => ({ ...d, payments: [...d.payments, { id: uid("p"), receiptNo: `RCT-${num}`, learnerId: kid, amount: amt, method: "M-Pesa", ref: mpesaRef(), date: new Date().toISOString().slice(0, 10), receivedBy: "M-Pesa STK Push (auto)", term: d.settings.currentTerm, year: d.settings.currentYear }] }));
      toast(`Payment of ${ksh(amt)} received. Thank you!`);
      setStage("form"); setOpen(false); setAmount("");
    }, 2200);
  };

  return (
    <>
      <PageHeader title="School fees" subtitle="One family statement for all your children" actions={<button className="btn primary" onClick={() => setOpen(true)}><Icon name="phone" size={16} /> Pay with M-Pesa</button>} />
      <div className="grid g3" style={{ marginBottom: 16 }}>
        <Stat label="Family balance (this term)" value={ksh(total)} icon="wallet" tone={total > 0 ? "red" : "green"} />
        <Stat label="Paybill" value={data.settings.paybill} sub={`Account: child's admission no.`} icon="phone" tone="green" />
        <Stat label="Children" value={kids.length} sub={kids.map((k) => k.name.split(" ")[0]).join(", ")} icon="users" tone="blue" />
      </div>
      <div className="grid g2">
        {kids.map((k) => {
          const g = gradeOf(data, k);
          return (
            <Card key={k.id} title={`${k.name} · ${streamLabel(data, k.streamId)}`} action={<Badge tone={balanceOf(data, k) > 0 ? "red" : "green"}>{balanceOf(data, k) > 0 ? ksh(balanceOf(data, k)) + " due" : "Cleared"}</Badge>}>
              <div className="list">
                {data.feeItems.map((f) => <div key={f.id} className="list-item"><span style={{ flex: 1 }}>{f.name}</span><span>{ksh(f.amounts[g])}</span></div>)}
                <div className="list-item strong"><span style={{ flex: 1 }}>Total billed</span><span>{ksh(termFee(data, g))}</span></div>
                <div className="list-item"><span style={{ flex: 1 }}>Paid</span><span style={{ color: "var(--green)" }}>− {ksh(paidBy(data, k.id))}</span></div>
              </div>
            </Card>
          );
        })}
      </div>
      <Card title="Payment history" className="mt" pad={false}>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Receipt</th><th>Child</th><th>Method</th><th>Reference</th><th className="num">Amount</th></tr></thead>
            <tbody>{payments.map((p) => <tr key={p.id}><td>{fmtDate(p.date)}</td><td>{p.receiptNo}</td><td>{data.learners.find((l) => l.id === p.learnerId)?.name}</td><td>{p.method}</td><td>{p.ref}</td><td className="num strong">{ksh(p.amount)}</td></tr>)}</tbody>
          </table>
        </div>
      </Card>
      <Modal open={open} onClose={() => stage === "form" && setOpen(false)} title="Pay fees via M-Pesa" width={460}>
        {stage === "form" ? (
          <>
            <div className="form-grid">
              <Field label="Pay for" full><select value={kid} onChange={(e) => setKid(e.target.value)}>{kids.map((k) => <option key={k.id} value={k.id}>{k.name} · balance {ksh(Math.max(0, balanceOf(data, k)))}</option>)}</select></Field>
              <Field label="Amount (KSh)"><input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
              <Field label="M-Pesa phone"><input value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
            </div>
            <p className="small muted mt">You will receive an M-Pesa prompt on your phone. Enter your PIN to complete. (Demo: payment is simulated.)</p>
            <div className="row gap mt" style={{ justifyContent: "flex-end" }}><button className="btn" onClick={() => setOpen(false)}>Cancel</button><button className="btn primary" onClick={pay}>Send prompt</button></div>
          </>
        ) : (
          <div style={{ textAlign: "center", padding: 20 }}>
            <div className="spinner" style={{ margin: "0 auto 14px" }} />
            <strong>Check your phone</strong>
            <p className="muted">Enter your M-Pesa PIN on {phone} to pay {ksh(Number(amount))} to {data.settings.name}.</p>
          </div>
        )}
      </Modal>
    </>
  );
}
