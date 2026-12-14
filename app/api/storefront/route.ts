import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const VOLUMES = [10, 20, 30, 40, 50, 100];
const discountFactor: Record<number, number> = { 10: 0, 20: 0, 30: 0.2, 40: 0.3, 50: 0.5, 100: 1 };

async function getStorefront() {
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });
  const [{ data: products, error: productsError }, { data: settings, error: settingsError },
    { data: categories, error: categoriesError }, { data: links, error: linksError }] = await Promise.all([
      supabase.from("products").select("id,name,description,price,stock,image_url,discount_percent,full_size_ml").order("created_at", { ascending: false }),
      supabase.from("store_settings").select("*").limit(1).maybeSingle(),
      supabase.from("categories").select("id,name,slug,description,sort_order").eq("is_active", true).order("sort_order").order("name"),
      supabase.from("product_categories").select("product_id,category_id")
    ]);
  if (productsError) throw productsError;
  if (settingsError) throw settingsError;
  if (categoriesError) throw categoriesError;
  if (linksError) throw linksError;

  const basePrice = Number(settings?.base_price_per_ml);
  const categoryById = new Map<string, any>((categories ?? []).map((category: any) => [String(category.id), category]));
  const linksByProduct = new Map<string, string[]>();
  for (const link of links ?? []) {
    const list = linksByProduct.get(link.product_id) || [];
    list.push(link.category_id);
    linksByProduct.set(link.product_id, list);
  }
  const productList = (products ?? []).map((product: any) => {
    const categoryIds = linksByProduct.get(product.id) || [];
    const discount = Math.max(0, Math.min(100, Number(product.discount_percent) || 0));
    const sizes = VOLUMES.map(sizeMl => ({
      id: product.id + "-" + sizeMl,
      product_id: product.id,
      size_ml: sizeMl,
      price: Number.isFinite(basePrice) && basePrice > 0 ? Math.round(basePrice * sizeMl) : 0,
      discount_percent: Math.round(discount * discountFactor[sizeMl] * 100) / 100,
      stock: Math.floor(Number(product.stock || 0) / sizeMl),
      is_active: Number.isFinite(basePrice) && basePrice > 0
    }));
    return {
      ...product,
      price: Number.isFinite(basePrice) && basePrice > 0 ? Math.round(basePrice * 100) : 0,
      price_per_ml: Number.isFinite(basePrice) && basePrice > 0 ? basePrice : 0,
      full_size_ml: 100,
      category_ids: categoryIds,
      categories: categoryIds.map(id => categoryById.get(id)).filter(Boolean),
      sizes
    };
  });
  return { products: productList, settings: settings ?? null, categories: categories ?? [] };
}

export async function GET() {
  try {
    const data = await getStorefront();
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0" }
    });
  } catch {
    return NextResponse.json({ error: "خطا در دریافت اطلاعات فروشگاه." }, { status: 503 });
  }
}