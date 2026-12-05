import type {Metadata} from "next";
import "./globals.css";
import LiveAdminStats from "@/app/components/live-admin-stats";

const siteUrl="https://perfume-galaxy.ir";
const siteName="عطر کهکشان";
const siteTitle=siteName;
const siteDescription="عطر کهکشان؛ فروشگاه تخصصی عطر و ادکلن با امکان خرید میلی یا بطری کامل، بررسی رایحه‌ها و دریافت مشاوره هوشمند برای انتخاب عطر مناسب.";

export async function generateMetadata(): Promise<Metadata> {
  let homepageTitle = siteTitle;
  try {
    const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (baseUrl && anonKey) {
      const response = await fetch(`${baseUrl}/rest/v1/store_settings?select=homepage_title_override&limit=1`, {
        headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
        cache: "no-store"
      });
      if (response.ok) {
        const rows = await response.json();
        const override = Array.isArray(rows) ? rows[0]?.homepage_title_override : null;
        if (typeof override === "string" && override.trim()) homepageTitle = override.trim();
      }
    }
  } catch {}
  return {
  title: homepageTitle,
  description:siteDescription,
  applicationName:siteName,
  keywords:["عطر کهکشان","GALAXY Perfume","عطر","ادکلن","خرید عطر","فروشگاه عطر","خرید ادکلن","عطر اصل"],
  metadataBase:new URL(siteUrl),
  alternates:{canonical:"https://perfume-galaxy.ir/"},
  robots:{index:true,follow:true,googleBot:{index:true,follow:true}},
  icons:{
    icon:[{url:"/favicon.png",type:"image/png",sizes:"96x96"}],
    shortcut:"/favicon.png",
    apple:[{url:"/favicon.png",type:"image/png",sizes:"96x96"}]
  },
  openGraph:{
    title:siteTitle,
    description:siteDescription,
    url:siteUrl,
    siteName,
    locale:"fa_IR",
    type:"website"
  },
  twitter:{
    card:"summary",
    title:siteTitle,
    description:"خرید عطر و ادکلن به‌صورت میلی یا بطری کامل از عطر کهکشان."
  }
  };
}

const structuredData={
  "@context":"https://schema.org",
  "@graph":[
    {
      "@type":"WebSite",
      "@id":siteUrl+"/#website",
      "name":siteName,
      "alternateName":["GALAXY Perfume","perfume-galaxy.ir"],
      "url":siteUrl+"/"
    },
    {
      "@type":"Organization",
      "@id":siteUrl+"/#organization",
      "name":siteName,
      "url":siteUrl+"/",
      "logo":{
        "@type":"ImageObject",
        "url":siteUrl+"/favicon.png",
        "width":96,
        "height":96
      }
    }
  ]
};

export default function RootLayout({children}:{children:React.ReactNode}){
  return <html lang="fa" dir="rtl"><head><meta name="enamad" content="52738848"/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(structuredData)}}/><link rel="preconnect" href="https://fonts.googleapis.com"/><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/></head><body>{children}<LiveAdminStats/></body></html>;
}
