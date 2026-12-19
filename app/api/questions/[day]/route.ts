import { getAuthenticatedUserId } from "@/lib/auth";
import { ApiError, createErrorResponse } from "@/lib/errors";
import { isQuestionOpen } from "@/lib/date";
import { createServiceRoleClient } from "@/lib/supabase/server";
import type { AnswerView, DayStatus, QuestionDetail } from "@/types";

type RouteContext = {
  params: Promise<{ day: string }>;
};

function parseDay(dayParam: string): number {
  if (!/^\d+$/.test(dayParam)) {
    throw new ApiError("INVALID_INPUT");
  }

  const day = Number(dayParam);
  if (!Number.isInteger(day) || day < 1 || day > 24) {
    throw new ApiError("INVALID_INPUT");
  }

  return day;
}

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const userId = await getAuthenticatedUserId();
    const { day: dayParam } = await params;
    const day = parseDay(dayParam);
    const supabase = createServiceRoleClient();

    const { data: question, error: questionError } = await supabase
      .from("daily_questions")
      .select("content, open_at")
      .eq("day", day)
      .single();

    if (questionError) {
      throw new Error(`Failed to load daily question: ${questionError.message}`);
    }

    if (!isQuestionOpen(question.open_at)) {
      throw new ApiError("QUESTION_LOCKED");
    }

    const { data: user, error: userError } = await supabase
      .from("users")
      .select("id")
      .eq("id", userId)
      .maybeSingle();

    if (userError) {
      throw new Error(`Failed to load user: ${userError.message}`);
    }

    if (!user) {
      throw new ApiError("NOT_REGISTERED");
    }

    const { data: match, error: matchError } = await supabase
      .from("matches")
      .select("id, user_a_id, user_b_id")
      .or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`)
      .maybeSingle();

    if (matchError) {
      throw new Error(`Failed to load match: ${matchError.message}`);
    }

    if (!match || !match.user_b_id) {
      throw new ApiError("NOT_MATCHED");
    }

    const partnerId = match.user_a_id === userId ? match.user_b_id : match.user_a_id;
    const { data: myAnswer, error: myAnswerError } = await supabase
      .from("answers")
      .select("content")
      .eq("match_id", match.id)
      .eq("user_id", userId)
      .eq("day", day)
      .maybeSingle();

    if (myAnswerError) {
      throw new Error(`Failed to load my answer: ${myAnswerError.message}`);
    }

    let partnerAnswer: AnswerView | null = null;
    if (myAnswer) {
      const { data: answer, error: partnerAnswerError } = await supabase
        .from("answers")
        .select("content")
        .eq("match_id", match.id)
        .eq("user_id", partnerId)
        .eq("day", day)
        .maybeSingle();

      if (partnerAnswerError) {
        throw new Error(`Failed to load partner answer: ${partnerAnswerError.message}`);
      }

      if (answer) {
        partnerAnswer = { content: answer.content, media: null };
      }
    }

    const myAnswerView: AnswerView | null = myAnswer
      ? { content: myAnswer.content, media: null }
      : null;
    const status: DayStatus = !myAnswer
      ? "OPEN"
      : partnerAnswer
        ? "REVEALED"
        : "WAITING";

    const response: QuestionDetail = {
      day,
      question: question.content,
      status,
      myAnswer: myAnswerView,
      partnerAnswer,
    };

    return Response.json(response);
  } catch (error) {
    if (error instanceof ApiError) {
      return createErrorResponse(error.code, error.message);
    }

    console.error("Failed to get question detail:", error);
    return createErrorResponse("INTERNAL_ERROR");
  }
}
