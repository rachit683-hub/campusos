"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { AuthOnboarding } from "@/components/AuthOnboarding";

interface Profile {
  id: string;
  full_name: string;
  branch: string;
  semester: string | number;
  college: string;
}

interface Subject {
  id: string;
  user_id: string;
  code: string;
  name: string;
  credits: number;
  attendance_pct: number;
}

interface Assignment {
  id: string;
  user_id: string;
  subject_id: string | null;
  title: string;
  due_date: string;
  completed: boolean;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export default function HomePage() {
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);

  // New Subject form
  const [subCode, setSubCode] = useState("");
  const [subName, setSubName] = useState("");
  const [subCredits, setSubCredits] = useState("3");
  const [subAttendance, setSubAttendance] = useState("100");

  // New Assignment form
  const [assTitle, setAssTitle] = useState("");
  const [assSubjectId, setAssSubjectId] = useState("");
  const [assDue, setAssDue] = useState("Next week");

  // AI Chat
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);

  const loadData = useCallback(
    async (uid: string) => {
      const [profRes, subRes, assRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
        supabase.from("subjects").select("*").eq("user_id", uid).order("code"),
        supabase
          .from("assignments")
          .select("*")
          .eq("user_id", uid)
          .order("created_at", { ascending: false }),
      ]);

      setProfile((profRes.data as Profile | null) ?? null);
      const subData = (subRes.data ?? []) as Subject[];
      setSubjects(subData);
      setAssSubjectId((prev) => prev || (subData.length > 0 ? subData[0].id : ""));
      setAssignments((assRes.data ?? []) as Assignment[]);
    },
    [supabase]
  );

  useEffect(() => {
    let mounted = true;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!mounted) return;
      if (data.user) {
        setUserId(data.user.id);
        await loadData(data.user.id);
      }
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (session?.user) {
          setUserId(session.user.id);
          await loadData(session.user.id);
        } else {
          setUserId(null);
          setProfile(null);
          setSubjects([]);
          setAssignments([]);
        }
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [supabase, loadData]);

  async function handleAddSubject(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !subCode.trim() || !subName.trim()) return;

    const credits = Math.max(1, Number(subCredits) || 3);
    const attendance_pct = Math.min(100, Math.max(0, Number(subAttendance) || 0));

    const { error } = await supabase.from("subjects").insert({
      user_id: userId,
      code: subCode.trim().toUpperCase(),
      name: subName.trim(),
      credits,
      attendance_pct,
    });

    if (!error) {
      setSubCode("");
      setSubName("");
      setSubCredits("3");
      setSubAttendance("100");
      await loadData(userId);
    }
  }

  async function handleUpdateAttendance(sub: Subject, newPct: number) {
    if (!userId) return;
    const clamped = Math.min(100, Math.max(0, Math.round(newPct)));
    await supabase
      .from("subjects")
      .update({ attendance_pct: clamped })
      .eq("id", sub.id);
    await loadData(userId);
  }

  async function handleDeleteSubject(id: string) {
    if (!userId) return;
    await supabase.from("subjects").delete().eq("id", id);
    await loadData(userId);
  }

  async function handleAddAssignment(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !assTitle.trim()) return;

    await supabase.from("assignments").insert({
      user_id: userId,
      subject_id: assSubjectId || null,
      title: assTitle.trim(),
      due_date: assDue.trim() || "TBD",
      completed: false,
    });
    setAssTitle("");
    await loadData(userId);
  }

  async function handleToggleAssignment(ass: Assignment) {
    if (!userId) return;
    await supabase
      .from("assignments")
      .update({ completed: !ass.completed })
      .eq("id", ass.id);
    await loadData(userId);
  }

  async function handleDeleteAssignment(id: string) {
    if (!userId) return;
    await supabase.from("assignments").delete().eq("id", id);
    await loadData(userId);
  }

  async function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;

    const message = chatInput.trim();
    setChatInput("");
    setChatMessages((prev) => [...prev, { role: "user", content: message }]);
    setChatLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          context: { profile, subjects, assignments },
        }),
      });
      const data = await res.json();
      setChatMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply || data.error || "No response received.",
        },
      ]);
    } catch {
      setChatMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Could not reach AI assistant right now." },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#070a14] text-white flex items-center justify-center">
        Loading CampusOS...
      </main>
    );
  }

  if (!userId) {
    return (
      <AuthOnboarding
        mode="login"
        onComplete={() => {
          supabase.auth.getUser().then(({ data }) => {
            if (data.user) {
              setUserId(data.user.id);
              loadData(data.user.id);
            }
          });
        }}
      />
    );
  }

  if (!profile) {
    return (
      <AuthOnboarding
        mode="onboarding"
        userId={userId}
        onComplete={() => loadData(userId)}
      />
    );
  }

  const avgAttendance =
    subjects.length === 0
      ? 100
      : Math.round(
          subjects.reduce((sum, s) => sum + (Number(s.attendance_pct) || 0), 0) /
            subjects.length
        );

  return (
    <main className="min-h-screen bg-[#070a14] text-slate-100 p-6 md:p-10">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">CampusOS</h1>
            <p className="text-sm text-slate-400">
              {profile.full_name} · {profile.branch} · Sem {profile.semester} ·{" "}
              {profile.college}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`text-xs px-3 py-1 rounded-full font-medium ${
                avgAttendance >= 75
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "bg-rose-500/15 text-rose-400"
              }`}
            >
              Avg Attendance: {avgAttendance}%
            </span>
            <button
              onClick={handleSignOut}
              className="text-sm px-4 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800"
            >
              Sign out
            </button>
          </div>
        </header>

        {/* Subjects & Attendance */}
        <section className="bg-[#0e1424] border border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-lg font-semibold">
            Your Subjects & Attendance Tracker
          </h2>
          <form
            onSubmit={handleAddSubject}
            className="grid grid-cols-1 md:grid-cols-5 gap-3"
          >
            <input
              value={subCode}
              onChange={(e) => setSubCode(e.target.value)}
              placeholder="Code (e.g. CSA2001)"
              className="bg-[#070a14] border border-slate-700 rounded-lg px-3 py-2 text-sm"
              required
            />
            <input
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              placeholder="Subject name"
              className="bg-[#070a14] border border-slate-700 rounded-lg px-3 py-2 text-sm md:col-span-2"
              required
            />
            <div className="flex gap-2">
              <input
                type="number"
                min="1"
                max="10"
                value={subCredits}
                onChange={(e) => setSubCredits(e.target.value)}
                placeholder="Cr."
                title="Credits"
                className="w-1/2 bg-[#070a14] border border-slate-700 rounded-lg px-2 py-2 text-sm"
              />
              <input
                type="number"
                min="0"
                max="100"
                value={subAttendance}
                onChange={(e) => setSubAttendance(e.target.value)}
                placeholder="%"
                title="Attendance %"
                className="w-1/2 bg-[#070a14] border border-slate-700 rounded-lg px-2 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-500 rounded-lg px-4 py-2 text-sm font-medium"
            >
              Add Subject
            </button>
          </form>

          {subjects.length === 0 ? (
            <p className="text-sm text-slate-400 pt-2">
              No subjects yet. Add your own courses above to start tracking
              attendance.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {subjects.map((sub) => {
                const isSafe = sub.attendance_pct >= 75;
                return (
                  <div
                    key={sub.id}
                    className="bg-[#070a14] border border-slate-800 rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-xs text-slate-400">
                          {sub.code} · {sub.credits} credits
                        </p>
                        <h3 className="font-semibold">{sub.name}</h3>
                      </div>
                      <button
                        onClick={() => handleDeleteSubject(sub.id)}
                        className="text-xs text-slate-500 hover:text-rose-400"
                      >
                        Delete
                      </button>
                    </div>
                    <div>
                      <p
                        className={`text-sm font-medium ${
                          isSafe ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {sub.attendance_pct}% attendance
                      </p>
                      <p className="text-xs text-slate-400">
                        {isSafe ? "Above 75% target" : "Below 75% target"}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() =>
                          handleUpdateAttendance(sub, sub.attendance_pct - 1)
                        }
                        className="flex-1 text-xs bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-700/40 rounded-lg py-1.5"
                      >
                        -1%
                      </button>
                      <button
                        onClick={() =>
                          handleUpdateAttendance(sub, sub.attendance_pct + 1)
                        }
                        className="flex-1 text-xs bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-700/40 rounded-lg py-1.5"
                      >
                        +1%
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Assignments */}
        <section className="bg-[#0e1424] border border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-lg font-semibold">Assignments</h2>
          <form
            onSubmit={handleAddAssignment}
            className="grid grid-cols-1 md:grid-cols-4 gap-3"
          >
            <input
              value={assTitle}
              onChange={(e) => setAssTitle(e.target.value)}
              placeholder="Assignment title"
              className="bg-[#070a14] border border-slate-700 rounded-lg px-3 py-2 text-sm md:col-span-2"
              required
            />
            <select
              value={assSubjectId}
              onChange={(e) => setAssSubjectId(e.target.value)}
              className="bg-[#070a14] border border-slate-700 rounded-lg px-3 py-2 text-sm"
            >
              <option value="">General</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                value={assDue}
                onChange={(e) => setAssDue(e.target.value)}
                placeholder="Due date"
                className="w-full bg-[#070a14] border border-slate-700 rounded-lg px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-500 rounded-lg px-4 py-2 text-sm font-medium shrink-0"
              >
                Add
              </button>
            </div>
          </form>

          {assignments.length === 0 ? (
            <p className="text-sm text-slate-400">No assignments yet.</p>
          ) : (
            <ul className="space-y-2">
              {assignments.map((ass) => (
                <li
                  key={ass.id}
                  className="flex items-center justify-between bg-[#070a14] border border-slate-800 rounded-lg px-4 py-2.5 text-sm"
                >
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ass.completed}
                      onChange={() => handleToggleAssignment(ass)}
                    />
                    <span
                      className={
                        ass.completed ? "line-through text-slate-500" : ""
                      }
                    >
                      {ass.title}
                    </span>
                    <span className="text-xs text-slate-500">
                      · {ass.due_date}
                    </span>
                  </label>
                  <button
                    onClick={() => handleDeleteAssignment(ass.id)}
                    className="text-xs text-slate-500 hover:text-rose-400"
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Gemini AI Study Assistant */}
        <section className="bg-[#0e1424] border border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-lg font-semibold">AI Study Assistant (Gemini)</h2>
          <div className="bg-[#070a14] border border-slate-800 rounded-lg p-3 h-48 overflow-y-auto space-y-2 text-sm">
            {chatMessages.length === 0 ? (
              <p className="text-slate-500">
                Ask about your attendance, upcoming assignments, or a study
                plan...
              </p>
            ) : (
              chatMessages.map((msg, i) => (
                <div
                  key={i}
                  className={
                    msg.role === "user" ? "text-indigo-300" : "text-slate-200"
                  }
                >
                  <strong>{msg.role === "user" ? "You: " : "AI: "}</strong>
                  {msg.content}
                </div>
              ))
            )}
          </div>
          <form onSubmit={handleSendChat} className="flex gap-2">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask Gemini..."
              className="flex-1 bg-[#070a14] border border-slate-700 rounded-lg px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={chatLoading}
              className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-lg px-4 py-2 text-sm font-medium"
            >
              {chatLoading ? "Thinking..." : "Send"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}