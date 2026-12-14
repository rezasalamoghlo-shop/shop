import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
function normalizeDigits(value:string){return value.replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[^0-9]/g,"")}
function normalizePhone(value:string){const digits=normalizeDigits(value);return digits.startsWith("0")?"+98"+digits.slice(1):"+"+digits}
export async function POST(r:Request){
  try{
    const b=await r.json(),token=String(b.token||""),rawPhone=String(b.phone||""),password=String(b.password||""),fullName=String(b.full_name||"").trim();
    if(!token||!rawPhone)return NextResponse.json({error:"اطلاعات ثبت‌نام کامل نیست."},{status:400});
    const phoneDigits=normalizeDigits(rawPhone);
    if(!/^09[0-9]{9}$/.test(phoneDigits))return NextResponse.json({error:"شماره تماس باید ۱۱ رقم و با ۰۹ شروع شود."},{status:400});
    if(password.length<8||!/[A-Z]/.test(password)||!/[a-z]/.test(password)||!/[!@#$%^&*()_+=.,?\-]/.test(password))return NextResponse.json({error:"رمز عبور باید حداقل ۸ کاراکتر و شامل حروف انگلیسی بزرگ و کوچک و یک علامت باشد."},{status:400});
    const phone=normalizePhone(phoneDigits);
    const loginEmail="member-"+phoneDigits+"@login.galaxy.invalid";
    const s=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,(process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)!);
    const {data:order,error:oe}=await s.from("orders").select("id,status,payment_status,phone,customer_full_name,user_id").eq("public_token",token).maybeSingle();
    if(oe||!order)return NextResponse.json({error:"سفارش پیدا نشد."},{status:404});
    if(order.payment_status!=="paid"&&order.status!=="paid")return NextResponse.json({error:"ساخت حساب فقط پس از تأیید پرداخت توسط مدیر امکان‌پذیر است."},{status:403});
    if(order.user_id)return NextResponse.json({error:"این سفارش قبلاً به یک حساب متصل شده است. از صفحه ورود استفاده کنید."},{status:409});
    if(normalizePhone(String(order.phone||""))!==phone)return NextResponse.json({error:"شماره تماس باید با شماره ثبت‌شده در سفارش یکسان باشد."},{status:403});
    const {data:created,error:ce}=await s.auth.admin.createUser({phone,email:loginEmail,email_confirm:true,password,phone_confirm:true,user_metadata:{full_name:fullName||order.customer_full_name||""}});
    if(ce||!created.user){
      const msg=String(ce?.message||"");
      if(/already|registered|exists/i.test(msg))return NextResponse.json({error:"این شماره قبلاً حساب دارد؛ از بخش ورود استفاده کنید."},{status:409});
      return NextResponse.json({error:"ساخت حساب انجام نشد. تنظیمات ورود با شماره تماس را بررسی کنید."},{status:500});
    }
    const {error:linkError}=await s.from("orders").update({user_id:created.user.id}).eq("id",order.id).is("user_id",null);
    if(linkError){await s.auth.admin.deleteUser(created.user.id);return NextResponse.json({error:"اتصال سفارش به حساب انجام نشد."},{status:500})}
    // Establish the customer session immediately using the confirmed private email alias.
    // This avoids a second user lookup and the phone-provider fallback during auto-login.
    let session:any=null;
    const publicKey=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if(publicKey){
      const auth=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,publicKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
      const {data:loginData}=await auth.auth.signInWithPassword({email:loginEmail,password});
      session=loginData.session||null;
    }
    return NextResponse.json({ok:true,phone,login_email:loginEmail,session});
  }catch{return NextResponse.json({error:"خطا در ساخت حساب کاربری."},{status:500})}
}
