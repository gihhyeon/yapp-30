import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { QuestionError, questionApiFor } from "@/lib/api/questions";
import { getKstDecemberDay } from "@/lib/kst-day";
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
  const { getQuestionDetail } = questionApiFor(mock);
  const detail = await getQuestionDetail(/^\d{1,2}$/.test(day) ? Number(day) : NaN)
    .catch((error: unknown) => {
      if (error instanceof QuestionError &&
        (error.code === "QUESTION_LOCKED" || error.code === "NOT_MATCHED")) {
        redirect("/calendar");
      }
      throw error;
    });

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
