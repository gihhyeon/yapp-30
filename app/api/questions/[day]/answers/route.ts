import { randomUUID } from "node:crypto";

import { NextResponse, type NextRequest } from "next/server";

import { parseAnswerForm } from "@/lib/answer-input";
import { requireRegisteredUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { getActiveMatch } from "@/lib/match";
import {
  ANSWER_IMAGE_BUCKET,
  getQuestion,
  getQuestionDetail,
  hasAnswered,
  parseDay,
} from "@/lib/questions";
import { createServiceClient } from "@/lib/supabase/server";

// POST /api/questions/[day]/answers — 내 답변 등록 (수정 불가).
// multipart/form-data: content(텍스트, 0~500자), image(JPG·PNG, 4MB 이하, 선택). 둘 중 하나는 필수.
// 사진은 서버가 받아 비공개 버킷에 올린다 (브라우저는 Storage에 직접 접근하지 않음).
export async function POST(request: NextRequest, ctx: RouteContext<"/api/questions/[day]/answers">) {
  const user = await requireRegisteredUser();
  if (user instanceof NextResponse) return user;

  const day = parseDay((await ctx.params).day);
  if (day === null) return errorResponse("INVALID_INPUT");

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return errorResponse("INVALID_INPUT");
  }

  try {
    const match = await getActiveMatch(user.id);
    if (!match) return errorResponse("NOT_MATCHED");

    const question = await getQuestion(day);
    if (!question?.open) return errorResponse("QUESTION_LOCKED");

    const parsed = await parseAnswerForm(form);
    if (!parsed.ok) return errorResponse(parsed.error);
    const { content, image } = parsed.value;

    if (await hasAnswered(user.id, match, day)) return errorResponse("ALREADY_ANSWERED");

    const db = createServiceClient();
    const bucket = db.storage.from(ANSWER_IMAGE_BUCKET);

    let imagePath: string | null = null;
    if (image) {
      imagePath = `${match.matchId}/${day}/${user.id}/${randomUUID()}.${image.kind.ext}`;
      const { error } = await bucket.upload(imagePath, image.bytes, {
        contentType: image.kind.mimeType,
        upsert: false,
      });
      if (error) throw error;
    }

    const { error: insertError } = await db
      .from("answers")
      .insert({ match_id: match.matchId, user_id: user.id, day, content, image_path: imagePath });

    if (insertError) {
      // 답변이 저장되지 않았으면 방금 올린 사진도 지운다 (실패해도 응답에는 영향 없음)
      if (imagePath) await bucket.remove([imagePath]);
      // 동시에 두 번 제출한 경우: unique (match_id, user_id, day)
      if (insertError.code === "23505") return errorResponse("ALREADY_ANSWERED");
      throw insertError;
    }

    return NextResponse.json(await getQuestionDetail(user.id, match, day, question.content), {
      status: 201,
    });
  } catch (e) {
    console.error("POST /api/questions/[day]/answers", e);
    return errorResponse("INTERNAL_ERROR");
  }
}
