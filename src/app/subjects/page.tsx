"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Subject = {
  id: number;
  name: string;
  code: string;
  credits: number;
  attended: number;
  total: number;
  color: string;
};

const STORAGE_KEY = "campusos_subjects";

const colorOptions = [
  "#8b5cf6",
  "#38bdf8",
  "#34d399",
  "#f59e0b",
  "#f43f5e",
  "#a78bfa",
];

const defaultSubjects: Subject[] = [
  { id: 1, name: "Data Structures", code: "CSE2001", credits: 4, attended: 28, total: 32, color: "#8b5cf6" },
  { id: 2, name: "Database Systems", code: "CSE2002", credits: 4, attended: 25, total: 30, color: "#38bdf8" },
  { id: 3, name: "Web Technology", code: "CSE2003", credits: 3, attended: 22, total: 26, color: "#34d399" },
  { id: 4, name: "Probability & Statistics", code: "MAT2004", credits: 4, attended: 18, total: 24, color: "#f59e0b" },
];

function getPercent(attended: number, total: number) {
  return total === 0 ? 0 : Math.round((attended / total) * 100);
}

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>(defaultSubjects);
  const [loaded, setLoaded] = useState(false);

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [credits, setCredits] = useState(4);
  const [color, setColor] = useState(colorOptions[0]);
  const [editingId, setEditingId] = useState<number | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setSubjects(JSON.parse(saved));
      }
    } catch {
      // keep defaults if localStorage fails
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(subjects));
  }, [subjects, loaded]);

  const stats = useMemo(() => {
    const totalSubjects = subjects.length;
    const totalCredits = subjects.reduce((sum, s) => sum + s.credits, 0);
    const totalAttended = subjects.reduce((sum, s) => sum + s.attended, 0);
    const totalClasses = subjects.reduce((sum, s) => sum + s.total, 0);
    const avgAttendance = getPercent(totalAttended, totalClasses);
    return { totalSubjects, totalCredits, avgAttendance };
  }, [subjects]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;

    if (editingId !== null) {
      setSubjects((prev) =>
        prev.map((s) =>
          s.id === editingId
            ? { ...s, name: name.trim(), code: code.trim().toUpperCase(), credits, color }
            : s
        )
      );
      setEditingId(null);
    } else {
      const newSubject: Subject = {
        id: Date.now(),
        name: name.trim(),
        code: code.trim().toUpperCase(),
        credits,
        attended: 0,
        total: 0,
        color,
      };
      setSubjects((prev) => [newSubject, ...prev]);
    }

    setName("");
    setCode("");
    setCredits(4);
    setColor(colorOptions[0]);
  }

  function startEdit(subject: Subject) {
    setEditingId(subject.id);
    setName(subject.name);
    setCode(subject.code);
    setCredits(subject.credits);
    setColor(subject.color);
  }

  function cancelEdit() {
    setEditingId(null);
    setName("");
    setCode("");
    setCredits(4);
    setColor(colorOptions[0]);
  }

  function deleteSubject(id: number) {
    setSubjects((prev) => prev.filter((s) => s.id !== id));
    if (editingId === id) cancelEdit();
  }

  return (
    <main className="min-h-screen bg-[#0b0d14] px-5 py-8 text-[#f4f5fb] md:px-10">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#9296aa]">CampusOS Module</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">My Subjects</h1>
            <p className="mt-1 text-sm text-[#9da1b4]">
              Manage your semester courses, credits, and subject-wise progress.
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
        <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#252838] bg-[#13151f] p-4">
            <p className="text-xs text-[#85899b]">Total Subjects</p>
            <p className="mt-2 text-2xl font-bold">{stats.totalSubjects}</p>
          </div>
          <div className="rounded-2xl border border-[#252838] bg-[#13151f] p-4">
            <p className="text-xs text-[#85899b]">Total Credits</p>
            <p className="mt-2 text-2xl font-bold text-[#a78bfa]">{stats.totalCredits}</p>
          </div>
          <div className="rounded-2xl border border-[#252838] bg-[#13151f] p-4">
            <p className="text-xs text-[#85899b]">Average Attendance</p>
            <p className="mt-2 text-2xl font-bold text-[#4bd5a1]">{stats.avgAttendance}%</p>
          </div>
        </section>

        {/* Add / Edit Form */}
        <section className="mb-6 rounded-2xl border border-[#30294d] bg-[#13151f] p-5">
          <h2 className="mb-4 text-base font-semibold">
            {editingId !== null ? "Edit Subject" : "Add New Subject"}
          </h2>
          <form onSubmit={handleSubmit} className="grid gap-3 md:grid-cols-4">
            <input
              type="text"
              placeholder="Subject name (e.g. Operating Systems)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="rounded-xl border border-[#303347] bg-[#0e1018] px-3 py-2.5 text-sm outline-none focus:border-[#8b5cf6] md:col-span-2"
            />
            <input
              type="text"
              placeholder="Code (e.g. CSE2005)"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              className="rounded-xl border border-[#303347] bg-[#0e1018] px-3 py-2.5 text-sm uppercase outline-none focus:border-[#8b5cf6]"
            />
            <select
              value={credits}
              onChange={(e) => setCredits(Number(e.target.value))}
              className="rounded-xl border border-[#303347] bg-[#0e1018] px-3 py-2.5 text-sm outline-none focus:border-[#8b5cf6]"
            >
              {[1, 2, 3, 4, 5].map((c) => (
                <option key={c} value={c}>
                  {c} {c === 1 ? "Credit" : "Credits"}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2 md:col-span-2">
              <span className="text-xs text-[#9da1b4]">Color:</span>
              {colorOptions.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`h-6 w-6 rounded-full border-2 transition ${
                    color === c ? "border-white scale-110" : "border-transparent"
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Select color ${c}`}
                />
              ))}
            </div>

            <div className="flex gap-2 md:col-span-2 md:justify-end">
              {editingId !== null && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="rounded-xl border border-[#34364a] px-4 py-2.5 text-sm text-[#c8cadd] hover:bg-[#1c1f2e]"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-[#8b5cf6] to-[#6d4bd4] px-5 py-2.5 text-sm font-semibold text-white hover:brightness-110"
              >
                {editingId !== null ? "Save Changes" : "+ Add Subject"}
              </button>
            </div>
          </form>
        </section>

        {/* Subject Grid */}
        <section className="grid gap-4 md:grid-cols-2">
          {subjects.length === 0 ? (
            <div className="rounded-2xl border border-[#252838] bg-[#13151f] p-8 text-center text-sm text-[#85899b] md:col-span-2">
              No subjects yet. Add your first subject above.
            </div>
          ) : (
            subjects.map((s) => {
              const pct = getPercent(s.attended, s.total);
              return (
                <div
                  key={s.id}
                  className="rounded-2xl border border-[#252838] bg-[#13151f] p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span
                        className="inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold"
                        style={{ backgroundColor: `${s.color}22`, color: s.color }}
                      >
                        {s.code}
                      </span>
                      <h3 className="mt-2 text-lg font-semibold">{s.name}</h3>
                      <p className="text-xs text-[#85899b]">
                        {s.credits} {s.credits === 1 ? "Credit" : "Credits"} · {s.attended}/{s.total} classes
                      </p>
                    </div>
                    <span className="text-xl font-bold">{pct}%</span>
                  </div>

                  <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#252838]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: s.color }}
                    />
                  </div>

                  <div className="mt-4 flex justify-end gap-2">
                    <button
                      onClick={() => startEdit(s)}
                      className="rounded-lg border border-[#34364a] px-3 py-1.5 text-xs text-[#d8caff] hover:bg-[#1f2233]"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteSubject(s.id)}
                      className="rounded-lg border border-[#34364a] px-3 py-1.5 text-xs text-[#9da1b4] hover:border-red-500/60 hover:text-red-400"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </section>
      </div>
    </main>
  );
}