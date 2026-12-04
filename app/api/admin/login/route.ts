import { NextResponse } from "next/server";
import { checkLocalRateLimit, recordSecurityEvent } from "@/lib/security-monitor";
import {
  adminToken,
  hasAdminAuthConfiguration,
  validCredentials,
} from "@/lib/admin-auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const limit = checkLocalRateLimit(request, "admin-login", 6, 15 * 60_000);
  if (!limit.allowed) return NextResponse.json({ error: "تلاش‌های ورود بیش از حد مجاز است. کمی بعد دوباره تلاش کنید." }, { status: 429, headers: { "Cache-Control": "no-store" } });
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "درخواست ورود معتبر نیست." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "درخواست ورود معتبر نیست." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { username, password } = body as {
    username?: unknown;
    password?: unknown;
  };

  // Distinguish a server configuration problem from genuinely incorrect
  // credentials. Never return or log environment values.
  if (!hasAdminAuthConfiguration()) {
    return NextResponse.json(
      { error: "ورود مدیریت در سرور به‌درستی پیکربندی نشده است." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (!validCredentials(username, password)) {
    recordSecurityEvent(request, "admin_login_failed", "warning");
    return NextResponse.json(
      { error: "نام کاربری یا رمز عبور نادرست است." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const token = adminToken();
  if (!token) {
    return NextResponse.json(
      { error: "ساخت نشست مدیریت ناموفق بود." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const response = NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } }
  );

  response.cookies.set("galaxy_admin", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return response;
}
