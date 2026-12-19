import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { mockQuestionApiFor, QuestionError } from "@/lib/api/questions";
import { requireRegisteredUser } from "@/lib/auth";
import { getKstDecemberDay } from "@/lib/kst-day";
import { loadQuestionDetail, parseDay } from "@/lib/questions";
import { QuestionDetailScreen } from "./question-detail-screen";

export default function Page(props: PageProps<"/calendar/[day]">) {
  return (
    <Suspense fallback={null}>
      <QuestionDetailPage {...props} />
    </Suspense>
  );
}

async function QuestionDetailPage({
  params,
  searchParams,
}: PageProps<"/calendar/[day]">) {
  const [{ day }, { mock }] = await Promise.all([params, searchParams]);
  const mockApi = mockQuestionApiFor(mock);
  const detail = mockApi
    ? await mockApi.getQuestionDetail(parseDay(day) ?? NaN).catch((error: unknown) => {
      if (error instanceof QuestionError &&
        (error.code === "QUESTION_LOCKED" || error.code === "NOT_MATCHED")) {
        redirect("/calendar");
      }
      throw error;
    })
    : await loadPageQuestionDetail(day);

  await io();

  return (
    <QuestionDetailScreen
      key={`${day}:${JSON.stringify(mock)}`}
      initialDetail={detail}
      mock={mock}
      isToday={detail.day === getKstDecemberDay()}
    />
  );
}

async function loadPageQuestionDetail(day: string) {
  const user = await requireRegisteredUser();
  if (user instanceof NextResponse) {
    if (user.status === 401 || user.status === 403) redirect("/");
    throw new Error("질문 상세에서 사용자 등록 여부를 확인하지 못했어요.");
  }

  const result = await loadQuestionDetail(user.id, day);
  if (!result.ok) redirect("/calendar");
  return result.detail;
}
