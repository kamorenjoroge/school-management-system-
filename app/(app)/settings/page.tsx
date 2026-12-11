"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { Card, Field, Guard, PageHeader, Tabs } from "@/components/ui";
import { ROLE_LABEL, ROLE_PERMISSIONS } from "@/lib/rbac";
import type { Role, SchoolSettings, ThemeSettings } from "@/lib/types";

const ACCENTS = [
  { name: "Kenya Green", value: "#0f7b3f" },
  { name: "Ocean Blue", value: "#1d4ed8" },
  { name: "Maroon", value: "#9f1239" },
  { name: "Royal Purple", value: "#6d28d9" },
  { name: "Sunset Orange", value: "#c2410c" },
  { name: "Teal", value: "#0f766e" },
  { name: "Charcoal", value: "#334155" },
];

export default function SettingsPage() {
  return <Guard perms={["settings.appearance"]}><Settings /></Guard>;
}

type Tab = "school" | "appearance" | "roles" | "data";

function Settings() {
  const { can } = useStore();
  const tabs: { id: Tab; label: string }[] = [
    { id: "school", label: "School profile" },
    { id: "appearance", label: "Theme & appearance" },
    ...(can("settings.school") ? [{ id: "roles" as Tab, label: "Roles & permissions" }] : []),
    ...(can("settings.reset") ? [{ id: "data" as Tab, label: "Demo data" }] : []),
  ];
  const [tab, setTab] = useState<Tab>(can("settings.school") ? "school" : "appearance");
  return (
    <>
      <PageHeader title="Settings" />
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === "school" && <SchoolProfile />}
      {tab === "appearance" && <Appearance />}
      {tab === "roles" && <Roles />}
      {tab === "data" && <DataTab />}
    </>
  );
}

function SchoolProfile() {
  const { data, update, can, toast } = useStore();
  const editable = can("settings.school");
  const [f, setF] = useState<SchoolSettings>(data.settings);
  const set = <K extends keyof SchoolSettings>(k: K, v: SchoolSettings[K]) => setF((x) => ({ ...x, [k]: v }));
  const T = (k: keyof SchoolSettings, label: string, hint?: string, type = "text") => (
    <Field label={label} hint={hint}>
      <input type={type} disabled={!editable} value={String(f[k])} onChange={(e) => set(k, e.target.value as never)} />
    </Field>
  );

  return (
    <div className="grid">
      {!editable && <div className="callout">You can view the school profile. Only the Secretary or Director can edit it.</div>}
      <Card title="School identity">
        <div className="form-grid">
          {T("name", "School name")}
          {T("motto", "Motto")}
          <Field label="Category"><select disabled={!editable} value={f.category} onChange={(e) => set("category", e.target.value as SchoolSettings["category"])}><option>Public</option><option>Private</option></select></Field>
          {T("principal", "Head teacher / Principal")}
          {T("kemisCode", "KEMIS institution code")}
          {T("knecCode", "KNEC centre code")}
        </div>
      </Card>
      <Card title="Contacts & location">
        <div className="form-grid">
          {T("phone", "Phone number")}
          {T("altPhone", "Alternative phone")}
          {T("email", "Email", undefined, "email")}
          {T("website", "Website")}
          {T("postalAddress", "Postal address")}
          {T("physicalAddress", "Physical location")}
          {T("county", "County")}
          {T("subCounty", "Sub-county")}
        </div>
      </Card>
      <Card title="Payments & SMS">
        <div className="form-grid">
          {T("paybill", "M-Pesa Paybill / Till")}
          {T("paybillAccountHint", "Account number format")}
          {T("bankName", "Bank & branch")}
          {T("bankAccount", "Bank account number")}
          {T("smsSenderId", "SMS sender ID", "Max 11 characters")}
        </div>
      </Card>
      <Card title="Academic calendar & results">
        <div className="form-grid">
          <Field label="Current term"><select disabled={!editable} value={f.currentTerm} onChange={(e) => set("currentTerm", Number(e.target.value) as 1 | 2 | 3)}><option value={1}>Term 1</option><option value={2}>Term 2</option><option value={3}>Term 3</option></select></Field>
          <Field label="Academic year"><input type="number" disabled={!editable} value={f.currentYear} onChange={(e) => set("currentYear", Number(e.target.value))} /></Field>
          {T("termStart", "Term opens", undefined, "date")}
          {T("termEnd", "Term closes", undefined, "date")}
          <Field label="Class ranking on broadsheet" hint="CBE discourages ranking; switch off if your school prefers">
            <label className="row gap"><input type="checkbox" disabled={!editable} checked={f.showRanking} onChange={(e) => set("showRanking", e.target.checked)} /> Show positions</label>
          </Field>
        </div>
      </Card>
      {editable && (
        <div className="row gap" style={{ justifyContent: "flex-end" }}>
          <button className="btn" onClick={() => setF(data.settings)}>Discard changes</button>
          <button className="btn primary" onClick={() => { update((d) => ({ ...d, settings: f })); toast("School details saved"); }}>Save changes</button>
        </div>
      )}
    </div>
  );
}

