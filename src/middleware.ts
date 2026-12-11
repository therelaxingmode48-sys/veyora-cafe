import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { getAll: () => req.cookies.getAll(),
      setAll: (list: { name: string; value: string; options: CookieOptions }[]) => { list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options)); } },
  });
  const { data: { user } } = await sb.auth.getUser();
  const p = req.nextUrl.pathname;
  if (!user && (p.startsWith("/dashboard") || p.startsWith("/settings") || p.startsWith("/cafe") || p.startsWith("/friends") || p.startsWith("/mod") || p.startsWith("/rooms") || p.startsWith("/agents") || p.startsWith("/workspace") || p.startsWith("/fun") || p.startsWith("/market") || p.startsWith("/billing") || p.startsWith("/admin")))
    return NextResponse.redirect(new URL("/login", req.url));
  if (user && (p === "/login" || p === "/signup"))
    return NextResponse.redirect(new URL("/dashboard", req.url));
  if (user && p !== "/login" && p !== "/signup") { const { data: banned } = await sb.rpc("is_banned"); if (banned) return NextResponse.redirect(new URL("/banned", req.url)); }
  return res;
}
export const config = { matcher: ["/dashboard/:path*", "/settings/:path*", "/cafe/:path*", "/friends/:path*", "/mod/:path*", "/rooms/:path*", "/agents/:path*", "/workspace/:path*", "/fun/:path*", "/market/:path*", "/billing/:path*", "/admin/:path*", "/login", "/signup"] };
