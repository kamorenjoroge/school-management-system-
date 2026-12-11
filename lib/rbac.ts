import type { Role } from "./types";

/**
 * Role-Based Access Control (RBAC).
 * Every screen, dashboard widget and button checks a permission, not a role.
 * To change what a role can do, edit ROLE_PERMISSIONS only.
 */
export type Permission =
  | "dashboard.view"
  | "learners.view"
  | "learners.admit"
  | "staff.view"
  | "staff.manage"
  | "academics.view"
  | "academics.manage" // streams, class teachers, teacher-subject allocation
  | "subjects.manage"
  | "marks.enter" // only for allocated class + subject
  | "marks.approve"
  | "results.viewAll"
  | "results.viewOwnClasses"
  | "results.viewChildren"
  | "attendance.mark"
  | "attendance.viewAll"
  | "homework.manage"
  | "homework.viewChildren"
  | "fees.collect"
  | "fees.viewAll"
  | "fees.manageStructure"
  | "fees.viewChildren"
  | "fees.payOnline"
  | "notices.send"
  | "notices.view"
  | "reports.view"
  | "settings.school"
  | "settings.appearance"
    | "library.manage" // add books, issue & receive returns
  | "library.view"   // browse catalogue, see own / children's loans
  | "settings.reset";

const ALL: Permission[] = [
  "dashboard.view", "learners.view", "learners.admit", "staff.view", "staff.manage",
  "academics.view", "academics.manage", "subjects.manage", "marks.approve", "results.viewAll",
  "attendance.viewAll", "fees.collect", "fees.viewAll", "fees.manageStructure",
  "notices.send", "notices.view", "reports.view", "settings.school", "settings.appearance", "settings.reset", "library.manage", "library.view"
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  director: ALL,
  headteacher: [
    "dashboard.view", "learners.view", "learners.admit", "staff.view", "staff.manage",
    "academics.view", "academics.manage", "subjects.manage", "marks.approve", "results.viewAll",
    "attendance.viewAll", "fees.viewAll", "notices.send", "notices.view", "reports.view",
    "settings.appearance", "library.manage", "library.view"
  ],
  secretary: [
    "dashboard.view", "learners.view", "learners.admit", "staff.view", "staff.manage",
    "academics.view", "results.viewAll", "attendance.viewAll", "fees.collect", "fees.viewAll",
    "fees.manageStructure", "notices.send", "notices.view", "reports.view",
    "settings.school", "settings.appearance", "settings.reset",
  ],
  teacher: [
    "dashboard.view", "academics.view", "marks.enter", "results.viewOwnClasses",
    "attendance.mark", "homework.manage", "notices.view", "settings.appearance", "library.manage", "library.view"
  ],
  parent: [
    "dashboard.view", "results.viewChildren", "homework.viewChildren", "fees.viewChildren",
    "fees.payOnline", "notices.view", "settings.appearance","library.manage", "library.view"
  ],
};

export const ROLE_LABEL: Record<Role, string> = {
  director: "Director",
  headteacher: "Head Teacher",
  secretary: "Secretary / Bursar",
  teacher: "Teacher",
  parent: "Parent / Guardian",
};

export function can(role: Role | undefined, ...perms: Permission[]): boolean {
  if (!role) return false;
  return perms.some((p) => ROLE_PERMISSIONS[role].includes(p));
}

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  /** visible when the role has ANY of these permissions */
  perms: Permission[];
}

export const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "home", perms: ["dashboard.view"] },
  { href: "/learners", label: "Learners", icon: "users", perms: ["learners.view"] },
  { href: "/staff", label: "Staff", icon: "briefcase", perms: ["staff.view"] },
  { href: "/academics", label: "Academics", icon: "book", perms: ["academics.view"] },
  { href: "/marks", label: "Marks Entry", icon: "edit", perms: ["marks.enter", "marks.approve"] },
  { href: "/results", label: "Results", icon: "chart", perms: ["results.viewAll", "results.viewOwnClasses", "results.viewChildren"] },
  { href: "/attendance", label: "Attendance", icon: "check", perms: ["attendance.mark", "attendance.viewAll"] },
  { href: "/homework", label: "Assignments", icon: "clipboard", perms: ["homework.manage", "homework.viewChildren"] },
    { href: "/library", label: "Library", icon: "book", perms: ["library.view"] },
  { href: "/fees", label: "Fees", icon: "wallet", perms: ["fees.viewAll", "fees.viewChildren"] },
  { href: "/notices", label: "Notices", icon: "bell", perms: ["notices.view"] },
  { href: "/reports", label: "Reports & KEMIS", icon: "file", perms: ["reports.view"] },
  { href: "/settings", label: "Settings", icon: "settings", perms: ["settings.appearance"] },
];
