import type {
  AppData, Assessment, Book, BookLoan, AttendanceRecord, FeeItem, Grade, Guardian, Homework, Learner, Mark,
  MarkSubmission, Notice, Payment, Staff, Stream, Subject, TeachingAssignment, User,
} from "./types";

/** Deterministic random generator so the demo data is the same on every reset. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The 9 rationalised Junior School (Grade 7–9) learning areas
 * (MoE circular Dec 2023, KICD). 40 lessons per week. All are compulsory.
 */
export const CORE_SUBJECTS: Subject[] = [
  { id: "ENG", code: "901", name: "English", lessonsPerWeek: 5, core: true, active: true },
  { id: "KIS", code: "902", name: "Kiswahili / Kenya Sign Language", lessonsPerWeek: 4, core: true, active: true, options: ["Kiswahili", "KSL"] },
  { id: "MAT", code: "903", name: "Mathematics", lessonsPerWeek: 5, core: true, active: true },
  { id: "ISC", code: "905", name: "Integrated Science", lessonsPerWeek: 5, core: true, active: true },
  { id: "SST", code: "907", name: "Social Studies", lessonsPerWeek: 4, core: true, active: true },
  { id: "REL", code: "908", name: "Religious Education (CRE / IRE / HRE)", lessonsPerWeek: 4, core: true, active: true, options: ["CRE", "IRE", "HRE"] },
  { id: "PTS", code: "911", name: "Pre-Technical Studies", lessonsPerWeek: 4, core: true, active: true },
  { id: "AGN", code: "912", name: "Agriculture and Nutrition", lessonsPerWeek: 4, core: true, active: true },
  { id: "CAS", code: "913", name: "Creative Arts and Sports", lessonsPerWeek: 5, core: true, active: true },
];

const EXTRA_SUBJECTS: Subject[] = [
  { id: "FRE", code: "X01", name: "French (co-curricular)", lessonsPerWeek: 2, core: false, active: true },
  { id: "CHI", code: "X02", name: "Computer Coding Club", lessonsPerWeek: 1, core: false, active: false },
];

const MALE = ["Brian", "Kevin", "Dennis", "Collins", "Ian", "Victor", "Felix", "Allan", "Samuel", "Emmanuel", "Kelvin", "Joseph", "Daniel", "Elvis", "Ryan", "Mark", "Abdi", "Ezekiel", "Tony", "Moses"];
const FEMALE = ["Faith", "Mercy", "Sharon", "Cynthia", "Purity", "Joy", "Gloria", "Esther", "Ivy", "Natasha", "Diana", "Linda", "Amina", "Wanjiru", "Achieng", "Neema", "Precious", "Stacy", "Halima", "Tracy"];
const SURNAMES = ["Kamau", "Otieno", "Mutua", "Kiprotich", "Wekesa", "Njoroge", "Ochieng", "Kariuki", "Mwangi", "Omondi", "Kibet", "Maina", "Odhiambo", "Ndungu", "Barasa", "Wafula", "Cheruiyot", "Hassan", "Muriuki", "Nyongesa"];
const G_MALE = ["James", "Peter", "John", "Stephen", "Charles", "Francis", "George", "Patrick", "Mohamed", "Paul"];
const G_FEMALE = ["Mary", "Jane", "Grace", "Lucy", "Rose", "Alice", "Beatrice", "Margaret", "Fatuma", "Agnes"];
const G_MIDDLE_F = ["Wanjiku", "Akinyi", "Chebet", "Mueni", "Nafula", "Njeri", "Atieno", "Wairimu", "Jepkoech", "Moraa"];

function phone(r: () => number) {
  const pre = ["0712", "0722", "0733", "0745", "0757", "0768", "0790", "0110", "0701", "0727"];
  return pre[Math.floor(r() * pre.length)] + String(Math.floor(r() * 900000 + 100000));
}

function code(r: () => number, n: number) {
  const c = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789";
  let s = "";
  for (let i = 0; i < n; i++) s += c[Math.floor(r() * c.length)];
  return s;
}

