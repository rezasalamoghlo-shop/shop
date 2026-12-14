import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// This endpoint reads live categories at request time. It must not be
// prerendered during the image build, when server-only secrets are unavailable.
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.error("Categories API is missing Supabase server configuration.");
    return NextResponse.json(
      { error: "سرویس دسته‌بندی‌ها موقتاً در دسترس نیست." },
      { status: 503 }
    );
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    }
  });

  const { data, error } = await supabase
    .from("categories")
    .select("id,name,slug,description,sort_order,is_active")
    .eq("is_active", true)
    .order("sort_order")
    .order("name");

  if (error) {
    console.error("Categories API query failed:", error.message);
    return NextResponse.json(
      { error: "خطا در دریافت دسته‌بندی‌ها." },
      { status: 503 }
    );
  }

  return NextResponse.json(
    { categories: data || [] },
    {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=300"
      }
    }
  );
}
