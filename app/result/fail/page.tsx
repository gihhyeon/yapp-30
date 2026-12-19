import { Suspense } from "react";
import { loadResultPage } from "@/lib/api/result-page";
import { ResultFail } from "../_components/ResultFail";

export default function ResultFailPage() {
  return (
    <Suspense fallback={null}>
      <FailContent />
    </Suspense>
  );
}

async function FailContent() {
  await loadResultPage("FAILED");
  return <ResultFail />;
}
