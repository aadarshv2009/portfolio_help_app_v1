import { NextResponse } from "next/server";

export async function GET() {
  const keyId = process.env.ALPACA_API_KEY_ID;
  const configured = Boolean(keyId && process.env.ALPACA_API_SECRET_KEY);
  return NextResponse.json({
    configured,
    keyIdSuffix: keyId ? keyId.slice(-4) : null,
  });
}
