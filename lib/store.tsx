"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createSeed } from "./mockData";
import { can as canRole, type Permission } from "./rbac";
import type { AppData, User } from "./types";

const KEY = "mwangaza-sms-demo-v1";

interface StoreCtx {
  data: AppData;
  user: User | null;
  update: (fn: (d: AppData) => AppData) => void;
  login: (userId: string) => void;
  logout: () => void;
  reset: () => void;
  can: (...perms: Permission[]) => boolean;
  toast: (msg: string) => void;
}

const Ctx = createContext<StoreCtx | null>(null);

function applyTheme(d: AppData) {
  const root = document.documentElement;
  const sysDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  const dark = d.theme.mode === "dark" || (d.theme.mode === "system" && sysDark);
  root.dataset.theme = dark ? "dark" : "light";
  root.dataset.density = d.theme.density;
  root.style.setProperty("--accent", d.theme.accent);
  root.style.setProperty("--radius", d.theme.radius + "px");
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData | null>(null);
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([]);

  useEffect(() => {
    let initial: AppData;
    try {
      const raw = localStorage.getItem(KEY);
    // merge with seed so new modules (e.g. library) appear for existing saved data
initial = raw ? ({ ...createSeed(), ...(JSON.parse(raw) as Partial<AppData>) } as AppData) : createSeed();
    } catch {
      initial = createSeed();
    }
    setData(initial);
  }, []);

  useEffect(() => {
    if (!data) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* storage may be unavailable – demo keeps working in memory */
    }
    applyTheme(data);
  }, [data]);

  const update = useCallback((fn: (d: AppData) => AppData) => {
    setData((d) => (d ? fn(d) : d));
  }, []);

  const toast = useCallback((msg: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  const value = useMemo<StoreCtx | null>(() => {
    if (!data) return null;
    const user = data.users.find((u) => u.id === data.currentUserId) ?? null;
    return {
      data,
      user,
      update,
      toast,
      login: (userId) => update((d) => ({ ...d, currentUserId: userId })),
      logout: () => update((d) => ({ ...d, currentUserId: null })),
      reset: () => {
        const fresh = createSeed();
        setData({ ...fresh, currentUserId: data.currentUserId, theme: data.theme });
      },
      can: (...perms) => canRole(user?.role, ...perms),
    };
  }, [data, update, toast]);

  if (!value) {
    return (
      <div className="boot">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="toasts">
        {toasts.map((t) => (
          <div key={t.id} className="toast">{t.msg}</div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useStore must be used inside StoreProvider");
  return c;
}
