/**
 * LibraryMS — Production-grade refactor
 *
 * Folder structure (as if this were a real project):
 *
 * src/
 * ├── domain/
 * │   ├── User.js              – Abstract User, Student, Teacher
 * │   ├── Book.js              – Book model
 * │   ├── BorrowTransaction.js – Transaction model
 * │   ├── NotificationService.js – Observer pattern
 * │   ├── LibrarySystem.js     – Singleton, core business logic
 * │   └── index.js             – Barrel export
 * ├── constants/
 * │   └── index.js             – Design tokens, genre/status colors, tab config
 * ├── utils/
 * │   └── index.js             – Pure helpers (initials, date formatting)
 * ├── hooks/
 * │   └── index.js             – useLibraryStats, useToast, useBooks, useUsers,
 * │                               useBorrowing, useNotifications
 * ├── components/
 * │   ├── ui/
 * │   │   └── index.js         – Badge, Button, StatCard, Toast, Modal,
 * │   │                           Input, Select, EmptyState, Divider
 * │   └── tabs/
 * │       ├── DashboardTab.js
 * │       ├── BooksTab.js
 * │       ├── UsersTab.js
 * │       ├── BorrowingTab.js
 * │       └── NotificationsTab.js
 * └── App.jsx
 */

import { useState, useCallback, useEffect, useRef } from "react";

// ════════════════════════════════════════════════════════════════════════════
// DOMAIN LAYER
// ════════════════════════════════════════════════════════════════════════════

// ── domain/User.js ───────────────────────────────────────────────────────────
class User {
  constructor(id, name, email) {
    if (new.target === User) throw new Error("User is abstract");
    this.id            = id;
    this.name          = name;
    this.email         = email;
    this.borrowedBooks = [];
    this.notifications = [];
    this.createdAt     = new Date().toISOString();
  }
  getType()     { return "User"; }
  getMaxBooks() { return 3; }
  serialize() {
    return { id: this.id, name: this.name, email: this.email, type: this.getType(),
             borrowedBooks: this.borrowedBooks, notifications: this.notifications, createdAt: this.createdAt };
  }
}

class Student extends User {
  constructor(id, name, email, studentId) {
    super(id, name, email);
    this.studentId = studentId ?? `STU${id}`;
  }
  getType()     { return "Student"; }
  getMaxBooks() { return 3; }
  serialize()   { return { ...super.serialize(), studentId: this.studentId }; }
}

class Teacher extends User {
  constructor(id, name, email, department) {
    super(id, name, email);
    this.department = department ?? "General";
  }
  getType()     { return "Teacher"; }
  getMaxBooks() { return 10; }
  serialize()   { return { ...super.serialize(), department: this.department }; }
}

// Factory Pattern
class UserFactory {
  static create(type, id, name, email, extra) {
    switch (type.toLowerCase()) {
      case "student": return new Student(id, name, email, extra);
      case "teacher": return new Teacher(id, name, email, extra);
      default:        throw new Error(`Unknown user type: ${type}`);
    }
  }
}

// ── domain/Book.js ────────────────────────────────────────────────────────────
class Book {
  constructor(id, title, author, isbn, genre, totalCopies = 1) {
    this.id              = id;
    this.title           = title;
    this.author          = author;
    this.isbn            = isbn;
    this.genre           = genre;
    this.totalCopies     = totalCopies;
    this.availableCopies = totalCopies;
    this.addedAt         = new Date().toISOString();
  }
  isAvailable() { return this.availableCopies > 0; }
  serialize() {
    return { id: this.id, title: this.title, author: this.author, isbn: this.isbn,
             genre: this.genre, totalCopies: this.totalCopies, availableCopies: this.availableCopies,
             addedAt: this.addedAt };
  }
}

// ── domain/BorrowTransaction.js ───────────────────────────────────────────────
class BorrowTransaction {
  constructor(id, userId, bookId, dueDate) {
    this.id         = id;
    this.userId     = userId;
    this.bookId     = bookId;
    this.borrowedAt = new Date().toISOString();
    this.dueDate    = dueDate;
    this.returnedAt = null;
    this.isOverdue  = false;
  }
  returnBook()    { this.returnedAt = new Date().toISOString(); }
  checkOverdue()  {
    if (!this.returnedAt && new Date() > new Date(this.dueDate)) this.isOverdue = true;
    return this.isOverdue;
  }
  serialize() {
    return { id: this.id, userId: this.userId, bookId: this.bookId,
             borrowedAt: this.borrowedAt, dueDate: this.dueDate,
             returnedAt: this.returnedAt, isOverdue: this.isOverdue };
  }
}

