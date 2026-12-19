import { NextResponse } from "next/server";

// PLANNING.md 8장 에러 코드. 코드를 추가하면 PLANNING.md 표도 같이 고친다.
const ERRORS = {
  UNAUTHORIZED: { status: 401, message: "로그인이 필요해요." },
  NOT_REGISTERED: { status: 403, message: "개인정보를 먼저 등록해 주세요." },
  ALREADY_REGISTERED: { status: 409, message: "이미 등록했어요." },
  NOT_MATCHED: { status: 409, message: "아직 상대방을 찾는 중이에요." },
  QUESTION_LOCKED: { status: 403, message: "아직 열리지 않은 질문이에요." },
  ALREADY_ANSWERED: { status: 409, message: "이미 답변한 질문이에요." },
  DECISION_NOT_OPEN: { status: 403, message: "24일 질문에 답변한 뒤에 선택할 수 있어요." },
  ALREADY_DECIDED: { status: 409, message: "이미 최종 선택을 했어요." },
  DECISION_CLOSED: { status: 403, message: "최종 선택이 마감됐어요." },
  INVALID_INPUT: { status: 400, message: "입력값을 확인해 주세요." },
  INVALID_MEDIA: { status: 400, message: "4MB 이하의 JPG·PNG 사진만 올릴 수 있어요." },
  INTERNAL_ERROR: { status: 500, message: "잠시 후 다시 시도해 주세요." },
} as const;

export type ErrorCode = keyof typeof ERRORS;

/** 실패 응답 `{ error, message }` */
export function errorResponse(code: ErrorCode, message?: string) {
  const { status, message: defaultMessage } = ERRORS[code];
  return NextResponse.json({ error: code, message: message ?? defaultMessage }, { status });
}
