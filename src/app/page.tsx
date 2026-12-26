"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { AuthOnboarding } from "@/components/AuthOnboarding";

type Profile = {
  id: string;
  full_name: string;
  branch: string;
  semester: string;
  college: string;
};

type Subject = {
  id: string;
  code: string;
  name: string;
  credits: number;
  attendance_pct: number;
};

type Assignment = {
  id: string;
  title: string;
  subject: string;
  due_date: string;
  completed: boolean;
};

export default function CampusOSPage() {
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("DBMS");
  const [dueDate, setDueDate] = useState("Next week");

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    const {
      data: { user: currentUser },
    } = await supabase.auth.getUser();

    setUser(currentUser);
    if (!currentUser) {
      setProfile(null);
      setSubjects([]);
      setAssignments([]);
      setLoading(false);
      return;
    }

    const [{ data: profileData }, { data: subjectsData }, { data: assignmentsData }] =
      await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name, branch, semester, college")
          .eq("id", currentUser.id)
          .maybeSingle(),
        supabase
          .from("subjects")
          .select("id, code, name, credits, attendance_pct")
          .eq("user_id", currentUser.id)
          .order("created_at", { ascending: true }),
        supabase
          .from("assignments")
          .select("id, title, subject, due_date, completed")
          .eq("user_id", currentUser.id)
          .order("created_at", { ascending: false }),
      ]);

    setProfile(profileData ?? null);
    setSubjects(subjectsData ?? []);
    setAssignments(assignmentsData ?? []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  async function addAssignment(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !title.trim()) return;

    const { data, error } = await supabase
      .from("assignments")
      .insert({
        user_id: user.id,
        title: title.trim(),
        subject: subject.trim() || "CSE",
        due_date: dueDate.trim() || "Soon",
        completed: false,
      })
      .select("id, title, subject, due_date, completed")
      .single();

    if (!error && data) {
      setAssignments((prev) => [data, ...prev]);
      setTitle("");
    }
  }

  async function toggleAssignment(item: Assignment) {
    const nextCompleted = !item.completed;
    const { error } = await supabase
      .from("assignments")
      .update({ completed: nextCompleted })
      .eq("id", item.id);

    if (!error) {
      setAssignments((prev) =>
        prev.map((a) => (a.id === item.id ? { ...a, completed: nextCompleted } : a))
      );
    }
  }

  async function deleteAssignment(id: string) {
    const { error } = await supabase.from("assignments").delete().eq("id", id);
    if (!error) {
      setAssignments((prev) => prev.filter((a) => a.id !== id));
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    await loadWorkspace();
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 p-8 text-slate-300">
        Loading CampusOS...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-slate-950 px-4 py-12">
        <AuthOnboarding mode="login" onComplete={loadWorkspace} />
      </main>
    );
  }

  if (!profile?.full_name || !profile?.semester) {
    return (
      <main className="min-h-screen bg-slate-950 px-4 py-12">
        <AuthOnboarding mode="onboarding" userId={user.id} onComplete={loadWorkspace} />
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-4xl space-y-6 bg-slate-950 p-6 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white">CampusOS</h1>
          <p className="text-sm text-slate-400">
            {profile.full_name} · {profile.branch} · Sem {profile.semester} · {profile.college}
          </p>
        </div>
        <button
          onClick={signOut}
          className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800"
        >
          Sign out
        </button>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        {subjects.map((sub) => (
          <div key={sub.id} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-xs text-slate-400">{sub.code}</p>
            <p className="font-semibold text-white">{sub.name}</p>
            <p className="mt-1 text-sm text-emerald-400">{sub.attendance_pct}% attendance</p>
          </div>
        ))}
      </section>

      <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-5">
        <h2 className="text-lg font-semibold text-white">Assignments</h2>
        <form onSubmit={addAssignment} className="flex flex-wrap gap-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Assignment title"
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            className="w-32 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <input
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            placeholder="Due date"
            className="w-36 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Add
          </button>
        </form>

        <ul className="space-y-2">
          {assignments.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm"
            >
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={item.completed}
                  onChange={() => toggleAssignment(item)}
                />
                <span className={item.completed ? "line-through text-slate-500" : "text-white"}>
                  {item.title}
                </span>
                <span className="text-xs text-slate-400">
                  ({item.subject} · {item.due_date})
                </span>
              </label>
              <button
                onClick={() => deleteAssignment(item.id)}
                className="text-xs text-rose-400 hover:underline"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}