// ── domain/NotificationService.js  (Observer Pattern) ────────────────────────
class NotificationService {
  #subscribers = new Map();
  subscribe(userId, callback)    { this.#subscribers.set(userId, callback); }
  unsubscribe(userId)            { this.#subscribers.delete(userId); }
  notify(userId, message)        { this.#subscribers.get(userId)?.(message); }
  broadcast(message)             { this.#subscribers.forEach((cb) => cb(message)); }
}

// ── domain/LibrarySystem.js  (Singleton Pattern) ─────────────────────────────
const BORROW_DAYS = { Student: 14, Teacher: 30 };

const SEED_BOOKS = [
  ["Clean Code",                 "Robert C. Martin",   "978-0132350884", "Technology", 3],
  ["Design Patterns",            "Gang of Four",       "978-0201633610", "Technology", 2],
  ["The Pragmatic Programmer",   "Hunt & Thomas",      "978-0135957059", "Technology", 2],
  ["Things Fall Apart",          "Chinua Achebe",      "978-0385474542", "Fiction",    4],
  ["Half of a Yellow Sun",       "Chimamanda Adichie", "978-1400095209", "Fiction",    3],
  ["Atomic Habits",              "James Clear",        "978-0735211292", "Self-Help",  5],
  ["Deep Work",                  "Cal Newport",        "978-1455586691", "Self-Help",  2],
  ["Introduction to Algorithms", "CLRS",               "978-0262033848", "Technology", 1],
];

const SEED_USERS = [
  ["student", "Adaeze Okonkwo",  "adaeze@uni.edu.ng", "STU2024001"],
  ["teacher", "Dr. Emeka Nwosu", "emeka@uni.edu.ng",  "Computer Science"],
  ["student", "Chidi Eze",       "chidi@uni.edu.ng",  "STU2024002"],
  ["teacher", "Prof. Ngozi Ibe", "ngozi@uni.edu.ng",  "Literature"],
];

class LibrarySystem {
  static #instance = null;
  static getInstance() {
    if (!LibrarySystem.#instance) LibrarySystem.#instance = new LibrarySystem();
    return LibrarySystem.#instance;
  }

  constructor() {
    this.users               = new Map();
    this.books               = new Map();
    this.transactions        = new Map();
    this.notificationService = new NotificationService();
    this._counters           = { user: 1, book: 1, tx: 1 };
    this._seed();
  }

  _pad(n, w = 3)    { return String(n).padStart(w, "0"); }
  _dueDate(type)    { const d = new Date(); d.setDate(d.getDate() + (BORROW_DAYS[type] ?? 14)); return d.toISOString(); }

  _seed() {
    SEED_BOOKS.forEach(([title, author, isbn, genre, copies]) => {
      const id = `B${this._pad(this._counters.book++)}`;
      this.books.set(id, new Book(id, title, author, isbn, genre, copies));
    });
    SEED_USERS.forEach(([type, name, email, extra]) => {
      const id = `U${this._pad(this._counters.user++)}`;
      this.users.set(id, UserFactory.create(type, id, name, email, extra));
    });
  }

  // Users
  addUser(type, name, email, extra) {
    const id   = `U${this._pad(this._counters.user++)}`;
    const user = UserFactory.create(type, id, name, email, extra);
    this.users.set(id, user);
    return user;
  }
  getUser(id)   { return this.users.get(id); }
  getAllUsers()  { return [...this.users.values()].map((u) => u.serialize()); }

  // Books
  addBook(title, author, isbn, genre, copies = 1) {
    const id   = `B${this._pad(this._counters.book++)}`;
    const book = new Book(id, title, author, isbn, genre, copies);
    this.books.set(id, book);
    return book;
  }
  getBook(id)   { return this.books.get(id); }
  getAllBooks()  { return [...this.books.values()].map((b) => b.serialize()); }

  // Borrowing
  borrowBook(userId, bookId) {
    const user = this.users.get(userId);
    const book = this.books.get(bookId);
    if (!user)               return { success: false, message: "User not found." };
    if (!book)               return { success: false, message: "Book not found." };
    if (!book.isAvailable()) return { success: false, message: `"${book.title}" has no available copies.` };

    const active = [...this.transactions.values()].filter((tx) => tx.userId === userId && !tx.returnedAt);
    if (active.length >= user.getMaxBooks())
      return { success: false, message: `${user.name} has reached the borrow limit (${user.getMaxBooks()}).` };
    if (active.some((tx) => tx.bookId === bookId))
      return { success: false, message: `${user.name} already has this book.` };

    const txId    = `TX${this._pad(this._counters.tx++, 4)}`;
    const dueDate = this._dueDate(user.getType());
    const tx      = new BorrowTransaction(txId, userId, bookId, dueDate);

    this.transactions.set(txId, tx);
    book.availableCopies--;
    user.borrowedBooks.push(bookId);
    this.notificationService.notify(userId, `You borrowed "${book.title}". Due by ${new Date(dueDate).toDateString()}.`);
    return { success: true, message: `"${book.title}" borrowed. Due: ${new Date(dueDate).toDateString()}`, transaction: tx.serialize() };
  }

  returnBook(transactionId) {
    const tx = this.transactions.get(transactionId);
    if (!tx)           return { success: false, message: "Transaction not found." };
    if (tx.returnedAt) return { success: false, message: "Book already returned." };
    const book = this.books.get(tx.bookId);
    const user = this.users.get(tx.userId);
    tx.returnBook();
    if (book) book.availableCopies = Math.min(book.availableCopies + 1, book.totalCopies);
    if (user) user.borrowedBooks   = user.borrowedBooks.filter((id) => id !== tx.bookId);
    if (user && book) this.notificationService.notify(tx.userId, `You returned "${book.title}" successfully.`);
    return { success: true, message: "Book returned successfully." };
  }

  getAllTransactions()     { return [...this.transactions.values()].map((t) => t.serialize()); }
  getActiveTransactions()  { return this.getAllTransactions().filter((t) => !t.returnedAt); }

  checkOverdueBooks() {
    let count = 0;
    this.transactions.forEach((tx) => {
      if (!tx.returnedAt && new Date(tx.dueDate) < new Date()) {
        tx.isOverdue = true;
        const book   = this.books.get(tx.bookId);
        this.notificationService.notify(tx.userId, `OVERDUE: "${book?.title}" was due on ${new Date(tx.dueDate).toDateString()}.`);
        count++;
      }
    });
    return count;
  }

  getStats() {
    const books  = this.getAllBooks();
    const users  = this.getAllUsers();
    const active = this.getActiveTransactions();
    return {
      totalBooks:      books.length,
      totalCopies:     books.reduce((s, b) => s + b.totalCopies, 0),
      availableCopies: books.reduce((s, b) => s + b.availableCopies, 0),
      totalUsers:      users.length,
      students:        users.filter((u) => u.type === "Student").length,
      teachers:        users.filter((u) => u.type === "Teacher").length,
      activeBorrows:   active.length,
      overdueBooks:    active.filter((t) => t.isOverdue).length,
    };
  }
}

// ════════════════════════════════════════════════════════════════════════════
// CONSTANTS  (constants/index.js)
// ════════════════════════════════════════════════════════════════════════════
const GENRE_COLORS = {
  Technology:  { bg: "#E8F0FE", text: "#1A56BB", accent: "#1A56BB" },
  Fiction:     { bg: "#E6F4EA", text: "#2D7A3D", accent: "#2D7A3D" },
  "Self-Help": { bg: "#FEF3E2", text: "#92510A", accent: "#92510A" },
  Science:     { bg: "#F3E8FD", text: "#6B21A8", accent: "#6B21A8" },
  History:     { bg: "#FFF1F2", text: "#9F1239", accent: "#9F1239" },
  Mathematics: { bg: "#F0FDFA", text: "#0F766E", accent: "#0F766E" },
  Default:     { bg: "#F5F3FF", text: "#5B21B6", accent: "#5B21B6" },
};

const STATUS_COLORS = {
  Student:   { bg: "#EEF6FF", text: "#185FA5", border: "#B5D4F4" },
  Teacher:   { bg: "#EAF3DE", text: "#3B6D11", border: "#C0DD97" },
  available: { bg: "#E1F5EE", text: "#0F6E56", border: "#9FE1CB" },
  borrowed:  { bg: "#FAECE7", text: "#993C1D", border: "#F5C4B3" },
  overdue:   { bg: "#FCEBEB", text: "#A32D2D", border: "#F7C1C1" },
};

const GENRES = ["Technology", "Fiction", "Self-Help", "Science", "History", "Mathematics"];

const NAV_TABS = [
  { id: "dashboard",     label: "Dashboard"     },
  { id: "books",         label: "Books"          },
  { id: "users",         label: "Members"        },
  { id: "borrowing",     label: "Borrowing"      },
  { id: "notifications", label: "Notifications"  },
];

// ════════════════════════════════════════════════════════════════════════════
// UTILS  (utils/index.js)
// ════════════════════════════════════════════════════════════════════════════
const getInitials = (name = "") =>
  name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

const fmtDate = (iso) => new Date(iso).toDateString();
const fmtTime = (iso) => new Date(iso).toLocaleTimeString();

// ════════════════════════════════════════════════════════════════════════════
// HOOKS  (hooks/index.js)
// ════════════════════════════════════════════════════════════════════════════
const lib = LibrarySystem.getInstance();

function useLibraryStats() {
  const [stats, setStats] = useState(() => lib.getStats());
  const refresh = useCallback(() => setStats(lib.getStats()), []);
  return { stats, refresh };
}

function useToast() {
  const [toast, setToast] = useState(null);
  const showToast  = useCallback((msg) => setToast(msg), []);
  const clearToast = useCallback(() => setToast(null), []);
  return { toast, showToast, clearToast };
}

function useBooks() {
  const [books, setBooks]   = useState(() => lib.getAllBooks());
  const [search, setSearch] = useState("");
  const refresh = useCallback(() => setBooks(lib.getAllBooks()), []);
  const addBook = useCallback((title, author, isbn, genre, copies) => {
    lib.addBook(title, author, isbn, genre, Number(copies));
    refresh();
  }, [refresh]);
  const filtered = books.filter((b) => {
    const q = search.toLowerCase();
    return b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || b.genre.toLowerCase().includes(q);
  });
  return { books, filtered, search, setSearch, refresh, addBook };
}

function useUsers() {
  const [users, setUsers] = useState(() => lib.getAllUsers());
  const refresh = useCallback(() => setUsers(lib.getAllUsers()), []);
  const addUser = useCallback((type, name, email, extra) => {
    const user = lib.addUser(type, name, email, extra);
    lib.notificationService.subscribe(user.id, () => refresh());
    refresh();
    return user;
  }, [refresh]);
  return { users, refresh, addUser };
}

function useBorrowing(onRefreshStats) {
  const [activeTx, setActiveTx] = useState(() => lib.getActiveTransactions());
  const [allTx,    setAllTx]    = useState(() => lib.getAllTransactions());
  const refresh = useCallback(() => {
    setActiveTx(lib.getActiveTransactions());
    setAllTx(lib.getAllTransactions());
    onRefreshStats?.();
  }, [onRefreshStats]);
  const borrowBook   = useCallback((userId, bookId) => { const r = lib.borrowBook(userId, bookId);  if (r.success) refresh(); return r; }, [refresh]);
  const returnBook   = useCallback((txId)           => { const r = lib.returnBook(txId);            if (r.success) refresh(); return r; }, [refresh]);
  const checkOverdue = useCallback(() => { const n = lib.checkOverdueBooks(); refresh(); return n; }, [refresh]);
  return { activeTx, allTx, borrowBook, returnBook, checkOverdue };
}

function useNotifications() {
  const [log, setLog]   = useState([]);
  const subscribedRef   = useRef(false);
  useEffect(() => {
    if (subscribedRef.current) return;
    subscribedRef.current = true;
    lib.getAllUsers().forEach((u) => {
      lib.notificationService.subscribe(u.id, (msg) => {
        setLog((prev) => [{ id: `${Date.now()}-${Math.random()}`, userId: u.id, userName: u.name, msg, time: new Date().toISOString() }, ...prev].slice(0, 50));
      });
    });
  }, []);
  return { log };
}

// ════════════════════════════════════════════════════════════════════════════
// UI PRIMITIVES  (components/ui/index.js)
// ════════════════════════════════════════════════════════════════════════════

function Badge({ text, color }) {
  return (
    <span style={{ background: color.bg, color: color.text, border: `1px solid ${color.border}`, borderRadius: 20, padding: "2px 10px", fontSize: 11, fontWeight: 500, whiteSpace: "nowrap", letterSpacing: "0.02em" }}>
      {text}
    </span>
  );
}

function StatCard({ label, value, sub, accent }) {
  return (
    <div style={{ background: "var(--color-background-secondary)", borderRadius: 12, padding: "18px 20px", minWidth: 110, borderLeft: `3px solid ${accent ?? "transparent"}` }}>
      <div style={{ fontSize: 11, color: "var(--color-text-secondary)", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 30, fontWeight: 600, lineHeight: 1, letterSpacing: "-0.02em" }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: "var(--color-text-secondary)", marginTop: 5 }}>{sub}</div>}
    </div>
  );
}

function Toast({ msg, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t); }, [onClose]);
  const isErr = msg?.type === "error";
  return (
    <div style={{ position: "fixed", bottom: 24, right: 24, zIndex: 999, background: isErr ? "#FCEBEB" : "#E1F5EE", color: isErr ? "#A32D2D" : "#0F6E56", border: `1px solid ${isErr ? "#F7C1C1" : "#9FE1CB"}`, borderRadius: 10, padding: "12px 18px", fontSize: 13, maxWidth: 360, boxShadow: "0 4px 16px rgba(0,0,0,0.12)", display: "flex", alignItems: "center", gap: 10 }}>
      <span style={{ fontSize: 16 }}>{isErr ? "✕" : "✓"}</span>
      <span style={{ flex: 1 }}>{msg?.text}</span>
      <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 16, color: "inherit", opacity: 0.5, padding: 0, lineHeight: 1 }}>✕</button>
    </div>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.40)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ background: "var(--color-background-primary)", borderRadius: 16, padding: "28px 28px 24px", width: "100%", maxWidth: 480, maxHeight: "90vh", overflowY: "auto", border: "0.5px solid var(--color-border-secondary)", boxShadow: "0 20px 60px rgba(0,0,0,0.15)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, letterSpacing: "-0.01em" }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 18, cursor: "pointer", color: "var(--color-text-secondary)", lineHeight: 1, padding: 4 }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function FieldLabel({ children }) {
  return <div style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 5, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>{children}</div>;
}

