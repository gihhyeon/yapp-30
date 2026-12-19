// 공용 타입 (PLANNING.md 8장). 프론트와 API가 같이 쓴다.

export type DayStatus = "LOCKED" | "OPEN" | "WAITING" | "REVEALED";

export interface CalendarDay {
  day: number;
  status: DayStatus;
}

export interface AnswerView {
  /** 텍스트 답변. 사진만 보냈으면 null */
  content: string | null;
  /** 사진의 서명 URL(1시간 유효). 사진이 없으면 null */
  imageUrl: string | null;
}

export interface QuestionDetail {
  day: number;
  question: string;
  /** 상대 닉네임 (형용사 + 크리스마스 단어). 매칭 상대에게는 항상 공개 */
  partnerNickname: string;
  status: Exclude<DayStatus, "LOCKED">;
  myAnswer: AnswerView | null;
  /** 내 답변이 없으면 상대가 답했어도 항상 null */
  partnerAnswer: AnswerView | null;
}

export type Choice = "ACCEPT" | "DECLINE";

/** 최종 결과. DB에 저장하지 않고 decisions와 마감으로 계산 (PLANNING.md 6장 "결과") */
export type ResultStatus = "NOT_DECIDED" | "PENDING" | "SUCCESS" | "FAILED";

/** GET /api/result, POST /api/decisions 응답 */
export interface ResultView {
  status: ResultStatus;
  /** 마감 시각(ISO). 시연 모드면 null */
  deadline: string | null;
  /** SUCCESS일 때만 있음. 입력하지 않은 연락처는 null */
  partner?: { name: string; phone: string | null; instagram: string | null };
}
