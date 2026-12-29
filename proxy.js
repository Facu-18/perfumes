import { NextResponse } from "next/server";
import { updateSession } from "./utils/supabase/middleware";

export function proxy(request) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return NextResponse.next();
  }
  return updateSession(request);
}

export const config = { matcher: ["/admin/:path*", "/api/perfumes/:path*"] };
