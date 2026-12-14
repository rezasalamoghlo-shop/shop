import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
const db=()=>createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,(process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)!);
type Prefs={product_type?:string;gender?:string;target?:string;occasion?:string;gift_occasion?:string;time?:string;season?:string;longevity?:string;sillage?:string;scent?:string[];birth_month?:string;budget?:number|null;first_name?:string;last_name?:string;phone?:string;request_details?:string;_deferred?:string[];_skipped?:string[];_active_followup?:string};
const months=["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"];
const scentMap:[string,string[]][]=[["شیرین",["شیرین","وانیلی","کاراملی","میوه‌ای"]],["تند",["تند","ادویه‌ای","فلفلی"]],["خنک",["خنک","تازه","fresh"]],["ملایم",["ملایم","نرم","لطیف"]],["گرم",["گرم","عنبر","کهربا"]],["تلخ",["تلخ","bitter"]],["چوبی",["چوبی","wood","عود"]],["مرکباتی",["مرکبات","مرکباتی","citrus"]],["دریایی",["دریایی","آبی","aquatic","marine"]],["شرقی",["شرقی","oriental"]],["گلدار",["گل","گلدار","رز","یاس"]],["پودری",["پودری","پودر"]]];
const normalize=(s:string)=>s.toLowerCase().replace(/[يى]/g,"ی").replace(/[ك]/g,"ک").replace(/[ۀة]/g,"ه").replace(/[ًٌٍَُِّْ]/g,"").replace(/[\u200c\u200f]/g," ").replace(/[،؛]/g,",").replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[؟?!]+/g," ").replace(/\s+/g," ").trim();
const has=(s:string,words:string[])=>words.some(w=>normalize(s).includes(normalize(w))); const anyExact=(s:string,words:string[])=>words.some(w=>normalize(s)===normalize(w));
function extract(message:string,p:Prefs,current?:keyof Prefs){const n=normalize(message);const out:{key:keyof Prefs;value:any}[]=[];
if(has(n,["ادکلن","کولون","cologne"]))out.push({key:"product_type",value:"ادکلن"});else if(has(n,["عطر","پرفیوم","perfume"]))out.push({key:"product_type",value:"عطر"});
if(has(n,["اسپرت","مشترک","یونیسکس","unisex","برای هر دو جنس","زن و مرد","هردو","جنسیت مهم نیست"]))out.push({key:"gender",value:"اسپرت"});else if(has(n,["مرد","مردانه","مردونه","پسرونه","پسر","آقا","آقای","آقایون","شوهر","پدر","برای آقا","مخصوص آقایان","male","مذکر"]))out.push({key:"gender",value:"مردانه"});else if(has(n,["زن","زنانه","زنونه","دخترونه","دختر","خانم","خانمم","خانوم","خانومونه","بانوان","برای خانم","مخصوص خانم‌ها","همسرم","همسرم خانم","مادر","female","مونث"]))out.push({key:"gender",value:"زنانه"});
if(has(n,["خودم","برای خود","برای من","خودم میخوام","خودم میخوام","میخوام خودم استفاده کنم","مصرف خودم","برای خودم"]))out.push({key:"target",value:"خودم"});else if(has(n,["هدیه","کادو","برای هدیه","برای کادو","همسرم","همسر","شوهرم","شوهر","دوستم","دوست من","مادرم","پدرم","خواهرم","برادرم","برای همسر","برای شوهر","برای مادر","برای پدر","برای دوست","برای دیگری","برای شخص دیگر","برای یکی دیگه","برای یکی دیگر"]))out.push({key:"target",value:"هدیه/شخص دیگر"});
// Separate the perfume's intended use from the occasion for giving the gift.
const useCases:[string,string[]][]=[
["روزمره",["روزمره","روزونه","روزانه","مصرف روزانه","استفاده روزانه","مصرف روزمره","هر روز","روزهای عادی","برای هر روز","همه جا","همه‌جا","استفاده عمومی","روزانه استفاده","روز"]],
["محل کار",["محل کار","سر کار","محیط کار","اداری","محل اداره","دفتر کار","کار روزانه"]],
["دانشگاه",["دانشگاه","مدرسه","کلاس","دانشجویی"]],
["مهمانی",["مهمانی","مهمونی","دورهمی","جشن","مراسم"]],
["قرار",["قرار","دیت","قرار عاشقانه"]],
["رسمی",["رسمی","جلسه رسمی","مراسم رسمی"]],
["باشگاه",["باشگاه","ورزش","تمرین"]]
];
for(const [value,words] of useCases){if(has(n,words)){out.push({key:"occasion",value});break}}
const giftEvents:[string,string[]][]=[
["روز مادر",["روز مادر"]],["روز پدر",["روز پدر"]],["ولنتاین",["ولنتاین","روز عشق"]],["سالگرد",["سالگرد","سالگرد ازدواج"]],["تولد",["تولد","جشن تولد"]],["عروسی",["عروسی","ازدواج"]]
];
for(const [value,words] of giftEvents){if(has(n,words)){out.push({key:"gift_occasion",value});break}}

if(has(n,["صبح","ظهر","روز"]))out.push({key:"time",value:"روز"});else if(has(n,["شب","شبانه"]))out.push({key:"time",value:"شب"});
for(const x of ["بهار","تابستان","پاییز","زمستان"])if(n.includes(x)){out.push({key:"season",value:x});break} if(has(n,["بیشتر فصل","اکثر فصل","چند فصل","همه فصل","تمام فصل","فصل ها","فصل‌های","هر فصل"]))out.push({key:"season",value:"بیشتر فصل‌ها"});
const longevityText=(n.includes("ماندگاری")||current==="longevity")?n:"";if(has(longevityText,["خیلی زیاد","خیلی بالا","بسیار زیاد"]))out.push({key:"longevity",value:"خیلی زیاد"});else if(has(longevityText,["زیاد","بالا","ماندگار"]))out.push({key:"longevity",value:"زیاد"});else if(has(longevityText,["متوسط"]))out.push({key:"longevity",value:"متوسط"});else if(has(longevityText,["کم"]))out.push({key:"longevity",value:"کم"});if(current==="longevity"&&!out.some(x=>x.key==="longevity")){if(anyExact(n,["خیلی زیاد","خیلی بالا","بسیار زیاد"]))out.push({key:"longevity",value:"خیلی زیاد"});else if(anyExact(n,["زیاد","بالا","ماندگار"]))out.push({key:"longevity",value:"زیاد"});else if(anyExact(n,["متوسط"]))out.push({key:"longevity",value:"متوسط"});else if(anyExact(n,["کم","ضعیف"]))out.push({key:"longevity",value:"کم"});}
const sillageText=(n.includes("پخش بو")||n.includes("خط بو")||current==="sillage")?n:"";if(has(sillageText,["خیلی قوی","خیلی زیاد","بسیار زیاد","بسیار قوی","پخش بالا","بمب","خیلی خوب","بسیار خوب"]))out.push({key:"sillage",value:"خیلی قوی"});else if(has(sillageText,["قوی","زیاد","خوب"]))out.push({key:"sillage",value:"قوی"});else if(has(sillageText,["متوسط"]))out.push({key:"sillage",value:"متوسط"});else if(has(sillageText,["ملایم","کم"]))out.push({key:"sillage",value:"ملایم"});
if(current==="sillage"&&!out.some(x=>x.key==="sillage")){if(has(n,["خیلی قوی","خیلی زیاد","بسیار قوی"]))out.push({key:"sillage",value:"خیلی قوی"});else if(anyExact(n,["قوی","زیاد","بالا"]))out.push({key:"sillage",value:"قوی"});else if(anyExact(n,["متوسط"]))out.push({key:"sillage",value:"متوسط"});else if(anyExact(n,["ملایم","کم","ضعیف"]))out.push({key:"sillage",value:"ملایم"});}
const extraScentMap:[string,string[]][]=[["تمیز",["تمیز","صابونی","تازه از حمام","بوی حمام","لباس تمیز"]],["خاص",["خاص","خفن","جذاب","شیک","لوکس"]],["میوه‌ای",["میوه ای","میوه‌ای","میوه جات","میوه‌جات"]],["دودی",["دودی","تنباکویی","چرمی","چرم"]],["سبز",["سبز","گیاهی","علفی"]]];const scents=Array.from(new Set([...scentMap.filter(([,words])=>has(n,words)).map(([name])=>name),...extraScentMap.filter(([,words])=>has(n,words)).map(([name])=>name)]));if(scents.length)out.push({key:"scent",value:Array.from(new Set([...(p.scent||[]),...scents]))});
for(const m of months)if(n.includes(m)){out.push({key:"birth_month",value:m});break}
{
 const budgetContext=has(n,["بودجه","قیمت","هزینه","تومن","تومان","میلیون","هزار","سقف","ارزون","ارزان","گرون","گران","قیمتش"]);
 const normalizedDigits=message.replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
 const unitMatch=normalizedDigits.match(/(\d+(?:[.,]\d+)?)\s*(میلیون|ملیون|میلیارد)/);
 const thousandMatch=normalizedDigits.match(/(\d+(?:[.,]\d+)?)\s*(هزار|کا|k\b)/i);
 const nums=normalizedDigits.match(/\d{4,}/g);
 let budget:number|undefined;
 if(unitMatch)budget=Math.round(Number(unitMatch[1].replace(",","."))*(unitMatch[2]==="میلیارد"?1_000_000_000:1_000_000));
 else if(thousandMatch)budget=Math.round(Number(thousandMatch[1].replace(",","."))*1000);
 else if(nums?.length)budget=Number(nums[nums.length-1]);
 else if(budgetContext){
  const words:[string,number][]=[["پنجاه میلیون",50000000],["سی میلیون",30000000],["بیست میلیون",20000000],["ده میلیون",10000000],["پنج میلیون",5000000],["چهار میلیون",4000000],["سه میلیون",3000000],["دو میلیون",2000000],["یک میلیون",1000000],["یه میلیون",1000000],["نیم میلیون",500000],["پانصد هزار",500000],["سیصد هزار",300000],["دویست هزار",200000],["صد هزار",100000]];
  const found=words.find(([phrase])=>n.includes(phrase));if(found)budget=found[1];
 }
 if(budget!==undefined&&Number.isFinite(budget)&&budget>0&&(budgetContext||current==="budget"))out.push({key:"budget",value:budget});
}
return out}
const order=["product_type","gender","scent","longevity","sillage","budget"] as (keyof Prefs)[];
const questions:Record<string,string>={product_type:"اول مشخص کنیم: عطر می‌خواهید یا ادکلن؟",gender:"برای چه جنسیتی می‌خواهید؟ مردانه، زنانه یا اسپرت (مشترک برای زن و مرد)؟",longevity:"ماندگاری را چطور می‌پسندید؟ کم، متوسط، زیاد یا خیلی زیاد؟",sillage:"پخش بو را چطور می‌پسندید؟ ملایم، متوسط، قوی یا خیلی قوی؟",scent:"چه رایحه‌ای دوست دارید؟ شیرین، تند، خنک، ملایم، گرم، تلخ، چوبی، مرکباتی، دریایی، شرقی، گلدار یا پودری.",budget:"بودجه حدودی دارید؟ اگر محدودیتی ندارید فقط بگویید «فرقی ندارد»."};
const nextKey=(p:Prefs)=>order.find(k=>(p[k]===undefined||p[k]==="")&&!(p._skipped||[]).includes(String(k)))||null;
const canDefer=(m:string)=>has(normalize(m),["فرقی ندارد","فرقی نداره","فرقی نمی‌کند","تفاوتی ندارد","مهم نیست","هرچی","هر کدام","هرکدوم","نمی‌دونم","نمیدونم","هنوز نمی‌دانم","مطمئن نیستم","بعداً","بعدا","نمی‌دانم","اختیاری"]);
const followupQuestions:Record<string,string>={
 product_type:"راستی درباره نوع عطر هنوز انتخاب مشخصی نداریم. عطر می‌خواهید یا ادکلن؟ اگر تفاوتی برایتان ندارد، بگویید «فرقی ندارد» تا همین‌طور ثبت کنم.",
 gender:"یک نکته را هنوز مشخص نکردیم: رایحه مردانه، زنانه یا اسپرتِ مشترک برای هر دو را ترجیح می‌دهید؟ اگر برایتان مهم نیست، بگویید «فرقی ندارد».",
 target:"راستی عطر را برای خودتان می‌خواهید یا برای شخص دیگری؟ اگر فرقی ندارد، می‌توانم این مورد را نادیده بگیرم.",
 occasion:"برای اینکه پیشنهاد دقیق‌تر شود، بیشتر کجا از عطر استفاده می‌کنید: روزمره، محل کار، دانشگاه یا مهمانی؟ اگر موقعیت خاصی ندارید، بگویید «فرقی ندارد».",
 gift_occasion:"راستی مناسبت هدیه را نگفتید. برای تولد، سالگرد، ولنتاین یا مناسبت دیگری است؟ اگر مناسبت خاصی نیست، بگویید «فرقی ندارد».",
 time:"یک مورد کوچک باقی مانده: عطر را بیشتر روز استفاده می‌کنید یا شب؟ اگر هر دو یا فرقی ندارد، همین را بگویید.",
 season:"برای فصل استفاده، ترجیح خاصی دارید؟ بهار، تابستان، پاییز، زمستان یا بیشتر فصل‌ها؟ اگر فرقی ندارد، بگویید.",
 longevity:"ماندگاری را ترجیح می‌دهید کم، متوسط، زیاد یا خیلی زیاد باشد؟ اگر برایتان مهم نیست، بگویید «فرقی ندارد».",
 sillage:"پخش بو را ملایم، متوسط، قوی یا خیلی قوی می‌پسندید؟ اگر حساسیتی ندارید، بگویید «فرقی ندارد».",
 scent:"راستی سبک رایحه را مشخص نکردیم. شیرین، تلخ، خنک، گرم، چوبی، گلی یا سبک دیگری؟ اگر انتخاب خاصی ندارید، بگویید «فرقی ندارد».",
 birth_month:"اگر دوست دارید، ماه تولدتان را هم برای پیشنهاد دقیق‌تر بگویید؛ اگر مایل نیستید یا مهم نیست، بگویید «فرقی ندارد».",
 budget:"برای بودجه محدودیتی دارید؟ می‌توانید مبلغ حدودی بگویید یا اگر محدودیتی ندارید بگویید «فرقی ندارد»."
};
const intent=(m:string)=>{const n=normalize(m);if(has(n,["آدرس","نشانی","کجا هستید","لوکیشن","کجایید","موقعیت فروشگاه"]))return"address";if(has(n,["اینستا","اینستاگرام","پیج","تلگرام","واتساپ","روبیکا","آپارات","شبکه اجتماعی"]))return"social";if(has(n,["شماره تماس","پشتیبانی","تماس","با شما حرف بزنم","ارتباط با کارشناس"]))return"support";if(has(n,["محصولات","چه عطرهایی","چه ادکلن‌هایی","چی دارید","چه چیزایی دارید","چه چیزهایی دارید","موجود دارید","قیمت","لیست عطر","کاتالوگ"]))return"catalog";if(has(n,["سلام","درود","وقت بخیر","خسته نباشید"]))return"greeting";return"other"};
async function info(s:any){const {data}=await s.from("store_settings").select("address,support_phone,social_links").limit(1).maybeSingle();return data||{}}
function recommend(products:any[],p:Prefs){const aliases:Record<string,string[]>={"عطر":["عطر","پرفیوم","perfume","edp"],"ادکلن":["ادکلن","کولون","cologne","edt"],"اسپرت":["اسپرت","مشترک","unisex","یونیسکس"],"مردانه":["مردانه","مردونه","men","male"],"زنانه":["زنانه","زنونه","women","female"],"خیلی زیاد":["خیلی زیاد","بسیار زیاد","long lasting","strong"],"زیاد":["زیاد","بالا","ماندگار","long lasting"],"خیلی قوی":["خیلی قوی","بسیار قوی","پخش بالا","strong"],"قوی":["قوی","زیاد","strong"],"تلخ":["تلخ","bitter"],"چوبی":["چوبی","woody","wood","عود","oud"]};const terms=(v:string)=>aliases[v]||[v];return products.filter(x=>Number(x.stock)>0).map(x=>{const profile=x.fragrance_profile&&typeof x.fragrance_profile==="object"?Object.values(x.fragrance_profile).join(" "):"";const text=normalize([x.name,x.description,profile].filter(Boolean).join(" "));let score=0;const add=(v:string|undefined,w:number)=>{if(v&&terms(v).some(t=>text.includes(normalize(t))))score+=w};add(p.product_type,8);add(p.gender,8);add(p.longevity,7);add(p.sillage,7);add(p.season,4);add(p.occasion,2);add(p.birth_month,2);for(const z of p.scent||[])add(z,12);if(typeof p.budget==="number"){const price=Number(x.price);if(price<=p.budget)score+=5;else if(price<=p.budget*1.1)score+=1;else score-=4}return {...x,score}}).sort((a,b)=>b.score-a.score).slice(0,3)}
const money=(n:number)=>new Intl.NumberFormat("fa-IR").format(Math.round(n))+" تومان";
export const runtime="edge";
export async function POST(request:Request){try{
 const b=await request.json();
 const message=String(b.message||"").trim();
 if(!message)return NextResponse.json({error:"پیام خالی است."},{status:400});
 const visitorId=String(b.visitor_id||"").trim();
 const prefs:Prefs=(b.preferences&&typeof b.preferences==="object"?b.preferences:{}) as Prefs;
 const specialAction=String(b.special_action||"");
 if(specialAction==="create"){
  if(!visitorId)return NextResponse.json({error:"شناسه کاربر الزامی است."},{status:400});
  const firstName=String(b.first_name||"").trim(),lastName=String(b.last_name||"").trim(),phone=String(b.phone||"").trim();
  if(!firstName||!lastName||!phone)return NextResponse.json({error:"نام، نام خانوادگی و شماره تماس را کامل وارد کنید."},{status:400});
  const s=db();
  const {data:activeOrder}=await s.from("special_orders").select("id").eq("visitor_id",visitorId).in("status",["pending","in_progress"]).order("created_at",{ascending:false}).limit(1).maybeSingle();
  if(activeOrder)return NextResponse.json({error:"درخواست عطر ویژه شما هنوز در حال بررسی است. تا تعیین تکلیف آن نمی‌توانید درخواست جدیدی ثبت کنید."},{status:409});
  const {data:order,error}=await s.from("special_orders").insert({visitor_id:visitorId,first_name:firstName,last_name:lastName,phone,preferences:prefs,notes:String(b.request_details||prefs.request_details||"ثبت‌شده از فرم درخواست عطر ویژه").trim().slice(0,2000),status:"pending"}).select("id").single();
  if(error||!order)throw new Error("special_order_create_failed");
  return NextResponse.json({order_id:order.id,reply:"",done:true,special_order_created:true,preferences:{...prefs,first_name:firstName,last_name:lastName,phone}});
 }

 if(visitorId){
  const {data:activeOrder}=await db().from("special_orders").select("id,status").eq("visitor_id",visitorId).in("status",["pending","in_progress"]).order("created_at",{ascending:false}).limit(1).maybeSingle();
  if(activeOrder)return NextResponse.json({order_id:activeOrder.id,reply:activeOrder.status==="pending"?"درخواست عطر ویژه شما ثبت شده و در انتظار شروع گفتگو توسط کارشناس است. تا آن زمان امکان ارسال پیام جدید به مشاور وجود ندارد.":"گفتگوی شما با کارشناس عطر کهکشان فعال است. لطفاً پیام خود را در بخش گفتگوی مستقیم با کارشناس ارسال کنید.",done:true,locked:true,status:activeOrder.status});
 }
 const n=normalize(message);
 if(b.special_confirm===true&&has(n,["بله","آره","اره","حتماً","حتما","ثبت کن","سفارش ویژه","سفارش عطر ویژه"])){
  return NextResponse.json({order_id:String(b.order_id||""),reply:"حتماً. برای ثبت سفارش ویژه، نام، نام خانوادگی و شماره تماس خود را وارد کنید.",done:false,needs_special_form:true,preferences:prefs});
 }
 const it=intent(message);
 const activeFollowup=String(prefs._active_followup||"");
 const current=(activeFollowup?activeFollowup:nextKey(prefs)) as keyof Prefs|null;
 if(it==="address"||it==="social"||it==="support"){
  const x=await info(db());let reply="";
  if(it==="address")reply=x.address?"آدرس عطر کهکشان: "+x.address:"آدرس هنوز ثبت نشده است.";
  if(it==="support")reply=x.support_phone?"شماره پشتیبانی: "+x.support_phone:"شماره پشتیبانی هنوز ثبت نشده است.";
  if(it==="social")reply=Array.isArray(x.social_links)&&x.social_links.length?x.social_links.map((z:any)=>z?.name&&z?.url?z.name+": "+z.url:"").filter(Boolean).join("\n"):"پیج‌ها هنوز ثبت نشده‌اند.";
  return NextResponse.json({order_id:String(b.order_id||""),reply,done:false,intent:it,preferences:prefs});
 }
 if(it==="catalog"){
  const {data}=await db().from("products").select("name,description,price,stock,full_size_ml,price_per_ml,per_ml_discount_percent,discount_percent,product_sizes(size_ml,price,discount_percent,stock,is_active)").order("created_at",{ascending:false}).limit(12);
  const rows=(data||[]).filter((x:any)=>Number(x.stock)>0);
  const reply=rows.length?"محصولات موجود فعلی:\n"+rows.map((x:any)=>"• "+x.name+" | "+money(Number(x.price))+" | "+String(x.description||"بدون توضیحات")).join("\n\n"):"در حال حاضر محصول موجودی ثبت نشده است.";
  return NextResponse.json({order_id:String(b.order_id||""),reply,done:false,intent:it,preferences:prefs});
 }
 const extracted=extract(message,prefs,current||undefined);
 // A greeting can be part of a complete request. Parse the entire message first,
 // then greet only when the message contains no usable perfume preferences.
 if(it==="greeting"&&!Object.keys(prefs).length&&extracted.length===0)return NextResponse.json({order_id:String(b.order_id||""),reply:"به عطر کهکشان خوش آمدید ✦\nمن سلیقه شما را دقیق تحلیل می‌کنم. اول بگویید عطر می‌خواهید یا ادکلن؟",done:false,intent:"greeting",preferences:prefs});
 const currentAnswer=Boolean(current&&extracted.some(x=>x.key===current));
 const deferred=[...(prefs._deferred||[])];
 const skipped=[...(prefs._skipped||[])];
 if(current&&it!=="greeting"){
  if(canDefer(message)){
   // "فرقی ندارد" means the field is optional, not unanswered. Never ask it again.
   prefs._deferred=deferred.filter(k=>k!==String(current));
   prefs._skipped=Array.from(new Set([...skipped,String(current)]));
   delete prefs._active_followup;
  }else if(activeFollowup){
   if(currentAnswer){
    prefs._deferred=deferred.filter(k=>k!==String(current));
    prefs._skipped=skipped.filter(k=>k!==String(current));
   }else{
    // A differently phrased second attempt is the last attempt. Do not repeat it again.
    prefs._deferred=deferred.filter(k=>k!==String(current));
    prefs._skipped=Array.from(new Set([...skipped,String(current)]));
   }
   delete prefs._active_followup;
  }else if(!currentAnswer){
   // Skip unclear answers once instead of asking the same question again later.
   prefs._deferred=deferred.filter(k=>k!==String(current));
   prefs._skipped=Array.from(new Set([...skipped,String(current)]));
  }
 }
 for(const x of extracted){if(x.key==="scent")prefs.scent=x.value;else prefs[x.key]=x.value}
 if(prefs.target==="خودم"){
  prefs._deferred=(prefs._deferred||[]).filter(k=>k!=="gift_occasion");
  prefs._skipped=Array.from(new Set([...(prefs._skipped||[]),"gift_occasion"]));
 }else if(prefs.target==="هدیه/شخص دیگر"){
  prefs._skipped=(prefs._skipped||[]).filter(k=>k!=="gift_occasion");
 }
 const next=nextKey(prefs);
 if(next)return NextResponse.json({order_id:String(b.order_id||""),reply:questions[next],done:false,intent:it,preferences:prefs});
 // Do not revisit unanswered fields from this or older sessions.
 prefs._deferred=[];delete prefs._active_followup;
 const s=db();
 const {data:products}=await s.from("products").select("id,name,description,price,stock,image_url,fragrance_profile,discount_percent,full_size_ml,price_per_ml,per_ml_discount_percent,product_sizes(size_ml,price,discount_percent,stock,is_active)").gt("stock",0).limit(100);
 let picks=recommend(products||[],prefs);if(picks.length&&picks[0].score<25)picks=[];
 const pickText=picks.length?picks.map((x:any,i:number)=>(i+1)+". "+x.name+" | "+money(x.price)+" | "+String(x.description||"بدون توضیحات")+" | تناسب تقریبی "+Math.min(99,70+x.score)+"٪").join("\n\n"):"در حال حاضر محصول کاملاً منطبق و موجود پیدا نشد.";
 const reply=picks.length?"پروفایل رایحه شما کامل شد. ✦\n\nانتخاب‌های پیشنهادی:\n"+pickText+"\n\nدلیل انتخاب: "+[prefs.product_type,prefs.gender,(prefs.scent||[]).join("، "),prefs.season,prefs.occasion].filter(Boolean).join("، "):"با این مشخصات، در موجودی فعلی گزینه‌ای که به اندازه کافی با سلیقه شما مطابقت داشته باشد پیدا نکردم. ✦\n\nاگر مایل باشید، می‌توانید از بخش «سفارش عطر ویژه» درخواستتان را ثبت کنید تا کارشناس آن را بررسی کند.\n\nآیا می‌خواهید سفارش ویژه ثبت کنید؟";
 return NextResponse.json({order_id:String(b.order_id||""),reply,done:Boolean(picks.length),needs_special_confirmation:!picks.length,intent:"recommendation",preferences:prefs,recommendations:picks.map((x:any)=>({id:x.id,name:x.name,description:x.description,price:x.price,image_url:x.image_url,discount_percent:x.discount_percent,full_size_ml:x.full_size_ml,price_per_ml:x.price_per_ml,per_ml_discount_percent:x.per_ml_discount_percent,sizes:x.product_sizes||[],score:x.score}))});
}catch{return NextResponse.json({error:"در پردازش پیام مشکلی پیش آمد. لطفاً دوباره تلاش کنید."},{status:500})}}