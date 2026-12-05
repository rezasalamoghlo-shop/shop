import type {Metadata} from "next";
import "./globals.css";
import LiveAdminStats from "@/app/components/live-admin-stats";
import { createClient } from "@supabase/supabase-js";

const siteUrl="https://perfume-galaxy.ir";
const siteName="عطر کهکشان";
const siteTitle=siteName;
const siteDescription="عطر کهکشان؛ فروشگاه تخصصی عطر و ادکلن با امکان خرید میلی یا بطری کامل، بررسی رایحه‌ها و دریافت مشاوره هوشمند برای انتخاب عطر مناسب.";

export async function generateMetadata(): Promise<Metadata> {
  // Enamad requires this exact homepage title during verification. Keep it as a safe fallback even if the settings read fails.
  let homepageTitle = "52738848";
  try {
    const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (baseUrl && serviceKey) {
      const supabase = createClient(baseUrl, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        global: {
          fetch: (input, init) => fetch(input, { ...init, cache: "no-store" })
        }
      });
      const { data, error } = await supabase
        .from("store_settings")
        .select("homepage_title_override")
        .limit(1)
        .maybeSingle();
      if (!error && typeof data?.homepage_title_override === "string" && data.homepage_title_override.trim()) {
        homepageTitle = data.homepage_title_override.trim();
      } else if (error) {
        console.error("Unable to read Enamad homepage title override:", error.message);
      }
    }
  } catch (error) {
    console.error("Unable to generate Enamad homepage title:", error);
  }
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