function weekdaysBack(count: number) {
  const out: string[] = [];
  const d = new Date();
  while (out.length < count) {
    const day = d.getDay();
    if (day !== 0 && day !== 6) {
      out.push(new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10));
    }
    d.setDate(d.getDate() - 1);
  }
  return out;
}

export function createSeed(): AppData {
  const r = rng(2026);
  const subjects = [...CORE_SUBJECTS, ...EXTRA_SUBJECTS];

  // ---------- Staff ----------
  const staff: Staff[] = [
    { id: "s-dir", name: "Peter Kamau Gitau", title: "Director", category: "non-teaching", employer: "BOM", phone: "0722 410 118", email: "director@mwangaza.ac.ke", subjectIds: [], idNo: "21458790", joined: "2015-01-05" },
    { id: "s-head", name: "Grace Akinyi Odhiambo", title: "Head Teacher", category: "teaching", tscNo: "452117", employer: "TSC", phone: "0711 203 554", email: "head@mwangaza.ac.ke", subjectIds: ["SST"], idNo: "24578112", joined: "2018-01-08" },
    { id: "s-dep", name: "Samuel Kiprop Rotich", title: "Deputy Head Teacher (Academics)", category: "teaching", tscNo: "498221", employer: "TSC", phone: "0724 887 102", email: "deputy@mwangaza.ac.ke", subjectIds: ["MAT", "PTS"], idNo: "26631870", joined: "2019-05-02" },
    { id: "t1", name: "John Otieno Ouma", title: "Teacher", category: "teaching", tscNo: "584213", employer: "TSC", phone: "0712 554 902", email: "j.otieno@mwangaza.ac.ke", subjectIds: ["MAT", "PTS"], idNo: "29874511", joined: "2023-01-09" },
    { id: "t2", name: "Lucy Njeri Mwangi", title: "Teacher", category: "teaching", tscNo: "601447", employer: "TSC", phone: "0733 118 270", email: "l.njeri@mwangaza.ac.ke", subjectIds: ["ENG", "KIS"], idNo: "30145872", joined: "2023-01-09" },
    { id: "t3", name: "Hassan Abdi Noor", title: "Teacher", category: "teaching", tscNo: "577902", employer: "TSC", phone: "0745 902 361", email: "h.abdi@mwangaza.ac.ke", subjectIds: ["ISC", "AGN"], idNo: "28412290", joined: "2023-05-02" },
    { id: "t4", name: "Esther Chepkoech Langat", title: "Teacher", category: "teaching", tscNo: "612980", employer: "BOM", phone: "0790 445 231", email: "e.langat@mwangaza.ac.ke", subjectIds: ["SST", "REL"], idNo: "31220458", joined: "2024-01-08" },
    { id: "t5", name: "Brian Wafula Simiyu", title: "Teacher", category: "teaching", tscNo: "620331", employer: "BOM", phone: "0701 662 980", email: "b.wafula@mwangaza.ac.ke", subjectIds: ["CAS", "PTS"], idNo: "32014577", joined: "2024-01-08" },
    { id: "t6", name: "Ann Mutheu Musyoka", title: "Teacher", category: "teaching", tscNo: "598804", employer: "TSC", phone: "0757 330 145", email: "a.mutheu@mwangaza.ac.ke", subjectIds: ["KIS", "ENG"], idNo: "29551204", joined: "2023-05-02" },
    { id: "t7", name: "David Kiprono Kirui", title: "Teacher", category: "teaching", tscNo: "606512", employer: "TSC", phone: "0727 019 884", email: "d.kiprono@mwangaza.ac.ke", subjectIds: ["MAT", "ISC"], idNo: "30887412", joined: "2023-08-28" },
    { id: "t8", name: "Rose Atieno Achieng", title: "Teacher", category: "teaching", tscNo: "615073", employer: "BOM", phone: "0768 204 557", email: "r.atieno@mwangaza.ac.ke", subjectIds: ["AGN", "REL"], idNo: "31702268", joined: "2024-05-06" },
    { id: "s-sec", name: "Faith Wambui Njoroge", title: "Secretary / Bursar", category: "non-teaching", employer: "BOM", phone: "0715 448 220", email: "office@mwangaza.ac.ke", subjectIds: [], idNo: "27741036", joined: "2020-01-06" },
    { id: "s-cook", name: "Margaret Wairimu", title: "Head Cook", category: "non-teaching", employer: "BOM", phone: "0710 559 003", email: "—", subjectIds: [], idNo: "18890231", joined: "2017-01-09" },
    { id: "s-drv", name: "Joseph Mwangi Kinyua", title: "Driver", category: "non-teaching", employer: "BOM", phone: "0723 776 410", email: "—", subjectIds: [], idNo: "22301987", joined: "2019-01-07" },
  ];

  // ---------- Streams ----------
  const streams: Stream[] = [
    { id: "g7e", grade: 7, name: "East", classTeacherId: "t1" },
    { id: "g7w", grade: 7, name: "West", classTeacherId: "t2" },
    { id: "g8e", grade: 8, name: "East", classTeacherId: "t3" },
    { id: "g8w", grade: 8, name: "West", classTeacherId: "t4" },
    { id: "g9e", grade: 9, name: "East", classTeacherId: "t6" },
    { id: "g9w", grade: 9, name: "West", classTeacherId: "t7" },
  ];

  // ---------- Teacher → class → subject allocation (done by Head Teacher) ----------
  const pool: Record<string, string[]> = {
    ENG: ["t2", "t6"], KIS: ["t6", "t2"], MAT: ["t1", "t7"], ISC: ["t3", "t7"], SST: ["t4", "s-head"],
    REL: ["t4", "t8"], PTS: ["t5", "t1"], AGN: ["t8", "t3"], CAS: ["t5"],
  };
  const assignments: TeachingAssignment[] = [];
  streams.forEach((s, i) => {
    Object.entries(pool).forEach(([subj, list]) => {
      assignments.push({ id: `a-${s.id}-${subj}`, teacherId: list[i % list.length], streamId: s.id, subjectId: subj });
    });
  });
  assignments.push({ id: "a-g8e-FRE", teacherId: "t2", streamId: "g8e", subjectId: "FRE" });

  // ---------- Guardians ----------
  const guardians: Guardian[] = [];
  for (let g = 0; g < 40; g++) {
    const isMother = r() < 0.6;
    const surname = SURNAMES[g % SURNAMES.length];
    const first = isMother ? G_FEMALE[Math.floor(r() * G_FEMALE.length)] : G_MALE[Math.floor(r() * G_MALE.length)];
    const middle = isMother ? G_MIDDLE_F[Math.floor(r() * G_MIDDLE_F.length)] + " " : "";
    guardians.push({
      id: `g${g}`,
      name: `${first} ${middle}${surname}`,
      phone: phone(r),
      email: `${first.toLowerCase()}.${surname.toLowerCase()}@gmail.com`,
      idNo: String(Math.floor(r() * 15000000 + 20000000)),
      relationship: isMother ? "Mother" : "Father",
      occupation: ["Teacher", "Farmer", "Business", "Nurse", "Driver", "Accountant", "Civil Servant", "Mechanic"][Math.floor(r() * 8)],
    });
  }
  guardians[0] = { id: "g0", name: "Mary Wanjiku Kamau", phone: "0722 334 891", email: "mary.wanjiku@gmail.com", idNo: "25418763", relationship: "Mother", occupation: "Nurse" };
  guardians[17] = { ...guardians[17], name: "Mohamed Ali Hassan", relationship: "Father" };

  // ---------- Learners ----------
  const learners: Learner[] = [];
  const ability: Record<string, number> = {};
  const seq: Record<number, number> = { 2024: 0, 2025: 0, 2026: 0 };
  for (let i = 0; i < 54; i++) {
    const stream = streams[Math.floor(i / 9) % streams.length];
    const gIdx = i % 40; // learners 40+ share a parent with an earlier learner => siblings
    const guardian = guardians[gIdx];
    const surname = guardian.name.split(" ").slice(-1)[0];
    const male = r() < 0.5;
    const first = male ? MALE[Math.floor(r() * MALE.length)] : FEMALE[Math.floor(r() * FEMALE.length)];
    const middle = male ? MALE[Math.floor(r() * MALE.length)] : FEMALE[Math.floor(r() * FEMALE.length)];
    const admYear = 2026 - (stream.grade - 7);
    seq[admYear] = (seq[admYear] ?? 0) + 1;
    const birthYear = 2013 - (stream.grade - 7);
    const id = `l${i}`;
    const missingUpi = stream.grade === 9 && r() < 0.12;
    const muslim = surname === "Hassan" || surname === "Noor";
    learners.push({
      id,
      admNo: `MJS/${admYear}/${String(seq[admYear]).padStart(3, "0")}`,
      name: `${first} ${first === middle ? "" : middle + " "}${surname}`.replace(/\s+/g, " "),
      gender: male ? "M" : "F",
      dob: `${birthYear}-${String(Math.floor(r() * 12) + 1).padStart(2, "0")}-${String(Math.floor(r() * 27) + 1).padStart(2, "0")}`,
      streamId: stream.id,
      upi: missingUpi ? "" : code(r, 6),
      kpseaNo: stream.grade === 9 && r() < 0.05 ? "" : `${40112}${String(100 + i).padStart(3, "0")}`,
      birthCertNo: String(Math.floor(r() * 900000000 + 100000000)),
      guardianIds: [guardian.id],
      religion: muslim ? "IRE" : i === 23 ? "HRE" : "CRE",
      language: i === 31 ? "KSL" : "Kiswahili",
      specialNeeds: i === 31 ? "Hearing impairment" : i === 12 ? "Asthma (inhaler)" : undefined,
      status: "active",
      admittedOn: `${admYear}-01-06`,
      boarding: r() < 0.25 ? "Boarding" : "Day",
      sbaComplete: stream.grade === 9 ? r() > 0.12 : true,
    });
    ability[id] = 35 + r() * 55;
  }
  // Make sure the demo parent (Mary) clearly has 2 children in different grades
  learners[0].name = "Brian Mwangi Kamau"; learners[0].gender = "M";
  learners[40].name = "Faith Wanjiru Kamau"; learners[40].gender = "F";

  // ---------- Assessments ----------
  const assessments: Assessment[] = [
    { id: "t2-end", name: "Term 2 End-Term", term: 2, year: 2026, kind: "End-Term" },
    { id: "t3-open", name: "Term 3 Opening", term: 3, year: 2026, kind: "Opening" },
    { id: "t3-mid", name: "Term 3 Mid-Term", term: 3, year: 2026, kind: "Mid-Term" },
    { id: "t3-end", name: "Term 3 End-Term", term: 3, year: 2026, kind: "End-Term" },
  ];

  const bias: Record<string, number> = { ENG: 4, KIS: 6, MAT: -6, ISC: -3, SST: 3, REL: 8, PTS: -2, AGN: 2, CAS: 7, FRE: 0 };
  const marks: Mark[] = [];
  const submissions: MarkSubmission[] = [];
  const now = new Date().toISOString();

  for (const a of assessments) {
    for (const asg of assignments) {
      const fullyDone = a.id !== "t3-end";
      // End-term: a few allocations already submitted, awaiting Head Teacher approval
      const partial = a.id === "t3-end" && ["ENG", "KIS", "SST"].includes(asg.subjectId) && ["g7e", "g7w", "g9e"].includes(asg.streamId);
      if (!fullyDone && !partial) continue;
      const drift = a.id === "t2-end" ? -3 : a.id === "t3-open" ? -1 : a.id === "t3-mid" ? 1 : 2;
      learners.filter((l) => l.streamId === asg.streamId).forEach((l) => {
        const score = Math.max(4, Math.min(99, Math.round(ability[l.id] + (bias[asg.subjectId] ?? 0) + drift + (r() - 0.5) * 26)));
        marks.push({ learnerId: l.id, subjectId: asg.subjectId, assessmentId: a.id, score });
      });
      submissions.push({ streamId: asg.streamId, subjectId: asg.subjectId, assessmentId: a.id, status: fullyDone ? "approved" : "submitted", teacherId: asg.teacherId, updated: now });
    }
  }

  // ---------- Fees (per term) ----------
  const feeItems: FeeItem[] = [
    { id: "f-tui", name: "Tuition", amounts: { 7: 9500, 8: 9500, 9: 10000 } },
    { id: "f-lun", name: "Lunch Programme", amounts: { 7: 7200, 8: 7200, 9: 7200 } },
    { id: "f-act", name: "Activity, Games & Clubs", amounts: { 7: 1500, 8: 1500, 9: 1500 } },
    { id: "f-ict", name: "ICT & Science Lab", amounts: { 7: 1000, 8: 1000, 9: 1200 } },
    { id: "f-exm", name: "Assessment & SBA Materials", amounts: { 7: 1200, 8: 1200, 9: 1800 } },
    { id: "f-pta", name: "PTA Development Levy", amounts: { 7: 500, 8: 500, 9: 500 } },
  ];
  const fee = (g: Grade) => feeItems.reduce((s, f) => s + f.amounts[g], 0);

  const payments: Payment[] = [];
  let receipt = 4210;
  const pDates = ["2026-08-31", "2026-09-02", "2026-09-05", "2026-09-12", "2026-09-26", "2026-10-03", "2026-10-10", "2026-10-17"];
  learners.forEach((l, i) => {
    const g = streams.find((s) => s.id === l.streamId)!.grade;
    const total = fee(g);
    const x = r();
    let frac = x < 0.35 ? 1 : x < 0.75 ? 0.5 + r() * 0.45 : r() * 0.45;
    if (i === 0) frac = 0.62;
    if (i === 40) frac = 0.8;
    let toPay = Math.round((total * frac) / 100) * 100;
    const n = toPay > 12000 ? 2 : 1;
    for (let k = 0; k < n && toPay > 0; k++) {
      const amt = k === n - 1 ? toPay : Math.round(toPay / 2 / 100) * 100;
      toPay -= amt;
      const method: Payment["method"] = r() < 0.75 ? "M-Pesa" : r() < 0.6 ? "Bank" : "Cash";
      payments.push({
        id: `p${payments.length}`,
        receiptNo: `RCT-${receipt++}`,
        learnerId: l.id,
        amount: amt,
        method,
        ref: method === "M-Pesa" ? "T" + code(r, 9) : method === "Bank" ? "EQ" + code(r, 8) : "CASH",
        date: pDates[Math.floor(r() * pDates.length)],
        receivedBy: method === "M-Pesa" ? "M-Pesa Paybill (auto)" : "Faith Wambui Njoroge",
        term: 3,
        year: 2026,
      });
    }
  });

  // ---------- Attendance (last 10 school days) ----------
  const attendance: AttendanceRecord[] = [];
  const days = weekdaysBack(10).slice(1); // leave today unmarked for teachers to do
  days.forEach((date) => {
    learners.forEach((l) => {
      const x = r();
      attendance.push({ date, streamId: l.streamId, learnerId: l.id, status: x < 0.06 ? "A" : x < 0.1 ? "L" : "P" });
    });
  });

  // ---------- Assignments / homework ----------
  const homework: Homework[] = [
    { id: "h1", streamId: "g7e", subjectId: "MAT", teacherId: "t1", title: "Algebraic expressions – Exercise 4B", description: "Do questions 1–15 in the Spotlight Mathematics Grade 7 book, page 82. Show all working.", due: "2026-12-15", created: "2026-12-08" },
    { id: "h2", streamId: "g9w", subjectId: "ISC", teacherId: "t7", title: "Project: Making a simple water filter", description: "In groups of four, build a water filter using sand, gravel and charcoal. Take photos for your portfolio.", due: "2026-12-18", created: "2026-12-07" },
    { id: "h3", streamId: "g7e", subjectId: "ENG", teacherId: "t2", title: "Composition: My Dream Career", description: "Write a composition of 250–300 words. Use at least five new vocabulary words from this week.", due: "2026-12-14", created: "2026-12-09" },
    { id: "h4", streamId: "g9w", subjectId: "AGN", teacherId: "t3", title: "Kitchen garden plan", description: "Draw a labelled plan of a kitchen garden for a family of five and list three nutritious crops.", due: "2026-12-16", created: "2026-12-05" },
    { id: "h5", streamId: "g8w", subjectId: "PTS", teacherId: "t1", title: "Safety symbols in the workshop", description: "Draw and explain eight safety symbols found in a workshop.", due: "2026-12-17", created: "2026-12-10" },
  ];

  const notices: Notice[] = [
    { id: "n1", title: "Term 3 closing & report forms", body: "School closes on Friday. Report forms will be available on the parent portal. Kindly clear any outstanding fee balance.", audience: "Everyone", date: "2026-12-09", author: "Grace Akinyi Odhiambo", channel: ["App", "SMS"] },
    { id: "n2", title: "Grade 9 KJSEA results & Grade 10 placement", body: "Parents of Grade 9 learners: KJSEA results and senior school placement details are available on the KNEC portal. Visit the office for guidance on pathway selection.", audience: "Parents", date: "2026-12-05", author: "Grace Akinyi Odhiambo", channel: ["App", "SMS", "Email"] },
    { id: "n3", title: "Staff meeting – End-Term marks deadline", body: "All End-Term marks must be submitted for approval by Wednesday 4:00 pm. Staff meeting in the staffroom on Thursday at 2:00 pm.", audience: "Staff", date: "2026-12-08", author: "Samuel Kiprop Rotich", channel: ["App"] },
    { id: "n4", title: "KEMIS learner data update", body: "Parents whose children have no birth certificate number on record, please bring a copy to the office so that we can complete KEMIS registration.", audience: "Parents", date: "2026-11-28", author: "Faith Wambui Njoroge", channel: ["App", "SMS"] },
  ];

  const users: User[] = [
    { id: "u-dir", name: "Peter Kamau Gitau", role: "director", email: "director@mwangaza.ac.ke", staffId: "s-dir" },
    { id: "u-head", name: "Grace Akinyi Odhiambo", role: "headteacher", email: "head@mwangaza.ac.ke", staffId: "s-head" },
    { id: "u-sec", name: "Faith Wambui Njoroge", role: "secretary", email: "office@mwangaza.ac.ke", staffId: "s-sec" },
    { id: "u-t1", name: "John Otieno Ouma", role: "teacher", email: "j.otieno@mwangaza.ac.ke", staffId: "t1" },
    { id: "u-t2", name: "Lucy Njeri Mwangi", role: "teacher", email: "l.njeri@mwangaza.ac.ke", staffId: "t2" },
    { id: "u-par", name: "Mary Wanjiku Kamau", role: "parent", email: "mary.wanjiku@gmail.com", guardianId: "g0" },
  ];

    // ---------- Library ----------
  const books: Book[] = [
    // Course books
    { id: "b1", title: "Mathematics Learner's Book Grade 7", author: "KLB Editorial Team", publisher: "Kenya Literature Bureau (KLB)", year: 2023, subjectId: "MAT", category: "Course Book", isbn: "978-9966-10-001-7", copies: 45, shelf: "A1" },
    { id: "b2", title: "Mathematics Learner's Book Grade 8", author: "KLB Editorial Team", publisher: "Kenya Literature Bureau (KLB)", year: 2024, subjectId: "MAT", category: "Course Book", isbn: "978-9966-10-002-4", copies: 40, shelf: "A1" },
    { id: "b3", title: "English Learner's Book Grade 7", author: "Longhorn Editorial Team", publisher: "Longhorn Publishers", year: 2023, subjectId: "ENG", category: "Course Book", isbn: "978-9966-36-010-2", copies: 42, shelf: "A2" },
    { id: "b4", title: "Kiswahili Kitabu cha Mwanafunzi Gredi 8", author: "Moran Editorial Team", publisher: "Moran Publishers", year: 2024, subjectId: "KIS", category: "Course Book", isbn: "978-9966-63-021-5", copies: 38, shelf: "A2" },
    { id: "b5", title: "Integrated Science Learner's Book Grade 9", author: "Oxford Editorial Team", publisher: "Oxford University Press (EA)", year: 2025, subjectId: "ISC", category: "Course Book", isbn: "978-0-19-573101-8", copies: 36, shelf: "A3" },
    { id: "b6", title: "Social Studies Learner's Book Grade 7", author: "KLB Editorial Team", publisher: "Kenya Literature Bureau (KLB)", year: 2023, subjectId: "SST", category: "Course Book", copies: 40, shelf: "A4" },
    { id: "b7", title: "Pre-Technical Studies Learner's Book Grade 8", author: "Mentor Editorial Team", publisher: "Mentor Publishers", year: 2024, subjectId: "PTS", category: "Course Book", copies: 30, shelf: "A5" },
    { id: "b8", title: "Agriculture and Nutrition Learner's Book Grade 9", author: "Longhorn Editorial Team", publisher: "Longhorn Publishers", year: 2025, subjectId: "AGN", category: "Course Book", copies: 30, shelf: "A5" },
    { id: "b9", title: "CRE Learner's Book Grade 7", author: "KLB Editorial Team", publisher: "Kenya Literature Bureau (KLB)", year: 2023, subjectId: "REL", category: "Course Book", copies: 35, shelf: "A6" },
    { id: "b10", title: "Creative Arts and Sports Learner's Book Grade 8", author: "Oxford Editorial Team", publisher: "Oxford University Press (EA)", year: 2024, subjectId: "CAS", category: "Course Book", copies: 28, shelf: "A6" },
    // Storybooks / novels
    { id: "b11", title: "Chozi la Heri", author: "Assumpta K. Matei", publisher: "Moran Publishers", year: 2016, subjectId: "KIS", category: "Storybook", copies: 12, shelf: "C1" },
    { id: "b12", title: "Weep Not, Child", author: "Ngũgĩ wa Thiong'o", publisher: "East African Educational Publishers", year: 1964, subjectId: "ENG", category: "Storybook", copies: 10, shelf: "C1" },
    { id: "b13", title: "The River and the Source", author: "Margaret A. Ogola", publisher: "Focus Publishers", year: 1994, subjectId: "ENG", category: "Storybook", copies: 8, shelf: "C2" },
    { id: "b14", title: "Blossoms of the Savannah", author: "H. R. Ole Kulet", publisher: "Longhorn Publishers", year: 2008, subjectId: "ENG", category: "Storybook", copies: 8, shelf: "C2" },
    { id: "b15", title: "Things Fall Apart", author: "Chinua Achebe", publisher: "Heinemann", year: 1958, subjectId: "ENG", category: "Storybook", copies: 6, shelf: "C3" },
    // Reference & teachers' guides
    { id: "b16", title: "Kamusi ya Kiswahili Sanifu", author: "TUKI", publisher: "Oxford University Press (EA)", year: 2013, subjectId: "KIS", category: "Reference", copies: 6, shelf: "R1" },
    { id: "b17", title: "Oxford Advanced Learner's Dictionary", author: "A. S. Hornby", publisher: "Oxford University Press", year: 2020, subjectId: "ENG", category: "Reference", copies: 6, shelf: "R1" },
    { id: "b18", title: "Atlas for Kenya Junior Schools", author: "Longhorn Editorial Team", publisher: "Longhorn Publishers", year: 2022, subjectId: "SST", category: "Reference", copies: 10, shelf: "R2" },
    { id: "b19", title: "Mathematics Teacher's Guide Grade 7", author: "KLB Editorial Team", publisher: "Kenya Literature Bureau (KLB)", year: 2023, subjectId: "MAT", category: "Teacher's Guide", copies: 3, shelf: "T1" },
    { id: "b20", title: "Integrated Science Teacher's Guide Grade 9", author: "Oxford Editorial Team", publisher: "Oxford University Press (EA)", year: 2025, subjectId: "ISC", category: "Teacher's Guide", copies: 2, shelf: "T1" },
  ];

  // dates relative to today so there is always some overdue demo data
  const ago = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().slice(0, 10);
  };
  const loans: BookLoan[] = [
    // Mary's children (parent demo): Faith (l40) overdue, Brian (l0) active + one returned
    { id: "ln1", bookId: "b11", borrowerType: "learner", borrowerId: "l40", borrowedOn: ago(20), dueOn: ago(6), issuedBy: "Faith Wambui Njoroge" },
    { id: "ln2", bookId: "b3", borrowerType: "learner", borrowerId: "l0", borrowedOn: ago(5), dueOn: ago(-9), issuedBy: "Faith Wambui Njoroge" },
    { id: "ln3", bookId: "b1", borrowerType: "learner", borrowerId: "l0", borrowedOn: ago(60), dueOn: ago(46), returnedOn: ago(47), condition: "Good", issuedBy: "Faith Wambui Njoroge" },
    // Other learners
    { id: "ln4", bookId: "b12", borrowerType: "learner", borrowerId: "l45", borrowedOn: ago(25), dueOn: ago(11), issuedBy: "Faith Wambui Njoroge" },
    { id: "ln5", bookId: "b13", borrowerType: "learner", borrowerId: "l50", borrowedOn: ago(8), dueOn: ago(-6), issuedBy: "Faith Wambui Njoroge" },
    { id: "ln6", bookId: "b14", borrowerType: "learner", borrowerId: "l36", borrowedOn: ago(3), dueOn: ago(-11), issuedBy: "Faith Wambui Njoroge" },
    { id: "ln7", bookId: "b5", borrowerType: "learner", borrowerId: "l47", borrowedOn: ago(30), dueOn: ago(16), returnedOn: ago(10), condition: "Damaged", issuedBy: "Faith Wambui Njoroge" },
    { id: "ln8", bookId: "b18", borrowerType: "learner", borrowerId: "l20", borrowedOn: ago(2), dueOn: ago(-5), issuedBy: "Faith Wambui Njoroge" },
    { id: "ln9", bookId: "b2", borrowerType: "learner", borrowerId: "l27", borrowedOn: ago(18), dueOn: ago(4), issuedBy: "Faith Wambui Njoroge" },
    // Teachers
    { id: "ln10", bookId: "b19", borrowerType: "staff", borrowerId: "t1", borrowedOn: ago(40), dueOn: ago(-50), issuedBy: "Faith Wambui Njoroge" },
    { id: "ln11", bookId: "b20", borrowerType: "staff", borrowerId: "t7", borrowedOn: ago(40), dueOn: ago(-50), issuedBy: "Faith Wambui Njoroge" },
    { id: "ln12", bookId: "b17", borrowerType: "staff", borrowerId: "t2", borrowedOn: ago(12), dueOn: ago(2), issuedBy: "Faith Wambui Njoroge" },
  ];

  return {
    version: 1,
    settings: {
      name: "Mwangaza Junior School",
      motto: "Elimu ni Mwanga",
      category: "Private",
      phone: "0712 345 678",
      altPhone: "0733 987 654",
      email: "info@mwangaza.ac.ke",
      website: "www.mwangaza.ac.ke",
      postalAddress: "P.O. Box 1234 – 00232, Ruiru",
      physicalAddress: "Kamakis Road, off Eastern Bypass, Ruiru",
      county: "Kiambu",
      subCounty: "Ruiru",
      kemisCode: "KMS-022-04517",
      knecCode: "11234001",
      paybill: "522522",
      paybillAccountHint: "Admission number (e.g. MJS/2026/001)",
      bankName: "KCB Bank – Ruiru Branch",
      bankAccount: "1234567890",
      principal: "Grace Akinyi Odhiambo",
      currentTerm: 3,
      currentYear: 2026,
      termStart: "2026-08-25",
      termEnd: "2026-12-18",
      showRanking: true,
      smsSenderId: "MWANGAZA",
    },
    theme: { mode: "light", accent: "#0f7b3f", density: "comfortable", radius: 12 },
    subjects,
    streams,
    guardians,
    learners,
    staff,
    assignments,
    assessments,
    marks,
    submissions,
    feeItems,
    payments,
    attendance,
    homework,
    notices,
    books,
    loans,
    users,
    currentUserId: null,
  };
}
