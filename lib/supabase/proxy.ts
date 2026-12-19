import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// 로그인해야 들어갈 수 있는 화면 (이하 경로 포함)
const PROTECTED_PATHS = ["/calendar", "/decision", "/result"];

function isProtected(pathname: string) {
  return PROTECTED_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * 요청마다 getClaims()로 로그인 세션을 갱신하고, 갱신된 쿠키를 요청(이후 서버 코드)과 응답(브라우저) 양쪽에 싣는다.
 * 로그인하지 않은 사용자가 보호 화면에 오면 / 로 보낸다. 등록 여부는 화면이 /api/me로 확인한다.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  // createServerClient와 getClaims() 사이에 다른 코드를 넣지 않는다 (세션 갱신이 꼬일 수 있음)
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (!userId && isProtected(request.nextUrl.pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    const redirect = NextResponse.redirect(url);
    // 갱신(또는 삭제)된 세션 쿠키를 리다이렉트 응답에도 그대로 싣는다
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }

  return response;
}
