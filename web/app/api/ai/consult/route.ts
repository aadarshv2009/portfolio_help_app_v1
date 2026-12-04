import { NextRequest, NextResponse } from "next/server";
import { consultAll } from "@/lib/ai/consult";

/**
 * Generic endpoint: send a prompt, get back every configured AI engine's answer plus a
 * synthesized "best" answer. Not wired to any specific feature yet — this is the shared
 * entry point future AI-powered features in the app should call.
 */
export async function POST(req: NextRequest) {
  let body: { prompt?: string; system?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const prompt = (body.prompt ?? "").trim();
  if (!prompt) {
    return NextResponse.json({ error: "Provide a non-empty prompt." }, { status: 400 });
  }

  const result = await consultAll(prompt, body.system);
  return NextResponse.json(result);
}
