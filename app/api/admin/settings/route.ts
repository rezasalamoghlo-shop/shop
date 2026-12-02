import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { createClient } from "@supabase/supabase-js";

export async function PUT(request: Request) {
  if (!await isAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { base_price_per_ml?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "درخواست تنظیم قیمت معتبر نیست." }, { status: 400 });
  }

  const basePrice = Number(body.base_price_per_ml);
  if (!Number.isFinite(basePrice) || basePrice <= 0 || basePrice > 1000000000) {
    return NextResponse.json({ error: "قیمت پایه هر میلی‌لیتر باید عددی بزرگ‌تر از صفر باشد." }, { status: 400 });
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

  // Update only the new global price field. Preserve every unrelated store setting.
  const { error } = await supabase
    .from("store_settings")
    .update({ base_price_per_ml: basePrice, updated_at: new Date().toISOString() })
    .eq("id", settings.id);

  if (error) return NextResponse.json({ error: "ذخیره قیمت پایه ناموفق بود." }, { status: 500 });
  return NextResponse.json({ ok: true, base_price_per_ml: basePrice });
}
