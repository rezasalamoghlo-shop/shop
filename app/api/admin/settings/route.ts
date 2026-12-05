import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { createClient } from "@supabase/supabase-js";

export async function PUT(request: Request) {
  if (!await isAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "درخواست تنظیمات معتبر نیست." }, { status: 400 });
  }

  const update: Record<string, unknown> = {};
  if (Object.prototype.hasOwnProperty.call(body, "base_price_per_ml")) {
    const basePrice = Number(body.base_price_per_ml);
    if (!Number.isFinite(basePrice) || basePrice <= 0 || basePrice > 1000000000) {
      return NextResponse.json({ error: "قیمت پایه هر میلی‌لیتر باید عددی بزرگ‌تر از صفر باشد." }, { status: 400 });
    }
    update.base_price_per_ml = basePrice;
  }

  const textFields: Record<string, number> = {
    hero_title: 120,
    hero_text: 2000,
    card_number: 64,
    support_phone: 40,
    address: 1000,
    homepage_title_override: 120
  };
  for (const [field, maxLength] of Object.entries(textFields)) {
    if (!Object.prototype.hasOwnProperty.call(body, field)) continue;
    const value = body[field];
    if (value !== null && typeof value !== "string") {
      return NextResponse.json({ error: "مقدار یکی از تنظیمات متنی معتبر نیست." }, { status: 400 });
    }
    const normalized = typeof value === "string" ? value.trim() : "";
    if (normalized.length > maxLength) {
      return NextResponse.json({ error: "طول یکی از فیلدهای تنظیمات بیش از حد مجاز است." }, { status: 400 });
    }
    update[field] = normalized || null;
  }

  if (Object.prototype.hasOwnProperty.call(body, "social_links")) {
    if (!Array.isArray(body.social_links) || body.social_links.length > 20) {
      return NextResponse.json({ error: "فهرست شبکه‌های اجتماعی معتبر نیست." }, { status: 400 });
    }
    const links = body.social_links.filter((item: any) =>
      item && typeof item.name === "string" && typeof item.url === "string"
    ).map((item: any) => ({
      name: item.name.trim().slice(0, 40),
      url: item.url.trim().slice(0, 500)
    })).filter((item: any) => item.name && item.url);
    update.social_links = links;
  }

  if (!Object.keys(update).length) {
    return NextResponse.json({ error: "تنظیمی برای ذخیره ارسال نشده است." }, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json({ error: "اتصال امن پایگاه داده در سرور پیکربندی نشده است." }, { status: 503 });
  }

  const supabase = createClient(url, serviceKey);
  const { data: settings, error: lookupError } = await supabase
    .from("store_settings")
    .select("id")
    .limit(1)
    .maybeSingle();

  if (lookupError || !settings) {
    return NextResponse.json({ error: "تنظیمات فروشگاه پیدا نشد." }, { status: 404 });
  }

  const { data: saved, error } = await supabase
    .from("store_settings")
    .update({ ...update, updated_at: new Date().toISOString() })
    .eq("id", settings.id)
    .select("id,base_price_per_ml,hero_title,hero_text,homepage_title_override")
    .single();

  if (error) return NextResponse.json({ error: "ذخیره تنظیمات ناموفق بود." }, { status: 500 });
  return NextResponse.json({ ok: true, settings: saved });
}
