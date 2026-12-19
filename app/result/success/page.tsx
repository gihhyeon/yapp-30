import { Suspense } from "react";
import { getPartnerNickname, loadResultPage } from "@/lib/api/result-page";
import { ResultSuccess } from "../_components/ResultSuccess";

export default function ResultSuccessPage() {
  return (
    <Suspense fallback={null}>
      <SuccessContent />
    </Suspense>
  );
}

async function SuccessContent() {
  const { match, result } = await loadResultPage("SUCCESS");
  if (!result.partner) throw new Error("상대방의 프로필을 확인하지 못했어요.");

  return <ResultSuccess nickname={await getPartnerNickname(match)} {...result.partner} />;
}
