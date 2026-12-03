"use client";
import {useCallback,useEffect,useState} from "react";

type Message={id?:string;role:"user"|"assistant";content:string};
const visitorKey="galaxy_visitor_id";
function getVisitorId(){let id=localStorage.getItem(visitorKey);if(!id){id=crypto.randomUUID();localStorage.setItem(visitorKey,id)}return id}
const digits=(value:string)=>value.replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g,"");

export default function SpecialPerfume({embedded=false}:{embedded?:boolean}){
 const[visitor,setVisitor]=useState("");
 const[status,setStatus]=useState("none");
 const[orderId,setOrderId]=useState("");
 const[messages,setMessages]=useState<Message[]>([]);
 const[busy,setBusy]=useState(false);
 const[error,setError]=useState("");
 const[notice,setNotice]=useState("");
 const[form,setForm]=useState({first_name:"",last_name:"",phone:"",product_type:"عطر",requested_name:"",budget:"",details:""});
 const[draft,setDraft]=useState("");

 useEffect(()=>{try{setVisitor(getVisitorId())}catch{}},[]);

 const syncConversation=useCallback(async()=>{
  if(!visitor)return;
  try{
   const response=await fetch("/api/special-order/conversation?visitor_id="+encodeURIComponent(visitor),{cache:"no-store"});
   if(!response.ok)return;
   const data=await response.json();
   const nextStatus=String(data.status||"none");
   setStatus(nextStatus);
   setOrderId(String(data.order_id||""));
   if(nextStatus==="in_progress")setMessages((data.messages||[]).map((message:any)=>({id:message.id,role:message.role==="user"?"user":"assistant",content:String(message.content||"")})));
   else setMessages([]);
   if(nextStatus==="completed")setNotice("درخواست شما به پایان رسیده است. برای ثبت درخواست تازه می‌توانید فرم را دوباره تکمیل کنید.");
   else if(nextStatus==="cancelled")setNotice("درخواست قبلی بسته شده است. در صورت تمایل، درخواست تازه‌ای ثبت کنید.");
   else if(nextStatus==="pending")setNotice("درخواست شما ثبت شده و در صف بررسی کارشناس است. پس از تأیید و شروع گفتگو، همین‌جا امکان چت فعال می‌شود.");
   else setNotice("");
  }catch{}
 },[visitor]);

 useEffect(()=>{if(!visitor)return;void syncConversation();const interval=window.setInterval(()=>void syncConversation(),6000);return()=>window.clearInterval(interval)},[visitor,syncConversation]);

 async function submitRequest(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(busy)return;
  const phone=digits(form.phone);
  if(phone.length<10||phone.length>13){setError("شماره تماس را به‌درستی وارد کنید.");return}
  if(!form.details.trim()&&!form.requested_name.trim()){setError("نام عطر موردنظر یا توضیحات درخواست را وارد کنید.");return}
  setBusy(true);setError("");
  const preferences={product_type:form.product_type,requested_name:form.requested_name.trim(),budget:form.budget.trim()||null,request_details:form.details.trim()};
  try{
   const response=await fetch("/api/special-order/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
    visitor_id:visitor||getVisitorId(),message:"ثبت درخواست عطر ویژه",special_action:"create",
    first_name:form.first_name.trim(),last_name:form.last_name.trim(),phone,
    preferences,request_details:form.details.trim()
   })});
   const data=await response.json();
   if(!response.ok)throw new Error(data?.error||"ثبت درخواست انجام نشد.");
   setOrderId(String(data.order_id||""));setStatus("pending");
   setNotice("درخواست شما با موفقیت ثبت شد. پس از بررسی و شروع گفتگو توسط ادمین، چت در همین بخش فعال می‌شود.");
   setForm({first_name:"",last_name:"",phone:"",product_type:"عطر",requested_name:"",budget:"",details:""});
   await syncConversation();
  }catch(cause){setError(cause instanceof Error?cause.message:"ارتباط برقرار نشد. دوباره تلاش کنید.")}
  finally{setBusy(false)}
 }

 async function sendMessage(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();const content=draft.trim();
  if(!content||busy||status!=="in_progress")return;
  setBusy(true);setError("");setDraft("");
  try{
   const response=await fetch("/api/special-order/conversation",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({visitor_id:visitor,content})});
   const data=await response.json();
   if(!response.ok)throw new Error(data?.error||"ارسال پیام انجام نشد.");
   await syncConversation();
  }catch(cause){setDraft(content);setError(cause instanceof Error?cause.message:"ارسال پیام انجام نشد.")}
  finally{setBusy(false)}
 }

 const canSubmit=Boolean(form.first_name.trim()&&form.last_name.trim()&&form.phone.trim()&&(form.requested_name.trim()||form.details.trim()));
 return <section id="special" className={"special-perfume"+(embedded?" special-perfume-embedded":"")} dir="rtl">
  <div className="special-copy">
   <span>درخواست اختصاصی</span>
   <h2>درخواست عطر ویژه</h2>
   <p>اگر عطر موردنظرتان در فروشگاه موجود نیست، فرم را تکمیل کنید. درخواست ابتدا توسط ادمین بررسی می‌شود و پس از تأیید، گفتگوی مستقیم در همین بخش فعال خواهد شد.</p>
   <div className="special-points"><span>ثبت مشخصات و عطر درخواستی</span><span>بررسی درخواست توسط ادمین</span><span>فعال‌شدن چت پس از پاسخ کارشناس</span></div>
  </div>
  <div className="special-chat">
   <div className="chat-head"><div><span>عطر کهکشان</span><b>{status==="pending"?"در انتظار بررسی ادمین":status==="in_progress"?"گفتگوی مستقیم با کارشناس":"فرم درخواست عطر ویژه"}</b></div></div>
   {status==="in_progress"?<>
    <div className="chat-body special-direct-messages" aria-live="polite">
     {messages.map((message,index)=><div key={message.id||index} className={message.role==="user"?"user-message":"bot-message"}>{message.content}</div>)}
     {busy&&<div className="bot-message typing">در حال ارسال پیام…</div>}
    </div>
    <form className="chat-input" onSubmit={sendMessage}>
     <input value={draft} onChange={event=>setDraft(event.target.value)} placeholder="پیام خود را برای کارشناس بنویسید…" disabled={busy}/>
     <button type="submit" disabled={busy||!draft.trim()}>ارسال پیام</button>
    </form>
   </>:status==="pending"?<>
    <div className="special-waiting" role="status"><span aria-hidden="true">◷</span><b>درخواست شما ثبت شده است</b><p>{notice||"تا زمان شروع گفتگو توسط ادمین، امکان ارسال پیام وجود ندارد."}</p><small>کد پیگیری: {orderId?orderId.slice(0,8):"در حال دریافت"}</small></div>
   </>:<>
    {notice&&<div className="special-status-note" role="status">{notice}</div>}
    <form className="special-request-form" onSubmit={submitRequest}>
     <div className="special-form-grid">
      <label>نام<input required maxLength={60} value={form.first_name} onChange={event=>setForm({...form,first_name:event.target.value})} autoComplete="given-name" placeholder="نام"/></label>
      <label>نام خانوادگی<input required maxLength={80} value={form.last_name} onChange={event=>setForm({...form,last_name:event.target.value})} autoComplete="family-name" placeholder="نام خانوادگی"/></label>
      <label>شماره تماس<input required inputMode="tel" maxLength={18} value={form.phone} onChange={event=>setForm({...form,phone:event.target.value})} autoComplete="tel" placeholder="09…"/></label>
      <label>نوع محصول<select value={form.product_type} onChange={event=>setForm({...form,product_type:event.target.value})}><option>عطر</option><option>ادکلن</option><option>فرقی ندارد</option></select></label>
      <label className="special-form-wide">نام عطر موردنظر<input maxLength={120} value={form.requested_name} onChange={event=>setForm({...form,requested_name:event.target.value})} placeholder="نام عطر یا برند موردنظر"/></label>
      <label className="special-form-wide">بودجه تقریبی<input maxLength={40} value={form.budget} onChange={event=>setForm({...form,budget:event.target.value})} placeholder="مثلاً تا ۲ میلیون تومان (اختیاری)"/></label>
      <label className="special-form-wide">توضیحات درخواست<textarea rows={4} maxLength={1600} value={form.details} onChange={event=>setForm({...form,details:event.target.value})} placeholder="رایحه، ویژگی‌ها یا توضیحاتی که به بررسی درخواست کمک می‌کند…"/></label>
     </div>
     {error&&<p className="special-form-error" role="alert">{error}</p>}
     <button type="submit" disabled={busy||!canSubmit}>{busy?"در حال ثبت درخواست…":"ثبت درخواست ویژه"}</button>
    </form>
   </>}
   {error&&status==="in_progress"&&<p className="special-form-error" role="alert">{error}</p>}
  </div>
 </section>;
}
