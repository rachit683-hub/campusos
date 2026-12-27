"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { AuthOnboarding } from "@/components/AuthOnboarding";

interface Profile {
  id: string;
  full_name: string;
  branch: string;
  semester: string | number;
  college: string;
}

interface DirectoryUser {
  id: string;
  full_name: string;
  branch: string;
  semester: string | number;
  college: string;
}

interface DirectMessage {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  created_at: string;
  read_at: string | null;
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

interface AttendanceRecord {
  id: string;
  user_id: string;
  subject_id: string;
  class_date: string;
  lecture_number: number;
  status: "present" | "absent";
}

interface TimetableEntry {
  id: string;
  user_id: string;
  subject_id: string | null;
  day_of_week: string;
  start_time: string;
  end_time: string;
  room: string | null;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const inputStyle =
  "w-full rounded-xl border border-white/10 bg-[#17132b] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500 placeholder:text-slate-500";

const cardStyle =
  "rounded-2xl border border-white/[0.07] bg-[#17132b] p-5 shadow-lg shadow-black/10";

const weekdays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function localDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatMessageTime(value: string) {
  return new Date(value).toLocaleString([], {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export default function HomePage() {
  const supabase = useMemo(() => createClient(), []);

  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);

  const [errorMessage, setErrorMessage] = useState("");
  const [activePage, setActivePage] = useState("Overview");

  // Subject form
  const [subCode, setSubCode] = useState("");
  const [subName, setSubName] = useState("");
  const [subCredits, setSubCredits] = useState("3");

  // Assignment form
  const [assTitle, setAssTitle] = useState("");
  const [assSubjectId, setAssSubjectId] = useState("");
  const [assDue, setAssDue] = useState("");

  // Attendance
  const [attendanceDate, setAttendanceDate] = useState("");
  const [lectureNumber, setLectureNumber] = useState("1");
  const [attendanceSaving, setAttendanceSaving] = useState<string | null>(null);

  // Timetable
  const [ttSubjectId, setTtSubjectId] = useState("");
  const [ttDay, setTtDay] = useState("Monday");
  const [ttStart, setTtStart] = useState("09:00");
  const [ttEnd, setTtEnd] = useState("10:00");
  const [ttRoom, setTtRoom] = useState("");
  const [editingTimetableId, setEditingTimetableId] = useState<string | null>(null);
  const [timetableSaving, setTimetableSaving] = useState(false);

  // AI Assistant
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);

  // Messages
  const [directoryUsers, setDirectoryUsers] = useState<DirectoryUser[]>([]);
  const [directoryLoading, setDirectoryLoading] = useState(false);
  const [directorySearch, setDirectorySearch] = useState("");
  const [selectedUser, setSelectedUser] = useState<DirectoryUser | null>(null);
  const [directMessages, setDirectMessages] = useState<DirectMessage[]>([]);
  const [messageInput, setMessageInput] = useState("");
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messageSending, setMessageSending] = useState(false);

  // Initialize attendance date after mounting.
  useEffect(() => {
    setAttendanceDate(localDate());
  }, []);

  // Load all user data from Supabase.
  const loadData = useCallback(async (uid: string) => {
    const [p, s, a, r, t] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
      supabase.from("subjects").select("*").eq("user_id", uid).order("code"),
      supabase
        .from("assignments")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: false }),
      supabase
        .from("attendance_records")
        .select("*")
        .eq("user_id", uid)
        .order("class_date", { ascending: false }),
      supabase.from("timetable").select("*").eq("user_id", uid),
    ]);

    if (p.error) setErrorMessage(p.error.message);
    else setProfile((p.data as Profile | null) ?? null);

    if (s.error) {
      setErrorMessage(s.error.message);
    } else {
      const data = (s.data ?? []) as Subject[];
      setSubjects(data);
      setAssSubjectId(old =>
        data.some(x => x.id === old) ? old : data[0]?.id ?? ""
      );
    }

    if (a.error) setErrorMessage(a.error.message);
    else setAssignments((a.data ?? []) as Assignment[]);

    if (r.error) setErrorMessage(r.error.message);
    else setAttendanceRecords((r.data ?? []) as AttendanceRecord[]);

