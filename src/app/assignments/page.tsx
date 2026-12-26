"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Priority = "High" | "Medium" | "Low";

type Assignment = {
  id: number;
  title: string;
  subject: string;
  due: string;
  priority: Priority;
  done: boolean;
};

const STORAGE_KEY = "campusos_assignments";

const defaultAssignments: Assignment[] = [
  { id: 1, title: "Binary Tree Implementation", subject: "Data Structures", due: "2026-12-27", priority: "High", done: false },
  { id: 2, title: "SQL Query Practice", subject: "Database Systems", due: "2026-12-28", priority: "Medium", done: false },
  { id: 3, title: "Responsive Portfolio Website", subject: "Web Technology", due: "2026-12-29", priority: "High", done: false },
  { id: 4, title: "Probability Worksheet", subject: "Probability & Statistics", due: "2026-12-30", priority: "Low", done: true },
];

export default function AssignmentsPage() {
  const [assignments, setAssignments] = useState<Assignment[]>(defaultAssignments);
  const [loaded, setLoaded] = useState(false);

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("Data Structures");
  const [due, setDue] = useState("2026-12-28");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [filter, setFilter] = useState<"all" | "pending" | "done">("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setAssignments(JSON.parse(saved));
      }
    } catch {
      // keep default assignments if localStorage fails
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(assignments));
  }, [assignments, loaded]);

  const stats = useMemo(() => {
    const total = assignments.length;
    const completed = assignments.filter((a) => a.done).length;
    const pending = total - completed;
    const highPriority = assignments.filter((a) => !a.done && a.priority === "High").length;
    return { total, completed, pending, highPriority };
  }, [assignments]);

  const visibleAssignments = useMemo(() => {
    return assignments.filter((a) => {
      const matchesFilter =
        filter === "all" ? true : filter === "done" ? a.done : !a.done;
      const matchesSearch = `${a.title} ${a.subject}`
        .toLowerCase()
        .includes(search.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [assignments, filter, search]);

  function addAssignment(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    const newItem: Assignment = {
      id: Date.now(),
      title: title.trim(),
      subject: subject.trim() || "General",
      due,
      priority,
      done: false,
    };

    setAssignments((prev) => [newItem, ...prev]);
    setTitle("");
    setPriority("Medium");
  }

  function toggleDone(id: number) {
    setAssignments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, done: !a.done } : a))
    );
  }

  function deleteAssignment(id: number) {
    setAssignments((prev) => prev.filter((a) => a.id !== id));
  }

  return (
    <main className="min-h-screen bg-[#0b0d14] text-[#f4f5fb] px-5 py-8 md:px-10">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#9296aa]">CampusOS Module</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">Assignments</h1>
            <p className="mt-1 text-sm text-[#9da1b4]">
              Track deadlines, set priorities, and save progress automatically.
            </p>
          </div>
          <Link
            href="/"
            className="rounded-xl border border-[#2d3145] bg-[#151722] px-4 py-2 text-sm text-[#d8caff] hover:bg-[#1d2030]"
          >
            ← Back to Dashboard
          </Link>
        </header>

        {/* Stats */}
        <section className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-2xl border border-[#252838] bg-[#13151f] p-4">
            <p className="text-xs text-[#85899b]">Total</p>
            <p className="mt-2 text-2xl font-bold">{stats.total}</p>
          </div>
          <div className="rounded-2xl border border-[#252838] bg-[#13151f] p-4">
            <p className="text-xs text-[#85899b]">Pending</p>
            <p className="mt-2 text-2xl font-bold text-[#e9c47b]">{stats.pending}</p>
          </div>
          <div className="rounded-2xl border border-[#252838] bg-[#13151f] p-4">
            <p className="text-xs text-[#85899b]">Completed</p>
            <p className="mt-2 text-2xl font-bold text-[#4bd5a1]">{stats.completed}</p>
          </div>
          <div className="rounded-2xl border border-[#252838] bg-[#13151f] p-4">
            <p className="text-xs text-[#85899b]">High Priority</p>
            <p className="mt-2 text-2xl font-bold text-[#f4a58b]">{stats.highPriority}</p>
          </div>
        </section>

        {/* Add Form */}
        <section className="mb-6 rounded-2xl border border-[#30294d] bg-[#13151f] p-5">
          <h2 className="mb-4 text-base font-semibold">Add New Assignment</h2>
          <form onSubmit={addAssignment} className="grid gap-3 md:grid-cols-4">
            <input
              type="text"
              placeholder="Assignment title..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="rounded-xl border border-[#303347] bg-[#0e1018] px-3 py-2.5 text-sm outline-none focus:border-[#8b5cf6] md:col-span-2"
            />
            <input
              type="text"
              placeholder="Subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="rounded-xl border border-[#303347] bg-[#0e1018] px-3 py-2.5 text-sm outline-none focus:border-[#8b5cf6]"
            />
            <input
              type="date"
              value={due}
              onChange={(e) => setDue(e.target.value)}
              className="rounded-xl border border-[#303347] bg-[#0e1018] px-3 py-2.5 text-sm outline-none focus:border-[#8b5cf6]"
            />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="rounded-xl border border-[#303347] bg-[#0e1018] px-3 py-2.5 text-sm outline-none focus:border-[#8b5cf6]"
            >
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-[#8b5cf6] to-[#6d4bd4] px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 md:col-span-3"
            >
              + Add Assignment
            </button>
          </form>
        </section>

        {/* Filter & Search */}
        <section className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {(["all", "pending", "done"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium capitalize transition ${
                  filter === tab
                    ? "bg-[#6d4bd4]/30 text-[#d8caff] border border-[#8b5cf6]"
                    : "bg-[#151722] text-[#9da1b4] border border-[#252838] hover:text-white"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <input
            type="text"
            placeholder="Search by title or subject..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-[#292c3c] bg-[#151722] px-3 py-2 text-xs outline-none focus:border-[#8b5cf6] sm:w-64"
          />
        </section>

        {/* List */}
        <section className="space-y-3">
          {visibleAssignments.length === 0 ? (
            <div className="rounded-2xl border border-[#252838] bg-[#13151f] p-8 text-center text-sm text-[#85899b]">
              No assignments found.
            </div>
          ) : (
            visibleAssignments.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#252838] bg-[#13151f] p-4"
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={a.done}
                    onChange={() => toggleDone(a.id)}
                    className="mt-1 h-4 w-4 accent-[#8b5cf6]"
                  />
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        a.done ? "line-through opacity-50" : ""
                      }`}
                    >
                      {a.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#85899b]">
                      {a.subject} · Due {a.due}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                      a.priority === "High"
                        ? "bg-[#34221f] text-[#f4a58b]"
                        : a.priority === "Medium"
                        ? "bg-[#342c1e] text-[#e9c47b]"
                        : "bg-[#1d302a] text-[#77d6ae]"
                    }`}
                  >
                    {a.priority}
                  </span>
                  <button
                    onClick={() => deleteAssignment(a.id)}
                    className="rounded-lg border border-[#34364a] px-2.5 py-1 text-xs text-[#9da1b4] hover:border-red-500/60 hover:text-red-400"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </main>
  );
}