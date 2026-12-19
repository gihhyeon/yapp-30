import { NextResponse, type NextRequest } from "next/server";

import { requireUser } from "@/lib/auth";
import { normalizeInstagram, normalizePhone } from "@/lib/contact";
import { isDemoMode } from "@/lib/date";
import { errorResponse } from "@/lib/errors";
import { getActiveMatch } from "@/lib/match";
import { generateNickname } from "@/lib/nickname";
import { createServiceClient } from "@/lib/supabase/server";

// POST /api/users — 개인정보 등록과 매칭 (PLANNING.md 8장).
// 요청 { name, phone?, instagram?, privacyAgreed, disclosureAgreed } → 201 { nickname, matched }
// 회원 저장과 매칭은 DB 함수 register_user가 한 트랜잭션으로 처리한다.
// 이름·연락처는 응답에 넣지 않는다.
export async function POST(request: NextRequest) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error();
    body = parsed as Record<string, unknown>;
  } catch {
    return errorResponse("INVALID_INPUT", "요청 형식이 올바르지 않아요.");
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 1 || name.length > 50) {
    return errorResponse("INVALID_INPUT", "이름은 1~50자로 입력해 주세요.");
  }

  // 동의는 boolean true만 인정 ("true" 문자열 등은 거부)
  if (body.privacyAgreed !== true || body.disclosureAgreed !== true) {
    return errorResponse("INVALID_INPUT", "필수 항목에 모두 동의해 주세요.");
  }

  const phone = normalizePhone(body.phone);
  if (!phone.ok) return errorResponse("INVALID_INPUT", "전화번호 형식을 확인해 주세요.");
  const instagram = normalizeInstagram(body.instagram);
  if (!instagram.ok) return errorResponse("INVALID_INPUT", "인스타그램 아이디 형식을 확인해 주세요.");
  if (phone.value === null && instagram.value === null) {
    return errorResponse("INVALID_INPUT", "전화번호나 인스타그램 아이디 중 하나는 입력해 주세요.");
  }

  const nickname = generateNickname();
  const { error } = await createServiceClient().rpc("register_user", {
    p_user_id: user.id,
    p_name: name,
    p_phone: phone.value,
    p_instagram: instagram.value,
    p_nickname: nickname,
    p_privacy_agreed: true,
    p_disclosure_agreed: true,
    // 시연 배포에서 가입하면 시연 계정 (요청 값으로 정하지 않음)
    p_is_demo: isDemoMode(),
  });

  if (error) {
    if (error.code === "23505") return errorResponse("ALREADY_REGISTERED");
    if (error.code === "23514") return errorResponse("INVALID_INPUT");
    return errorResponse("INTERNAL_ERROR");
  }

  let matched: boolean;
  try {
    matched = (await getActiveMatch(user.id)) !== null;
  } catch {
    // 가입·매칭은 이미 끝났으므로 실패로 돌려주지 않는다. 화면은 /api/me로 다시 확인
    matched = false;
  }
  return NextResponse.json({ nickname, matched }, { status: 201 });
}
