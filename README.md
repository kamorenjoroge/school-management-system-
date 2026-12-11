# Mwangaza Junior School – School Management System (Demo)

A role-based school management system for **Kenyan Junior Schools (Grade 7–9)** under Competency-Based Education (CBE).
Built with **Next.js 15 (App Router) + TypeScript**. No database yet: everything runs on **mock Kenyan data**
stored in the browser (localStorage), so you can click around and make changes.

## Run it

```bash
npm install
npm run dev
# open http://localhost:3000
```

On the sign-in page, choose a demo account. The **same dashboard** shows different widgets, menus and buttons for each role.

| Demo user | Role | Can do |
|---|---|---|
| Peter Kamau Gitau | Director | Everything |
| Grace Akinyi Odhiambo | Head Teacher | Academics, allocate teachers to class + subject, approve marks, view finance |
| Faith Wambui Njoroge | Secretary / Bursar | Admit learners & staff, receive fees, fee structure, school settings |
| John Otieno Ouma / Lucy Njeri | Teacher | Marks, register, assignments, **only for allocated classes/subjects** |
| Mary Wanjiku Kamau | Parent | Sees **both** her children (Grade 7 & 9) on one account: fees, M-Pesa, results |

## Features

- **Role-based access control:** `lib/rbac.ts`. Pages, nav items, dashboard widgets and buttons check *permissions*, not roles.
- **Universal dashboard:** `app/(app)/dashboard/page.tsx`. Each widget declares the permissions it needs.
- **9 MoE core learning areas** (locked) + school extras (French, clubs). The admin can add, activate and deactivate extras.
- **Teacher allocation:** the Head Teacher assigns teacher → class → learning area. Workload view.
- **Marks entry → submit → Head Teacher approves.** Locked after submission. Parents only see approved results.
- **KNEC 8-level scale** (EE1…BE2, 8 points each) in `lib/utils.ts`. Broadsheet, CBE report cards, ranking can be turned off.
- **Attendance register** with an option to SMS parents of absent learners. School-wide summary.
- **Fees:** fee structure by vote head per grade, balances, receive payments (M-Pesa / Bank / Cash), receipts, simulated M-Pesa STK push for parents, family statement.
- **One parent → many learners** (sibling-aware admission).
- **KEMIS / KNEC readiness:** missing UPI, KPSEA no., Grade 7–8 SBA checks for KJSEA. CSV exports.
- **Notices** by audience and channel (App/SMS/Email).
- **Settings:** school name, motto, contacts, KEMIS/KNEC codes, Paybill, term dates, and more. **Themes:** light/dark/system, accent colours, density, corner radius.

## Project structure

```
app/
  login/            demo sign-in (role picker)
  (app)/            protected area with sidebar shell
    dashboard learners staff academics marks results
    attendance homework fees notices reports settings
components/         AppShell, UI kit, icons
lib/
  types.ts          data model (ready to map to a real DB)
  mockData.ts       Kenyan sample school (seeded, deterministic)
  rbac.ts           roles → permissions, navigation
  store.tsx         client store (localStorage); swap for API calls later
  utils.ts          fees, levels, helpers
```

## Next steps toward production

1. Replace `lib/store.tsx` with a real backend (e.g. PostgreSQL + Prisma). `lib/types.ts` already describes the tables.
2. Real authentication (NextAuth / Auth.js) with roles stored on users, and permission checks enforced on the server.
3. M-Pesa Daraja API (C2B confirmation URL + STK Push), and an SMS gateway (Africa's Talking).
4. Comply with the Kenya Data Protection Act 2019 (consent, ODPC registration, audit logs).
"# school-management-system-" 
