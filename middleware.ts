import {NextRequest,NextResponse} from "next/server";

const canonicalHost="perfume-galaxy.ir";
const redirectHosts=new Set(["www.perfume-galaxy.ir","shop-gamma-wheat.vercel.app"]);
const verificationFile="/google69888fc2c4db9c97.html";

export function middleware(request:NextRequest){
  const host=(request.headers.get("host")||"").split(":")[0].toLowerCase();
  if(!redirectHosts.has(host))return NextResponse.next();

  // Keep the legacy Search Console HTML verification endpoint reachable.
  if(host==="shop-gamma-wheat.vercel.app"&&request.nextUrl.pathname===verificationFile)return NextResponse.next();

  const destination=new URL(request.nextUrl.pathname+request.nextUrl.search,"https://"+canonicalHost);
  return NextResponse.redirect(destination,308);
}

export const config={
  matcher:["/:path*"]
};
