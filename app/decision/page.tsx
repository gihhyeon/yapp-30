import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getPartnerNickname, loadResultPage } from "@/lib/api/result-page";
import { getQuestion, hasAnswered } from "@/lib/questions";
import { DecisionScreen } from "./_components/DecisionScreen";

const LAST_DAY = 24;

export default function DecisionPage() {
  return (
    <Suspense fallback={null}>
      <DecisionContent />
    </Suspense>
  );
}

async function DecisionContent() {
  const { userId, match } = await loadResultPage("NOT_DECIDED");

  const question = await getQuestion(LAST_DAY);
  if (!question?.open || !(await hasAnswered(userId, match, LAST_DAY))) {
    redirect("/calendar/24");
  }

  return <DecisionScreen nickname={await getPartnerNickname(match)} />;
}
