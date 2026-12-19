import { Suspense } from "react";
import { loadResultPage } from "@/lib/api/result-page";

export default function ResultPage() {
  return (
    <Suspense fallback={null}>
      <ResultRedirect />
    </Suspense>
  );
}

async function ResultRedirect() {
  await loadResultPage();
  return null;
}
