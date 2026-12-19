export type DayStatus = "LOCKED" | "OPEN" | "WAITING" | "REVEALED";
export type MatchStatus = "WAITING" | "ACTIVE";
export type ResultStatus = "NOT_DECIDED" | "PENDING" | "SUCCESS" | "FAILED";
export type Choice = "ACCEPT" | "DECLINE";
export type ContactType = "PHONE" | "INSTAGRAM";
export type MediaType = "image" | "video";

export interface CalendarDay {
  day: number;
  status: DayStatus;
}

export interface AnswerView {
  content: string | null;
  media: { type: MediaType; url: string } | null;
}

export interface QuestionDetail {
  day: number;
  question: string;
  status: DayStatus;
  myAnswer: AnswerView | null;
  partnerAnswer: AnswerView | null;
}
