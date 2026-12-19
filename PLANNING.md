# 크리스마스 어드벤트 매칭 캘린더 기획 정의

> 팀 공용 기획 문서입니다. 개발 중 AI 도구에도 이 파일을 함께 넣어서 사용합니다.
> 기획이 바뀌면 이 파일을 먼저 수정하고 팀에 공유합니다.

---

## 1. 서비스 개요

12월 19일부터 24일까지 매일 질문 하나에 답하며 서로를 알아가고, 크리스마스이브에 최종 매칭 여부를 결정하는 1:1 익명 매칭 웹서비스.

| 항목 | 내용 |
|---|---|
| 운영 기간 | 12월 19일 ~ 24일 (6일) |
| 핵심 경험 | 개인정보 등록 → 익명 매칭 → 일일 질문 교환 → 최종 선택 → 프로필 카드 공개 |
| 개발 목표 | 해커톤 시간 안에 시연 가능한 웹 MVP |
| 핵심 가설 | 사용자는 자신의 답변을 공개하는 대가로 상대방의 답변을 확인하고, 매일 쌓인 호기심을 바탕으로 크리스마스이브에 매칭 여부를 결정할 것이다 |

---

## 2. 기술 스택

| 영역 | 선택 |
|---|---|
| 프레임워크 | Next.js (App Router, TypeScript) |
| DB | Supabase (PostgreSQL) |
| 서버 로직 | Next.js Route Handlers (`app/api/**/route.ts`) |
| 배포 | Vercel (프론트와 API 함께) |

### 핵심 원칙: DB 접근은 서버에서만

- **브라우저에서 Supabase를 직접 호출하지 않습니다.** 모든 읽기와 쓰기는 Next.js Route Handler를 거칩니다
- 서버에서는 `service_role` 키로 Supabase에 접근합니다
- 모든 테이블에 RLS를 켜고 정책은 만들지 않습니다. 이렇게 하면 브라우저에 노출되는 anon 키로는 아무 데이터도 읽을 수 없습니다
- 이유: 이 서비스의 핵심은 "내가 답해야 상대방 답변이 열린다"와 "매칭 성공 전까지 개인정보 비공개"입니다. 브라우저에서 DB를 직접 읽으면 개발자 도구로 이 규칙이 모두 뚫립니다

### 환경 변수

```
NEXT_PUBLIC_SUPABASE_URL=        # 공개돼도 됨
SUPABASE_SERVICE_ROLE_KEY=       # 절대 NEXT_PUBLIC_ 붙이지 않기, 서버 전용
DEMO_MODE=false                  # true면 날짜 제한 해제
```

- `SUPABASE_SERVICE_ROLE_KEY`는 Git에 올리지 않고 Vercel 환경 변수에만 등록
- service role 클라이언트는 `lib/supabase/server.ts` 한 곳에서만 만들고, 파일 맨 위에 `import "server-only"`를 넣어 클라이언트 컴포넌트에서 import되지 않게 막기

### 폴더 구조 (초안)

```
app/
  page.tsx                    # 온보딩
  calendar/page.tsx           # 캘린더 홈
  calendar/[day]/page.tsx     # 질문 상세
  decision/page.tsx           # 최종 선택
  result/page.tsx             # 결과 화면
  api/
    users/route.ts
    me/route.ts
    calendar/route.ts
    questions/[day]/route.ts
    questions/[day]/answers/route.ts
    decisions/route.ts
    result/route.ts
lib/
  supabase/server.ts          # service role 클라이언트 (server-only)
  auth.ts                     # 쿠키에서 사용자 식별
  date.ts                     # KST 날짜 계산, 시연 모드 처리
  errors.ts                   # 에러 코드 정의
types/
  index.ts                    # 공용 타입
supabase/
  schema.sql                  # 테이블, 함수, 질문 시드 데이터
```

---

## 3. 용어 정의

