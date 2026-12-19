import { NextResponse } from "next/server";

export const API_ERROR_STATUS = {
  UNAUTHORIZED: 401,
  NOT_REGISTERED: 403,
  ALREADY_REGISTERED: 409,
  NOT_MATCHED: 409,
  QUESTION_LOCKED: 403,
  ALREADY_ANSWERED: 409,
  DECISION_NOT_OPEN: 403,
  ALREADY_DECIDED: 409,
  DECISION_CLOSED: 403,
  INVALID_INPUT: 400,
  INTERNAL_ERROR: 500,
} as const;

export type ApiErrorCode = keyof typeof API_ERROR_STATUS;

const API_ERROR_MESSAGES: Record<ApiErrorCode, string> = {
  UNAUTHORIZED: "로그인이 필요합니다.",
  NOT_REGISTERED: "회원 정보를 먼저 등록해 주세요.",
  ALREADY_REGISTERED: "이미 회원 정보를 등록했습니다.",
  NOT_MATCHED: "아직 매칭 상대가 없습니다.",
  QUESTION_LOCKED: "아직 열리지 않은 질문입니다.",
  ALREADY_ANSWERED: "이미 답변한 질문입니다.",
  DECISION_NOT_OPEN: "아직 최종 선택을 할 수 없습니다.",
  ALREADY_DECIDED: "이미 최종 선택을 완료했습니다.",
  DECISION_CLOSED: "최종 선택 기간이 종료되었습니다.",
  INVALID_INPUT: "입력값을 확인해 주세요.",
  INTERNAL_ERROR: "잠시 후 다시 시도해 주세요.",
};

export class ApiError extends Error {
  readonly code: ApiErrorCode;

  constructor(code: ApiErrorCode, message: string = API_ERROR_MESSAGES[code]) {
    super(message);
    this.name = "ApiError";
    this.code = code;
  }
}

export function createErrorResponse(
  code: ApiErrorCode,
  message: string = API_ERROR_MESSAGES[code],
): NextResponse {
  return NextResponse.json(
    { error: code, message },
    { status: API_ERROR_STATUS[code] },
  );
}
