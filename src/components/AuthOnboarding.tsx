"use client";

import React, { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Props = {
  mode: "login" | "onboarding";
  userId?: string;
  onComplete: () => void;
};

export function AuthOnboarding({ mode, userId, onComplete }: Props) {
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);

  const [fullName, setFullName] = useState("");
  const [branch, setBranch] = useState("CSE");
  const [semester, setSemester] = useState("");
  const [college, setCollege] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const action = isSignUp
      ? supabase.auth.signUp({ email, password })
      : supabase.auth.signInWithPassword({ email, password });

    const { error: authError } = await action;
    setLoading(false);

    if (authError) {
      setError(authError.message);
      return;
    }
    onComplete();
  }

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setLoading(true);
    setError(null);

    const { error: profileError } = await supabase.from("profiles").upsert({
      id: userId,
      full_name: fullName.trim(),
      branch: branch.trim() || "CSE",
      semester: semester.trim(),
      college: college.trim(),
      updated_at: new Date().toISOString(),
    });

    if (profileError) {
      setLoading(false);
      setError(profileError.message);
      return;
    }

    // Seed starter subjects once for a brand-new student
    const { count } = await supabase
      .from("subjects")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId);

    if (!count || count === 0) {
      await supabase.from("subjects").insert([
        { user_id: userId, code: "CS301", name: "DBMS", credits: 4, attendance_pct: 82 },
        { user_id: userId, code: "CS302", name: "Operating Systems", credits: 4, attendance_pct: 78 },
        { user_id: userId, code: "CS303", name: "Computer Networks", credits: 3, attendance_pct: 88 },
      ]);
    }

    setLoading(false);
    onComplete();
  }

  if (mode === "onboarding") {
    return (
      <form
        onSubmit={handleProfileSave}
        className="mx-auto max-w-md space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-6"
      >
        <h2 className="text-lg font-semibold text-white">Complete Your Student Profile</h2>
        <input
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Full name"
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
        />
        <input
          required
          value={branch}
          onChange={(e) => setBranch(e.target.value)}
          placeholder="Branch (e.g., CSE)"
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
        />
        <input
          required
          value={semester}
          onChange={(e) => setSemester(e.target.value)}
          placeholder="Semester (e.g., 5th)"
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
        />
        <input
          required
          value={college}
          onChange={(e) => setCollege(e.target.value)}
          placeholder="College / University"
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
        />
        {error && <p className="text-xs text-rose-400">{error}</p>}
        <button
          disabled={loading}
          type="submit"
          className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-500"
        >
          {loading ? "Saving..." : "Save & Enter CampusOS"}
        </button>
      </form>
    );
  }

  return (
    <form
      onSubmit={handleAuth}
      className="mx-auto max-w-md space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-6"
    >
      <h2 className="text-lg font-semibold text-white">
        {isSignUp ? "Create Account" : "Sign In"}
      </h2>
      <input
        required
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Student email"
        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
      />
      <input
        required
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password (6+ chars)"
        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
      />
      {error && <p className="text-xs text-rose-400">{error}</p>}
      <button
        disabled={loading}
        type="submit"
        className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-500"
      >
        {loading ? "Please wait..." : isSignUp ? "Sign Up" : "Log In"}
      </button>
      <button
        type="button"
        onClick={() => setIsSignUp((v) => !v)}
        className="w-full text-xs text-slate-400 hover:text-white"
      >
        {isSignUp ? "Already have an account? Log in" : "New student? Create an account"}
      </button>
    </form>
  );
}