import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { createClient } from "@supabase/supabase-js";

const VOLUMES = [10, 20, 30, 40, 50, 100];
const discountFactor: Record<number, number> = { 10: 0, 20: 0, 30: 0.2, 40: 0.3, 50: 0.5, 100: 1 };
const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)!);
const storagePathFromPublicUrl = (url: string | null) => {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const marker = "/storage/v1/object/public/product-images/";
    const index = parsed.pathname.indexOf(marker);
    return index >= 0 ? decodeURIComponent(parsed.pathname.slice(index + marker.length)) : null;
  } catch { return null; }
};

export async function POST(request: Request) {
  if (!await isAdmin()) return NextResponse.json({ error: "نشست مدیریت معتبر نیست؛ دوباره وارد پنل شوید." }, { status: 401 });
  return save(request);
}
export async function PUT(request: Request) {
  if (!await isAdmin()) return NextResponse.json({ error: "نشست مدیریت معتبر نیست؛ دوباره وارد پنل شوید." }, { status: 401 });
  return save(request);
}

async function save(request: Request) {
  const form = await request.formData();
  const supabase = db();
  const id = String(form.get("id") || "");
  const name = String(form.get("name") || "").trim();
  const description = String(form.get("description") || "").trim();
  const stock = Number(form.get("stock"));
  const discountPercent = Number(form.get("discount_percent") || 0);
  if (!name || !description || !Number.isInteger(stock) || stock < 0 ||
      !Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
    return NextResponse.json({ error: "نام، توضیحات، موجودی و درصد تخفیف را بررسی کنید." }, { status: 400 });
  }

  const { data: settings, error: settingsError } = await supabase.from("store_settings")
    .select("base_price_per_ml").limit(1).maybeSingle();
  if (settingsError) return NextResponse.json({ error: "خواندن قیمت پایه فروشگاه ناموفق بود." }, { status: 500 });
  const basePrice = Number(settings?.base_price_per_ml);
  if (!Number.isFinite(basePrice) || basePrice <= 0) {
    return NextResponse.json({ error: "ابتدا قیمت پایه هر میلی‌لیتر را در تنظیمات مدیریت ثبت و ذخیره کنید." }, { status: 409 });
  }

  let imageUrl: string | null = null;
  let newImagePath: string | null = null;
  const file = form.get("image");
  if (file instanceof File && file.size) {
    if (file.size > 450 * 1024 || file.type !== "image/webp") {
      return NextResponse.json({ error: "تصویر باید WebP و حداکثر ۴۵۰ کیلوبایت باشد." }, { status: 400 });
    }
    const signature = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    if (signature.length !== 12 || String.fromCharCode(...signature.slice(0, 4)) !== "RIFF" ||
        String.fromCharCode(...signature.slice(8, 12)) !== "WEBP") {
      return NextResponse.json({ error: "محتوای تصویر معتبر WebP نیست." }, { status: 400 });
    }
    const path = crypto.randomUUID() + ".webp";
    const upload = await supabase.storage.from("product-images").upload(path, file, { contentType: "image/webp", upsert: false });
    if (upload.error) return NextResponse.json({ error: "آپلود تصویر ناموفق بود." }, { status: 500 });
    newImagePath = path;
    imageUrl = supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl;
  }

  let oldImageUrl: string | null = null;
  if (id) {
    const old = await supabase.from("products").select("image_url").eq("id", id).maybeSingle();
    if (old.error || !old.data) {
      if (newImagePath) await supabase.storage.from("product-images").remove([newImagePath]);
      return NextResponse.json({ error: "محصول برای ویرایش پیدا نشد." }, { status: 404 });
    }
    oldImageUrl = old.data.image_url || null;
    if (!imageUrl) imageUrl = oldImageUrl;
  } else if (!imageUrl) {
    return NextResponse.json({ error: "تصویر محصول برای ایجاد محصول الزامی است." }, { status: 400 });
  }

  const productData = {
    name, description, stock, image_url: imageUrl,
    full_size_ml: 100,
    price_per_ml: basePrice,
    price: Math.round(basePrice * 100),
    discount_percent: discountPercent,
    per_ml_discount_percent: 0,
    discount_start: null,
    discount_end: null
  };
  const saved = id
    ? await supabase.from("products").update(productData).eq("id", id).select("id").single()
    : await supabase.from("products").insert(productData).select("id").single();
  if (saved.error || !saved.data) {
    if (newImagePath) await supabase.storage.from("product-images").remove([newImagePath]);
    return NextResponse.json({ error: saved.error?.message || "ذخیره محصول ناموفق بود." }, { status: 500 });
  }
  const productId = saved.data.id;

  let categoryIds: string[] = [];
  try {
    const parsed = JSON.parse(String(form.get("category_ids") || "[]"));
    if (Array.isArray(parsed)) categoryIds = [...new Set(parsed.filter((value): value is string => typeof value === "string"))];
  } catch { categoryIds = []; }
  const validCategories = categoryIds.length
    ? await supabase.from("categories").select("id").in("id", categoryIds)
    : { data: [], error: null };
  if (validCategories.error) return NextResponse.json({ error: "بررسی دسته‌بندی‌ها ناموفق بود." }, { status: 500 });
  const allowedIds = (validCategories.data || []).map((category: any) => category.id);
  const removedLinks = await supabase.from("product_categories").delete().eq("product_id", productId);
  if (removedLinks.error) return NextResponse.json({ error: removedLinks.error.message }, { status: 500 });
  if (allowedIds.length) {
    const insertedLinks = await supabase.from("product_categories").insert(allowedIds.map(category_id => ({ product_id: productId, category_id })));
    if (insertedLinks.error) return NextResponse.json({ error: insertedLinks.error.message }, { status: 500 });
  }

  const removedSizes = await supabase.from("product_sizes").delete().eq("product_id", productId);
  if (removedSizes.error) return NextResponse.json({ error: removedSizes.error.message }, { status: 500 });
  const sizeRows = VOLUMES.map(sizeMl => ({
    product_id: productId,
    size_ml: sizeMl,
    price: Math.round(basePrice * sizeMl),
    discount_percent: Math.round(discountPercent * discountFactor[sizeMl] * 100) / 100,
    stock: Math.floor(stock / sizeMl),
    is_active: true
  }));
  const insertedSizes = await supabase.from("product_sizes").insert(sizeRows);
  if (insertedSizes.error) return NextResponse.json({ error: insertedSizes.error.message }, { status: 500 });

  if (newImagePath && oldImageUrl) {
    const oldPath = storagePathFromPublicUrl(oldImageUrl);
    if (oldPath) await supabase.storage.from("product-images").remove([oldPath]);
  }
  return NextResponse.json({ ok: true, id: productId });
}

export async function DELETE(request: Request) {
  if (!await isAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "شناسه محصول نامعتبر است." }, { status: 400 });
  const supabase = db();
  const old = await supabase.from("products").select("image_url").eq("id", id).maybeSingle();
  if (old.error) return NextResponse.json({ error: old.error.message }, { status: 500 });
  const deleted = await supabase.from("products").delete().eq("id", id);
  if (deleted.error) return NextResponse.json({ ok: false, error: deleted.error.message }, { status: 500 });
  const path = storagePathFromPublicUrl(old.data?.image_url || null);
  if (path) {
    const removed = await supabase.storage.from("product-images").remove([path]);
    if (removed.error) return NextResponse.json({ ok: true, warning: "محصول حذف شد اما پاک‌سازی تصویر با خطا مواجه شد." });
  }
  return NextResponse.json({ ok: true });
}