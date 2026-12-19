"use client";

import Image from "next/image";
import { useState } from "react";
import { ResultActions } from "./ResultActions";
import { ResultTitle } from "./ResultTitle";
import styles from "./result.module.css";

const snowflakes = [
  [320, 110, 5],
  [370, 172, 6],
  [46, 187, 5],
  [357, 249, 5],
  [63, 318, 5],
  [330, 432, 6],
  [13, 477, 5],
  [389, 540, 5],
];

export function ResultSuccess({
  nickname = "익명의 루돌프",
  name = "김루돌",
  phone = "010-1234-5678",
  instagram = "@rudolph_1225",
  onCopyAction,
}: {
  nickname?: string;
  name?: string;
  phone?: string;
  instagram?: string;
  onCopyAction?: () => void | Promise<void>;
}) {
  const [copyLabel, setCopyLabel] = useState("연락처 복사하기");
  const contacts = [
    ["이름", name],
    ["전화번호", phone],
    ["인스타아이디", instagram],
  ];

  async function copyContacts() {
    try {
      if (onCopyAction) {
        await onCopyAction();
      } else {
        await navigator.clipboard.writeText(
          contacts.map(([label, value]) => `${label}: ${value}`).join("\n"),
        );
      }
      setCopyLabel("연락처를 복사했어요");
    } catch {
      setCopyLabel("다시 복사하기");
    }
  }

  return (
    <main className={`${styles.screen} ${styles.success}`} lang="ko">
      <div className={styles.snow} aria-hidden="true">
        {snowflakes.map(([x, y, size]) => (
          <span
            key={x}
            style={{
              left: `${(x / 402) * 100}%`,
              top: y,
              width: size,
              height: size,
            }}
          />
        ))}
      </div>
      <div className={styles.content}>
        <ResultTitle
          title="Congratulations"
          message="축하합니다! 매칭에 성공했어요."
        />
        <section className={styles.card} aria-labelledby="result-profile-title">
          <header className={styles.cardHeading}>
            <div className={styles.cardDecoration}>
              <Image
                src="/images/result-rudolph.png"
                alt=""
                width={70}
                height={56}
              />
            </div>
            <h2 id="result-profile-title">{nickname}님의 정체는</h2>
          </header>
          <dl className={styles.contacts}>
            {contacts.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
      <ResultActions onCopy={copyContacts} copyLabel={copyLabel} />
    </main>
  );
}
