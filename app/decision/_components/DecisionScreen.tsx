"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { resultPath } from "@/lib/api/result-path";
import type { Choice, ResultView } from "@/types";
import { Wordmark } from "./Wordmark";
import screen from "./screen.module.css";
import styles from "./decision.module.css";

export function DecisionScreen({ nickname }: { nickname: string }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(choice: Choice) {
    if (submitting || !window.confirm("선택은 바꿀 수 없어요. 이대로 결정할까요?")) return;

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/decisions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ choice }),
      });

      if (response.ok) {
        const result: ResultView = await response.json();
        window.location.replace(resultPath[result.status]);
        return;
      }

      const body = await response.json().catch(() => null);
      switch (body?.error) {
        case "ALREADY_DECIDED":
        case "DECISION_CLOSED":
          window.location.replace("/result");
          return;
        case "DECISION_NOT_OPEN":
          window.location.replace("/calendar/24");
          return;
        case "UNAUTHORIZED":
        case "NOT_REGISTERED":
          window.location.replace("/");
          return;
        case "NOT_MATCHED":
          window.location.replace("/calendar");
          return;
        default:
          setError("선택을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
      }
    } catch {
      setError("선택을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
    }

    setSubmitting(false);
  }

  return (
    <main className={screen.screen} lang="ko">
      <header className={screen.header}>
        <Wordmark />
        <p className={screen.headline}>{nickname}님과 매칭할까요?</p>
      </header>

      <div className={styles.body}>
        <Image
          className={styles.calendar}
          src="/images/final-calendar.png"
          alt=""
          width={1254}
          height={1254}
          unoptimized
          loading="eager"
        />
        <Link href="/calendar" className={`${screen.button} ${styles.review}`}>
          질문과 답변 다시 보기
          <Image src="/images/final-chevron.svg" alt="" width={20} height={20} />
        </Link>
      </div>

      <footer className={screen.actions}>
        {error && <p role="alert">{error}</p>}
        <button
          type="button"
          className={`${screen.button} ${screen.filledButton} ${styles.accept}`}
          disabled={submitting}
          onClick={() => submit("ACCEPT")}
        >
          <span className={screen.actionLabel}>{submitting ? "선택 저장 중…" : "매칭할래요"}</span>
        </button>
        <button
          type="button"
          className={`${screen.button} ${styles.decline}`}
          disabled={submitting}
          onClick={() => submit("DECLINE")}
        >
          여기까지 할래요
        </button>
      </footer>
    </main>
  );
}
