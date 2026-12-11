export type Role = "director" | "headteacher" | "secretary" | "teacher" | "parent";
export type Grade = 7 | 8 | 9;

export interface Subject {
  id: string;
  code: string;
  name: string;
  lessonsPerWeek: number;
  /** Core = Ministry of Education rationalised learning area. Cannot be deleted. */
  core: boolean;
  /** Learner chooses one of these options (e.g. CRE/IRE/HRE). */
  options?: string[];
  active: boolean;
}

export interface Stream {
  id: string;
  grade: Grade;
  name: string; // East, West...
  classTeacherId?: string;
}

export interface Guardian {
  id: string;
  name: string;
  phone: string;
  email?: string;
  idNo: string;
  relationship: "Mother" | "Father" | "Guardian";
  occupation?: string;
}

export interface Learner {
  id: string;
  admNo: string;
  name: string;
  gender: "M" | "F";
  dob: string;
  streamId: string;
  upi: string; // KEMIS Unique Personal Identifier
  kpseaNo: string; // Grade 6 KPSEA assessment number
  birthCertNo: string;
  guardianIds: string[];
  religion: "CRE" | "IRE" | "HRE";
  language: "Kiswahili" | "KSL";
  specialNeeds?: string;
  status: "active" | "transferred";
  admittedOn: string;
  boarding: "Day" | "Boarding";
  /** Grade 7 & 8 School-Based Assessment scores complete on KNEC CBA portal */
  sbaComplete: boolean;
}

export interface Staff {
  id: string;
  name: string;
  title: string;
  category: "teaching" | "non-teaching";
  tscNo?: string;
  employer: "TSC" | "BOM";
  phone: string;
  email: string;
  subjectIds: string[];
  idNo: string;
  joined: string;
}

export interface TeachingAssignment {
  id: string;
  teacherId: string;
  streamId: string;
  subjectId: string;
}

export interface Assessment {
  id: string;
  name: string;
  term: 1 | 2 | 3;
  year: number;
  kind: "Opening" | "Mid-Term" | "End-Term" | "SBA";
}

export interface Mark {
  learnerId: string;
  subjectId: string;
  assessmentId: string;
  score: number;
}

/* ---------------- Library ---------------- */
export type BookCategory = "Course Book" | "Set Book" | "Storybook" | "Reference" | "Teacher's Guide";

export interface Book {
  id: string;
  title: string;
  author: string;
  publisher: string;
  year: number;
  subjectId?: string; // links to Subject.id (ENG, KIS, MAT...)
  category: BookCategory;
  isbn?: string;
  copies: number; // total copies the school owns
  shelf: string; // e.g. "A3"
}

export type BorrowerType = "learner" | "staff";

export interface BookLoan {
  id: string;
  bookId: string;
  borrowerType: BorrowerType;
    borrowerId: string; // Learner.id or Staff.id
  copyNo?: string; // e.g. "MAT7/014" – the number written/stamped inside the book
  borrowedOn: string;
  dueOn: string;
  returnedOn?: string;
  condition?: "Good" | "Damaged" | "Lost";
  issuedBy: string;
}
export type SubmissionStatus = "draft" | "submitted" | "approved";
export interface MarkSubmission {
  streamId: string;
  subjectId: string;
  assessmentId: string;
  status: SubmissionStatus;
  teacherId: string;
  updated: string;
}

export interface FeeItem {
  id: string;
  name: string;
  amounts: Record<Grade, number>;
}

export interface Payment {
  id: string;
  receiptNo: string;
  learnerId: string;
  amount: number;
  method: "M-Pesa" | "Bank" | "Cash";
  ref: string;
  date: string;
  receivedBy: string;
  term: number;
  year: number;
}

export interface AttendanceRecord {
  date: string;
  streamId: string;
  learnerId: string;
  status: "P" | "A" | "L";
}

export interface Homework {
  id: string;
  streamId: string;
  subjectId: string;
  teacherId: string;
  title: string;
  description: string;
  due: string;
  created: string;
}

export interface Notice {
  id: string;
  title: string;
  body: string;
  audience: "Everyone" | "Staff" | "Parents";
  date: string;
  author: string;
  channel: ("App" | "SMS" | "Email")[];
}

export interface User {
  id: string;
  name: string;
  role: Role;
  email: string;
  staffId?: string;
  guardianId?: string;
}

export interface SchoolSettings {
  name: string;
  motto: string;
  category: "Public" | "Private";
  phone: string;
  altPhone: string;
  email: string;
  website: string;
  postalAddress: string;
  physicalAddress: string;
  county: string;
  subCounty: string;
  kemisCode: string;
  knecCode: string;
  paybill: string;
  paybillAccountHint: string;
  bankName: string;
  bankAccount: string;
  principal: string;
  currentTerm: 1 | 2 | 3;
  currentYear: number;
  termStart: string;
  termEnd: string;
  showRanking: boolean;
  smsSenderId: string;
}

export type ThemeMode = "light" | "dark" | "system";
export interface ThemeSettings {
  mode: ThemeMode;
  accent: string;
  density: "comfortable" | "compact";
  radius: number;
}

export interface AppData {
  version: number;
  settings: SchoolSettings;
  theme: ThemeSettings;
  subjects: Subject[];
  streams: Stream[];
  guardians: Guardian[];
  learners: Learner[];
  staff: Staff[];
  assignments: TeachingAssignment[];
  assessments: Assessment[];
  marks: Mark[];
  submissions: MarkSubmission[];
  feeItems: FeeItem[];
  payments: Payment[];
  attendance: AttendanceRecord[];
  homework: Homework[];
  notices: Notice[];
  books: Book[];
  loans: BookLoan[];
  users: User[];
  currentUserId: string | null;
}
