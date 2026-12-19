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
  nickname,
  name,
  phone,
  instagram,
}: {
  nickname: string;
  name: string;
  phone: string | null;
  instagram: string | null;
}) {
  const [copyLabel, setCopyLabel] = useState("연락처 복사하기");
  const contacts: { label: string; value: string; href?: string }[] = [{ label: "이름", value: name }];
  if (phone) contacts.push({ label: "전화번호", value: phone.replace(/^(\d{3})(\d{3,4})(\d{4})$/, "$1-$2-$3") });
  if (instagram) {
    contacts.push({
      label: "인스타아이디",
      value: `@${instagram}`,
      href: `https://instagram.com/${encodeURIComponent(instagram)}`,
    });
  }

  async function copyContacts() {
    try {
      await navigator.clipboard.writeText(
        contacts.map(({ label, value }) => `${label}: ${value}`).join("\n"),
      );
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
            {contacts.map(({ label, value, href }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{href ? <a href={href}>{value}</a> : value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
      <ResultActions onCopy={copyContacts} copyLabel={copyLabel} />
    </main>
  );
}
