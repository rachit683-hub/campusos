# CampusOS

A B.Tech CSE productivity dashboard built with **Next.js (App Router)**, **Tailwind CSS**, and a **Gemini API** study assistant.

## Features
- Overview cards for attendance average, completed assignments, and active courses
- Persistent assignments list backed by `localStorage` (`campusos_assignments_v1`) with add, toggle, remove, and **Reset demo data** actions
- Course tabs for Subjects, Attendance, and Study Planner
- **AI Study Assistant** powered by `/api/chat` with multi-turn history, request timeout, and model fallback

## Local Setup
1. Install dependencies:
   ```bash
   npm install