function Input({ label, error, ...props }) {
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <FieldLabel>{label}</FieldLabel>}
      <input {...props} style={{ width: "100%", boxSizing: "border-box", padding: "9px 13px", borderRadius: 8, border: `1px solid ${error ? "#F7C1C1" : "var(--color-border-secondary)"}`, background: "var(--color-background-secondary)", fontSize: 14, color: "var(--color-text-primary)", outline: "none" }} />
      {error && <div style={{ fontSize: 11, color: "#A32D2D", marginTop: 4 }}>{error}</div>}
    </div>
  );
}

function Select({ label, children, ...props }) {
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <FieldLabel>{label}</FieldLabel>}
      <select {...props} style={{ width: "100%", padding: "9px 13px", borderRadius: 8, border: "1px solid var(--color-border-secondary)", background: "var(--color-background-secondary)", fontSize: 14, color: "var(--color-text-primary)", outline: "none", cursor: "pointer" }}>
        {children}
      </select>
    </div>
  );
}

const BTN_VARIANTS = {
  default: { background: "var(--color-background-secondary)", color: "var(--color-text-primary)", border: "1px solid var(--color-border-secondary)" },
  primary: { background: "#185FA5", color: "#fff",    border: "none" },
  danger:  { background: "#FCEBEB", color: "#A32D2D", border: "1px solid #F7C1C1" },
  success: { background: "#E1F5EE", color: "#0F6E56", border: "1px solid #9FE1CB" },
};

