import { NextResponse } from "next/server";
import { COOKIE } from "@/server/auth/session";

export async function POST() {
  const res = NextResponse.json({ data: { ok: true } });
  res.cookies.delete(COOKIE);
  return res;
}
