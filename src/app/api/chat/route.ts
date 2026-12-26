import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

type ChatTurn = {
  role: "user" | "assistant";
  content: string;
};

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 15;
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count += 1;
  return true;
}

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const body = (await req.json().catch(() => null)) as {
    message?: string;
    history?: ChatTurn[];
    apiKey?: string;
  } | null;

  const message = body?.message?.trim() ?? "";
  const byokKey = body?.apiKey?.trim() ?? "";

  if (!user && !byokKey) {
    return NextResponse.json(
      { error: "Sign in or provide a Gemini API key to use the assistant." },
      { status: 401 }
    );
  }

  if (!message) {
    return NextResponse.json({ error: "Message is required." }, { status: 400 });
  }

  if (message.length > 2000) {
    return NextResponse.json(
      { error: "Message exceeds 2000 character limit." },
      { status: 400 }
    );
  }

  const rateKey = user ? `user:${user.id}` : `ip:${req.headers.get("x-forwarded-for") ?? "anon"}`;
  if (!checkRateLimit(rateKey)) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Try again in a minute." },
      { status: 429 }
    );
  }

  const apiKey = byokKey || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Server Gemini API key is not configured." },
      { status: 503 }
    );
  }

  const safeHistory = Array.isArray(body?.history)
    ? body.history.slice(-6).map((turn) => ({
        role: turn.role === "assistant" ? "model" : "user",
        parts: [{ text: String(turn.content ?? "").slice(0, 2000) }],
      }))
    : [];

  const contents = [
    ...safeHistory,
    { role: "user", parts: [{ text: message }] },
  ];

  const geminiRes = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: "You are CampusOS Study Assistant. Give concise, accurate academic help.",
            },
          ],
        },
        contents,
      }),
    }
  );

  if (!geminiRes.ok) {
    const details = await geminiRes.text();
    return NextResponse.json(
      { error: "Gemini request failed.", details },
      { status: geminiRes.status }
    );
  }

  const data = await geminiRes.json();
  const reply =
    data?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text ?? "")
      .join("")
      .trim() || "No response generated.";

  return NextResponse.json({ reply });
}