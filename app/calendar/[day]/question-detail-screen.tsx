"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { MAX_ANSWER_LENGTH, mockQuestionApiFor, QuestionError, questionApiFor } from "@/lib/api/questions";
import type { AnswerView, QuestionDetail } from "@/types";
import { AnswerPhotoPicker } from "./answer-photo-picker";
import { BottomAction } from "./bottom-action";
import styles from "./question-detail.module.css";

function Avatar({ person, size }: { person: "self" | "partner"; size: "large" | "small" }) {
  const src = person === "self"
    ? "/images/onboarding-avatar-green.png"
    : "/images/onboarding-avatar-red.png";

  return (
    <span aria-hidden="true" className={`${styles.avatar} ${styles[person]} ${styles[size]}`}>
      <Image src={src} alt="" width={size === "large" ? 77 : 36} height={size === "large" ? 52 : 24} />
    </span>
  );
}

function AnswerSection({
  person,
  title,
  children,
}: {
  person: "self" | "partner";
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className={styles.answerTitle}>
        <Avatar person={person} size="small" />
        {title}
      </h2>
      {children}
    </section>
  );
}

function AnswerBody({ answer, photoAlt }: { answer: AnswerView; photoAlt: string }) {
  return (
    <>
      {answer.content !== null && <p className={styles.answer}>{answer.content}</p>}
      {answer.imageUrl && (
        // Display the signed URL directly and crop to the photo card.
        // eslint-disable-next-line @next/next/no-img-element
        <img className={styles.answerPhoto} src={answer.imageUrl} alt={photoAlt} />
      )}
    </>
  );
}

function LockedAnswer({ waiting }: { waiting: boolean }) {
  return (
    <div className={styles.lockedAnswer}>
      <div className={styles.lockedBars} aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className={styles.lockedMessage}>
        <Image src="/images/question-lock.svg" alt="" width={24} height={24} />
        {waiting ? (
          <p>상대가 아직 답변하지 않았어요</p>
        ) : (
          <p>상대의 답변이 궁금하다면?<br />오늘의 질문에 답변해 주세요!</p>
        )}
      </div>
    </div>
  );
}

function questionErrorDestination(error: unknown) {
  if (!(error instanceof QuestionError)) return null;
  switch (error.code) {
    case "QUESTION_LOCKED":
    case "NOT_MATCHED":
      return "/calendar";
    case "UNAUTHORIZED":
    case "NOT_REGISTERED":
      return "/";
    default:
      return null;
  }
}

function focusAnswer(textarea: HTMLTextAreaElement | null) {
  textarea?.focus();
}

export function QuestionDetailScreen({
  initialDetail,
  isToday,
  mock,
}: {
  initialDetail: QuestionDetail;
  isToday: boolean;
  mock: string | string[] | undefined;
}) {
  const router = useRouter();
  const formId = useId();
  const [detail, setDetail] = useState(initialDetail);
  const [isWriting, setIsWriting] = useState(false);
  const [draft, setDraft] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitFailed, setSubmitFailed] = useState(false);
  const submitting = useRef(false);
  const { day, question, partnerNickname, myAnswer, partnerAnswer } = detail;
  const canDecide = day === 24 && myAnswer !== null;
  const showComposer = isWriting && myAnswer === null;
  const content = draft.trim();
  const canSubmit = (content.length > 0 || image !== null) && content.length <= MAX_ANSWER_LENGTH;

  useEffect(() => {
    const mockApi = mockQuestionApiFor(mock);
    if (!mockApi || initialDetail.myAnswer) return;

    // An earlier visit in this tab can already have submitted the fixture.
    let active = true;
    void mockApi.getQuestionDetail(initialDetail.day).then(
      (latest) => {
        if (active && latest.myAnswer) {
          setDetail((current) => current.myAnswer ? current : latest);
        }
      },
      (error: unknown) => {
        const destination = questionErrorDestination(error);
        if (active && destination) router.replace(destination);
      },
    );
    return () => { active = false; };
  }, [initialDetail, mock, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit || submitting.current || myAnswer) return;

    submitting.current = true;
    setIsSubmitting(true);
    setSubmitFailed(false);
    const { getQuestionDetail, submitAnswer } = questionApiFor(mock);

    try {
      let updated: QuestionDetail;
      try {
        updated = await submitAnswer(day, { content, image });
      } catch (error) {
        if (!(error instanceof QuestionError) || error.code !== "ALREADY_ANSWERED") {
          throw error;
        }
        updated = await getQuestionDetail(day);
      }
      setDetail(updated);
      setIsWriting(false);
      setDraft("");
      setImage(null);
    } catch (error) {
      const destination = questionErrorDestination(error);
      if (destination) router.replace(destination);
      else setSubmitFailed(true);
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <main
      className={canDecide || showComposer ? `${styles.screen} ${styles.withAction}` : styles.screen}
      data-status={detail.status}
    >
      <header className={styles.header}>
        <Link href="/calendar" className={styles.back} aria-label="캘린더로 돌아가기">
          <Image src="/images/onboarding-back-icon.svg" alt="" width={24} height={24} />
        </Link>
        <p>{isToday ? "오늘의 질문" : `12월 ${day}일의 질문`}</p>
      </header>

      <div className={styles.body}>
        <div className={styles.avatarPair}>
          <Avatar person="self" size="large" />
          <Avatar person="partner" size="large" />
        </div>

        <div>
          <h1 className={styles.question}>{question}</h1>
          <p className={styles.subtitle}>{partnerNickname}님과 {day}번째 질문 오고가는중</p>
        </div>

        <AnswerSection person="self" title="나">
          {myAnswer ? (
            <AnswerBody answer={myAnswer} photoAlt="내 답변에 첨부한 사진" />
          ) : showComposer ? (
            <form id={formId} onSubmit={handleSubmit}>
              <div className={styles.editor}>
                <textarea
                  ref={focusAnswer}
                  aria-label="내 답변"
                  maxLength={MAX_ANSWER_LENGTH}
                  onChange={(event) => setDraft(event.target.value)}
                  readOnly={isSubmitting}
                  rows={1}
                  value={draft}
                />
                <p className={styles.counter}>{content.length}/{MAX_ANSWER_LENGTH}</p>
              </div>
              <AnswerPhotoPicker disabled={isSubmitting} onSelect={setImage} />
            </form>
          ) : (
            <button className={styles.answerPrompt} type="button" onClick={() => setIsWriting(true)}>
              이곳을 눌러서 답변을 입력해 주세요.
            </button>
          )}
        </AnswerSection>
        <AnswerSection person="partner" title={partnerNickname}>
          {myAnswer && partnerAnswer ? (
            <AnswerBody answer={partnerAnswer} photoAlt={`${partnerNickname}님의 답변에 첨부된 사진`} />
          ) : (
            <LockedAnswer waiting={myAnswer !== null} />
          )}
        </AnswerSection>
      </div>

      {showComposer && (
        <BottomAction
          formId={formId}
          disabled={!canSubmit || isSubmitting}
          notice="제출하면 수정할 수 없어요"
          failed={submitFailed}
        >
          {isSubmitting ? "답변 등록 중" : "답변 등록하기"}
        </BottomAction>
      )}
      {canDecide && <BottomAction href="/decision">최종 선택하기</BottomAction>}
      {!canDecide && detail.status === "REVEALED" && (
        <p className={styles.footerNote}>지난 질문은 캘린더에서 다시 볼 수 있어요</p>
      )}
    </main>
  );
}
