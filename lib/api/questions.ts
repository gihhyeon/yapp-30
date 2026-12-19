import type { AnswerView, QuestionDetail } from "@/types";

const questionErrorCodes = [
  "UNAUTHORIZED", "NOT_REGISTERED", "QUESTION_LOCKED", "NOT_MATCHED",
  "ALREADY_ANSWERED", "INVALID_MEDIA", "INVALID_INPUT", "INTERNAL_ERROR",
] as const;

type QuestionErrorCode = (typeof questionErrorCodes)[number];

export class QuestionError extends Error {
  constructor(public readonly code: QuestionErrorCode) {
    super(code);
    this.name = "QuestionError";
  }
}

type AnswerDraft = { content: string; image: File | null };

async function fetchQuestionDetail(url: string, init?: RequestInit): Promise<QuestionDetail> {
  const response = await fetch(url, init);
  if (response.ok) return response.json();

  const body = await response.json().catch(() => null);
  const code = questionErrorCodes.find((code) => code === body?.error);
  throw new QuestionError(code ?? "INTERNAL_ERROR");
}

const liveQuestionApi = {
  getQuestionDetail(day: number) {
    return fetchQuestionDetail(`/api/questions/${day}`, { cache: "no-store" });
  },
  submitAnswer(day: number, { content, image }: AnswerDraft) {
    const body = new FormData();
    if (content) body.set("content", content);
    if (image) body.set("image", image);
    return fetchQuestionDetail(`/api/questions/${day}/answers`, { method: "POST", body });
  },
};

export function questionApiFor(mock: string | string[] | undefined) {
  return mockQuestionApiFor(mock) ?? liveQuestionApi;
}

const myAnswer: AnswerView = {
  content: "여름에 혼자 떠난 제주 여행이요. 처음으로 오롯이 나를 위해 시간을 쓴 날이라 아직도 생생해요.",
  imageUrl: null,
};

const partnerAnswer: AnswerView = {
  content: "가을에 친구들과 본 노을이요. 하늘이 다 어두워질 때까지 앉아서 이런저런 이야기를 나눴어요.",
  imageUrl: null,
};

export const MAX_ANSWER_LENGTH = 500;
// 백엔드 규칙(lib/answer-input.ts)과 맞춘다: JPG·PNG, 4MB 이하
const photoTypes = ["image/jpeg", "image/png"];
const maxPhotoSize = 4 * 1024 * 1024;

export const ANSWER_PHOTO_ACCEPT = photoTypes.join(",");

export function validateAnswerPhoto(file: File): string | null {
  if (!photoTypes.includes(file.type)) return "JPG, PNG 사진만 첨부할 수 있어요.";
  if (file.size > maxPhotoSize) return "4MB 이하의 사진만 첨부할 수 있어요.";
  return null;
}

function mockPhoto(top: string, bottom: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <defs><linearGradient id="sky" x2="0%" y2="100%">
      <stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/>
    </linearGradient></defs>
    <path fill="url(#sky)" d="M0 0h640v360H0z"/>
    <circle cx="448" cy="166" r="42" fill="#fff" opacity=".55"/>
    <path d="M0 257 135 179 253 253 361 220 493 243 640 181V360H0Z" fill="#192a44" opacity=".25"/>
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const myPhoto = mockPhoto("#8fc7ca", "#e6eee2");
const partnerPhoto = mockPhoto("#8f9abf", "#f6c092");

const developmentScenarios = new Set([
  "A", "C", "D", "D24", "C_IMG", "D_IMG", "LOCKED", "NOT_MATCHED", "ALREADY_ANSWERED",
]);
const savedDetails = new Map<string, QuestionDetail>();

export function mockQuestionApiFor(scenario: string | string[] | undefined) {
  if (process.env.NODE_ENV !== "development" ||
    typeof scenario !== "string" || !developmentScenarios.has(scenario)) return null;

  function storageKey(day: number) {
    return `${scenario}:${day}`;
  }

  async function getQuestionDetail(day: number): Promise<QuestionDetail> {
    if (
      !Number.isInteger(day) || day < 1 || day > 24 ||
      scenario === "LOCKED"
    ) {
      throw new QuestionError("QUESTION_LOCKED");
    }

    if (scenario === "NOT_MATCHED") {
      throw new QuestionError("NOT_MATCHED");
    }

    const saved = savedDetails.get(storageKey(day));
    if (saved) return saved;

    const withPhotos = scenario === "C_IMG" || scenario === "D_IMG";
    const revealed = scenario === "D" || scenario === "D24" || scenario === "D_IMG";
    const waiting = scenario === "C" || scenario === "C_IMG";

    return {
      day,
      question: "올해 가장 기억에 남는\n순간은 언제였나요?",
      status: revealed ? "REVEALED" : waiting ? "WAITING" : "OPEN",
      partnerNickname: "졸린 루돌프",
      myAnswer: revealed || waiting ? { ...myAnswer, imageUrl: withPhotos ? myPhoto : null } : null,
      partnerAnswer: revealed ? { ...partnerAnswer, imageUrl: withPhotos ? partnerPhoto : null } : null,
    };
  }

  async function submitAnswer(
    day: number,
    { content, image }: AnswerDraft,
  ): Promise<QuestionDetail> {
    await new Promise<void>((resolve) => setTimeout(resolve, 250));

    const detail = await getQuestionDetail(day);
    if (detail.myAnswer) throw new QuestionError("ALREADY_ANSWERED");

    if (scenario === "ALREADY_ANSWERED") {
      savedDetails.set(storageKey(day), { ...detail, status: "WAITING", myAnswer });
      throw new QuestionError("ALREADY_ANSWERED");
    }

    const trimmed = content.trim();
    if ((!trimmed && !image) || trimmed.length > MAX_ANSWER_LENGTH) {
      throw new RangeError("500자 이하의 답변 또는 사진이 필요합니다.");
    }

    if (image) {
      const error = validateAnswerPhoto(image);
      if (error) throw new RangeError(error);
    }

    // The saved fixture owns its URL independently of the draft thumbnail.
    const imageUrl = image ? URL.createObjectURL(image) : null;

    // Two adjacent days let the same A fixture demonstrate both submit outcomes.
    const revealed = day % 2 === 1;
    const updated: QuestionDetail = {
      ...detail,
      status: revealed ? "REVEALED" : "WAITING",
      myAnswer: { content: trimmed || null, imageUrl },
      partnerAnswer: revealed ? partnerAnswer : null,
    };
    savedDetails.set(storageKey(day), updated);
    return updated;
  }

  return { getQuestionDetail, submitAnswer };
}