function Appearance() {
  const { data, update } = useStore();
  const t = data.theme;
  const set = (patch: Partial<ThemeSettings>) => update((d) => ({ ...d, theme: { ...d.theme, ...patch } }));
  return (
    <div className="grid g2">
      <Card title="Mode">
        <div className="row gap wrap">
          {(["light", "dark", "system"] as const).map((m) => (
            <button key={m} className={`btn ${t.mode === m ? "primary" : ""}`} onClick={() => set({ mode: m })}>{m === "light" ? "☀ Light" : m === "dark" ? "☾ Dark" : "⚙ System"}</button>
          ))}
        </div>
      </Card>
      <Card title="Accent colour">
        <div className="swatches">
          {ACCENTS.map((a) => <button key={a.value} title={a.name} className={`swatch ${t.accent === a.value ? "on" : ""}`} style={{ background: a.value }} onClick={() => set({ accent: a.value })} />)}
        </div>
        <Field label="Custom (school colours)"><input type="color" value={t.accent} onChange={(e) => set({ accent: e.target.value })} style={{ width: 80 }} /></Field>
      </Card>
      <Card title="Density">
        <div className="row gap">
          {(["comfortable", "compact"] as const).map((dn) => <button key={dn} className={`btn ${t.density === dn ? "primary" : ""}`} onClick={() => set({ density: dn })}>{dn[0].toUpperCase() + dn.slice(1)}</button>)}
        </div>
      </Card>
      <Card title={`Corner roundness · ${t.radius}px`}>
        <input type="range" min={0} max={20} value={t.radius} onChange={(e) => set({ radius: Number(e.target.value) })} style={{ padding: 0 }} />
      </Card>
    </div>
  );
}

function Roles() {
  const roles = Object.keys(ROLE_PERMISSIONS) as Role[];
  const perms = [...new Set(roles.flatMap((r) => ROLE_PERMISSIONS[r]))].sort();
  return (
    <Card title="Who can do what" pad={false}>
      <p className="muted small" style={{ padding: "12px 16px 0" }}>Defined in <code>lib/rbac.ts</code>. Every page, dashboard widget and button checks these permissions.</p>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Permission</th>{roles.map((r) => <th key={r} style={{ textAlign: "center" }}>{ROLE_LABEL[r]}</th>)}</tr></thead>
          <tbody>
            {perms.map((p) => (
              <tr key={p}><td><code>{p}</code></td>{roles.map((r) => <td key={r} style={{ textAlign: "center" }}>{ROLE_PERMISSIONS[r].includes(p) ? "✅" : "—"}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function DataTab() {
  const { reset, toast } = useStore();
  return (
    <Card title="Demo data">
      <p className="muted">All data is mock data saved in this browser (localStorage). Reset to restore the original Kenyan sample school.</p>
      <button className="btn danger" onClick={() => { if (confirm("Reset all demo data?")) { reset(); toast("Demo data restored"); } }}>Reset demo data</button>
    </Card>
  );
}