const BTN_SIZES = {
  sm: { padding: "5px 12px",  fontSize: 12 },
  md: { padding: "9px 18px",  fontSize: 13 },
  lg: { padding: "12px 24px", fontSize: 15 },
};

function Button({ onClick, children, variant = "default", size = "md", disabled }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{ ...BTN_VARIANTS[variant], ...BTN_SIZES[size], borderRadius: 8, fontWeight: 500, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1, letterSpacing: "0.01em" }}>
      {children}
    </button>
  );
}

function EmptyState({ icon = "○", title, sub }) {
  return (
    <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--color-text-secondary)" }}>
      <div style={{ fontSize: 36, marginBottom: 12, opacity: 0.35 }}>{icon}</div>
      <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>{title}</div>
      {sub && <div style={{ fontSize: 13 }}>{sub}</div>}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// TAB COMPONENTS  (components/tabs/)
// ════════════════════════════════════════════════════════════════════════════

// ── DashboardTab ─────────────────────────────────────────────────────────────
const PATTERNS = [
  { name: "Singleton", icon: "◈", accent: "#185FA5", desc: "LibrarySystem maintains one shared instance via a static private field and getInstance(). Prevents multiple conflicting states." },
  { name: "Factory",   icon: "◎", accent: "#2D7A3D", desc: "UserFactory.create() dispatches on a type string to produce Student or Teacher objects — callers never use new directly." },
  { name: "Observer",  icon: "◉", accent: "#92510A", desc: "NotificationService maps userId → callback. Emitters call notify() without knowing who's subscribed, keeping layers decoupled." },
];

function DashboardTab({ stats }) {
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginBottom: 32 }}>
        <StatCard label="Books"        value={stats.totalBooks}    sub={`${stats.availableCopies} / ${stats.totalCopies} copies free`} accent="#185FA5" />
        <StatCard label="Members"      value={stats.totalUsers}    sub={`${stats.students} students · ${stats.teachers} staff`}       accent="#2D7A3D" />
        <StatCard label="Active Borrows" value={stats.activeBorrows}                                                                   accent="#92510A" />
        <StatCard label="Overdue"      value={stats.overdueBooks}  accent={stats.overdueBooks > 0 ? "#A32D2D" : undefined} />
      </div>

      <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--color-text-secondary)", marginBottom: 12 }}>
        OOP Design Patterns
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
        {PATTERNS.map((p) => (
          <div key={p.name} style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderTop: `3px solid ${p.accent}`, borderRadius: "0 0 12px 12px", padding: "18px 20px" }}>
            <div style={{ fontSize: 24, marginBottom: 10 }}>{p.icon}</div>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 6, color: p.accent }}>{p.name} Pattern</div>
            <div style={{ fontSize: 12, color: "var(--color-text-secondary)", lineHeight: 1.65 }}>{p.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── BooksTab ──────────────────────────────────────────────────────────────────
const EMPTY_BOOK_FORM = { title: "", author: "", isbn: "", genre: "Technology", copies: 1 };

function BookCard({ book }) {
  const gc    = GENRE_COLORS[book.genre] ?? GENRE_COLORS.Default;
  const avail = book.availableCopies > 0;
  return (
    <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: 12, padding: "14px 18px", display: "flex", alignItems: "flex-start", gap: 14 }}>
      <div style={{ width: 46, height: 56, borderRadius: 8, background: gc.bg, border: `1px solid ${gc.accent}33`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 22 }}>📖</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{book.title}</div>
        <div style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 8 }}>{book.author}</div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ background: gc.bg, color: gc.text, border: `1px solid ${gc.accent}33`, borderRadius: 20, padding: "2px 10px", fontSize: 11, fontWeight: 500 }}>{book.genre}</span>
          <Badge text={avail ? `${book.availableCopies}/${book.totalCopies} available` : "All borrowed"} color={avail ? STATUS_COLORS.available : STATUS_COLORS.borrowed} />
          <span style={{ fontSize: 10, color: "var(--color-text-secondary)", fontFamily: "monospace" }}>{book.id}</span>
        </div>
      </div>
    </div>
  );
}

