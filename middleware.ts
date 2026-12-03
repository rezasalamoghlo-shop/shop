import {NextRequest,NextResponse} from "next/server";

const canonicalHost="www.perfume-galaxy.ir";
const apexHost="perfume-galaxy.ir";
const legacyHosts=new Set(["shop-gamma-wheat.vercel.app"]);
const googleVerificationFile="/google69888fc2c4db9c97.html";
const enamadVerificationFile="/44514605.txt";

export function middleware(request:NextRequest){
  const host=(request.headers.get("host")||"").split(":")[0].toLowerCase();
  const pathname=request.nextUrl.pathname;

  // Keep verification endpoints reachable directly on the apex domain.
  if(host===apexHost){
    if(pathname===enamadVerificationFile||pathname===googleVerificationFile){
      return NextResponse.next();
    }

    // Enamad checks the apex homepage title. Serve that page directly during
    // temporary title verification instead of returning a cross-host redirect.
    if(pathname==="/"){
      return NextResponse.next();
    }

    const destination=new URL(request.nextUrl.pathname+request.nextUrl.search,"https://"+canonicalHost);
    return NextResponse.redirect(destination,308);
  }

  // Keep the legacy Search Console HTML verification endpoint reachable.
  if(legacyHosts.has(host)){
    if(pathname===googleVerificationFile)return NextResponse.next();

    const destination=new URL(request.nextUrl.pathname+request.nextUrl.search,"https://"+canonicalHost);
    return NextResponse.redirect(destination,308);
  }

  return NextResponse.next();
}

export const config={
  matcher:["/:path*"]
};
