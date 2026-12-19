import "server-only";

import { isQuestionOpen } from "@/lib/date";
import { getActiveMatch, type ActiveMatch } from "@/lib/match";
import { createServiceClient } from "@/lib/supabase/server";
import type { AnswerView, CalendarDay, DayStatus, QuestionDetail } from "@/types";

/** 답변 사진 버킷 (비공개). 보기는 서명 URL로만. */
export const ANSWER_IMAGE_BUCKET = "answer-images";
const SIGNED_URL_TTL_SECONDS = 60 * 60;

type AnswerRow = { user_id: string; content: string | null; image_path: string | null };

/** URL의 [day]를 1~24 정수로. 아니면 null. */
export function parseDay(raw: string): number | null {
  if (!/^\d{1,2}$/.test(raw)) return null;
  const day = Number(raw);
  return day >= 1 && day <= 24 ? day : null;
}

/** give-to-get 상태. 내 답변이 없으면 상대가 답했어도 OPEN (상대 답변 여부를 드러내지 않음). */
function statusOf(mine: boolean, partner: boolean): Exclude<DayStatus, "LOCKED"> {
  if (!mine) return "OPEN";
  return partner ? "REVEALED" : "WAITING";
}

/** 1~24일 칸 상태 */
export async function getCalendar(userId: string, match: ActiveMatch): Promise<CalendarDay[]> {
  const db = createServiceClient();
  const [questions, answers] = await Promise.all([
    db.from("daily_questions").select("day, open_at").order("day"),
    db.from("answers").select("user_id, day").eq("match_id", match.matchId),
  ]);
  if (questions.error) throw questions.error;
  if (answers.error) throw answers.error;

  const answered = new Set(answers.data.map((a) => `${a.user_id}:${a.day}`));
  return questions.data.map(({ day, open_at }) => ({
    day,
    status: isQuestionOpen(open_at)
      ? statusOf(answered.has(`${userId}:${day}`), answered.has(`${match.partnerId}:${day}`))
      : "LOCKED",
  }));
}

/** 질문 문구와 열림 여부. 없는 날짜면 null. */
export async function getQuestion(day: number): Promise<{ content: string; open: boolean } | null> {
  const { data, error } = await createServiceClient()
    .from("daily_questions")
    .select("content, open_at")
    .eq("day", day)
    .maybeSingle();
  if (error) throw error;
  return data && { content: data.content, open: isQuestionOpen(data.open_at) };
}

/** 일자 검사 → 매칭 → 질문 열림 → 상세. GET route와 서버 페이지가 같이 쓴다. */
export async function loadQuestionDetail(userId: string, rawDay: string): Promise<
  | { ok: true; detail: QuestionDetail }
  | { ok: false; code: "INVALID_INPUT" | "NOT_MATCHED" | "QUESTION_LOCKED" }
> {
  const day = parseDay(rawDay);
  if (day === null) return { ok: false, code: "INVALID_INPUT" };

  const match = await getActiveMatch(userId);
  if (!match) return { ok: false, code: "NOT_MATCHED" };

  const question = await getQuestion(day);
  if (!question?.open) return { ok: false, code: "QUESTION_LOCKED" };

  return { ok: true, detail: await getQuestionDetail(userId, match, day, question.content) };
}

/** 이미 답했는지 (업로드 전에 확인해서 버려질 파일을 만들지 않으려고) */
export async function hasAnswered(userId: string, match: ActiveMatch, day: number): Promise<boolean> {
  const { count, error } = await createServiceClient()
    .from("answers")
    .select("id", { count: "exact", head: true })
    .eq("match_id", match.matchId)
    .eq("user_id", userId)
    .eq("day", day);
  if (error) throw error;
  return (count ?? 0) > 0;
}

/**
 * 질문 상세. 열린 질문에만 부른다.
 * 상대 답변(과 상대 사진의 서명 URL)은 내 답변이 있을 때만 만든다.
 * 상대 닉네임은 답변 여부와 관계없이 넣는다 (이름·연락처는 넣지 않음).
 */
export async function getQuestionDetail(
  userId: string,
  match: ActiveMatch,
  day: number,
  question: string,
): Promise<QuestionDetail> {
  const db = createServiceClient();
  const [answers, partnerUser] = await Promise.all([
    db
      .from("answers")
      .select("user_id, content, image_path")
      .eq("match_id", match.matchId)
      .eq("day", day)
      .returns<AnswerRow[]>(),
    db.from("users").select("nickname").eq("id", match.partnerId).single(),
  ]);
  if (answers.error) throw answers.error;
  if (partnerUser.error) throw partnerUser.error;
  const data = answers.data;

  const mine = data.find((a) => a.user_id === userId) ?? null;
  const partner = mine ? (data.find((a) => a.user_id === match.partnerId) ?? null) : null;

  const paths = [mine?.image_path, partner?.image_path].filter((p): p is string => !!p);
  const urls = new Map<string, string>();
  if (paths.length > 0) {
    const signed = await db.storage.from(ANSWER_IMAGE_BUCKET).createSignedUrls(paths, SIGNED_URL_TTL_SECONDS);
    if (signed.error) throw signed.error;
    for (const s of signed.data) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
  }

  const view = (row: AnswerRow | null): AnswerView | null =>
    row && {
      content: row.content,
      imageUrl: row.image_path ? (urls.get(row.image_path) ?? null) : null,
    };

  return {
    day,
    question,
    partnerNickname: partnerUser.data.nickname,
    status: statusOf(!!mine, !!partner),
    myAnswer: view(mine),
    partnerAnswer: view(partner),
  };
}
