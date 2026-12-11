"use client";

import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { ROLE_LABEL } from "@/lib/rbac";
import { initials } from "@/lib/utils";

const ROLE_DESC: Record<string, string> = {
  director: "Full access: finance, academics, staff, settings",
  headteacher: "Academics, teacher allocation, approves results",
  secretary: "Admissions, fee collection, staff records, school settings",
  teacher: "Marks, attendance & assignments for allocated classes only",
  parent: "All children in one place: fees, M-Pesa, results",
};

export default function LoginPage() {
  const { data, login } = useStore();
  const router = useRouter();
  const s = data.settings;

  return (
    <div className="login">
      <div className="login-hero">
        <div>
          <div className="row gap">
            <div className="logo">{initials(s.name)}</div>
            <div className="kenya-stripe">
              <i style={{ background: "#000" }} /><i style={{ background: "#fff" }} /><i style={{ background: "#bb0000" }} /><i style={{ background: "#fff" }} /><i style={{ background: "#006600" }} />
            </div>
          </div>
          <h1>{s.name}</h1>
          <p style={{ opacity: 0.9, fontSize: 16, maxWidth: 420 }}>
            School management system for Junior School (Grade 7–9) under Kenya&apos;s Competency-Based Education.
          </p>
        </div>
        <div style={{ opacity: 0.85, fontSize: 13, position: "relative", zIndex: 1 }}>
          <div>“{s.motto}”</div>
          <div>{s.postalAddress} · {s.phone}</div>
        </div>
      </div>

      <div className="login-panel">
        <h2>Sign in</h2>
        <p className="muted" style={{ marginTop: 4 }}>
          Demo mode: choose an account to see how the same dashboard changes for each role.
        </p>
        <div className="list" style={{ gap: 10, marginTop: 16 }}>
          {data.users.map((u) => (
            <button
              key={u.id}
              className="role-btn"
              onClick={() => {
                login(u.id);
                router.push("/dashboard");
              }}
            >
              <div className="avatar">{initials(u.name)}</div>
              <div style={{ flex: 1 }}>
                <strong>{u.name}</strong>
                <div className="muted small">{ROLE_LABEL[u.role]} · {ROLE_DESC[u.role]}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
