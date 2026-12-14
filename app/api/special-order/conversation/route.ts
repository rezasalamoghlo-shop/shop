import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isAdmin } from "@/lib/admin-auth";

const db=()=>createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,(process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)!);
const CART_PREFIX="[[GALAXY_CART_ADD]]";

export async function GET(request:Request){
  const visitorId=new URL(request.url).searchParams.get("visitor_id")?.trim();
  if(!visitorId)return NextResponse.json({error:"شناسه کاربر الزامی است."},{status:400});
  const s=db();
  const {data:order,error}=await s.from("special_orders").select("*").eq("visitor_id",visitorId).order("created_at",{ascending:false}).limit(1).maybeSingle();
  if(error)return NextResponse.json({error:"دریافت وضعیت گفتگو ناموفق بود."},{status:500});
  if(!order)return NextResponse.json({active:false,status:"none",messages:[],cart_additions:[]});
  const {data:rows}=await s.from("special_order_messages").select("*").eq("special_order_id",order.id).order("created_at",{ascending:true});
  const all=rows||[];
  const cart_additions=all.filter((m:any)=>typeof m.content==="string"&&m.content.startsWith(CART_PREFIX)).map((m:any)=>{try{return {id:m.id,...JSON.parse(m.content.slice(CART_PREFIX.length))}}catch{return null}}).filter(Boolean);
  const hiddenSystemMessages=new Set(["درخواست سفارش ویژه را تأیید کردم.","درخواست شما ثبت شد. اطلاعات برای کارشناس ارسال شد و ادامه مکالمه از طریق سفارش ویژه پیگیری می‌شود.","کارشناس عطر کهکشان گفتگو را آغاز کرد. پیام‌های بعدی مستقیماً بین شما و کارشناس ردوبدل می‌شوند.","محصول نهایی به سبد خرید شما اضافه شد و درخواست ویژه پایان یافت. اکنون می‌توانید گفتگوی جدیدی با مشاور آغاز کنید."]);
  const messages=all.filter((m:any)=>!(typeof m.content==="string"&&(m.content.startsWith(CART_PREFIX)||hiddenSystemMessages.has(m.content)))).map((m:any)=>({id:m.id,role:m.role,content:m.content,created_at:m.created_at}));
  return NextResponse.json({active:["pending","in_progress"].includes(order.status),status:order.status,order_id:order.id,messages,cart_additions});
}

export async function POST(request:Request){
  try{
    const b=await request.json();
    const visitorId=String(b.visitor_id||"").trim();
    const action=String(b.action||"");
    const s=db();
    if(action==="acknowledge_terminal"){
      const id=String(b.order_id||"").trim();
      if(!visitorId||!id)return NextResponse.json({error:"شناسه گفتگو معتبر نیست."},{status:400});
      const {data:terminal}=await s.from("special_orders").select("id,status").eq("id",id).eq("visitor_id",visitorId).maybeSingle();
      if(!terminal)return NextResponse.json({ok:true});
      if(!["completed","cancelled"].includes(String(terminal.status)))return NextResponse.json({error:"گفتگو هنوز پایان نیافته است."},{status:409});
      const {error:messagesError}=await s.from("special_order_messages").delete().eq("special_order_id",id);
      if(messagesError)return NextResponse.json({error:"پاک‌سازی تاریخچه انجام نشد."},{status:500});
      const {error:orderError}=await s.from("special_orders").delete().eq("id",id).eq("visitor_id",visitorId);
      if(orderError)return NextResponse.json({error:"حذف گفتگوی پایان‌یافته انجام نشد."},{status:500});
      return NextResponse.json({ok:true});
    }
    const content=String(b.content||"").trim();
    if(!visitorId||!content)return NextResponse.json({error:"پیام معتبر نیست."},{status:400});
    const {data:order}=await s.from("special_orders").select("id,status").eq("visitor_id",visitorId).in("status",["pending","in_progress"]).order("created_at",{ascending:false}).limit(1).maybeSingle();
    if(!order)return NextResponse.json({error:"درخواست فعالی برای گفتگو وجود ندارد."},{status:404});
    if(order.status!=="in_progress")return NextResponse.json({error:"گفتگو هنوز توسط کارشناس آغاز نشده است."},{status:423});
    const {error}=await s.from("special_order_messages").insert({special_order_id:order.id,role:"user",content});
    if(error)return NextResponse.json({error:"ارسال پیام انجام نشد."},{status:500});
    return NextResponse.json({ok:true});
  }catch{return NextResponse.json({error:"ارسال پیام انجام نشد."},{status:500})}
}