| 용어 | 의미 |
|---|---|
| 사용자 (User) | 개인정보를 등록한 참가자 |
| 매칭 (Match) | 두 사용자를 1:1로 연결한 단위. 6일 동안 유지됨 |
| 상대방 (Partner) | 같은 매칭에 속한 다른 사용자 |
| 일일 질문 (Daily Question) | 날짜별로 하나씩 열리는 질문. 19일부터 24일까지 총 6개 |
| 답변 (Answer) | 사용자가 일일 질문에 작성한 내용 |
| 최종 선택 (Decision) | 24일에 하는 선택. `매칭할래요(ACCEPT)` 또는 `여기까지 할래요(DECLINE)` |
| 매칭 성사 | 양쪽 모두 ACCEPT를 선택한 상태 |
| 프로필 카드 | 매칭 성사 시 서로에게 공개되는 개인정보 카드 |
| 시연 모드 | 실제 날짜와 관계없이 모든 날짜의 질문에 접근할 수 있는 모드 |

---

## 4. 핵심 사용자 플로우

### STEP 1. 개인정보 등록
- 이름, 연락처(전화번호 또는 인스타그램 ID) 등 최종 공개에 필요한 정보만 입력
- 입력한 개인정보는 매칭 성사 전까지 비공개
- 개인정보 수집과 매칭 성사 시 상대방 공개에 대한 동의 체크 필수
- 사전 질문, 취향 정보 입력 없음

### STEP 2. 익명 매칭
- 사용자 2명을 1:1로 연결 (성별 무관, 가입 순서대로)
- 상대방의 개인정보를 알 수 없는 상태로 캘린더 시작

### STEP 3. 일일 질문 교환 (19일 ~ 24일)
- 매일 새로운 질문 1개 공개
- 사용자가 오늘의 질문에 답변
- **내 답변을 등록해야 상대방의 답변을 확인할 수 있음**
- 상대방이 아직 답변하지 않았다면 대기 상태 표시
- 이전 날짜의 질문과 답변은 다시 확인 가능

### STEP 4. 최종 매칭 선택 (24일)
- 24일 질문까지 확인한 뒤 매칭 여부 선택
- `매칭할래요` / `여기까지 할래요`
- 양쪽 모두 매칭을 수락해야 최종 성사

### STEP 5. 결과 공개
- 매칭 성공: 서로의 개인정보 카드 공개
- 매칭 실패: 개인정보 비공개 유지 후 종료

---

## 5. 핵심 화면

| 번호 | 화면 | 경로 | 주요 요소 |
|---|---|---|---|
| 1 | 온보딩 | `/` | 개인정보 입력, 공개 동의 체크, 시작 버튼 |
| 2 | 캘린더 홈 | `/calendar` | 19일 ~ 24일 날짜별 질문 카드 6칸, 각 칸의 상태 표시 |
| 3 | 질문 상세 | `/calendar/[day]` | 오늘의 질문, 내 답변 입력, 상대방 답변 (잠김 / 대기 / 공개) |
| 4 | 최종 선택 | `/decision` | 지금까지의 답변 요약, 매칭할래요 / 여기까지 할래요 버튼 |
| 5 | 결과 화면 | `/result` | 성공 시 상대방 프로필 카드, 실패 시 종료 안내 |

- 매칭 대기 중인 사용자는 `/calendar` 대신 "상대방을 찾는 중" 화면을 보여줌
- 쿠키가 없는 사용자가 `/calendar` 이하에 접근하면 `/`로 이동

### 캘린더 칸 상태

| 상태 | 조건 | 표시 |
|---|---|---|
| `LOCKED` | 아직 열리지 않은 날짜 | 잠금 아이콘 |
| `OPEN` | 열렸고 내가 답변하지 않음 | 답변하기 강조 |
| `WAITING` | 내가 답변했고 상대방은 아직 | 상대방 대기 중 |
| `REVEALED` | 둘 다 답변함 | 상대방 답변 확인 가능 |

### 상대방 답변 영역 상태

| 내 답변 | 상대방 답변 | 표시 |
|---|---|---|
| 없음 | 상관없음 | "내 답변을 등록하면 상대방 답변을 볼 수 있어요" (잠김) |
| 있음 | 없음 | "상대방이 아직 답변하지 않았어요" (대기) |
| 있음 | 있음 | 상대방 답변 공개 |

---

## 6. 비즈니스 규칙

### 사용자 식별 (로그인 없음)
- 등록 시 서버가 무작위 `access_token`을 만들어 **httpOnly 쿠키**로 내려줌
- 이후 모든 API는 쿠키의 토큰으로 사용자를 찾음 (`lib/auth.ts`)
- 토큰을 URL이나 localStorage에 두지 않음
- 쿠키 설정: `httpOnly`, `secure`, `sameSite=lax`, 만료 12월 31일

