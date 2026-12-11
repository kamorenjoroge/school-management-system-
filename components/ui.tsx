"use client";

import { useEffect } from "react";
import { useStore } from "@/lib/store";
import type { Permission } from "@/lib/rbac";
import { levelOf } from "@/lib/utils";
import { Icon } from "./Icon";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {actions && <div className="row gap">{actions}</div>}
    </div>
  );
}

export function Card({ title, action, children, className = "", pad = true }: { title?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <header className="card-head">
          <h3>{title}</h3>
          {action}
        </header>
      )}
      <div className={pad ? "card-body" : ""}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, sub, icon, tone = "accent" }: { label: string; value: React.ReactNode; sub?: React.ReactNode; icon?: string; tone?: "accent" | "green" | "blue" | "amber" | "red" }) {
  return (
    <div className="stat card">
      <div className={`stat-icon tone-${tone}`}>{icon && <Icon name={icon} size={20} />}</div>
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {sub && <div className="stat-sub">{sub}</div>}
      </div>
    </div>
  );
}

export function Badge({ children, tone = "gray" }: { children: React.ReactNode; tone?: string }) {
  return <span className={`badge tone-${tone}`}>{children}</span>;
}

export function LevelBadge({ score }: { score: number | undefined }) {
  if (score === undefined) return <span className="muted">—</span>;
  const l = levelOf(score);
  return <Badge tone={l.tone}>{l.code}</Badge>;
}

export function Modal({ open, onClose, title, children, width = 560 }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; width?: number }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    if (open) window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" style={{ maxWidth: width }} onMouseDown={(e) => e.stopPropagation()}>
        <header className="card-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </header>
        <div className="card-body">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children, hint, full }: { label: string; children: React.ReactNode; hint?: string; full?: boolean }) {
  return (
    <label className={`field ${full ? "full" : ""}`}>
      <span>{label}</span>
      {children}
      {hint && <small className="muted">{hint}</small>}
    </label>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="tabs">
      {tabs.map((t) => (
        <button key={t.id} className={t.id === value ? "active" : ""} onClick={() => onChange(t.id)}>{t.label}</button>
      ))}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="empty">{children}</div>;
}

export function Bar({ value, max, label }: { value: number; max: number; label?: string }) {
  const pct = max ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="bar" title={label}>
      <div className="bar-fill" style={{ width: pct + "%" }} />
    </div>
  );
}

/** Wrap a page: renders "access denied" when the role lacks every listed permission. */
export function Guard({ perms, children }: { perms: Permission[]; children: React.ReactNode }) {
  const { can } = useStore();
  if (!can(...perms)) {
    return (
      <div className="denied card">
        <Icon name="lock" size={36} />
        <h2>Access restricted</h2>
        <p className="muted">Your role does not have permission to open this page. Contact the school administrator if you need access.</p>
      </div>
    );
  }
  return <>{children}</>;
}