function BooksTab({ onAddBook, filtered, search, setSearch, showToast }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form,    setForm]    = useState(EMPTY_BOOK_FORM);
  const [errors,  setErrors]  = useState({});

  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const validate = () => {
    const errs = {};
    if (!form.title.trim())  errs.title  = "Title is required";
    if (!form.author.trim()) errs.author = "Author is required";
    return errs;
  };

  const handleAdd = () => {
    const errs = validate();
    if (Object.keys(errs).length) return setErrors(errs);
    onAddBook(form.title.trim(), form.author.trim(), form.isbn, form.genre, form.copies);
    showToast({ type: "success", text: `"${form.title}" added to library.` });
    setShowAdd(false); setForm(EMPTY_BOOK_FORM); setErrors({});
  };

  const handleClose = () => { setShowAdd(false); setForm(EMPTY_BOOK_FORM); setErrors({}); };

  return (
    <div>
      <div style={{ display: "flex", gap: 10, marginBottom: 16, alignItems: "center" }}>
        <input placeholder="Search by title, author or genre…" value={search} onChange={(e) => setSearch(e.target.value)}
          style={{ flex: 1, padding: "9px 14px", borderRadius: 8, border: "1px solid var(--color-border-secondary)", background: "var(--color-background-secondary)", fontSize: 13, color: "var(--color-text-primary)", outline: "none" }} />
        <Button variant="primary" onClick={() => setShowAdd(true)}>+ Add Book</Button>
      </div>
      <div style={{ display: "grid", gap: 8 }}>
        {filtered.map((b) => <BookCard key={b.id} book={b} />)}
        {filtered.length === 0 && <EmptyState icon="📚" title="No books found" sub={search ? `No results for "${search}"` : "Add your first book."} />}
      </div>
      {showAdd && (
        <Modal title="Add New Book" onClose={handleClose}>
          <Input label="Title *"  value={form.title}  onChange={setField("title")}  placeholder="Book title"  error={errors.title} />
          <Input label="Author *" value={form.author} onChange={setField("author")} placeholder="Author name" error={errors.author} />
          <Input label="ISBN"     value={form.isbn}   onChange={setField("isbn")}   placeholder="978-…" />
          <Select label="Genre" value={form.genre} onChange={setField("genre")}>
            {GENRES.map((g) => <option key={g}>{g}</option>)}
          </Select>
          <Input label="Copies" type="number" min="1" max="20" value={form.copies} onChange={setField("copies")} />
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 16 }}>
            <Button onClick={handleClose}>Cancel</Button>
            <Button variant="primary" onClick={handleAdd}>Add Book</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ── UsersTab ──────────────────────────────────────────────────────────────────
const EMPTY_USER_FORM = { type: "student", name: "", email: "", extra: "" };

function UserCard({ user, isSelected, onToggle }) {
  const col    = STATUS_COLORS[user.type] ?? STATUS_COLORS.Student;
  const active = lib.getAllTransactions().filter((t) => t.userId === user.id && !t.returnedAt);
  return (
    <div onClick={onToggle} style={{ background: "var(--color-background-primary)", border: `1px solid ${isSelected ? "#185FA5" : "var(--color-border-tertiary)"}`, borderRadius: 12, padding: "14px 18px", cursor: "pointer", transition: "border-color .15s" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ width: 40, height: 40, borderRadius: "50%", background: col.bg, color: col.text, border: `1px solid ${col.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 600, fontSize: 13, flexShrink: 0 }}>
          {getInitials(user.name)}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 14 }}>{user.name}</div>
          <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>{user.email}</div>
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "center", flexShrink: 0 }}>
          <Badge text={user.type} color={col} />
          {active.length > 0 && <Badge text={`${active.length} borrowed`} color={STATUS_COLORS.borrowed} />}
        </div>
      </div>
      {isSelected && (
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: "0.5px solid var(--color-border-tertiary)" }}>
          <div style={{ fontSize: 11, color: "var(--color-text-secondary)", marginBottom: 10, fontFamily: "monospace" }}>
            {user.id} · Max: {user.type === "Teacher" ? 10 : 3} books
            {user.studentId  && ` · ID: ${user.studentId}`}
            {user.department && ` · Dept: ${user.department}`}
          </div>
          {active.length > 0 ? (
            <>
              <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--color-text-secondary)" }}>Currently borrowed</div>
              {active.map((tx) => {
                const book = lib.getBook(tx.bookId);
                return (
                  <div key={tx.id} style={{ fontSize: 12, color: "var(--color-text-secondary)", padding: "5px 0", display: "flex", alignItems: "center", gap: 8 }}>
                    <span>📖</span>
                    <span style={{ flex: 1 }}>{book?.title}</span>
                    <span>due {fmtDate(tx.dueDate)}</span>
                    {tx.isOverdue && <span style={{ color: "#A32D2D", fontWeight: 700, fontSize: 10 }}>OVERDUE</span>}
                  </div>
                );
              })}
            </>
          ) : (
            <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>No books currently borrowed.</div>
          )}
        </div>
      )}
    </div>
  );
}

function UsersTab({ users, onAddUser, showToast }) {
  const [showAdd,    setShowAdd]    = useState(false);
  const [form,       setForm]       = useState(EMPTY_USER_FORM);
  const [errors,     setErrors]     = useState({});
  const [selectedId, setSelectedId] = useState(null);

  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const validate = () => {
    const errs = {};
    if (!form.name.trim())  errs.name  = "Name is required";
    if (!form.email.trim()) errs.email = "Email is required";
    return errs;
  };

  const handleAdd = () => {
    const errs = validate();
    if (Object.keys(errs).length) return setErrors(errs);
    const user = onAddUser(form.type, form.name.trim(), form.email.trim(), form.extra.trim());
    showToast({ type: "success", text: `${user.getType()} "${form.name}" registered.` });
    setShowAdd(false); setForm(EMPTY_USER_FORM); setErrors({});
  };

  const handleClose = () => { setShowAdd(false); setForm(EMPTY_USER_FORM); setErrors({}); };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
        <Button variant="primary" onClick={() => setShowAdd(true)}>+ Add Member</Button>
      </div>
      <div style={{ display: "grid", gap: 8 }}>
        {users.map((u) => <UserCard key={u.id} user={u} isSelected={selectedId === u.id} onToggle={() => setSelectedId((p) => p === u.id ? null : u.id)} />)}
        {users.length === 0 && <EmptyState icon="👥" title="No members yet" sub="Register your first member above." />}
      </div>
      {showAdd && (
        <Modal title="Register New Member" onClose={handleClose}>
          <Select label="Role *" value={form.type} onChange={setField("type")}>
            <option value="student">Student</option>
            <option value="teacher">Teacher</option>
          </Select>
          <Input label="Full Name *" value={form.name}  onChange={setField("name")}  placeholder="Full name"             error={errors.name} />
          <Input label="Email *"     value={form.email} onChange={setField("email")} placeholder="email@university.edu.ng" error={errors.email} />
          <Input label={form.type === "student" ? "Student ID" : "Department"} value={form.extra} onChange={setField("extra")} placeholder={form.type === "student" ? "STU2024…" : "e.g. Computer Science"} />
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 16 }}>
            <Button onClick={handleClose}>Cancel</Button>
            <Button variant="primary" onClick={handleAdd}>Register</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ── BorrowingTab ──────────────────────────────────────────────────────────────
function TransactionRow({ tx, onReturn }) {
  const user     = lib.getUser(tx.userId);
  const book     = lib.getBook(tx.bookId);
  const returned = !!tx.returnedAt;
  return (
    <div style={{ background: "var(--color-background-primary)", border: `1px solid ${tx.isOverdue ? "#F7C1C1" : "var(--color-border-tertiary)"}`, borderRadius: 12, padding: "14px 18px", display: "flex", alignItems: "center", gap: 14 }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 4, flexWrap: "wrap" }}>
          <span style={{ fontWeight: 600, fontSize: 14 }}>{book?.title ?? tx.bookId}</span>
          {tx.isOverdue && <Badge text="OVERDUE"  color={STATUS_COLORS.overdue}   />}
          {returned     && <Badge text="Returned" color={STATUS_COLORS.available} />}
        </div>
        <div style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "flex", gap: 8, flexWrap: "wrap" }}>
          <span>{user?.name ?? tx.userId}</span>
          <span>·</span>
          <span>Due {fmtDate(tx.dueDate)}</span>
          <span style={{ fontFamily: "monospace", opacity: 0.5 }}>{tx.id}</span>
        </div>
      </div>
      {!returned && <Button variant="success" size="sm" onClick={() => onReturn(tx.id)}>Return</Button>}
    </div>
  );
}

function BorrowingTab({ activeTx, allTx, borrowBook, returnBook, checkOverdue, showToast }) {
  const [userId, setUserId] = useState("");
  const [bookId, setBookId] = useState("");
  const [view,   setView]   = useState("active");

  const handleBorrow = () => {
    if (!userId || !bookId) return showToast({ type: "error", text: "Select both a member and a book." });
    const res = borrowBook(userId, bookId);
    showToast({ type: res.success ? "success" : "error", text: res.message });
    if (res.success) { setUserId(""); setBookId(""); }
  };

  const handleReturn = (txId) => {
    const res = returnBook(txId);
    showToast({ type: res.success ? "success" : "error", text: res.message });
  };

  const handleCheckOverdue = () => {
    const n = checkOverdue();
    showToast({ type: n > 0 ? "error" : "success", text: n > 0 ? `${n} overdue book(s) flagged — members notified.` : "No overdue books found." });
  };

  const display        = view === "active" ? activeTx : allTx;
  const users          = lib.getAllUsers();
  const availableBooks = lib.getAllBooks().filter((b) => b.availableCopies > 0);

  return (
    <div>
      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: 12, padding: "20px 22px", marginBottom: 24 }}>
        <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 16 }}>Issue a Book</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
          <Select label="Member" value={userId} onChange={(e) => setUserId(e.target.value)}>
            <option value="">Select member…</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.type})</option>)}
          </Select>
          <Select label="Available Books" value={bookId} onChange={(e) => setBookId(e.target.value)}>
            <option value="">Select book…</option>
            {availableBooks.map((b) => <option key={b.id} value={b.id}>{b.title} ({b.availableCopies} left)</option>)}
          </Select>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Button variant="primary" onClick={handleBorrow}>Issue Book</Button>
          <Button onClick={handleCheckOverdue}>Check Overdue</Button>
        </div>
      </div>

      <div style={{ display: "flex", marginBottom: 16, borderBottom: "1px solid var(--color-border-tertiary)" }}>
        {[{ id: "active", label: `Active (${activeTx.length})` }, { id: "all", label: `All Transactions (${allTx.length})` }].map((t) => (
          <button key={t.id} onClick={() => setView(t.id)} style={{ background: "none", border: "none", borderBottom: view === t.id ? "2px solid #185FA5" : "2px solid transparent", padding: "8px 18px", fontSize: 13, fontWeight: view === t.id ? 600 : 400, color: view === t.id ? "#185FA5" : "var(--color-text-secondary)", cursor: "pointer", marginBottom: -1 }}>
            {t.label}
          </button>
        ))}
      </div>

      <div style={{ display: "grid", gap: 8 }}>
        {display.map((tx) => <TransactionRow key={tx.id} tx={tx} onReturn={handleReturn} />)}
        {display.length === 0 && <EmptyState icon="↔" title="No transactions" sub="Issue a book above to get started." />}
      </div>
    </div>
  );
}

// ── NotificationsTab ──────────────────────────────────────────────────────────
function NotificationsTab({ log }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 16, padding: "10px 14px", background: "var(--color-background-secondary)", borderRadius: 8, lineHeight: 1.65 }}>
        <strong>Observer Pattern in action.</strong> Each user is a subscriber. NotificationService fires their callback on borrow, return, and overdue events — without the emitter knowing who's listening.
      </div>
      {log.length === 0 ? (
        <EmptyState icon="🔔" title="No notifications yet" sub="Borrow or return a book to see the Observer Pattern fire." />
      ) : (
        <div style={{ display: "grid", gap: 8 }}>
          {log.map((n) => (
            <div key={n.id} style={{ background: "var(--color-background-primary)", border: `1px solid ${n.msg.startsWith("OVERDUE") ? "#F7C1C1" : "var(--color-border-tertiary)"}`, borderLeft: `3px solid ${n.msg.startsWith("OVERDUE") ? "#A32D2D" : "#185FA5"}`, borderRadius: 10, padding: "12px 16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{n.userName}</span>
                <span style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>{fmtTime(n.time)}</span>
              </div>
              <div style={{ fontSize: 13, color: n.msg.startsWith("OVERDUE") ? "#A32D2D" : "var(--color-text-secondary)", lineHeight: 1.5 }}>{n.msg}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// ROOT APP  (App.jsx)
// ════════════════════════════════════════════════════════════════════════════
export default function App() {
  const [activeTab, setActiveTab]  = useState("dashboard");
  const { stats, refresh: refreshStats } = useLibraryStats();
  const { toast, showToast, clearToast } = useToast();
  const { filtered, search, setSearch, addBook } = useBooks();
  const { users, addUser }                       = useUsers();
  const borrowing                                = useBorrowing(refreshStats);
  const { log }                                  = useNotifications();

  const handleAddBook = useCallback((...args) => { addBook(...args); refreshStats(); }, [addBook, refreshStats]);

  return (
    <div style={{ fontFamily: "var(--font-sans)", minHeight: "100vh", background: "var(--color-background-tertiary)" }}>
      {/* ── Header ── */}
      <header style={{ background: "var(--color-background-primary)", borderBottom: "0.5px solid var(--color-border-tertiary)", padding: "0 24px", position: "sticky", top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: 960, margin: "0 auto", display: "flex", alignItems: "center", gap: 16, height: 56 }}>
          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
            <div style={{ width: 32, height: 32, background: "#185FA5", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>📚</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, lineHeight: 1.2, letterSpacing: "-0.02em" }}>LibraryMS</div>
              <div style={{ fontSize: 10, color: "var(--color-text-secondary)", letterSpacing: "0.02em" }}>Management System</div>
            </div>
          </div>

          {/* Nav */}
          <nav style={{ display: "flex", marginLeft: "auto", gap: 0 }}>
            {NAV_TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                style={{
                  background:   "none",
                  border:       "none",
                  borderBottom: activeTab === t.id ? "2px solid #185FA5" : "2px solid transparent",
                  padding:      "0 14px",
                  height:       56,
                  fontSize:     13,
                  fontWeight:   activeTab === t.id ? 600 : 400,
                  color:        activeTab === t.id ? "#185FA5" : "var(--color-text-secondary)",
                  cursor:       "pointer",
                  transition:   "color .15s",
                  letterSpacing: "0.01em",
                }}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* ── Page content ── */}
      <main style={{ maxWidth: 960, margin: "0 auto", padding: "28px 24px 72px" }}>
        {activeTab === "dashboard"     && <DashboardTab    stats={stats} />}
        {activeTab === "books"         && <BooksTab        filtered={filtered} search={search} setSearch={setSearch} onAddBook={handleAddBook} showToast={showToast} />}
        {activeTab === "users"         && <UsersTab        users={users} onAddUser={addUser} showToast={showToast} />}
        {activeTab === "borrowing"     && <BorrowingTab    {...borrowing} showToast={showToast} />}
        {activeTab === "notifications" && <NotificationsTab log={log} />}
      </main>

      {toast && <Toast msg={toast} onClose={clearToast} />}
    </div>
  );
}