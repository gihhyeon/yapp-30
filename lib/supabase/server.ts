import "server-only";

import { createClient } from "@supabase/supabase-js";

/**
 * service role Supabase 클라이언트. RLS를 우회하므로 서버(Route Handler)에서만 쓴다.
 * 모든 테이블 읽기·쓰기는 이 클라이언트로 한다.
 */
export function createServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