### 질문 공개
- 날짜 기준은 **한국 시간(KST)**
- 해당 날짜 00:00 KST에 그 날의 질문이 열림
- 19일 질문은 서비스 시작 즉시 열림
- **Vercel 서버는 UTC로 동작**하므로, 날짜 비교는 반드시 `lib/date.ts`의 KST 함수를 통해서만 함
- 질문 공개 시각은 DB의 `open_at` (timestamptz)과 현재 시각을 비교해서 판단

### 답변
- 질문당 답변 1개, 등록 후 수정 불가
- 답변은 최대 500자
- 상대방 답변을 보려면 반드시 내 답변이 먼저 등록되어 있어야 함 (서버에서 검증)
- 조건이 안 맞으면 상대방 답변은 API 응답에 아예 포함하지 않음 (`partnerAnswer: null`)

### 최종 선택
- 24일 질문이 열린 뒤에만 선택 가능
- 선택은 한 번만 가능하고 변경 불가
- 결과는 양쪽이 모두 선택한 뒤 공개
- 결과는 `matches.status`에 저장하지 않고 `/api/result`에서 `decisions` 두 행을 읽어 매번 계산 (두 사람이 동시에 선택할 때 상태 갱신이 누락되는 경쟁 조건 방지). `matches.status`는 `WAITING`/`ACTIVE`만 사용
- 한쪽만 선택한 상태에서는 "상대방의 선택을 기다리는 중" 표시

### 결과
| 나 | 상대방 | 결과 |
|---|---|---|
| ACCEPT | ACCEPT | 매칭 성공, 서로의 프로필 카드 공개 |
| ACCEPT | DECLINE | 매칭 실패, 개인정보 비공개 |
| DECLINE | 상관없음 | 매칭 실패, 개인정보 비공개 |

- 실패 시 누가 거절했는지는 표시하지 않음 (거절당한 쪽의 상처 최소화)
- 상대방 `name`, `contact`는 매칭 성공일 때만 `/api/result` 응답에 포함

---

## 7. DB 스키마 (`supabase/schema.sql`)

```sql
create table users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact text not null,                      -- 전화번호 또는 인스타그램 ID
  nickname text not null,
  access_token text not null unique,
  consent_agreed boolean not null,
  created_at timestamptz not null default now()
);

create table matches (
  id uuid primary key default gen_random_uuid(),
  user_a_id uuid not null references users(id),
  user_b_id uuid references users(id),        -- null이면 상대방 대기 중
  status text not null default 'WAITING',     -- WAITING, ACTIVE, SUCCESS, FAILED
  created_at timestamptz not null default now()
);

create table daily_questions (
  day int primary key check (day between 19 and 24),
  content text not null,
  open_at timestamptz not null                -- 예: '2026-12-20 00:00:00+09'
);

create table answers (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references matches(id),
  user_id uuid not null references users(id),
  day int not null references daily_questions(day),
  content text not null check (char_length(content) <= 500),
  created_at timestamptz not null default now(),
  unique (match_id, user_id, day)
);

create table decisions (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references matches(id),
  user_id uuid not null references users(id),
  choice text not null check (choice in ('ACCEPT', 'DECLINE')),
  created_at timestamptz not null default now(),
  unique (match_id, user_id)
);

-- 모든 테이블 RLS 켜기 (정책 없음 = anon 키로 접근 불가)
alter table users enable row level security;
alter table matches enable row level security;
alter table daily_questions enable row level security;
alter table answers enable row level security;
alter table decisions enable row level security;
```

### 매칭 함수 (동시 등록 대비)

두 명이 거의 동시에 등록할 때 같은 대기자에게 둘 다 붙거나, 대기자가 없을 때 둘 다 새 대기 매칭을 만들어 서로 연결되지 않는 문제를 막기 위해, 매칭은 DB 함수 하나로 처리하고 서버에서 `supabase.rpc('join_match', { p_user_id })`로 호출합니다. 함수 안에서 advisory lock으로 매칭을 한 번에 하나씩만 실행합니다.

