import { getAuthenticatedUserId } from "@/lib/auth";
import { ApiError, createErrorResponse } from "@/lib/errors";
import { isQuestionOpen } from "@/lib/date";
import { createServiceRoleClient } from "@/lib/supabase/server";
import type { AnswerView, QuestionDetail } from "@/types";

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

export async function POST(request: Request, { params }: RouteContext) {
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

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ApiError("INVALID_INPUT");
    }

    if (
      typeof body !== "object" ||
      body === null ||
      Array.isArray(body) ||
      !("content" in body) ||
      typeof body.content !== "string"
    ) {
      throw new ApiError("INVALID_INPUT");
    }

    const content = body.content.trim();
    const contentLength = Array.from(content).length;
    if (contentLength < 1 || contentLength > 500) {
      throw new ApiError("INVALID_INPUT");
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
    const { data: existingAnswer, error: existingAnswerError } = await supabase
      .from("answers")
      .select("id")
      .eq("match_id", match.id)
      .eq("user_id", userId)
      .eq("day", day)
      .maybeSingle();

    if (existingAnswerError) {
      throw new Error(`Failed to check existing answer: ${existingAnswerError.message}`);
    }

    if (existingAnswer) {
      throw new ApiError("ALREADY_ANSWERED");
    }

    const { data: savedAnswer, error: insertError } = await supabase
      .from("answers")
      .insert({
        match_id: match.id,
        user_id: userId,
        day,
        content,
      })
      .select("content")
      .single();

    if (insertError?.code === "23505") {
      throw new ApiError("ALREADY_ANSWERED");
    }

    if (insertError) {
      throw new Error(`Failed to save answer: ${insertError.message}`);
    }

    const { data: partnerAnswerData, error: partnerAnswerError } = await supabase
      .from("answers")
      .select("content")
      .eq("match_id", match.id)
      .eq("user_id", partnerId)
      .eq("day", day)
      .maybeSingle();

    if (partnerAnswerError) {
      throw new Error(`Failed to load partner answer: ${partnerAnswerError.message}`);
    }

    const myAnswer: AnswerView = { content: savedAnswer.content, media: null };
    const partnerAnswer: AnswerView | null = partnerAnswerData
      ? { content: partnerAnswerData.content, media: null }
      : null;

    const response: QuestionDetail = {
      day,
      question: question.content,
      status: partnerAnswer ? "REVEALED" : "WAITING",
      myAnswer,
      partnerAnswer,
    };

    return Response.json(response, { status: 201 });
  } catch (error) {
    if (error instanceof ApiError) {
      return createErrorResponse(error.code, error.message);
    }

    console.error("Failed to submit answer:", error);
    return createErrorResponse("INTERNAL_ERROR");
  }
}
