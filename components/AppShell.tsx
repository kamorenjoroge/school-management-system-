"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { NAV, ROLE_LABEL } from "@/lib/rbac";
import { initials } from "@/lib/utils";
import { Icon } from "./Icon";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { data, user, can, logout, update } = useStore();
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user) router.replace("/login");
  }, [user, router]);

  useEffect(() => setOpen(false), [path]);

  if (!user) return null;

  const nav = NAV.filter((n) => can(...n.perms));
  const dark = document.documentElement.dataset.theme === "dark";

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="brand">
          <div className="logo">{initials(data.settings.name)}</div>
          <div>
            <strong>{data.settings.name}</strong>
            <small>{data.settings.motto}</small>
          </div>
        </div>
        <nav>
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className={path.startsWith(n.href) ? "active" : ""}>
              <Icon name={n.icon} />
              <span>{n.label}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-foot">
          <small>Term {data.settings.currentTerm}, {data.settings.currentYear}</small>
          <small>Demo build · mock data</small>
        </div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <div className="main">
        <header className="topbar">
          <button className="icon-btn mobile-only" onClick={() => setOpen(true)} aria-label="Menu"><Icon name="menu" /></button>
          <div className="topbar-title muted">Junior School (Grade 7–9) · CBE</div>
          <div className="row gap">
            <button
              className="icon-btn"
              title="Toggle theme"
              onClick={() => update((d) => ({ ...d, theme: { ...d.theme, mode: dark ? "light" : "dark" } }))}
            >
              <Icon name={dark ? "sun" : "moon"} />
            </button>
            <div className="user-chip">
              <div className="avatar">{initials(user.name)}</div>
              <div className="hide-sm">
                <strong>{user.name}</strong>
                <small>{ROLE_LABEL[user.role]}</small>
              </div>
            </div>
            <button className="icon-btn" title="Sign out" onClick={() => { logout(); router.replace("/login"); }}>
              <Icon name="logout" />
            </button>
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