```sql
create or replace function join_match(p_user_id uuid)
returns uuid
language plpgsql
as $$
declare
  v_match_id uuid;
begin
  -- 매칭 함수는 한 번에 하나씩만 실행 (트랜잭션 끝나면 자동 해제)
  perform pg_advisory_xact_lock(hashtext('join_match'));

  -- 가장 오래 기다린 대기 매칭 하나를 가져옴
  select id into v_match_id
  from matches
  where status = 'WAITING' and user_a_id <> p_user_id
  order by created_at
  limit 1;

  if v_match_id is not null then
    update matches
    set user_b_id = p_user_id, status = 'ACTIVE'
    where id = v_match_id;
  else
    insert into matches (user_a_id) values (p_user_id)
    returning id into v_match_id;
  end if;

  return v_match_id;
end;
$$;

-- Supabase는 public 스키마 함수를 anon 키로도 호출 가능하게 열어두므로 권한 회수 (service_role만 호출)
revoke execute on function join_match(uuid) from public, anon, authenticated;
```

---

## 8. API 명세

- 모든 API는 Route Handler로 구현
- 사용자는 httpOnly 쿠키의 `access_token`으로 식별
- 응답 형식: 성공 시 데이터 JSON, 실패 시 `{ "error": "에러코드", "message": "설명" }`

| 메서드 | 경로 | 설명 |
|---|---|---|
| POST | `/api/users` | 개인정보 등록, 쿠키 발급, `join_match` 호출 |
| GET | `/api/me` | 내 닉네임, 매칭 상태 조회 |
| GET | `/api/calendar` | 19일 ~ 24일 칸별 상태 목록 |
| GET | `/api/questions/[day]` | 질문, 내 답변, 상대방 답변 (조건 충족 시) |
| POST | `/api/questions/[day]/answers` | 내 답변 등록 |
| POST | `/api/decisions` | 최종 선택 등록 |
| GET | `/api/result` | 매칭 결과, 성공 시 상대방 프로필 카드 |

### 응답 예시: `GET /api/questions/20`

```json
{
  "day": 20,
  "question": "올해 크리스마스에 꼭 먹고 싶은 음식은?",
  "status": "WAITING",
  "myAnswer": "케이크 한 판 혼자 다 먹기",
  "partnerAnswer": null
}
```

### 응답 예시: `GET /api/result`

```json
{ "status": "PENDING" }
```
```json
{ "status": "SUCCESS", "partner": { "name": "홍길동", "contact": "010-0000-0000" } }
```
```json
{ "status": "FAILED" }
```

### 에러 코드

| 코드 | HTTP | 상황 |
|---|---|---|
| `UNAUTHORIZED` | 401 | 쿠키가 없거나 유효하지 않음 |
| `NOT_MATCHED` | 409 | 아직 상대방이 배정되지 않음 |
| `QUESTION_LOCKED` | 403 | 아직 열리지 않은 질문에 접근 |
| `ALREADY_ANSWERED` | 409 | 이미 답변한 질문에 다시 답변 |
| `DECISION_NOT_OPEN` | 403 | 24일 이전에 최종 선택 시도 |
| `ALREADY_DECIDED` | 409 | 이미 최종 선택을 함 |
| `INVALID_INPUT` | 400 | 필수값 누락, 글자 수 초과 |

### 공용 타입 (`types/index.ts`)

```ts
export type DayStatus = "LOCKED" | "OPEN" | "WAITING" | "REVEALED";
export type MatchStatus = "WAITING" | "ACTIVE" | "SUCCESS" | "FAILED";
export type Choice = "ACCEPT" | "DECLINE";

export interface CalendarDay {
  day: number;
  status: DayStatus;
}

export interface QuestionDetail {
  day: number;
  question: string;
  status: DayStatus;
  myAnswer: string | null;
  partnerAnswer: string | null;
}
```

---

## 9. 시연 모드

- `DEMO_MODE=true`이면 실제 날짜와 관계없이 19일 ~ 24일 모든 질문 접근 가능
- 최종 선택도 날짜 제한 없이 가능
- 날짜 판단은 전부 `lib/date.ts`를 거치므로 그 파일 한 곳에서만 분기 처리
- 테스트 사용자 두 명으로 답변 교환 시연 (브라우저 두 개 또는 시크릿 창 사용, 쿠키가 다르게 잡히도록)
- 양측 수락 결과와 매칭 실패 결과를 모두 보여줄 수 있어야 함
- 시연에는 실제 개인정보 대신 가상 데이터 사용