export async function PUT(request:Request){
  if(!await isAdmin())return NextResponse.json({error:"دسترسی غیرمجاز است."},{status:401});
  try{
    const b=await request.json();
    const id=String(b.id||"").trim();
    const action=String(b.action||"");
    if(!id)return NextResponse.json({error:"شناسه درخواست الزامی است."},{status:400});
    const s=db();
    const {data:order,error:findError}=await s.from("special_orders").select("*").eq("id",id).maybeSingle();
    if(findError||!order)return NextResponse.json({error:"درخواست پیدا نشد."},{status:404});
    if(action==="start"){
      if(order.status!=="pending")return NextResponse.json({error:"این درخواست قبلاً تعیین تکلیف شده یا گفتگو آغاز شده است."},{status:409});
      const {error:messageError}=await s.from("special_order_messages").insert({
        special_order_id:id,
        role:"assistant",
        content:"سلام، من کارشناس عطر کهکشان هستم. درخواست شما را بررسی کردم. می‌توانید همین‌جا با من گفتگو کنید و اگر عطری مناسب سلیقه‌تان پیدا کردیم، آن را به سبد خریدتان اضافه می‌کنم."
      });
      if(messageError)return NextResponse.json({error:"پیام آغاز گفتگو ارسال نشد."},{status:500});
      const {error}=await s.from("special_orders").update({status:"in_progress"}).eq("id",id).eq("status","pending");
      if(error)return NextResponse.json({error:"شروع گفتگو انجام نشد."},{status:500});
      return NextResponse.json({ok:true});
    }
    if(action==="message"){
      const content=String(b.content||"").trim();
      if(!content)return NextResponse.json({error:"متن پیام خالی است."},{status:400});
      if(order.status!=="in_progress")return NextResponse.json({error:"ابتدا گفتگو را آغاز کنید."},{status:409});
      const {error}=await s.from("special_order_messages").insert({special_order_id:id,role:"assistant",content});
      if(error)return NextResponse.json({error:"ارسال پیام انجام نشد."},{status:500});
      return NextResponse.json({ok:true});
    }
    if(action==="add_to_cart"){
      if(order.status!=="in_progress")return NextResponse.json({error:"ابتدا گفتگو را آغاز کنید."},{status:409});
      const productId=String(b.product_id||"").trim();
      const pricingType=String(b.pricing_type||"ml");
      const requestedMl=Number(b.size_ml);
      if(!productId||!["ml","full"].includes(pricingType))return NextResponse.json({error:"محصول یا نوع فروش نامعتبر است."},{status:400});
      const sizeMl=pricingType==="full"?100:requestedMl;
      const discountFactor:Record<number,number>={10:0,20:0,30:0.2,40:0.3,50:0.5,100:1};
      if(!Object.prototype.hasOwnProperty.call(discountFactor,sizeMl)|| (pricingType==="full"&&sizeMl!==100) || (pricingType==="ml"&&sizeMl===100))return NextResponse.json({error:"حجم باید یکی از اندازه‌های ثابت فروشگاه باشد."},{status:400});
      const [{data:p,error:productError},{data:settings,error:settingsError}]=await Promise.all([
        s.from("products").select("id,name,description,stock,image_url,discount_percent").eq("id",productId).single(),
        s.from("store_settings").select("base_price_per_ml").limit(1).maybeSingle()
      ]);
      const basePrice=Number(settings?.base_price_per_ml);
      if(productError||!p||Number(p.stock)<sizeMl)return NextResponse.json({error:"محصول انتخاب‌شده به این اندازه موجود نیست."},{status:400});
      if(settingsError||!Number.isFinite(basePrice)||basePrice<=0)return NextResponse.json({error:"قیمت پایه فروشگاه هنوز تنظیم نشده است."},{status:503});
      const productDiscount=Math.max(0,Math.min(100,Number(p.discount_percent)||0));
      const effectiveDiscount=Math.round(productDiscount*discountFactor[sizeMl]*100)/100;
      const sizes=[10,20,30,40,50,100].map(volume=>({
        id:p.id+"-"+volume,product_id:p.id,size_ml:volume,price:Math.round(basePrice*volume),
        discount_percent:Math.round(productDiscount*discountFactor[volume]*100)/100,
        stock:Math.floor(Number(p.stock||0)/volume),is_active:true
      }));
      const unitPrice=Math.round(Math.round(basePrice*sizeMl)*(1-effectiveDiscount/100));
      const cartItem={...p,price:Math.round(basePrice*100),price_per_ml:basePrice,full_size_ml:100,
        discount_percent:productDiscount,discount_start:null,discount_end:null,per_ml_discount_percent:0,
        quantity:1,size_ml:sizeMl,pricing_type:pricingType,unit_price:unitPrice,categories:[],category_ids:[],sizes};
      const {error:messageError}=await s.from("special_order_messages").insert({special_order_id:id,role:"assistant",content:CART_PREFIX+JSON.stringify({cartItem,order_id:id})});
      if(messageError)return NextResponse.json({error:"افزودن محصول به سبد خرید انجام نشد."},{status:500});
      const {error:statusError}=await s.from("special_orders").update({status:"completed"}).eq("id",id);
      if(statusError)return NextResponse.json({error:"محصول ثبت شد اما بستن درخواست انجام نشد. با پشتیبانی تماس بگیرید."},{status:500});
      return NextResponse.json({ok:true});
    }
    return NextResponse.json({error:"عملیات ناشناخته است."},{status:400});
  }catch{return NextResponse.json({error:"انجام عملیات ناموفق بود."},{status:500})}
}

export async function DELETE(request:Request) {
  if (!await isAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "شناسه درخواست الزامی است." }, { status: 400 });
  const supabaseAdmin = db();
  // Delete child messages first for databases without ON DELETE CASCADE.
  const { error: messagesError } = await supabaseAdmin.from("special_order_messages").delete().eq("special_order_id", id);
  if (messagesError) return NextResponse.json({ error: "حذف پیام‌های گفتگو انجام نشد." }, { status: 500 });
  const { error } = await supabaseAdmin.from("special_orders").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "حذف درخواست انجام نشد." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
