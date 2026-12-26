
"use client";

import { useEffect, useState } from "react";

type Subject = {
  id: number;
  name: string;
  code: string;
  attended: number;
  total: number;
};

const initialSubjects: Subject[] = [
  { id: 1, name: "Data Structures", code: "CSE2001", attended: 28, total: 32 },
  { id: 2, name: "Database Systems", code: "CSE2002", attended: 25, total: 30 },
  { id: 3, name: "Web Technology", code: "CSE2003", attended: 22, total: 26 },
  { id: 4, name: "Statistics", code: "MAT2001", attended: 21, total: 25 },
];

const TARGET = 75;

function percentage(s: Subject) {
  return s.total === 0 ? 0 : (s.attended / s.total) * 100;
}

function safeAbsences(s: Subject) {
  // Maximum future absences while remaining at or above 75%.
  return Math.max(0, Math.floor((s.attended - 0.75 * s.total) / 0.75));
}

function classesToRecover(s: Subject) {
  // Number of consecutive attended classes needed to reach 75%.
  if (percentage(s) >= TARGET) return 0;
  return Math.ceil((0.75 * s.total - s.attended) / 0.25);
}

export default function AttendancePage() {
  const [subjects, setSubjects] = useState<Subject[]>(initialSubjects);
  const [loaded, setLoaded] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("campusos-attendance");
    if (saved) {
      try {
        setSubjects(JSON.parse(saved));
      } catch {
        setSubjects(initialSubjects);
      }
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem("campusos-attendance", JSON.stringify(subjects));
    }
  }, [subjects, loaded]);

  const totalAttended = subjects.reduce((sum, s) => sum + s.attended, 0);
  const totalClasses = subjects.reduce((sum, s) => sum + s.total, 0);
  const overall = totalClasses
    ? Math.round((totalAttended / totalClasses) * 100)
    : 0;

  function markClass(id: number, present: boolean) {
    setSubjects((old) =>
      old.map((s) =>
        s.id === id
          ? {
              ...s,
              total: s.total + 1,
              attended: s.attended + (present ? 1 : 0),
            }
          : s
      )
    );
  }

  function addSubject() {
    if (!newName.trim()) return;

    setSubjects((old) => [
      ...old,
      {
        id: Date.now(),
        name: newName.trim(),
        code: newCode.trim() || "NEW",
        attended: 0,
        total: 0,
      },
    ]);

    setNewName("");
    setNewCode("");
  }

  function resetData() {
    if (confirm("Reset all attendance data to the demo values?")) {
      setSubjects(initialSubjects);
    }
  }

  return (
    <main className="attendance-page">
      <header className="top">
        <div>
          <p className="eyebrow">CAMPUSOS / ACADEMICS</p>
          <h1>Attendance <span>Tracker</span></h1>
          <p className="subtitle">
            Track your classes, stay above the threshold, and plan ahead.
          </p>
        </div>
        <button className="reset" onClick={resetData}>↻ Reset demo data</button>
      </header>

      <section className="summary">
        <div className="summary-card">
          <p>Overall attendance</p>
          <h2>{overall}%</h2>
          <span className={overall >= TARGET ? "good" : "bad"}>
            {overall >= TARGET ? "● Above 75% target" : "● Below 75% target"}
          </span>
        </div>
        <div className="summary-card">
          <p>Classes attended</p>
          <h2>{totalAttended}<small> / {totalClasses}</small></h2>
          <span className="muted">Across all subjects</span>
        </div>
        <div className="summary-card">
          <p>Subjects tracked</p>
          <h2>{subjects.length}</h2>
          <span className="muted">Your current subjects</span>
        </div>
      </section>

      <section className="notice">
        <div className="notice-icon">✦</div>
        <div>
          <strong>Attendance goal: {TARGET}%</strong>
          <p>
            Keep your attendance at or above 75%. Your calculations update
            automatically whenever you mark a class.
          </p>
        </div>
      </section>

      <section className="section-heading">
        <div>
          <h2>Your subjects</h2>
          <p>Mark each class as present or absent.</p>
        </div>
      </section>

      <section className="subjects">
        {subjects.map((s) => {
          const pct = percentage(s);
          const safe = safeAbsences(s);
          const recover = classesToRecover(s);
          const good = pct >= TARGET;

          return (
            <article className="subject-card" key={s.id}>
              <div className="subject-top">
                <div>
                  <span className="code">{s.code}</span>
                  <h3>{s.name}</h3>
                </div>
                <span className={`status ${good ? "status-good" : "status-bad"}`}>
                  {good ? "On track" : "Needs attention"}
                </span>
              </div>

              <div className="percentage-row">
                <strong>{pct.toFixed(1)}%</strong>
                <span>{s.attended} attended / {s.total} classes</span>
              </div>

              <div className="progress">
                <div
                  className={good ? "progress-good" : "progress-bad"}
                  style={{ width: `${Math.min(pct, 100)}%` }}
                />
                <div className="target-line" />
              </div>

              <div className="insights">
                {good ? (
                  <div>
                    <strong>{safe}</strong>
                    <span> more classes you can miss while staying at 75%</span>
                  </div>
                ) : (
                  <div>
                    <strong>{recover}</strong>
                    <span> consecutive classes to attend to reach 75%</span>
                  </div>
                )}
              </div>

              <div className="actions">
                <button className="present" onClick={() => markClass(s.id, true)}>
                  + Present
                </button>
                <button className="absent" onClick={() => markClass(s.id, false)}>
                  + Absent
                </button>
              </div>
            </article>
          );
        })}
      </section>

      <section className="add-section">
        <h2>+ Add a subject</h2>
        <p>Add another subject to your attendance tracker.</p>
        <div className="add-form">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Subject name"
          />
          <input
            value={newCode}
            onChange={(e) => setNewCode(e.target.value)}
            placeholder="Subject code (optional)"
          />
          <button onClick={addSubject}>Add subject</button>
        </div>
      </section>

      <p className="disclaimer">
        Demo data is provided initially. Replace it with your actual class records.
        Attendance is saved locally in this browser.
      </p>

      <style jsx global>{`
        * { box-sizing: border-box; }
        body { margin: 0; background: #0d0c17; color: #f4f2ff; font-family: Arial, sans-serif; }
        button, input { font: inherit; }
        .attendance-page { max-width: 1250px; margin: auto; padding: 42px 35px; }
        .top { display: flex; justify-content: space-between; align-items: center; gap: 15px; }
        .eyebrow { color: #a58aff; font-size: 10px; letter-spacing: 2px; }
        .top h1 { font-size: 34px; margin: 12px 0; }
        .top h1 span { color: #a58aff; }
        .subtitle, .section-heading p, .add-section p { color: #89849f; font-size: 13px; }
        .reset { background: #211d32; color: #bba8ff; border: 1px solid #39314f; padding: 11px 15px; border-radius: 9px; cursor: pointer; }
        .summary { display: grid; grid-template-columns: repeat(3,1fr); gap: 16px; margin: 30px 0 20px; }
        .summary-card, .subject-card, .add-section { background: #151421; border: 1px solid #29263c; border-radius: 14px; padding: 22px; }
        .summary-card p { color: #9691aa; font-size: 12px; }
        .summary-card h2 { font-size: 32px; margin: 14px 0 8px; }
        .summary-card h2 small { font-size: 15px; color: #88839c; }
        .good { color: #65d9a2; font-size: 11px; }
        .bad { color: #ff9c8f; font-size: 11px; }
        .muted { color: #858099; font-size: 11px; }
        .notice { display: flex; gap: 14px; align-items: center; padding: 18px; background: #201a34; border: 1px solid #3a2d58; border-radius: 12px; margin-bottom: 30px; }
        .notice-icon { color: #b9a3ff; font-size: 23px; }
        .notice strong { font-size: 13px; }
        .notice p { color: #aaa3bf; font-size: 11px; margin-bottom: 0; line-height: 1.6; }
        .section-heading { margin: 28px 0 16px; }
        .section-heading h2, .add-section h2 { font-size: 19px; margin-bottom: 5px; }
        .subjects { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 17px; }
        .subject-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
        .code { color: #a58aff; font-size: 10px; }
        .subject-top h3 { font-size: 16px; margin: 8px 0; }
        .status { padding: 6px 9px; border-radius: 7px; font-size: 9px; white-space: nowrap; }
        .status-good { background: #173329; color: #6ed9a6; }
        .status-bad { background: #3a2528; color: #ff9c8f; }
        .percentage-row { display: flex; align-items: baseline; justify-content: space-between; margin: 20px 0 10px; }
        .percentage-row strong { font-size: 26px; }
        .percentage-row span { color: #858099; font-size: 10px; }
        .progress { height: 7px; background: #29263b; border-radius: 10px; position: relative; overflow: hidden; }
        .progress > div:first-child { height: 100%; border-radius: 10px; }
        .progress-good { background: #8b5cf6; }
        .progress-bad { background: #ed8b76; }
        .target-line { position: absolute; left: 75%; top: 0; height: 100%; width: 2px; background: white; opacity: .8; }
        .insights { margin: 17px 0; color: #9691aa; font-size: 11px; line-height: 1.6; min-height: 34px; }
        .insights strong { color: #c0aaff; font-size: 16px; }
        .actions { display: flex; gap: 10px; }
        .actions button { flex: 1; border: 0; padding: 11px; border-radius: 8px; cursor: pointer; font-size: 11px; }
        .present { background: #20372e; color: #73dfaa; }
        .absent { background: #39272b; color: #ff9c96; }
        .actions button:hover, .reset:hover { filter: brightness(1.2); }
        .add-section { margin-top: 22px; }
        .add-form { display: flex; gap: 10px; margin-top: 16px; }
        .add-form input { min-width: 0; flex: 1; padding: 12px; border: 1px solid #39344d; border-radius: 8px; background: #100f1b; color: white; outline: none; }
        .add-form button { background: #7658d9; color: white; border: 0; padding: 0 18px; border-radius: 8px; cursor: pointer; }
        .disclaimer { color: #6f6b84; font-size: 10px; margin-top: 22px; }
        @media(max-width:700px) {
          .attendance-page { padding: 25px 15px; }
          .top { align-items: flex-start; flex-direction: column; }
          .summary { grid-template-columns: 1fr; }
          .subjects { grid-template-columns: 1fr; }
          .add-form { flex-direction: column; }
          .add-form button { padding: 13px; }
        }
      `}</style>
    </main>
  );
}
