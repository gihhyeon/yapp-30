import { Suspense } from "react";
import { loadResultPage } from "@/lib/api/result-page";
import { WaitingScreen } from "./WaitingScreen";

export default function WaitingPage() {
  return (
    <Suspense fallback={null}>
      <WaitingContent />
    </Suspense>
  );
}

async function WaitingContent() {
  const { result } = await loadResultPage("PENDING");
  return <WaitingScreen deadline={result.deadline} />;
}
