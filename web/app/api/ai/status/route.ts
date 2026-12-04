import { NextResponse } from "next/server";
import { PROVIDERS, isConfigured, modelFor } from "@/lib/ai/providers";

export async function GET() {
  const providers = PROVIDERS.map((p) => ({
    id: p.id,
    label: p.label,
    configured: isConfigured(p),
    model: isConfigured(p) ? modelFor(p) : null,
  }));
  return NextResponse.json({ providers });
}
