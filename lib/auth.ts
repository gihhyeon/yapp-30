import "server-only";

import { NextResponse } from "next/server";

import { errorResponse } from "@/lib/errors";
import { createServiceClient } from "@/lib/supabase/server";
import { createSessionClient } from "@/lib/supabase/session";

export type AuthUser = { id: string; suggestedName: string | null };
export type RegisteredUser = { id: string; nickname: string };

/**
 * 로그인 사용자. getClaims()로 JWT 서명을 검증한 claims의 sub만 신뢰한다 (getSession()의 user는 쓰지 않음).
 * suggestedName은 온보딩 이름 칸 기본값(구글 이름)으로만 쓰고 권한 판단에 쓰지 않는다.
 */
export async function getAuthUser(): Promise<AuthUser | null> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;

  const meta = (claims.user_metadata ?? {}) as Record<string, unknown>;
  const name = meta.full_name ?? meta.name;
  return { id: claims.sub, suggestedName: typeof name === "string" && name ? name : null };
}

/** 로그인 필수 API용. 미로그인이면 401 UNAUTHORIZED 응답을 돌려준다. */
export async function requireUser(): Promise<AuthUser | NextResponse> {
  return (await getAuthUser()) ?? errorResponse("UNAUTHORIZED");
}

/** 개인정보 등록 필수 API용. 미로그인 401, 미등록 403 NOT_REGISTERED. */
export async function requireRegisteredUser(): Promise<RegisteredUser | NextResponse> {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { data, error } = await createServiceClient()
    .from("users")
    .select("id, nickname")
    .eq("id", user.id)
    .maybeSingle();

  if (error) return errorResponse("INTERNAL_ERROR");
  if (!data) return errorResponse("NOT_REGISTERED");
  return data;
}
