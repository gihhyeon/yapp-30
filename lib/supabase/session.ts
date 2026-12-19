import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * 로그인 세션용 Supabase 클라이언트 (publishable 키 + 쿠키).
 * 로그인 시작·콜백·로그아웃과 로그인 사용자 확인(getClaims)에만 쓴다.
 * 테이블 읽기·쓰기는 lib/supabase/server.ts의 service role 클라이언트로 한다.
 */
export async function createSessionClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Server Component에서는 쿠키를 쓸 수 없다. 세션 갱신은 proxy.ts가 맡는다.
          }
        },
      },
    },
  );
}
