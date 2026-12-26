"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type StudySession = {
  id: number;
  title: string;
  subject: string;
  day: "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
  timeSlot: string;
  hours: number;
  done: boolean;
};

const STORAGE_KEY = "campusos_study_planner";

const DAYS: StudySession["day"][] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const defaultSessions: StudySession[] = [
  { id: 1, title: "Binary Trees & Traversals revision", subject: "Data Structures", day: "Sat", timeSlot: "09:00 – 10:30", hours: 1.5, done: true },
  { id: 2, title: "Joins & Indexing SQL drills", subject: "Database Systems", day: "Sat", timeSlot: "11:00 – 12:00", hours: 1.0, done: false },
  { id: 3, title: "Flexbox & Next.js App Router practice", subject: "Web Technology", day: "Sun", timeSlot: "15:00 – 16:30", hours: 1.5, done: false },
  { id: 4, title: "Probability distributions worksheet", subject: "Probability & Statistics", day: "Mon", timeSlot: "18:00 – 19:00", hours: 1.0, done: false },
];

export default function PlannerPage() {
  const [sessions, setSessions] = useState<StudySession[]>(defaultSessions);
  const [loaded, setLoaded] = useState(false);

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("Data Structures");
  const [day, setDay] = useState<StudySession["day"]>("Sat");
  const [timeSlot, setTimeSlot] = useState("16:00 – 17:00");
  const [hours, setHours] = useState(1);
  const [selectedDay, setSelectedDay] = useState<"All" | StudySession["day"]>("All");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setSessions(JSON.parse(saved));
      }
    } catch {
      // keep defaults if localStorage is unavailable
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  }, [sessions, loaded]);

  const stats = useMemo(() => {
    const totalHours = sessions.reduce((sum, s) => sum + s.hours, 0);
    const completedHours = sessions.filter((s) => s.done).reduce((sum, s) => sum + s.hours, 0);
    const completedCount = sessions.filter((s) => s.done).length;
    return {
      totalHours: Number(totalHours.toFixed(1)),
      completedHours: Number(completedHours.toFixed(1)),
      completedCount,
      totalCount: sessions.length,
    };
  }, [sessions]);

  const visibleSessions = useMemo(() => {
    if (selectedDay === "All") return sessions;
    return sessions.filter((s) => s.day === selectedDay);
  }, [sessions, selectedDay]);

  function addSession(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    const nextSession: StudySession = {
      id: Date.now(),
      title: title.trim(),
      subject: subject.trim() || "General",
      day,
      timeSlot: timeSlot.trim() || "Flexible",
      hours: Math.max(0.5, Number(hours) || 1),
      done: false,
    };

    setSessions((prev) => [nextSession, ...prev]);
    setTitle("");
  }

  function toggleDone(id: number) {
    setSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, done: !s.done } : s))
    );
  }

  function deleteSession(id: number) {
    setSessions((prev) => prev.filter((s) => s.id !== id));
  }

  return (
    <main className="min-h-screen bg-[#0b0d14] px-5 py-8 text-[#f4f5fb] md:px-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#9296aa]">CampusOS Module</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">Study Planner</h1>
            <p className="mt-1 text-sm text-[#9da1b4]">
              Schedule focused blocks, log study hours, and track weekly completion.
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
            <p className="text-xs text-[#85899b]">Planned Hours</p>
            <p className="mt-2 text-2xl font-bold">{stats.totalHours}h</p>
          </div>
          <div className="rounded-2xl border border-[#252838] bg-[#13151f] p-4">
            <p className="text-xs text-[#85899b]">Completed Hours</p>
            <p className="mt-2 text-2xl font-bold text-[#4bd5a1]">{stats.completedHours}h</p>
          </div>
          <div className="rounded-2xl border border-[#252838] bg-[#13151f] p-4">
            <p className="text-xs text-[#85899b]">Sessions Done</p>
            <p className="mt-2 text-2xl font-bold text-[#a78bfa]">
              {stats.completedCount}/{stats.totalCount}
            </p>
          </div>
          <div className="rounded-2xl border border-[#252838] bg-[#13151f] p-4">
            <p className="text-xs text-[#85899b]">Completion Rate</p>
            <p className="mt-2 text-2xl font-bold text-[#38bdf8]">
              {stats.totalCount === 0
                ? 0
                : Math.round((stats.completedCount / stats.totalCount) * 100)}
              %
            </p>
          </div>
        </section>

        {/* Add Session Form */}
        <section className="mb-6 rounded-2xl border border-[#30294d] bg-[#13151f] p-5">
          <h2 className="mb-4 text-base font-semibold">Add Study Session</h2>
          <form onSubmit={addSession} className="grid gap-3 md:grid-cols-5">
            <input
              type="text"
              placeholder="What are you studying?"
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
            <select
              value={day}
              onChange={(e) => setDay(e.target.value as StudySession["day"])}
              className="rounded-xl border border-[#303347] bg-[#0e1018] px-3 py-2.5 text-sm outline-none focus:border-[#8b5cf6]"
            >
              {DAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="12"
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
              className="rounded-xl border border-[#303347] bg-[#0e1018] px-3 py-2.5 text-sm outline-none focus:border-[#8b5cf6]"
            />
            <input
              type="text"
              placeholder="Time slot (e.g. 19:00 – 20:30)"
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              className="rounded-xl border border-[#303347] bg-[#0e1018] px-3 py-2.5 text-sm outline-none focus:border-[#8b5cf6] md:col-span-2"
            />
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-[#8b5cf6] to-[#6d4bd4] px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 md:col-span-3"
            >
              + Add Session
            </button>
          </form>
        </section>

        {/* Day Filter */}
        <section className="mb-4 flex flex-wrap gap-2">
          {(["All", ...DAYS] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setSelectedDay(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                selectedDay === tab
                  ? "border border-[#8b5cf6] bg-[#6d4bd4]/30 text-[#d8caff]"
                  : "border border-[#252838] bg-[#151722] text-[#9da1b4] hover:text-white"
              }`}
            >
              {tab}
            </button>
          ))}
        </section>

        {/* Sessions List */}
        <section className="space-y-3">
          {visibleSessions.length === 0 ? (
            <div className="rounded-2xl border border-[#252838] bg-[#13151f] p-8 text-center text-sm text-[#85899b]">
              No study sessions for this filter.
            </div>
          ) : (
            visibleSessions.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#252838] bg-[#13151f] p-4"
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={s.done}
                    onChange={() => toggleDone(s.id)}
                    className="mt-1 h-4 w-4 accent-[#8b5cf6]"
                  />
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        s.done ? "line-through opacity-50" : ""
                      }`}
                    >
                      {s.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#85899b]">
                      {s.subject} · {s.day} · {s.timeSlot}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-[#29213f] px-2.5 py-1 text-xs font-medium text-[#c6b3ff]">
                    {s.hours}h
                  </span>
                  <button
                    onClick={() => deleteSession(s.id)}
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