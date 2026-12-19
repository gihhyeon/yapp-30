import type { Metadata } from "next";

import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "개인정보처리방침",
};

// 문의처 (개인정보 열람·삭제 요청)
const CONTACT = "fineblue.kh@gmail.com";

/**
 * 개인정보처리방침. 구글 OAuth 앱 게시(Branding의 개인정보처리방침 URL)에 필요하다.
 * 내용 기준: PLANNING.md 11장, supabase/schema.sql. 디자인은 화면 담당이 덮어써도 된다.
 */
export default function PrivacyPage() {
  return (
    <main className={styles.main}>
      <h1>개인정보처리방침</h1>
      <p>
        이 서비스는 크리스마스 기간 동안 익명 1:1 매칭과 질문 교환을 제공하며, 이를 위해 아래와 같이
        개인정보를 처리합니다.
      </p>

      <h2>1. 수집하는 항목</h2>
      <ul>
        <li>구글 계정 정보: 이름, 이메일 주소 (구글 로그인 시)</li>
        <li>직접 입력하는 정보: 이름, 전화번호 또는 인스타그램 아이디 (하나 이상)</li>
        <li>서비스 이용 중 작성하는 정보: 질문에 대한 답변(글, 사진), 최종 매칭 선택</li>
      </ul>

      <h2>2. 이용 목적</h2>
      <ul>
        <li>로그인과 본인 식별</li>
        <li>익명 1:1 매칭과 매일의 질문·답변 교환</li>
        <li>두 사람이 모두 매칭을 선택한 경우, 서로의 이름과 연락처 공개</li>
      </ul>

      <h2>3. 상대방에게 공개되는 정보</h2>
      <ul>
        <li>매칭 기간 중에는 자동으로 만들어진 닉네임과 답변만 상대방에게 보입니다.</li>
        <li>이름과 연락처는 두 사람이 모두 매칭을 선택했을 때만 상대방에게 공개됩니다.</li>
        <li>구글 이메일 주소는 어떤 경우에도 상대방에게 공개하지 않습니다.</li>
      </ul>

      <h2>4. 보관 기간과 파기</h2>
      <p>
        수집한 모든 개인정보(계정, 입력 정보, 답변과 사진, 매칭 기록)는 2026년 12월 31일에 일괄 삭제합니다.
      </p>

      <h2>5. 처리 위탁</h2>
      <ul>
        <li>Supabase: 회원·답변 데이터 저장과 로그인 처리 (데이터베이스 위치: 대한민국 서울 리전)</li>
        <li>Vercel: 웹 서비스 호스팅</li>
      </ul>

      <h2>6. 동의 거부 권리</h2>
      <p>
        개인정보 수집·이용과 매칭 성사 시 정보 공개에 동의하지 않을 수 있습니다. 다만 두 항목은 서비스
        이용에 꼭 필요하므로, 동의하지 않으면 서비스를 이용할 수 없습니다.
      </p>

      <h2>7. 문의</h2>
      <p>
        개인정보 열람·삭제 요청과 문의: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
      </p>

      <p className={styles.date}>시행일: 2026년 12월 20일</p>
    </main>
  );
}
