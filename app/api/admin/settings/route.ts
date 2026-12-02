import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { createClient } from "@supabase/supabase-js";

export async function PUT(request: Request) {
  if (!await isAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json();
  const basePrice = Number(body.base_price_per_ml);
  if (!Number.isFinite(basePrice) || basePrice <= 0 || basePrice > 1000000000) {
    return NextResponse.json({ error: "قیمت پایه هر میلی‌لیتر باید عددی بزرگ‌تر از صفر باشد." }, { status: 400 });
  }
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  const { data: settings, error: lookupError } = await supabase.from("store_settings").select("id").limit(1).maybeSingle();
  if (lookupError || !settings) return NextResponse.json({ error: "تنظیمات فروشگاه پیدا نشد." }, { status: 404 });
  const { error } = await supabase.from("store_settings").update({
    base_price_per_ml: basePrice,
    hero_title: body.hero_title,
    hero_text: body.hero_text,
    address: body.address || null,
    card_number: body.card_number,
    support_phone: body.support_phone,
    social_links: body.social_links || [],
    updated_at: new Date().toISOString()
  }).eq("id", settings.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, base_price_per_ml: basePrice });
}