    if (t.error) setErrorMessage(t.error.message);
    else setTimetable((t.data ?? []) as TimetableEntry[]);
  }, [supabase]);

  // Authentication and initial loading.
  useEffect(() => {
    let mounted = true;

    async function init() {
      const { data } = await supabase.auth.getUser();

      if (!mounted) return;

      if (data.user) {
        setUserId(data.user.id);
        await loadData(data.user.id);
      }

      if (mounted) setLoading(false);
    }

    init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUserId(session.user.id);
        loadData(session.user.id);
      } else {
        setUserId(null);
        setProfile(null);
        setSubjects([]);
        setAssignments([]);
        setAttendanceRecords([]);
        setTimetable([]);

        setDirectoryUsers([]);
        setSelectedUser(null);
        setDirectMessages([]);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, loadData]);

  // Load the CampusOS user directory.
  const loadDirectory = useCallback(async () => {
    if (!userId) return;

    setDirectoryLoading(true);
    setErrorMessage("");

    const { data, error } = await supabase
      .from("user_directory")
      .select("id, full_name, branch, semester, college")
      .neq("id", userId)
      .order("full_name");

    setDirectoryLoading(false);

    if (error) {
      setErrorMessage(
        `Could not load users: ${error.message}`
      );
      return;
    }

    const users = (data ?? []) as DirectoryUser[];
    setDirectoryUsers(users);

    setSelectedUser(current => {
      if (current && users.some(user => user.id === current.id)) {
        return users.find(user => user.id === current.id) ?? null;
      }

      return users[0] ?? null;
    });
  }, [supabase, userId]);

  // Load messages for the selected conversation.
  const loadConversation = useCallback(async () => {
    if (!userId || !selectedUser) {
      setDirectMessages([]);
      return;
    }

    setMessagesLoading(true);

    const conversationFilter =
      `and(sender_id.eq.${userId},recipient_id.eq.${selectedUser.id}),` +
      `and(sender_id.eq.${selectedUser.id},recipient_id.eq.${userId})`;

    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .or(conversationFilter)
      .order("created_at", { ascending: true });

    setMessagesLoading(false);

    if (error) {
      setErrorMessage(`Could not load messages: ${error.message}`);
      return;
    }

    setDirectMessages((data ?? []) as DirectMessage[]);

    // Mark messages received from the selected user as read.
    const { error: readError } = await supabase
      .from("messages")
      .update({ read_at: new Date().toISOString() })
      .eq("sender_id", selectedUser.id)
      .eq("recipient_id", userId)
      .is("read_at", null);

    if (readError) {
      setErrorMessage(`Could not update read status: ${readError.message}`);
    }
  }, [supabase, userId, selectedUser]);

  // Load the directory when the Messages page is opened.
  useEffect(() => {
    if (activePage === "Messages" && userId) {
      loadDirectory();
    }
  }, [activePage, userId, loadDirectory]);

  // Load a conversation when the selected user changes.
  useEffect(() => {
    if (activePage === "Messages" && selectedUser && userId) {
      loadConversation();
    }
  }, [activePage, selectedUser, userId, loadConversation]);

  // Send a direct message.
  async function sendDirectMessage(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const content = messageInput.trim();

    if (!userId || !selectedUser || !content || messageSending) {
      return;
    }

    setMessageSending(true);
    setErrorMessage("");

    const { data, error } = await supabase
      .from("messages")
      .insert({
        sender_id: userId,
        recipient_id: selectedUser.id,
        content,
      })
      .select()
      .single();

    setMessageSending(false);

    if (error) {
      setErrorMessage(`Message could not be sent: ${error.message}`);
      return;
    }

    setMessageInput("");

    if (data) {
      setDirectMessages(old => [...old, data as DirectMessage[] [number]]);
    }
  }

  // Calculate attendance for an individual subject.
  function getAttendance(subjectId: string) {
    const records = attendanceRecords.filter(
      r => r.subject_id === subjectId
    );

    const total = records.length;
    const present = records.filter(
      r => r.status === "present"
    ).length;

    return {
      total,
      present,
      absent: total - present,
      percentage: total
        ? Math.round((present / total) * 100)
        : null,
    };
  }

  // Add subject.
  async function addSubject(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!userId || !subCode.trim() || !subName.trim()) return;

    setErrorMessage("");

    const { error } = await supabase.from("subjects").insert({
      user_id: userId,
      code: subCode.trim().toUpperCase(),
      name: subName.trim(),
      credits: Math.max(1, Number(subCredits) || 3),
      attendance_pct: 0,
    });

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    setSubCode("");
    setSubName("");
    setSubCredits("3");

    await loadData(userId);
  }

  // Delete subject.
  async function deleteSubject(id: string) {
    if (
      !userId ||
      !window.confirm("Delete this subject and its attendance records?")
    ) {
      return;
    }

    const { error } = await supabase
      .from("subjects")
      .delete()
      .eq("id", id);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    await loadData(userId);
  }

  // Mark attendance.
  async function markAttendance(
    subjectId: string,
    status: "present" | "absent"
  ) {
    if (!userId) return;

    const number = Number(lectureNumber);

    if (
      !attendanceDate ||
      !Number.isInteger(number) ||
      number < 1 ||
      number > 20
    ) {
      setErrorMessage(
        "Choose a valid date and lecture number between 1 and 20."
      );
      return;
    }

    const key = `${subjectId}-${attendanceDate}-${number}`;

    setAttendanceSaving(key);
    setErrorMessage("");

    const { error } = await supabase
      .from("attendance_records")
      .upsert(
        {
          user_id: userId,
          subject_id: subjectId,
          class_date: attendanceDate,
          lecture_number: number,
          status,
        },
        {
          onConflict: "subject_id,class_date,lecture_number",
        }
      );

    setAttendanceSaving(null);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    await loadData(userId);
  }

  // Add assignment.
  async function addAssignment(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!userId || !assTitle.trim()) return;

    const { error } = await supabase.from("assignments").insert({
      user_id: userId,
      subject_id: assSubjectId || null,
      title: assTitle.trim(),
      due_date: assDue || "TBD",
      completed: false,
    });

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    setAssTitle("");
    setAssDue("");

    await loadData(userId);
  }

  // Toggle assignment completion.
  async function toggleAssignment(item: Assignment) {
    if (!userId) return;

    const { error } = await supabase
      .from("assignments")
      .update({ completed: !item.completed })
      .eq("id", item.id);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    await loadData(userId);
  }

  // Delete assignment.
  async function deleteAssignment(id: string) {
    if (!userId) return;

    const { error } = await supabase
      .from("assignments")
      .delete()
      .eq("id", id);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    await loadData(userId);
  }

  // Reset timetable form.
  function resetTimetableForm() {
    setTtSubjectId("");
    setTtDay("Monday");
    setTtStart("09:00");
    setTtEnd("10:00");
    setTtRoom("");
    setEditingTimetableId(null);
  }

  // Add or update timetable class.
  async function saveTimetable(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!userId) return;

    if (ttEnd <= ttStart) {
      setErrorMessage("End time must be later than start time.");
      return;
    }

    setTimetableSaving(true);
    setErrorMessage("");

    const timetableData = {
      user_id: userId,
      subject_id: ttSubjectId || null,
      day_of_week: ttDay,
      start_time: ttStart,
      end_time: ttEnd,
      room: ttRoom.trim() || null,
    };

    const result = editingTimetableId
      ? await supabase
          .from("timetable")
          .update(timetableData)
          .eq("id", editingTimetableId)
          .eq("user_id", userId)
      : await supabase
          .from("timetable")
          .insert(timetableData);

    setTimetableSaving(false);

    if (result.error) {
      setErrorMessage(result.error.message);
      return;
    }

    resetTimetableForm();
    await loadData(userId);
  }

  // Load a timetable class into the form for editing.
  function editTimetable(item: TimetableEntry) {
    setEditingTimetableId(item.id);
    setTtSubjectId(item.subject_id || "");
    setTtDay(item.day_of_week);
    setTtStart(item.start_time.slice(0, 5));
    setTtEnd(item.end_time.slice(0, 5));
    setTtRoom(item.room || "");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // Delete timetable class.
  async function deleteTimetable(id: string) {
    if (
      !userId ||
      !window.confirm("Delete this timetable class?")
    ) {
      return;
    }

    const { error } = await supabase
      .from("timetable")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    await loadData(userId);
  }

  // AI Assistant.
  async function sendChat(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!chatInput.trim() || chatLoading) return;

    const message = chatInput.trim();

    setChatInput("");
    setChatMessages(old => [
      ...old,
      { role: "user", content: message },
    ]);

    setChatLoading(true);

    try {
      const attendance = subjects.map(subject => ({
        subject: subject.name,
        ...getAttendance(subject.id),
      }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          context: {
            profile,
            subjects,
            assignments,
            attendance,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "AI request failed.");
      }

      setChatMessages(old => [
        ...old,
        {
          role: "assistant",
          content: data.reply || "No response received.",
        },
      ]);
    } catch (error) {
      setChatMessages(old => [
        ...old,
        {
          role: "assistant",
          content:
            error instanceof Error
              ? error.message
              : "Could not reach AI assistant.",
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  // Dashboard statistics.
  const totalPresent = attendanceRecords.filter(
    r => r.status === "present"
  ).length;

  const totalLectures = attendanceRecords.length;

  const averageAttendance = totalLectures
    ? Math.round((totalPresent / totalLectures) * 100)
    : null;

  const completedAssignments = assignments.filter(
    a => a.completed
  ).length;

  const pendingAssignments = assignments.filter(
    a => !a.completed
  );

  const filteredDirectoryUsers = directoryUsers.filter(user =>
    `${user.full_name} ${user.branch} ${user.college}`
      .toLowerCase()
      .includes(directorySearch.toLowerCase())
  );

  if (loading) {
    return (
      <main className="min-h-screen bg-[#100c20] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-violet-500 border-t-transparent" />
          <p className="text-slate-400">Loading CampusOS...</p>
        </div>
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

  const navigation = [
    { name: "Overview", icon: "⌂" },
    { name: "Subjects", icon: "▤" },
    { name: "Attendance", icon: "◷" },
    { name: "Timetable", icon: "▦" },
    { name: "Assignments", icon: "✓" },
    { name: "Messages", icon: "✉" },
    { name: "AI Assistant", icon: "✧" },
  ];

  return (
    <main className="min-h-screen bg-[#100c20] text-white">
      <div className="flex min-h-screen">

        {/* SIDEBAR */}
        <aside className="hidden w-64 shrink-0 border-r border-white/[0.07] bg-[#151027] p-5 lg:flex lg:flex-col">
          <div className="mb-10 flex items-center gap-3 px-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-xl font-bold shadow-lg shadow-violet-900/40">
              C
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                CampusOS
              </h1>
              <p className="text-xs text-slate-500">
                Your campus workspace
              </p>
            </div>
          </div>

          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
            Workspace
          </p>

          <nav className="space-y-2">
            {navigation.map(item => (
              <button
                key={item.name}
                onClick={() => setActivePage(item.name)}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition ${
                  activePage === item.name
                    ? "bg-violet-600 text-white shadow-lg shadow-violet-950/40"
                    : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                <span className="w-5 text-center text-lg">
                  {item.icon}
                </span>
                {item.name}
              </button>
            ))}
          </nav>

          <div className="mt-auto rounded-2xl border border-violet-400/10 bg-gradient-to-br from-violet-600/20 to-fuchsia-600/10 p-4">
            <div className="mb-2 text-xl">✦</div>
            <p className="text-sm font-semibold">Stay productive</p>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Keep your classes, attendance and assignments organized.
            </p>
          </div>

          <button
            onClick={() => supabase.auth.signOut()}
            className="mt-5 rounded-xl px-4 py-3 text-left text-sm text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300"
          >
            ↪ Sign out
          </button>
        </aside>

        {/* MAIN CONTENT */}
        <div className="min-w-0 flex-1">

          {/* TOP BAR */}
          <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] bg-[#100c20]/90 px-5 py-4 backdrop-blur-xl md:px-8">
            <div>
              <p className="text-xs text-slate-500">
                YOUR PERSONAL WORKSPACE
              </p>
              <h2 className="mt-1 text-xl font-bold">
                {activePage === "Overview" ? "Dashboard" : activePage}
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold">
                  {profile.full_name}
                </p>
                <p className="text-xs text-slate-500">
                  {profile.branch} · Semester {profile.semester}
                </p>
              </div>

              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-600 font-bold">
                {profile.full_name?.charAt(0)?.toUpperCase() || "S"}
              </div>

              <button
                onClick={() => supabase.auth.signOut()}
                className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-400 hover:bg-white/5 lg:hidden"
              >
                Sign out
              </button>
            </div>
          </header>

          {/* MOBILE NAVIGATION */}
          <div className="flex gap-2 overflow-x-auto border-b border-white/[0.07] p-3 lg:hidden">
            {navigation.map(item => (
              <button
                key={item.name}
                onClick={() => setActivePage(item.name)}
                className={`shrink-0 rounded-lg px-3 py-2 text-xs ${
                  activePage === item.name
                    ? "bg-violet-600 text-white"
                    : "bg-white/5 text-slate-400"
                }`}
              >
                {item.name}
              </button>
            ))}
          </div>

          <div className="mx-auto max-w-7xl space-y-7 p-5 md:p-8">

            {/* ERROR MESSAGE */}
            {errorMessage && (
              <div className="flex items-center justify-between rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
                <span>{errorMessage}</span>
                <button onClick={() => setErrorMessage("")}>
                  ✕
                </button>
              </div>
            )}

            {/* OVERVIEW */}
            {activePage === "Overview" && (
              <>
                <section className="relative overflow-hidden rounded-3xl border border-violet-400/10 bg-gradient-to-r from-[#30205b] via-[#241744] to-[#1c1735] p-7 md:p-9">
                  <div className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl" />

                  <div className="relative max-w-2xl">
                    <p className="text-sm font-medium text-violet-200">
                      YOUR ACADEMIC OVERVIEW
                    </p>

                    <h2 className="mt-3 text-3xl font-bold md:text-4xl">
                      Welcome back, {profile.full_name.split(" ")[0]}!
                    </h2>

                    <p className="mt-3 text-sm leading-6 text-slate-300">
                      Manage your academics, track your attendance and stay on top of your assignments.
                    </p>

                    <button
                      onClick={() => setActivePage("Subjects")}
                      className="mt-6 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-violet-950 transition hover:bg-violet-100"
                    >
                      Explore subjects →
                    </button>
                  </div>
                </section>

                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    {
                      label: "Total Subjects",
                      value: subjects.length,
                      icon: "▤",
                      color: "text-violet-300",
                      bg: "bg-violet-500/10",
                    },
                    {
                      label: "Average Attendance",
                      value:
                        averageAttendance === null
                          ? "--"
                          : `${averageAttendance}%`,
                      icon: "◷",
                      color: "text-emerald-300",
                      bg: "bg-emerald-500/10",
                    },
                    {
                      label: "Total Assignments",
                      value: assignments.length,
                      icon: "▣",
                      color: "text-sky-300",
                      bg: "bg-sky-500/10",
                    },
                    {
                      label: "Completed",
                      value: completedAssignments,
                      icon: "✓",
                      color: "text-fuchsia-300",
                      bg: "bg-fuchsia-500/10",
                    },
                  ].map(stat => (
                    <div key={stat.label} className={cardStyle}>
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-400">
                          {stat.label}
                        </p>
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl ${stat.bg} ${stat.color}`}
                        >
                          {stat.icon}
                        </span>
                      </div>
                      <p className="mt-5 text-3xl font-bold">
                        {stat.value}
                      </p>
                    </div>
                  ))}
                </section>

                <section className="grid gap-5 xl:grid-cols-2">
                  <div className={cardStyle}>
                    <div className="mb-5 flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold">My Subjects</h3>
                        <p className="mt-1 text-xs text-slate-500">
                          Attendance overview
                        </p>
                      </div>

                      <button
                        onClick={() => setActivePage("Subjects")}
                        className="text-xs text-violet-300 hover:text-violet-200"
                      >
                        View all →
                      </button>
                    </div>

                    {subjects.length === 0 ? (
                      <p className="text-sm text-slate-500">
                        No subjects added yet.
                      </p>
                    ) : (
                      <div className="space-y-5">
                        {subjects.slice(0, 5).map(subject => {
                          const a = getAttendance(subject.id);

                          return (
                            <div key={subject.id}>
                              <div className="mb-2 flex justify-between gap-3 text-sm">
                                <span className="font-medium">
                                  {subject.name}
                                </span>
                                <span className="text-slate-400">
                                  {a.percentage === null
                                    ? "--"
                                    : `${a.percentage}%`}
                                </span>
                              </div>

                              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500"
                                  style={{
                                    width: `${a.percentage ?? 0}%`,
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className={cardStyle}>
                    <div className="mb-5 flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold">
                          Pending Assignments
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          Work that needs your attention
                        </p>
                      </div>

                      <button
                        onClick={() => setActivePage("Assignments")}
                        className="text-xs text-violet-300 hover:text-violet-200"
                      >
                        View all →
                      </button>
                    </div>

                    {pendingAssignments.length === 0 ? (
                      <p className="text-sm text-slate-500">
                        You're all caught up!
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {pendingAssignments.slice(0, 5).map(item => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] p-3"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">
                                {item.title}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                Due: {item.due_date}
                              </p>
                            </div>

                            <button
                              onClick={() => toggleAssignment(item)}
                              className="shrink-0 rounded-lg bg-violet-500/15 px-3 py-2 text-xs text-violet-300 hover:bg-violet-500/25"
                            >
                              Complete
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>

                {/* TIMETABLE PREVIEW */}
                <section className={cardStyle}>
                  <div className="mb-5 flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold">My Timetable</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Your weekly class schedule
                      </p>
                    </div>

                    <button
                      onClick={() => setActivePage("Timetable")}
                      className="text-xs text-violet-300 hover:text-violet-200"
                    >
                      View timetable →
                    </button>
                  </div>

                  {timetable.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No classes scheduled yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {timetable
                        .slice()
                        .sort((a, b) => {
                          const dayDifference =
                            weekdays.indexOf(a.day_of_week) -
                            weekdays.indexOf(b.day_of_week);

                          return dayDifference ||
                            a.start_time.localeCompare(b.start_time);
                        })
                        .slice(0, 5)
                        .map(item => {
                          const subject = subjects.find(
                            s => s.id === item.subject_id
                          );

                          return (
                            <div
                              key={item.id}
                              className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] p-3"
                            >
                              <div>
                                <p className="text-sm font-medium">
                                  {subject?.name || "General / Other"}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  {item.day_of_week} · {item.room || "Room not set"}
                                </p>
                              </div>

                              <p className="text-xs text-violet-300">
                                {item.start_time.slice(0, 5)} - {item.end_time.slice(0, 5)}
                              </p>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </section>
              </>
            )}

            {/* SUBJECTS */}
            {activePage === "Subjects" && (
              <section className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold">Your Subjects</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Add and manage your semester subjects.
                  </p>
                </div>

                <form
                  onSubmit={addSubject}
                  className={`${cardStyle} grid gap-3 md:grid-cols-4`}
                >
                  <input
                    className={inputStyle}
                    value={subCode}
                    onChange={e => setSubCode(e.target.value)}
                    placeholder="Subject code"
                    required
                  />

                  <input
                    className={inputStyle}
                    value={subName}
                    onChange={e => setSubName(e.target.value)}
                    placeholder="Subject name"
                    required
                  />

                  <input
                    className={inputStyle}
                    type="number"
                    min="1"
                    max="10"
                    value={subCredits}
                    onChange={e => setSubCredits(e.target.value)}
                    placeholder="Credits"
                    required
                  />

                  <button className="rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold hover:bg-violet-500">
                    + Add Subject
                  </button>
                </form>

                {subjects.length === 0 ? (
                  <div className={cardStyle}>
                    <p className="text-sm text-slate-400">
                      You haven't added any subjects yet.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {subjects.map(subject => {
                      const a = getAttendance(subject.id);

                      return (
                        <div key={subject.id} className={cardStyle}>
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="text-xs font-semibold text-violet-300">
                                {subject.code}
                              </p>
                              <h3 className="mt-2 text-lg font-semibold">
                                {subject.name}
                              </h3>
                              <p className="mt-1 text-xs text-slate-500">
                                {subject.credits} credits
                              </p>
                            </div>

                            <button
                              onClick={() => deleteSubject(subject.id)}
                              className="text-xs text-slate-500 hover:text-rose-400"
                            >
                              Delete
                            </button>
                          </div>

                          <div className="mt-6 flex items-end justify-between">
                            <div>
                              <p className="text-xs text-slate-500">
                                Attendance
                              </p>
                              <p
                                className={`mt-1 text-3xl font-bold ${
                                  a.percentage !== null &&
                                  a.percentage >= 75
                                    ? "text-emerald-300"
                                    : "text-violet-300"
                                }`}
                              >
                                {a.percentage === null
                                  ? "--"
                                  : `${a.percentage}%`}
                              </p>
                            </div>

                            <p className="text-xs text-slate-500">
                              {a.present}/{a.total} present
                            </p>
                          </div>

                          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500"
                              style={{
                                width: `${a.percentage ?? 0}%`,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* ATTENDANCE */}
            {activePage === "Attendance" && (
              <section className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold">
                    Attendance Tracker
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Record each lecture as present or absent.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className={cardStyle}>
                    <p className="text-sm text-slate-400">
                      Overall Attendance
                    </p>
                    <p className="mt-3 text-3xl font-bold text-violet-300">
                      {averageAttendance === null
                        ? "--"
                        : `${averageAttendance}%`}
                    </p>
                  </div>

                  <div className={cardStyle}>
                    <p className="text-sm text-slate-400">
                      Present Lectures
                    </p>
                    <p className="mt-3 text-3xl font-bold text-emerald-300">
                      {totalPresent}
                    </p>
                  </div>

                  <div className={cardStyle}>
                    <p className="text-sm text-slate-400">
                      Total Lectures
                    </p>
                    <p className="mt-3 text-3xl font-bold">
                      {totalLectures}
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className={cardStyle}>
                    <label className="mb-2 block text-xs text-slate-400">
                      Class date
                    </label>
                    <input
                      className={inputStyle}
                      type="date"
                      value={attendanceDate}
                      onChange={e => setAttendanceDate(e.target.value)}
                    />
                  </div>

                  <div className={cardStyle}>
                    <label className="mb-2 block text-xs text-slate-400">
                      Lecture number
                    </label>
                    <select
                      className={inputStyle}
                      value={lectureNumber}
                      onChange={e => setLectureNumber(e.target.value)}
                    >
                      {Array.from({ length: 20 }, (_, i) => (
                        <option key={i + 1} value={i + 1}>
                          Lecture {i + 1}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {subjects.length === 0 ? (
                  <div className={cardStyle}>
                    Add subjects first to start tracking attendance.
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {subjects.map(subject => {
                      const a = getAttendance(subject.id);

                      const selected = attendanceRecords.find(
                        r =>
                          r.subject_id === subject.id &&
                          r.class_date === attendanceDate &&
                          r.lecture_number === Number(lectureNumber)
                      )?.status;

                      const key = `${subject.id}-${attendanceDate}-${Number(lectureNumber)}`;

                      return (
                        <div key={subject.id} className={cardStyle}>
                          <div className="flex justify-between gap-3">
                            <div>
                              <p className="text-xs text-violet-300">
                                {subject.code}
                              </p>
                              <h3 className="mt-1 font-semibold">
                                {subject.name}
                              </h3>
                            </div>

                            <p className="text-xl font-bold text-violet-300">
                              {a.percentage === null
                                ? "--"
                                : `${a.percentage}%`}
                            </p>
                          </div>

                          <p className="mt-3 text-xs text-slate-500">
                            {a.present} present · {a.absent} absent · {a.total} total
                          </p>

                          <div className="mt-4 flex gap-2">
                            <button
                              disabled={attendanceSaving === key}
                              onClick={() =>
                                markAttendance(subject.id, "present")
                              }
                              className={`flex-1 rounded-xl border py-3 text-sm font-semibold disabled:opacity-50 ${
                                selected === "present"
                                  ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                                  : "border-emerald-500/20 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                              }`}
                            >
                              {attendanceSaving === key
                                ? "Saving..."
                                : "✓ Present"}
                            </button>

                            <button
                              disabled={attendanceSaving === key}
                              onClick={() =>
                                markAttendance(subject.id, "absent")
                              }
                              className={`flex-1 rounded-xl border py-3 text-sm font-semibold disabled:opacity-50 ${
                                selected === "absent"
                                  ? "border-rose-400 bg-rose-500/20 text-rose-300"
                                  : "border-rose-500/20 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                              }`}
                            >
                              {attendanceSaving === key
                                ? "Saving..."
                                : "✕ Absent"}
                            </button>
                          </div>

                          {selected && (
                            <p className="mt-2 text-center text-xs text-slate-500">
                              Selected lecture is marked {selected}.
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* TIMETABLE */}
            {activePage === "Timetable" && (
              <section className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold">My Timetable</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Organize your weekly classes and lecture timings.
                  </p>
                </div>

                <form
                  onSubmit={saveTimetable}
                  className={`${cardStyle} space-y-4`}
                >
                  <h3 className="font-semibold">
                    {editingTimetableId ? "Edit Class" : "Add New Class"}
                  </h3>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-xs text-slate-400">
                        Subject
                      </label>

                      <select
                        className={inputStyle}
                        value={ttSubjectId}
                        onChange={e => setTtSubjectId(e.target.value)}
                      >
                        <option value="">General / Other</option>
                        {subjects.map(subject => (
                          <option key={subject.id} value={subject.id}>
                            {subject.code} - {subject.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-xs text-slate-400">
                        Day
                      </label>

                      <select
                        className={inputStyle}
                        value={ttDay}
                        onChange={e => setTtDay(e.target.value)}
                      >
                        {weekdays.map(day => (
                          <option key={day} value={day}>
                            {day}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-xs text-slate-400">
                        Start Time
                      </label>

                      <input
                        className={inputStyle}
                        type="time"
                        value={ttStart}
                        onChange={e => setTtStart(e.target.value)}
                        required
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-xs text-slate-400">
                        End Time
                      </label>

                      <input
                        className={inputStyle}
                        type="time"
                        value={ttEnd}
                        onChange={e => setTtEnd(e.target.value)}
                        required
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="mb-2 block text-xs text-slate-400">
                        Room / Classroom
                      </label>

                      <input
                        className={inputStyle}
                        value={ttRoom}
                        onChange={e => setTtRoom(e.target.value)}
                        placeholder="Example: Room 204"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      disabled={timetableSaving}
                      className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold hover:bg-violet-500 disabled:opacity-50"
                    >
                      {timetableSaving
                        ? "Saving..."
                        : editingTimetableId
                          ? "Update Class"
                          : "+ Add Class"}
                    </button>

                    {editingTimetableId && (
                      <button
                        type="button"
                        onClick={resetTimetableForm}
                        className="rounded-xl border border-white/10 px-5 py-3 text-sm text-slate-300 hover:bg-white/5"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                </form>

                <div className={cardStyle}>
                  <div className="mb-5">
                    <h3 className="font-semibold">Weekly Schedule</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Your saved classes, organized by weekday.
                    </p>
                  </div>

                  {timetable.length === 0 ? (
                    <div className="py-10 text-center">
                      <p className="text-3xl">▦</p>
                      <p className="mt-3 font-medium">
                        No classes scheduled yet
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Add your first class using the form above.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {weekdays.map(day => {
                        const dayClasses = timetable
                          .filter(item => item.day_of_week === day)
                          .sort((a, b) =>
                            a.start_time.localeCompare(b.start_time)
                          );

                        if (dayClasses.length === 0) return null;

                        return (
                          <div key={day}>
                            <h4 className="mb-3 text-sm font-semibold text-violet-300">
                              {day}
                            </h4>

                            <div className="space-y-3">
                              {dayClasses.map(item => {
                                const subject = subjects.find(
                                  s => s.id === item.subject_id
                                );

                                return (
                                  <div
                                    key={item.id}
                                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-white/[0.025] p-4"
                                  >
                                    <div className="flex min-w-0 items-center gap-4">
                                      <div className="min-w-[100px] rounded-lg bg-violet-500/10 px-3 py-2 text-center">
                                        <p className="text-sm font-semibold text-violet-300">
                                          {item.start_time.slice(0, 5)}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                          {item.end_time.slice(0, 5)}
                                        </p>
                                      </div>

                                      <div className="min-w-0">
                                        <p className="truncate font-semibold">
                                          {subject?.name || "General / Other"}
                                        </p>

                                        <p className="mt-1 text-xs text-slate-500">
                                          {subject?.code || "No subject selected"}
                                          {item.room ? ` · ${item.room}` : ""}
                                        </p>
                                      </div>
                                    </div>

                                    <div className="flex gap-2">
                                      <button
                                        onClick={() => editTimetable(item)}
                                        className="rounded-lg bg-violet-500/10 px-3 py-2 text-xs text-violet-300 hover:bg-violet-500/20"
                                      >
                                        Edit
                                      </button>

                                      <button
                                        onClick={() => deleteTimetable(item.id)}
                                        className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/20"
                                      >
                                        Delete
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* ASSIGNMENTS */}
            {activePage === "Assignments" && (
              <section className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold">Assignments</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Manage deadlines and track your progress.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className={cardStyle}>
                    <p className="text-sm text-slate-400">Total</p>
                    <p className="mt-2 text-3xl font-bold">
                      {assignments.length}
                    </p>
                  </div>

                  <div className={cardStyle}>
                    <p className="text-sm text-slate-400">Pending</p>
                    <p className="mt-2 text-3xl font-bold text-amber-300">
                      {pendingAssignments.length}
                    </p>
                  </div>

                  <div className={cardStyle}>
                    <p className="text-sm text-slate-400">Completed</p>
                    <p className="mt-2 text-3xl font-bold text-emerald-300">
                      {completedAssignments}
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={addAssignment}
                  className={`${cardStyle} grid gap-3 md:grid-cols-4`}
                >
                  <input
                    className={`${inputStyle} md:col-span-2`}
                    value={assTitle}
                    onChange={e => setAssTitle(e.target.value)}
                    placeholder="Assignment title"
                    required
                  />

                  <select
                    className={inputStyle}
                    value={assSubjectId}
                    onChange={e => setAssSubjectId(e.target.value)}
                  >
                    <option value="">General</option>
                    {subjects.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>

                  <div className="flex gap-2">
                    <input
                      className={`${inputStyle} min-w-0`}
                      type="date"
                      value={assDue}
                      onChange={e => setAssDue(e.target.value)}
                    />

                    <button className="rounded-xl bg-violet-600 px-4 text-sm font-semibold hover:bg-violet-500">
                      Add
                    </button>
                  </div>
                </form>

                <div className={cardStyle}>
                  <h3 className="mb-4 font-semibold">All Assignments</h3>

                  {assignments.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No assignments yet. Add your first assignment above.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {assignments.map(item => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4"
                        >
                          <label className="flex min-w-0 cursor-pointer items-center gap-3">
                            <input
                              type="checkbox"
                              checked={item.completed}
                              onChange={() => toggleAssignment(item)}
                              className="h-4 w-4 accent-violet-500"
                            />

                            <span className="min-w-0">
                              <span
                                className={`block truncate text-sm font-medium ${
                                  item.completed
                                    ? "text-slate-500 line-through"
                                    : ""
                                }`}
                              >
                                {item.title}
                              </span>

                              <span className="mt-1 block text-xs text-slate-500">
                                Due: {item.due_date}
                              </span>
                            </span>
                          </label>

                          <button
                            onClick={() => deleteAssignment(item.id)}
                            className="shrink-0 text-xs text-slate-500 hover:text-rose-300"
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* MESSAGES */}
            {activePage === "Messages" && (
              <section className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-bold">CampusOS Messages</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Chat privately with other CampusOS users.
                    </p>
                  </div>

                  <button
                    onClick={loadDirectory}
                    disabled={directoryLoading}
                    className="rounded-xl border border-white/10 px-4 py-2 text-sm text-violet-300 hover:bg-white/5 disabled:opacity-50"
                  >
                    {directoryLoading ? "Refreshing..." : "↻ Refresh users"}
                  </button>
                </div>

                <div className="grid min-h-[600px] overflow-hidden rounded-2xl border border-white/[0.07] bg-[#17132b] md:grid-cols-[280px_1fr]">

                  {/* USER DIRECTORY */}
                  <div className="border-b border-white/[0.07] md:border-b-0 md:border-r">
                    <div className="border-b border-white/[0.07] p-4">
                      <h3 className="font-semibold">People</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Other CampusOS accounts
                      </p>

                      <input
                        className={`${inputStyle} mt-4`}
                        value={directorySearch}
                        onChange={e => setDirectorySearch(e.target.value)}
                        placeholder="Search people..."
                      />
                    </div>

                    <div className="max-h-[450px] overflow-y-auto md:max-h-[530px]">
                      {directoryLoading && directoryUsers.length === 0 ? (
                        <p className="p-5 text-sm text-slate-500">
                          Loading users...
                        </p>
                      ) : filteredDirectoryUsers.length === 0 ? (
                        <div className="p-5 text-sm text-slate-500">
                          {directoryUsers.length === 0
                            ? "No other CampusOS users found yet."
                            : "No users match your search."}
                        </div>
                      ) : (
                        filteredDirectoryUsers.map(person => (
                          <button
                            key={person.id}
                            onClick={() => setSelectedUser(person)}
                            className={`flex w-full items-center gap-3 border-b border-white/[0.04] p-4 text-left transition ${
                              selectedUser?.id === person.id
                                ? "bg-violet-600/20"
                                : "hover:bg-white/[0.04]"
                            }`}
                          >
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-600 font-bold">
                              {person.full_name?.charAt(0)?.toUpperCase() || "U"}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold">
                                {person.full_name}
                              </p>
                              <p className="mt-1 truncate text-xs text-slate-500">
                                {person.branch || "Student"}
                              </p>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>

                  {/* CONVERSATION */}
                  <div className="flex min-h-[550px] min-w-0 flex-col">
                    {!selectedUser ? (
                      <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                        <div className="text-5xl text-violet-300">✉</div>
                        <h3 className="mt-4 font-semibold">
                          Start a conversation
                        </h3>
                        <p className="mt-2 max-w-sm text-sm text-slate-500">
                          Select someone from the people list to start chatting.
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] p-4">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-600 font-bold">
                              {selectedUser.full_name?.charAt(0)?.toUpperCase() || "U"}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate font-semibold">
                                {selectedUser.full_name}
                              </p>
                              <p className="truncate text-xs text-slate-500">
                                {selectedUser.branch || "CampusOS user"}
                                {selectedUser.semester
                                  ? ` · Semester ${selectedUser.semester}`
                                  : ""}
                              </p>
                            </div>
                          </div>

                          <button
                            onClick={loadConversation}
                            disabled={messagesLoading}
                            className="shrink-0 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/5 disabled:opacity-50"
                          >
                            ↻ Refresh
                          </button>
                        </div>

                        <div className="flex flex-1 flex-col gap-3 overflow-y-auto bg-[#100c20] p-4">
                          {messagesLoading ? (
                            <p className="m-auto text-sm text-slate-500">
                              Loading conversation...
                            </p>
                          ) : directMessages.length === 0 ? (
                            <div className="m-auto max-w-sm text-center">
                              <div className="text-4xl text-violet-300">✧</div>
                              <p className="mt-3 font-semibold">
                                No messages yet
                              </p>
                              <p className="mt-2 text-sm text-slate-500">
                                Send the first message to {selectedUser.full_name}.
                              </p>
                            </div>
                          ) : (
                            directMessages.map(message => {
                              const isMine = message.sender_id === userId;

                              return (
                                <div
                                  key={message.id}
                                  className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                                >
                                  <div
                                    className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                                      isMine
                                        ? "bg-violet-600 text-white"
                                        : "border border-white/[0.07] bg-[#211a39] text-slate-200"
                                    }`}
                                  >
                                    <p className="whitespace-pre-wrap break-words text-sm leading-6">
                                      {message.content}
                                    </p>

                                    <div className={`mt-2 flex items-center justify-end gap-2 text-[10px] ${
                                      isMine ? "text-violet-200" : "text-slate-500"
                                    }`}>
                                      <span>{formatMessageTime(message.created_at)}</span>
                                      {isMine && (
                                        <span>
                                          {message.read_at ? "Read" : "Sent"}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>

                        <form
                          onSubmit={sendDirectMessage}
                          className="flex gap-2 border-t border-white/[0.07] p-4"
                        >
                          <input
                            className={inputStyle}
                            value={messageInput}
                            onChange={e => setMessageInput(e.target.value)}
                            placeholder={`Message ${selectedUser.full_name}...`}
                            maxLength={5000}
                          />

                          <button
                            disabled={messageSending || !messageInput.trim()}
                            className="shrink-0 rounded-xl bg-violet-600 px-5 text-sm font-semibold hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {messageSending ? "Sending..." : "Send"}
                          </button>
                        </form>
                      </>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-500">
                  Messages are private between the sender and recipient. Refresh the conversation to check for new messages.
                </p>
              </section>
            )}

            {/* AI ASSISTANT */}
            {activePage === "AI Assistant" && (
              <section className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold">
                    AI Study Assistant
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Your AI assistant knows your subjects, assignments and attendance.
                  </p>
                </div>

                <div className={`${cardStyle} overflow-hidden`}>
                  <div className="mb-5 flex items-center gap-3 border-b border-white/[0.07] pb-5">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-2xl">
                      ✦
                    </div>

                    <div>
                      <h3 className="font-semibold">CampusOS AI</h3>
                      <p className="text-xs text-emerald-300">
                        ● Ready to help
                      </p>
                    </div>
                  </div>

                  <div className="mb-5 flex h-[420px] flex-col gap-4 overflow-y-auto rounded-xl bg-[#100c20] p-4">
                    {chatMessages.length === 0 && (
                      <div className="m-auto max-w-sm text-center">
                        <div className="text-4xl text-violet-300">
                          ✧
                        </div>

                        <h3 className="mt-3 font-semibold">
                          How can I help you today?
                        </h3>

                        <p className="mt-2 text-sm text-slate-500">
                          Ask about your studies, attendance, assignments or exam preparation.
                        </p>
                      </div>
                    )}

                    {chatMessages.map((message, index) => (
                      <div
                        key={index}
                        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl p-4 text-sm leading-6 ${
                          message.role === "user"
                            ? "ml-auto bg-violet-600 text-white"
                            : "mr-auto border border-white/[0.07] bg-[#211a39] text-slate-200"
                        }`}
                      >
                        {message.content}
                      </div>
                    ))}

                    {chatLoading && (
                      <p className="text-sm text-violet-300">
                        AI is thinking...
                      </p>
                    )}
                  </div>

                  <form
                    onSubmit={sendChat}
                    className="flex gap-2"
                  >
                    <input
                      className={inputStyle}
                      value={chatInput}
                      onChange={e => setChatInput(e.target.value)}
                      placeholder="Ask your study assistant..."
                    />

                    <button
                      disabled={chatLoading || !chatInput.trim()}
                      className="rounded-xl bg-violet-600 px-6 text-sm font-semibold hover:bg-violet-500 disabled:opacity-50"
                    >
                      Send
                    </button>
                  </form>
                </div>
              </section>
            )}

            <footer className="border-t border-white/[0.06] pt-6 text-center text-xs text-slate-600">
              CampusOS · Built for better campus life
            </footer>
          </div>
        </div>
      </div>
    </main>
  );
}