### 시연 시나리오 (초안)
1. 사용자 A, B가 각각 등록 → 자동 매칭
2. A가 19일 질문에 답변 → 상대방 답변 대기 상태 확인
3. B가 답변 → 둘 다 상대방 답변 공개
4. 20일 ~ 24일 빠르게 진행 (미리 넣어둔 답변 활용)
5. 둘 다 ACCEPT → 프로필 카드 공개
6. (선택) 다른 쌍으로 실패 결과 시연

---

## 10. MVP 범위

### 개발 우선순위
1. 개인정보 등록과 쿠키 발급
2. 1:1 연결 (`join_match`)
3. 일일 질문과 답변 공개
4. 최종 매칭 선택
5. 개인정보 카드

### MVP 제외 기능
- 사전 필수 질문과 취향 입력
- 실시간 채팅과 알림 (Supabase Realtime 포함)
- AI 궁합 분석
- 프로필 사진과 꾸미기
- 재매칭과 다중 매칭
- 회원가입과 로그인 (쿠키 토큰으로 대체)
- 신고, 차단
- 봇 가입 방지

---

## 11. 개인정보 보호 원칙

- 개인정보 수집과 매칭 성사 시 상대방 공개에 대해 명확히 동의받기
- 양측 수락 전까지 개인정보 비공개 (API 응답에도 포함하지 않음)
- 브라우저에서 Supabase 직접 접근 금지, service role 키는 서버 전용
- 매칭 실패 시 개인정보 미공개, 보관 기간에 따라 삭제
- 시연 시 실제 개인정보 대신 가상 데이터 사용
- 접근 토큰은 httpOnly 쿠키에만 저장

---

## 12. 핵심 검증 지표

- 개인정보 입력 완료율
- 일일 질문 답변율
- 상대방 답변 열람률
- 24일 최종 선택 참여율
- 양측 매칭 수락률

---

## 13. 팀 결정 필요 사항

> 개발 시작 전에 정하고, 결정되면 이 표를 업데이트합니다.

| 항목 | 선택지 | 결정 |
|---|---|---|
| 매칭 방식 | 가입 순서대로 2명씩 (`join_match` 기본값) / 랜덤 | 가입 순서대로 2명씩, 성별 무관 |
| 홀수 인원 처리 | 다음 사용자가 올 때까지 대기 화면 | 보류 (현재는 대기 화면) |
| 일일 질문 6개 | 질문 목록 확정 후 `schema.sql` 시드에 반영 | |
| 답변 수정 | 불가 / 상대방이 답변하기 전까지만 가능 | 불가 |
| 답변 글자 수 제한 | 기본 200자 | 500자 |
| 스타일링 | Tailwind CSS / 기타 | 프론트 개발자 재량 |
| 공개 연락처 | 전화번호 / 인스타그램 ID | 둘 중 하나 입력 |
| 서비스명 | | |

---

## 14. AI 활용 규칙 (평가 항목 대응)

- 개발 중 AI 도구를 쓸 때 이 파일을 함께 컨텍스트로 넣어서 팀 전체가 같은 기준으로 생성하게 함
- AI가 브라우저용 Supabase 클라이언트로 데이터를 직접 읽는 코드를 만들면 반영하지 않고 Route Handler 방식으로 고침 (2장 핵심 원칙)
- AI를 사용할 때마다 공용 History 시트에 한 줄씩 기록

```
| 시간 | 담당자 | 단계 | 사용 도구 | 목적 | 프롬프트 요약 | AI 결과 | 사람이 수정하거나 판단한 내용 |
```

- AI가 생성한 코드는 반드시 사람이 리뷰한 뒤 반영
- AI 결과를 고친 사례(특히 틀렸던 부분)는 스크린샷과 함께 남겨서 보고서의 대표 사례로 사용

---

## 15. 변경 이력

| 날짜 | 내용 |
|---|---|
| 12/19 | 팀 결정 반영: 성별 무관 매칭, 답변 수정 불가, 500자 제한, 연락처는 전화번호 또는 인스타 ID, 신고·차단·봇 방지는 MVP 제외 |
| 12/19 | 기술 보완: `join_match`에 advisory lock 추가 및 anon 실행 권한 회수, 최종 결과는 저장하지 않고 `decisions`로 계산 |
