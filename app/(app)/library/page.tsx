"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { Badge, Card, Empty, Field, Guard, Modal, PageHeader, Stat, Tabs } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { childrenOf, downloadCSV, fmtDate, ksh, streamLabel, subjectName, todayISO, uid } from "@/lib/utils";
import type { AppData, Book, BookCategory, BookLoan, BorrowerType } from "@/lib/types";

/** Library rules – change here */
const LOAN_DAYS: Record<BorrowerType, number> = { learner: 14, staff: 90 };
const FINE_PER_DAY = 10; // KSh per day overdue (learners only)
const MAX_ACTIVE_LOANS = 3; // per learner
const CATEGORIES: BookCategory[] = ["Course Book", "Set Book", "Storybook", "Reference", "Teacher's Guide"];

/* ---------------- helpers ---------------- */

const daysBetween = (a: string, b: string) => Math.floor((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
const addDays = (iso: string, n: number) => {
  const d = new Date(iso);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const isOut = (l: BookLoan) => !l.returnedOn;
const daysOverdue = (l: BookLoan) => (isOut(l) ? Math.max(0, daysBetween(l.dueOn, todayISO())) : 0);
const fineOf = (l: BookLoan) => (l.borrowerType === "learner" ? daysOverdue(l) * FINE_PER_DAY : 0);
const available = (d: AppData, b: Book) => b.copies - d.loans.filter((l) => l.bookId === b.id && isOut(l)).length;

/** "MAT7" from a Grade 7 Mathematics book – used to number copies MAT7/001, MAT7/002… */
function defaultPrefix(b: Book) {
  const m = b.title.match(/(?:Grade|Gredi)\s*(\d+)/i);
  return `${b.subjectId ?? "BK"}${m?.[1] ?? ""}`;
}
/** Lowest copy numbers (1…copies) not currently out, in order */
function freeCopyNumbers(d: AppData, b: Book, prefix: string, count: number) {
  const used = new Set(d.loans.filter((l) => l.bookId === b.id && isOut(l) && l.copyNo).map((l) => l.copyNo));
  const out: string[] = [];
  for (let n = 1; n <= b.copies && out.length < count; n++) {
    const code = `${prefix}/${String(n).padStart(3, "0")}`;
    if (!used.has(code)) out.push(code);
  }
  return out;
}
const gradeOfBook = (b: Book) => Number(b.title.match(/(?:Grade|Gredi)\s*(\d+)/i)?.[1] ?? 0);

function borrowerName(d: AppData, l: BookLoan) {
  if (l.borrowerType === "staff") return d.staff.find((s) => s.id === l.borrowerId)?.name ?? "—";
  return d.learners.find((x) => x.id === l.borrowerId)?.name ?? "—";
}
function borrowerInfo(d: AppData, l: BookLoan) {
  if (l.borrowerType === "staff") return d.staff.find((s) => s.id === l.borrowerId)?.title ?? "Staff";
  const ln = d.learners.find((x) => x.id === l.borrowerId);
  return ln ? `${ln.admNo} · ${streamLabel(d, ln.streamId)}` : "";
}

function LoanStatus({ loan }: { loan: BookLoan }) {
  if (loan.returnedOn) return <Badge tone={loan.condition === "Lost" ? "red" : loan.condition === "Damaged" ? "amber" : "green"}>Returned{loan.condition && loan.condition !== "Good" ? ` · ${loan.condition}` : ""}</Badge>;
  const od = daysOverdue(loan);
  if (od > 0) return <Badge tone="red">Overdue {od}d</Badge>;
  const left = daysBetween(todayISO(), loan.dueOn);
  return <Badge tone={left <= 2 ? "amber" : "blue"}>{left === 0 ? "Due today" : `Due in ${left}d`}</Badge>;
}

/* ---------------- page ---------------- */

export default function LibraryPage() {
  return <Guard perms={["library.view"]}><Library /></Guard>;
}

type Tab = "catalogue" | "loans" | "mine";

function Library() {
  const { data, user, can } = useStore();
  const manage = can("library.manage");
  const [tab, setTab] = useState<Tab>(manage ? "loans" : "mine");
  const [issueFor, setIssueFor] = useState<string | null>(null); // bookId, or "" for blank form
  const [classIssue, setClassIssue] = useState(false);
  const [classReturn, setClassReturn] = useState(false);

  const out = data.loans.filter(isOut);
  const overdue = out.filter((l) => daysOverdue(l) > 0);
  const totalCopies = data.books.reduce((a, b) => a + b.copies, 0);
  const fines = overdue.reduce((a, l) => a + fineOf(l), 0);

  const tabs: { id: Tab; label: string }[] = manage
    ? [{ id: "loans", label: "Loans" }, { id: "catalogue", label: "Catalogue" }]
    : [{ id: "mine", label: user?.role === "parent" ? "My children's books" : "My books" }, { id: "catalogue", label: "Catalogue" }];

  return (
    <>
      <PageHeader
        title="Library"
        subtitle={`Learners borrow for ${LOAN_DAYS.learner} days (max ${MAX_ACTIVE_LOANS} books) · staff ${LOAN_DAYS.staff} days · late fine ${ksh(FINE_PER_DAY)}/day`}
        actions={manage && <>
          <button className="btn" onClick={() => setClassReturn(true)}><Icon name="check" size={16} /> Class return</button>
          <button className="btn" onClick={() => setIssueFor("")}><Icon name="plus" size={16} /> Issue to one</button>
          <button className="btn primary" onClick={() => setClassIssue(true)}><Icon name="users" size={16} /> Issue to class</button>
        </>}
      />
      {manage && (
        <div className="grid g4" style={{ marginBottom: 16 }}>
          <Stat label="Titles / copies" value={`${data.books.length} / ${totalCopies}`} icon="book" />
          <Stat label="Books out" value={out.length} icon="clipboard" tone="blue" />
          <Stat label="Overdue" value={overdue.length} icon="bell" tone={overdue.length ? "red" : "green"} />
          <Stat label="Fines accruing" value={ksh(fines)} icon="wallet" tone="amber" />
        </div>
      )}
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === "loans" && <Loans />}
      {tab === "catalogue" && <Catalogue onIssue={(id) => setIssueFor(id)} />}
      {tab === "mine" && <MyLoans />}
      <IssueModal bookId={issueFor} onClose={() => setIssueFor(null)} />
      {classIssue && <ClassIssueModal onClose={() => setClassIssue(false)} />}
      {classReturn && <ClassReturnModal onClose={() => setClassReturn(false)} />}
    </>
  );
}

/* ---------------- catalogue ---------------- */

function Catalogue({ onIssue }: { onIssue: (bookId: string) => void }) {
  const { data, can, update, toast } = useStore();
  const manage = can("library.manage");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"all" | BookCategory>("all");
  const [subj, setSubj] = useState("all");
  const [edit, setEdit] = useState<Book | null>(null);

  const rows = useMemo(() => {
    const s = q.toLowerCase();
    return data.books
      .filter((b) => cat === "all" || b.category === cat)
      .filter((b) => subj === "all" || b.subjectId === subj)
      .filter((b) => !s || [b.title, b.author, b.publisher, b.isbn ?? ""].some((x) => x.toLowerCase().includes(s)))
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [data.books, q, cat, subj]);

  const blank: Book = { id: "", title: "", author: "", publisher: "", year: new Date().getFullYear(), category: "Course Book", copies: 1, shelf: "" };

  const save = (b: Book) => {
    if (!b.title.trim() || !b.author.trim()) return toast("Title and author are required");
    const out = data.loans.filter((l) => l.bookId === b.id && isOut(l)).length;
    if (b.copies < out) return toast(`${out} copies are currently borrowed; copies can't be less than that`);
    update((d) => ({ ...d, books: b.id ? d.books.map((x) => (x.id === b.id ? b : x)) : [...d.books, { ...b, id: uid("b") }] }));
    toast(b.id ? "Book updated" : "Book added to catalogue");
    setEdit(null);
  };

  const remove = (b: Book) => {
    if (data.loans.some((l) => l.bookId === b.id && isOut(l))) return toast("Can't delete: copies are still borrowed");
    if (!confirm(`Delete "${b.title}" from the catalogue?`)) return;
    update((d) => ({ ...d, books: d.books.filter((x) => x.id !== b.id) }));
    toast("Book deleted");
  };

  return (
    <>
      <Card pad={false}>
        <div className="row gap wrap" style={{ padding: 14 }}>
          <div className="search"><Icon name="search" size={16} /><input placeholder="Search title, author, publisher, ISBN" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <select style={{ width: 170 }} value={cat} onChange={(e) => setCat(e.target.value as typeof cat)}>
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select style={{ width: 200 }} value={subj} onChange={(e) => setSubj(e.target.value)}>
            <option value="all">All learning areas</option>
            {data.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <span className="spacer" />
          {manage && <>
            <button className="btn" onClick={() => downloadCSV("library-catalogue.csv", [["Title", "Author", "Publisher", "Year", "Category", "Learning area", "ISBN", "Shelf", "Copies", "Available"], ...rows.map((b) => [b.title, b.author, b.publisher, b.year, b.category, b.subjectId ? subjectName(data, b.subjectId) : "", b.isbn ?? "", b.shelf, b.copies, available(data, b)])])}><Icon name="download" size={16} /> Export</button>
            <button className="btn primary" onClick={() => setEdit(blank)}><Icon name="plus" size={16} /> Add book</button>
          </>}
        </div>
        {rows.length === 0 ? <Empty>No books match your search.</Empty> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Title</th><th>Author</th><th>Category</th><th>Learning area</th><th>Shelf</th><th className="num">Available</th>{manage && <th></th>}</tr></thead>
              <tbody>
                {rows.map((b) => {
                  const av = available(data, b);
                  return (
                    <tr key={b.id}>
                      <td className="strong">{b.title}<div className="small muted">{b.publisher} · {b.year}{b.isbn ? ` · ISBN ${b.isbn}` : ""}</div></td>
                      <td>{b.author}</td>
                      <td><Badge tone={b.category === "Course Book" ? "blue" : b.category === "Storybook" || b.category === "Set Book" ? "green" : "gray"}>{b.category}</Badge></td>
                      <td>{b.subjectId ? subjectName(data, b.subjectId).split(" (")[0] : "—"}</td>
                      <td>{b.shelf || "—"}</td>
                      <td className="num"><Badge tone={av === 0 ? "red" : av <= 2 ? "amber" : "green"}>{av} / {b.copies}</Badge></td>
                      {manage && (
                        <td>
                          <div className="row gap">
                            <button className="btn sm primary" disabled={av === 0} onClick={() => onIssue(b.id)}>Issue</button>
                            <button className="btn sm" onClick={() => setEdit(b)}>Edit</button>
                            <button className="btn sm danger" onClick={() => remove(b)}>Delete</button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {edit && <BookModal book={edit} onClose={() => setEdit(null)} onSave={save} />}
    </>
  );
}

function BookModal({ book, onClose, onSave }: { book: Book; onClose: () => void; onSave: (b: Book) => void }) {
  const { data } = useStore();
  const [f, setF] = useState<Book>(book);
  const set = <K extends keyof Book>(k: K, v: Book[K]) => setF((x) => ({ ...x, [k]: v }));
  return (
    <Modal open onClose={onClose} title={book.id ? "Edit book" : "Add book"} width={680}>
      <div className="form-grid">
        <Field label="Title" full><input value={f.title} onChange={(e) => set("title", e.target.value)} /></Field>
        <Field label="Author"><input value={f.author} onChange={(e) => set("author", e.target.value)} /></Field>
        <Field label="Publisher"><input value={f.publisher} onChange={(e) => set("publisher", e.target.value)} placeholder="e.g. KLB, Longhorn, Moran, Oxford" /></Field>
        <Field label="Year"><input type="number" value={f.year} onChange={(e) => set("year", Number(e.target.value))} /></Field>
        <Field label="ISBN"><input value={f.isbn ?? ""} onChange={(e) => set("isbn", e.target.value || undefined)} /></Field>
        <Field label="Category"><select value={f.category} onChange={(e) => set("category", e.target.value as BookCategory)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Learning area">
          <select value={f.subjectId ?? ""} onChange={(e) => set("subjectId", e.target.value || undefined)}>
            <option value="">— General —</option>
            {data.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Number of copies"><input type="number" min={1} value={f.copies} onChange={(e) => set("copies", Math.max(0, Number(e.target.value)))} /></Field>
        <Field label="Shelf / location"><input value={f.shelf} onChange={(e) => set("shelf", e.target.value)} placeholder="e.g. A3" /></Field>
      </div>
      <div className="row gap mt" style={{ justifyContent: "flex-end" }}>
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" onClick={() => onSave(f)}>Save</button>
      </div>
    </Modal>
  );
}

/* ---------------- loans (librarian / secretary) ---------------- */

function Loans() {
  const { data, update, toast } = useStore();
  const [filter, setFilter] = useState<"out" | "overdue" | "returned" | "all">("out");
  const [q, setQ] = useState("");
  const [ret, setRet] = useState<BookLoan | null>(null);

  const rows = useMemo(() => {
    const s = q.toLowerCase();
    return data.loans
      .filter((l) => filter === "all" || (filter === "out" ? isOut(l) : filter === "overdue" ? daysOverdue(l) > 0 : !isOut(l)))
      .filter((l) => {
        if (!s) return true;
        const b = data.books.find((x) => x.id === l.bookId);
        return [b?.title ?? "", borrowerName(data, l), borrowerInfo(data, l)].some((x) => x.toLowerCase().includes(s));
      })
      .sort((a, b) => daysOverdue(b) - daysOverdue(a) || b.borrowedOn.localeCompare(a.borrowedOn));
  }, [data, filter, q]);

  const renew = (l: BookLoan) => {
    update((d) => ({ ...d, loans: d.loans.map((x) => (x.id === l.id ? { ...x, dueOn: addDays(todayISO(), LOAN_DAYS[l.borrowerType]) } : x)) }));
    toast("Loan renewed");
  };

  const remind = () => {
    const n = data.loans.filter((l) => daysOverdue(l) > 0 && l.borrowerType === "learner").length;
    toast(`Demo: SMS reminder sent to ${n} parent(s) of learners with overdue books`);
  };

  return (
    <>
      <Card pad={false}>
        <div className="row gap wrap" style={{ padding: 14 }}>
          <div className="search"><Icon name="search" size={16} /><input placeholder="Search book, borrower or adm no." value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <select style={{ width: 170 }} value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
            <option value="out">Currently out</option>
            <option value="overdue">Overdue only</option>
            <option value="returned">Returned</option>
            <option value="all">All loans</option>
          </select>
          <span className="spacer" />
          <button className="btn" onClick={remind}><Icon name="bell" size={16} /> SMS overdue reminders</button>
        </div>
        {rows.length === 0 ? <Empty>No loans in this view.</Empty> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Book</th><th>Borrower</th><th>Borrowed</th><th>Due</th><th>Status</th><th className="num">Fine</th><th></th></tr></thead>
              <tbody>
                {rows.map((l) => {
                  const b = data.books.find((x) => x.id === l.bookId);
                  return (
                    <tr key={l.id}>
                      <td className="strong">{b?.title ?? "Deleted book"}<div className="small muted">{b?.category}{l.copyNo ? ` · Copy ${l.copyNo}` : ""}</div></td>
                      <td>{borrowerName(data, l)} {l.borrowerType === "staff" && <Badge tone="blue">Staff</Badge>}<div className="small muted">{borrowerInfo(data, l)}</div></td>
                      <td>{fmtDate(l.borrowedOn)}</td>
                      <td>{fmtDate(l.dueOn)}</td>
                      <td><LoanStatus loan={l} />{l.returnedOn && <div className="small muted">{fmtDate(l.returnedOn)}</div>}</td>
                      <td className="num">{fineOf(l) ? <span style={{ color: "var(--red)" }}>{ksh(fineOf(l))}</span> : "—"}</td>
                      <td>{isOut(l) && <div className="row gap"><button className="btn sm primary" onClick={() => setRet(l)}>Return</button><button className="btn sm" onClick={() => renew(l)}>Renew</button></div>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <ReturnModal loan={ret} onClose={() => setRet(null)} />
    </>
  );
}

function IssueModal({ bookId, onClose }: { bookId: string | null; onClose: () => void }) {
  const { data, user, update, toast } = useStore();
  const [book, setBook] = useState("");
  const [type, setType] = useState<BorrowerType>("learner");
  const [borrower, setBorrower] = useState("");
  const [due, setDue] = useState("");
  if (bookId === null) return null;

  const currentBook = book || bookId;
  const b = data.books.find((x) => x.id === currentBook);
  const dueOn = due || addDays(todayISO(), LOAN_DAYS[type]);
  const active = data.loans.filter((l) => l.borrowerId === borrower && isOut(l));
  const hasOverdue = active.some((l) => daysOverdue(l) > 0);

  const close = () => { setBook(""); setBorrower(""); setDue(""); onClose(); };

  const issue = () => {
    if (!b) return toast("Select a book");
    if (!borrower) return toast("Select a borrower");
    if (available(data, b) <= 0) return toast("No copies available");
    if (type === "learner" && active.length >= MAX_ACTIVE_LOANS) return toast(`Learners can only hold ${MAX_ACTIVE_LOANS} books at a time`);
    if (active.some((l) => l.bookId === b.id)) return toast("This borrower already has a copy of this book");
    update((d) => ({ ...d, loans: [...d.loans, { id: uid("ln"), bookId: b.id, borrowerType: type, borrowerId: borrower, borrowedOn: todayISO(), dueOn, issuedBy: user?.name ?? "" }] }));
    toast(`"${b.title}" issued · due ${fmtDate(dueOn)}`);
    close();
  };

  return (
    <Modal open onClose={close} title="Issue book" width={620}>
      <div className="form-grid">
        <Field label="Book" full>
          <select value={currentBook} onChange={(e) => setBook(e.target.value)}>
            <option value="">— select book —</option>
            {[...data.books].sort((x, y) => x.title.localeCompare(y.title)).map((x) => {
              const av = available(data, x);
              return <option key={x.id} value={x.id} disabled={av <= 0}>{x.title} ({av} available)</option>;
            })}
          </select>
        </Field>
        <Field label="Borrower type">
          <select value={type} onChange={(e) => { setType(e.target.value as BorrowerType); setBorrower(""); setDue(""); }}>
            <option value="learner">Learner</option>
            <option value="staff">Staff</option>
          </select>
        </Field>
        <Field label="Due date"><input type="date" value={dueOn} onChange={(e) => setDue(e.target.value)} /></Field>
        <Field label={type === "learner" ? "Learner" : "Staff member"} full>
          <select value={borrower} onChange={(e) => setBorrower(e.target.value)}>
            <option value="">— select —</option>
            {type === "learner"
              ? data.learners.filter((l) => l.status === "active").sort((x, y) => x.name.localeCompare(y.name)).map((l) => <option key={l.id} value={l.id}>{l.name} · {l.admNo} · {streamLabel(data, l.streamId)}</option>)
              : data.staff.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.title}</option>)}
          </select>
        </Field>
        {borrower && (
          <div className="field full callout" style={hasOverdue ? { background: "var(--red-bg)", color: "var(--red)" } : undefined}>
            {active.length === 0 ? "No books currently borrowed." : `Currently holding ${active.length} book(s): ${active.map((l) => data.books.find((x) => x.id === l.bookId)?.title).join(", ")}.`}
            {hasOverdue && " ⚠ Has overdue book(s)."}
          </div>
        )}
      </div>
      <div className="row gap mt" style={{ justifyContent: "flex-end" }}>
        <button className="btn" onClick={close}>Cancel</button>
        <button className="btn primary" onClick={issue}>Issue book</button>
      </div>
    </Modal>
  );
}

function ReturnModal({ loan, onClose }: { loan: BookLoan | null; onClose: () => void }) {
  const { data, update, toast } = useStore();
  const [condition, setCondition] = useState<NonNullable<BookLoan["condition"]>>("Good");
  if (!loan) return null;
  const b = data.books.find((x) => x.id === loan.bookId);
  const fine = fineOf(loan);

  const confirmReturn = () => {
    update((d) => ({
      ...d,
      loans: d.loans.map((x) => (x.id === loan.id ? { ...x, returnedOn: todayISO(), condition } : x)),
      // a lost book reduces the copies the school owns
      books: condition === "Lost" ? d.books.map((x) => (x.id === loan.bookId ? { ...x, copies: Math.max(0, x.copies - 1) } : x)) : d.books,
    }));
    toast(condition === "Lost" ? "Marked as lost · copy removed from stock" : `Book returned${fine ? ` · fine ${ksh(fine)}` : ""}`);
    setCondition("Good");
    onClose();
  };

  return (
    <Modal open onClose={onClose} title="Receive returned book" width={480}>
      <dl className="kv">
        <dt>Book</dt><dd>{b?.title}</dd>
        <dt>Borrower</dt><dd>{borrowerName(data, loan)}</dd>
        <dt>Due</dt><dd>{fmtDate(loan.dueOn)} <LoanStatus loan={loan} /></dd>
        <dt>Fine</dt><dd style={{ color: fine ? "var(--red)" : undefined }}>{fine ? `${ksh(fine)} (${daysOverdue(loan)} days × ${ksh(FINE_PER_DAY)})` : "None"}</dd>
      </dl>
      <Field label="Condition on return">
        <select value={condition} onChange={(e) => setCondition(e.target.value as typeof condition)}>
          <option>Good</option><option>Damaged</option><option>Lost</option>
        </select>
      </Field>
      <div className="row gap mt" style={{ justifyContent: "flex-end" }}>
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" onClick={confirmReturn}>Confirm return</button>
      </div>
    </Modal>
  );
}

/* ---------------- teacher / parent view ---------------- */

function MyLoans() {
  const { data, user } = useStore();
  const kids = childrenOf(data, user);
  const ids = user?.role === "parent" ? kids.map((k) => k.id) : user?.staffId ? [user.staffId] : [];
  const loans = data.loans.filter((l) => ids.includes(l.borrowerId)).sort((a, b) => Number(isOut(b)) - Number(isOut(a)) || b.borrowedOn.localeCompare(a.borrowedOn));
  const fines = loans.reduce((a, l) => a + fineOf(l), 0);

  if (!loans.length) return <Card><Empty>No library books borrowed.</Empty></Card>;
  return (
    <>
      {fines > 0 && <div className="callout" style={{ marginBottom: 16, background: "var(--red-bg)", color: "var(--red)" }}>Overdue fines so far: <strong>{ksh(fines)}</strong>. Please return overdue books to the school library.</div>}
      <Card pad={false}>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Book</th>{user?.role === "parent" && <th>Child</th>}<th>Borrowed</th><th>Due</th><th>Status</th><th className="num">Fine</th></tr></thead>
            <tbody>
              {loans.map((l) => (
                <tr key={l.id}>
                  <td className="strong">{data.books.find((b) => b.id === l.bookId)?.title}{l.copyNo && <div className="small muted">Copy {l.copyNo}</div>}</td>
                  {user?.role === "parent" && <td>{borrowerName(data, l)}</td>}
                  <td>{fmtDate(l.borrowedOn)}</td>
                  <td>{fmtDate(l.dueOn)}</td>
                  <td><LoanStatus loan={l} /></td>
                  <td className="num">{fineOf(l) ? ksh(fineOf(l)) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

/* ---------------- term issue: whole class ---------------- */

function ClassIssueModal({ onClose }: { onClose: () => void }) {
  const { data, user, update, toast } = useStore();
  const [streamId, setStreamId] = useState(data.streams[0]?.id ?? "");
  const stream = data.streams.find((s) => s.id === streamId);
  const courseBooks = data.books.filter((b) => b.category === "Course Book" || b.category === "Set Book");
  // books for this grade first
  const sortedBooks = [...courseBooks].sort((a, b) => Number(gradeOfBook(b) === stream?.grade) - Number(gradeOfBook(a) === stream?.grade) || a.title.localeCompare(b.title));
  const [bookId, setBookId] = useState("");
  const book = data.books.find((b) => b.id === (bookId || sortedBooks[0]?.id));
  const [prefix, setPrefix] = useState("");
  const [order, setOrder] = useState<"adm" | "name">("adm");
  const [due, setDue] = useState(data.settings.termEnd);
  const [skip, setSkip] = useState<Set<string>>(new Set());

  const learners = data.learners
    .filter((l) => l.streamId === streamId && l.status === "active")
    .sort((a, b) => (order === "adm" ? a.admNo.localeCompare(b.admNo) : a.name.localeCompare(b.name)));
  const hasIt = (lid: string) => !!book && data.loans.some((l) => l.bookId === book.id && l.borrowerId === lid && isOut(l));
  const toIssue = learners.filter((l) => !hasIt(l.id) && !skip.has(l.id));
  const pfx = prefix || (book ? defaultPrefix(book) : "");
  const copies = book ? freeCopyNumbers(data, book, pfx, toIssue.length) : [];
  const copyFor = new Map(toIssue.map((l, i) => [l.id, copies[i]]));
  const short = toIssue.length - copies.length;

  const toggle = (id: string) => setSkip((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const issue = () => {
    if (!book) return toast("Select a book");
    const rows = toIssue.filter((l) => copyFor.get(l.id));
    if (!rows.length) return toast("No learners to issue to");
    const today = todayISO();
    update((d) => ({
      ...d,
      loans: [...d.loans, ...rows.map((l) => ({ id: uid("ln"), bookId: book.id, borrowerType: "learner" as const, borrowerId: l.id, copyNo: copyFor.get(l.id), borrowedOn: today, dueOn: due, issuedBy: user?.name ?? "" }))],
    }));
    toast(`${rows.length} copies of "${book.title}" issued to ${stream ? `Grade ${stream.grade} ${stream.name}` : "class"}`);
    onClose();
  };

  return (
    <Modal open onClose={onClose} title="Issue course books to a class" width={760}>
      <div className="form-grid">
        <Field label="Class">
          <select value={streamId} onChange={(e) => { setStreamId(e.target.value); setBookId(""); setPrefix(""); setSkip(new Set()); }}>
            {data.streams.map((s) => <option key={s.id} value={s.id}>Grade {s.grade} {s.name}</option>)}
          </select>
        </Field>
        <Field label="Book">
          <select value={book?.id ?? ""} onChange={(e) => { setBookId(e.target.value); setPrefix(""); }}>
            {sortedBooks.map((b) => <option key={b.id} value={b.id}>{b.title} ({available(data, b)} available)</option>)}
          </select>
        </Field>
        <Field label="Copy number prefix" hint={`Copies numbered ${pfx}/001, ${pfx}/002…`}><input value={pfx} onChange={(e) => setPrefix(e.target.value.toUpperCase())} /></Field>
        <Field label="Return by (end of term)"><input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
        <Field label="Order learners by">
          <select value={order} onChange={(e) => setOrder(e.target.value as "adm" | "name")}><option value="adm">Admission number</option><option value="name">Name (A–Z)</option></select>
        </Field>
      </div>
      {short > 0 && <div className="callout mt" style={{ background: "var(--red-bg)", color: "var(--red)" }}>Only {copies.length} copies available. {short} learner(s) at the bottom will not get a copy. Add copies in the catalogue or untick some learners.</div>}
      <div className="table-wrap mt" style={{ maxHeight: 340, overflowY: "auto", border: "1px solid var(--border)", borderRadius: 8 }}>
        <table>
          <thead><tr><th></th><th>#</th><th>Adm No</th><th>Learner</th><th>Copy No.</th></tr></thead>
          <tbody>
            {learners.map((l, i) => {
              const already = hasIt(l.id);
              return (
                <tr key={l.id} style={already || skip.has(l.id) ? { opacity: 0.55 } : undefined}>
                  <td><input type="checkbox" disabled={already} checked={!already && !skip.has(l.id)} onChange={() => toggle(l.id)} /></td>
                  <td>{i + 1}</td>
                  <td>{l.admNo}</td>
                  <td className="strong">{l.name}</td>
                  <td>{already ? <Badge tone="gray">Already has a copy</Badge> : skip.has(l.id) ? <span className="muted">Skipped</span> : copyFor.get(l.id) ? <Badge tone="green">{copyFor.get(l.id)}</Badge> : <Badge tone="red">No copy</Badge>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="row gap mt">
        <span className="muted small">{Math.min(toIssue.length, copies.length)} of {learners.length} learners will receive a copy</span>
        <span className="spacer" />
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" onClick={issue}>Issue to class</button>
      </div>
    </Modal>
  );
}

/* ---------------- end of term: collect from whole class ---------------- */

function ClassReturnModal({ onClose }: { onClose: () => void }) {
  const { data, update, toast } = useStore();
  const [streamId, setStreamId] = useState(data.streams[0]?.id ?? "");
  const inClass = (lid: string) => data.learners.some((l) => l.id === lid && l.streamId === streamId);
  const out = data.loans.filter((l) => isOut(l) && l.borrowerType === "learner" && inClass(l.borrowerId));
  const bookIds = [...new Set(out.map((l) => l.bookId))];
  const [bookId, setBookId] = useState("");
  const current = bookId && bookIds.includes(bookId) ? bookId : bookIds[0] ?? "";
  const rows = out.filter((l) => l.bookId === current).sort((a, b) => (a.copyNo ?? "~").localeCompare(b.copyNo ?? "~"));
  const [cond, setCond] = useState<Record<string, "Good" | "Damaged" | "Lost" | "Not returned">>({});
  const get = (id: string) => cond[id] ?? "Good";

  const save = () => {
    const back = rows.filter((l) => get(l.id) !== "Not returned");
    if (!back.length) return toast("Nothing to return");
    const lost = back.filter((l) => get(l.id) === "Lost").length;
    update((d) => ({
      ...d,
      loans: d.loans.map((x) => (back.some((b) => b.id === x.id) ? { ...x, returnedOn: todayISO(), condition: get(x.id) as "Good" | "Damaged" | "Lost" } : x)),
      books: lost ? d.books.map((b) => (b.id === current ? { ...b, copies: Math.max(0, b.copies - lost) } : b)) : d.books,
    }));
    toast(`${back.length} copies received${lost ? ` · ${lost} lost` : ""}`);
    setCond({});
    onClose();
  };

  return (
    <Modal open onClose={onClose} title="Collect books from a class" width={720}>
      <div className="form-grid">
        <Field label="Class">
          <select value={streamId} onChange={(e) => { setStreamId(e.target.value); setBookId(""); setCond({}); }}>
            {data.streams.map((s) => <option key={s.id} value={s.id}>Grade {s.grade} {s.name}</option>)}
          </select>
        </Field>
        <Field label="Book">
          <select value={current} onChange={(e) => { setBookId(e.target.value); setCond({}); }}>
            {bookIds.length === 0 && <option value="">No books out in this class</option>}
            {bookIds.map((id) => <option key={id} value={id}>{data.books.find((b) => b.id === id)?.title} ({out.filter((l) => l.bookId === id).length} out)</option>)}
          </select>
        </Field>
      </div>
      {rows.length === 0 ? <Empty>No copies to collect.</Empty> : (
        <div className="table-wrap mt" style={{ maxHeight: 340, overflowY: "auto", border: "1px solid var(--border)", borderRadius: 8 }}>
          <table>
            <thead><tr><th>Copy No.</th><th>Learner</th><th>Status</th><th>On return</th></tr></thead>
            <tbody>
              {rows.map((l) => (
                <tr key={l.id}>
                  <td className="strong">{l.copyNo ?? "—"}</td>
                  <td>{borrowerName(data, l)}<div className="small muted">{borrowerInfo(data, l)}</div></td>
                  <td><LoanStatus loan={l} /></td>
                  <td>
                    <select style={{ width: 150 }} value={get(l.id)} onChange={(e) => setCond((c) => ({ ...c, [l.id]: e.target.value as typeof c[string] }))}>
                      <option>Good</option><option>Damaged</option><option>Lost</option><option>Not returned</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="row gap mt">
        <span className="muted small">{rows.filter((l) => get(l.id) !== "Not returned").length} of {rows.length} copies being returned</span>
        <span className="spacer" />
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" onClick={save}>Confirm return</button>
      </div>
    </Modal>
  );
}