# 크리스마스 어드벤트 매칭 캘린더 기획 정의

> 팀 공용 기획 문서입니다. 개발 중 AI 도구에도 이 파일을 함께 넣어서 사용합니다.
> 기획이 바뀌면 이 파일을 먼저 수정하고 팀에 공유합니다.

---

## 1. 서비스 개요

12월 1일부터 24일까지 매일 질문 하나에 답하며 서로를 알아가고, 크리스마스이브에 최종 매칭 여부를 결정하는 1:1 익명 매칭 웹서비스.

| 항목 | 내용 |
|---|---|
| 운영 기간 | 12월 1일 ~ 24일 (24일) |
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
| 회원가입·로그인 | Supabase Auth 구글 OAuth (`@supabase/ssr`) |
| 배포 | Vercel (프론트와 API 함께) |

### 핵심 원칙: DB 접근은 서버에서만

- **브라우저에서 Supabase를 직접 호출하지 않습니다.** 모든 읽기와 쓰기는 Next.js Route Handler를 거칩니다
- 서버에서는 `service_role` 키로 Supabase에 접근합니다
- 모든 테이블에 RLS를 켜고 정책은 만들지 않습니다. 이렇게 하면 브라우저에 노출되는 anon 키로는 아무 데이터도 읽을 수 없습니다
- **예외는 로그인뿐입니다.** 구글 로그인 시작(`/auth/login`)과 콜백(`/auth/callback`)도 Route Handler에서 서버 클라이언트로 처리하므로, 브라우저에는 supabase-js를 넣지 않습니다
- 이유: 이 서비스의 핵심은 "내가 답해야 상대방 답변이 열린다"와 "매칭 성공 전까지 개인정보 비공개"입니다. 브라우저에서 DB를 직접 읽으면 개발자 도구로 이 규칙이 모두 뚫립니다

### 환경 변수

```
NEXT_PUBLIC_SUPABASE_URL=              # 공개돼도 됨
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=  # 공개돼도 됨, 로그인 세션 처리용
SUPABASE_SERVICE_ROLE_KEY=             # 절대 NEXT_PUBLIC_ 붙이지 않기, 서버 전용
DEMO_MODE=false                  # true면 날짜 제한 해제
```

- `SUPABASE_SERVICE_ROLE_KEY`는 Git에 올리지 않고 Vercel 환경 변수에만 등록
- service role 클라이언트는 `lib/supabase/server.ts` 한 곳에서만 만들고, 파일 맨 위에 `import "server-only"`를 넣어 클라이언트 컴포넌트에서 import되지 않게 막기
- 로그인 세션용 클라이언트(publishable 키 + 쿠키)는 `lib/supabase/session.ts`에서 만들고, **사용자 확인에만** 씀. 테이블 읽기·쓰기는 항상 service role 클라이언트로

### 폴더 구조 (초안)

```
proxy.ts                      # 요청마다 로그인 세션 갱신 (Next.js 16의 proxy, getClaims 호출)
app/
  page.tsx                    # 온보딩 (구글 로그인 버튼 → 프로필 입력)
  auth/login/route.ts         # signInWithOAuth({ provider: 'google' }) 후 구글로 리다이렉트
  auth/callback/route.ts      # exchangeCodeForSession 후 / 로 이동
  auth/logout/route.ts        # POST만, signOut 후 / 로 이동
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
  supabase/session.ts         # 로그인 세션 클라이언트 (publishable 키 + 쿠키)
  supabase/proxy.ts           # proxy.ts가 쓰는 세션 갱신·보호 경로 리다이렉트
  auth.ts                     # 세션에서 로그인 사용자 id 확인 (getClaims)
  nickname.ts                 # 형용사 + 크리스마스 단어 닉네임 생성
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
| 사용자 (User) | 구글 로그인 후 개인정보를 등록한 참가자 |
| 매칭 (Match) | 두 사용자를 1:1로 연결한 단위. 24일 동안 유지됨 |
| 상대방 (Partner) | 같은 매칭에 속한 다른 사용자 |
| 일일 질문 (Daily Question) | 날짜별로 하나씩 열리는 질문. 1일부터 24일까지 총 24개 |
| 답변 (Answer) | 사용자가 일일 질문에 작성한 내용 |
| 최종 선택 (Decision) | 24일에 하는 선택. `매칭할래요(ACCEPT)` 또는 `여기까지 할래요(DECLINE)` |
| 매칭 성사 | 양쪽 모두 ACCEPT를 선택한 상태 |
| 프로필 카드 | 매칭 성사 시 서로에게 공개되는 개인정보 카드 |
| 시연 모드 | 실제 날짜와 관계없이 모든 날짜의 질문에 접근할 수 있는 모드 |

---

## 4. 핵심 사용자 플로우

### STEP 1. 구글 로그인과 개인정보 등록
- 구글 계정으로 로그인 (다른 기기·브라우저에서도 같은 계정으로 다시 들어올 수 있음)
- 이름은 구글 프로필 이름을 기본값으로 채우고 수정 가능
- 이름, 연락처(전화번호 또는 인스타그램 ID) 등 최종 공개에 필요한 정보만 입력
- 입력한 개인정보는 매칭 성사 전까지 비공개
- 개인정보 수집과 매칭 성사 시 상대방 공개에 대한 동의 체크 필수
- 사전 질문, 취향 정보 입력 없음

### STEP 2. 익명 매칭
- 사용자 2명을 1:1로 연결 (성별 무관, 가입 순서대로)
- 상대방의 개인정보를 알 수 없는 상태로 캘린더 시작

### STEP 3. 일일 질문 교환 (1일 ~ 24일)
- 매일 새로운 질문 1개 공개
- 사용자가 오늘의 질문에 답변
- **내 답변을 등록해야 상대방의 답변을 확인할 수 있음**
- 상대방이 아직 답변하지 않았다면 대기 상태 표시
- 이전 날짜의 질문과 답변은 다시 확인 가능
- 지난 날짜 질문에도 늦게 답변 가능

### STEP 4. 최종 매칭 선택 (24일)
- 24일 질문에 답변한 뒤 매칭 여부 선택
- `매칭할래요` / `여기까지 할래요`
- 양쪽 모두 매칭을 수락해야 최종 성사

### STEP 5. 결과 공개
- 매칭 성공: 서로의 개인정보 카드 공개
- 매칭 실패: 개인정보 비공개 유지 후 종료

---

## 5. 핵심 화면

| 번호 | 화면 | 경로 | 주요 요소 |
|---|---|---|---|
| 1 | 온보딩 | `/` | 구글 로그인 버튼 → 개인정보 입력, 공개 동의 체크, 시작 버튼 |
| 2 | 캘린더 홈 | `/calendar` | 1일 ~ 24일 날짜별 질문 카드 24칸, 각 칸의 상태 표시 |
| 3 | 질문 상세 | `/calendar/[day]` | 오늘의 질문, 내 답변 입력, 상대방 답변 (잠김 / 대기 / 공개) |
| 4 | 최종 선택 | `/decision` | 매칭할래요 / 여기까지 할래요 버튼, 누르면 "선택은 바꿀 수 없어요" 확인 창 |
| 5 | 결과 화면 | `/result` | 대기 시 "상대방의 선택을 기다리는 중"과 마감 시각, 성공 시 상대방 이름·연락처 카드, 실패 시 별도 종료 화면과 "처음으로" 버튼 |

- 매칭 대기 중인 사용자는 `/calendar` 대신 "상대방을 찾는 중" 화면을 보여줌
- 로그인하지 않았거나 개인정보를 등록하지 않은 사용자가 `/calendar` 이하에 접근하면 `/`로 이동
- 카카오톡·인스타그램 등 **인앱 브라우저에서는 구글 로그인이 막힘** (구글 정책, `403 disallowed_useragent`). 온보딩에서 user agent로 인앱 브라우저를 감지하면 로그인 버튼 대신 "외부 브라우저로 열기" 안내를 보여줌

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

### 사용자 식별 (구글 로그인)
- Supabase Auth의 구글 OAuth로 로그인. 세션은 `@supabase/ssr`이 쿠키로 관리
- 모든 API는 `lib/auth.ts`에서 `supabase.auth.getClaims()`로 로그인 사용자 id(`sub`)를 확인한 뒤, 그 id로 `users`를 조회
- `getSession()`이 돌려주는 user 객체는 검증되지 않은 값이므로 권한 판단에 쓰지 않음
- 로그인은 했지만 `users` 행이 없으면 "개인정보 미등록" 상태 (`/api/me`가 `registered: false` 반환)
- 구글 이메일은 Supabase Auth(`auth.users`)에만 있고, 상대방에게는 어떤 경우에도 공개하지 않음

### 닉네임
- 가입(`/api/users`) 시 서버가 **"형용사 + 크리스마스 단어"** 조합으로 자동 생성 (`lib/nickname.ts`). 예: 졸린 루돌프, 수줍은 눈사람, 반짝이는 트리
- 사용자가 직접 정하거나 수정할 수 없음 (닉네임에 실명·연락처를 적어 익명성이 깨지는 것을 막기 위해)
- 매칭 상대 한 명에게만 보이므로 중복 검사는 하지 않음

### 질문 공개
- 날짜 기준은 **한국 시간(KST)**
- 해당 날짜 00:00 KST에 그 날의 질문이 열림
- 1일 질문은 서비스 시작 즉시 열림
- **Vercel 서버는 UTC로 동작**하므로, 날짜 비교는 반드시 `lib/date.ts`의 KST 함수를 통해서만 함
- 질문 공개 시각은 DB의 `open_at` (timestamptz)과 현재 시각을 비교해서 판단

### 답변
- 질문당 답변 1개, 등록 후 수정 불가
- 답변은 텍스트(최대 500자)와 사진(JPG·PNG 1장, 최대 4MB) 중 하나 이상. 사진은 비공개 Storage 버킷 `answer-images`에 서버가 올리고, 서명 URL(1시간)로만 보여줌. 상세는 `docs/features/02-question-answer.md`
- 상대방 답변을 보려면 반드시 내 답변이 먼저 등록되어 있어야 함 (서버에서 검증)
- 조건이 안 맞으면 상대방 답변은 API 응답에 아예 포함하지 않음 (`partnerAnswer: null`). 상대 사진의 서명 URL도 만들지 않음

### 최종 선택
- 24일 질문이 열리고, 내가 24일 질문에 답변한 뒤에만 선택 가능 (상대방 답변 여부는 무관). 24일 질문 상세에서 내 답변이 있으면 "최종 선택하기" 버튼 표시
- 선택 전에 "선택은 바꿀 수 없어요" 확인 창을 띄움
- **마감: 12월 25일 00:00 KST**. 마감 후에는 선택 불가 (`DECISION_CLOSED`)
- 마감까지 선택하지 않은 사람은 **거절(DECLINE)로 간주** (DB에 행을 만들지 않고 결과 계산 시에만 적용)
- 선택은 한 번만 가능하고 변경 불가
- 결과는 **양쪽이 모두 선택했거나 마감이 지난 뒤** 공개
- 마감 시각은 `lib/date.ts`의 상수 하나로 관리하고, 시연 모드에서는 마감을 적용하지 않음
- 결과는 DB에 따로 저장하지 않고 `/api/result`에서 `decisions` 두 행을 읽어 매번 계산 (두 사람이 동시에 선택할 때 상태 갱신이 누락되는 경쟁 조건 방지). 매칭 상태(상대 대기 중 / 진행 중)는 `matches.user_b_id`가 비어 있는지로 판단
- 마감 전에 한쪽만 선택한 상태에서는 "상대방의 선택을 기다리는 중" 표시 (마감 시각도 함께 안내). 수락한 쪽과 거절한 쪽 모두 같음
- 내가 아직 선택하지 않았으면 `/api/result`는 `NOT_DECIDED`를 반환하고, 화면은 `/decision`으로 이동. 마감이 지났으면 미선택도 거절로 계산해 `FAILED`
- 선택한 뒤에는 캘린더 홈 상단에 "결과 확인하기" 버튼을 고정. 결과는 들어올 때마다 다시 계산하고 자동 새로고침은 하지 않음
- 결과가 나온 뒤에도 캘린더의 지난 질문과 답변은 읽기 전용으로 계속 볼 수 있음

### 결과
| 나 | 상대방 | 결과 |
|---|---|---|
| ACCEPT | ACCEPT | 매칭 성공, 서로의 프로필 카드 공개 |
| ACCEPT | DECLINE | 매칭 실패, 개인정보 비공개 |
| DECLINE | 상관없음 | 매칭 실패, 개인정보 비공개 |
| ACCEPT | 마감까지 미선택 | 매칭 실패, 개인정보 비공개 |
| 마감까지 미선택 | 상관없음 | 매칭 실패, 개인정보 비공개 |

- 실패 시 누가 거절했는지, 거절인지 미선택인지 표시하지 않음 (거절당한 쪽의 상처 최소화)
- 상대방 `name`, `phone`, `instagram`은 매칭 성공일 때만 `/api/result` 응답에 포함 (입력하지 않은 연락처는 `null`)
- 성공 화면의 필수 정보는 이름과 연락처(입력한 전화번호·인스타그램 모두)뿐이며, 형태는 디자인에서 바뀔 수 있음
- 실패 화면은 거절·미선택 구분 없이 같은 문구 하나와 "처음으로"(`/`) 버튼

### 연락처
- 전화번호와 인스타그램 ID를 각각 입력할 수 있고, **하나 이상 필수** (시안 1-2)
- 서버(`/api/users`)에서 저장 전에 정규화하고, DB에도 같은 형식 검사(check)를 둠
  - 전화번호: 숫자만 남김 (`010-1234-5678` → `01012345678`), `01`로 시작하는 10~11자리 (`+82` 표기는 MVP 미지원)
  - 인스타그램: 앞의 `@` 제거, 소문자로 변환, 영문·숫자·`.`·`_` 1~30자
  - 동의는 2개 모두 필수: 개인정보 수집·이용(`privacy_agreed`), 매칭 성사 시 상대에게 정보 공개(`disclosure_agreed`)
- 결과 카드 표시: 전화번호는 `010-1234-5678` 형식, 인스타그램은 `@아이디`와 `https://instagram.com/아이디` 링크

---

## 7. DB 스키마 (`supabase/schema.sql`)

```sql
create table users (
  id uuid primary key references auth.users(id) on delete cascade,  -- 구글 로그인 계정 id
  name text not null check (char_length(btrim(name)) between 1 and 50),
  nickname text not null,
  is_demo boolean not null default false,                  -- 시연 배포에서 가입한 계정
  created_at timestamptz not null default now(),
  phone text,                                              -- 정규화된 값 (아래 규칙), null 가능
  instagram text,                                          -- 정규화된 값, null 가능
  privacy_agreed boolean not null check (privacy_agreed),        -- [필수] 개인정보 수집·이용
  disclosure_agreed boolean not null check (disclosure_agreed),  -- [필수] 성사 시 정보 공개
  check (phone is null or phone ~ '^01[0-9]{8,9}$'),
  check (instagram is null or instagram ~ '^[a-z0-9._]{1,30}$'),
  check (phone is not null or instagram is not null)       -- 연락처 하나 이상
);

create table matches (
  id uuid primary key default gen_random_uuid(),
  user_a_id uuid not null unique references users(id),  -- 먼저 가입해서 기다린 사람
  user_b_id uuid unique references users(id),           -- null이면 상대방 대기 중
  created_at timestamptz not null default now(),
  check (user_a_id <> user_b_id)
);
-- 상태 컬럼은 두지 않음: 대기 중 = user_b_id is null, 진행 중 = user_b_id is not null
-- 결과(성공/실패)는 decisions에서 계산

create table daily_questions (
  day int primary key check (day between 1 and 24),
  content text not null,
  open_at timestamptz not null                -- 예: '2026-12-20 00:00:00+09'
);

create table answers (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references matches(id),
  user_id uuid not null references users(id),
  day int not null references daily_questions(day),
  content text check (char_length(btrim(content)) between 1 and 500),  -- 사진만 보내면 null
  image_path text,                            -- answer-images 버킷 경로, 사진 없으면 null
  created_at timestamptz not null default now(),
  unique (match_id, user_id, day),
  check (content is not null or image_path is not null)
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
-- 이 Supabase 프로젝트는 새 테이블에 anon/authenticated 권한을 기본으로 주므로
-- 테이블마다 `revoke all on table ... from anon, authenticated;`도 함께 실행 (supabase/schema.sql 참고)
alter table users enable row level security;
alter table matches enable row level security;
alter table daily_questions enable row level security;
alter table answers enable row level security;
alter table decisions enable row level security;
```

### 가입 + 매칭 함수 `register_user`

회원 저장과 매칭을 DB 함수 하나에서 한 트랜잭션으로 처리합니다. 서버의 `/api/users`가 `supabase.rpc('register_user', {...})`로 호출합니다.

- **둘 다 되거나 둘 다 안 됨**: 회원은 저장됐는데 매칭이 안 된 사용자가 생기지 않음
- **한 번에 하나씩**: advisory lock으로 동시 가입 시 같은 대기자에게 두 명이 붙거나, 둘 다 새 대기 매칭을 만들어 서로 연결되지 않는 문제를 막음
- **중복 가입 방지**: 같은 계정으로 다시 호출하면 `users` 기본키 중복(Postgres 오류 코드 `23505`)으로 실패 → API는 `ALREADY_REGISTERED` 반환. `matches`의 unique 제약으로 한 사람이 두 매칭에 들어가는 것도 DB에서 막음
- **시연 계정 분리**: 대기자를 찾을 때 `is_demo`가 같은 사람끼리만 짝지음. 사용자 데이터가 섞일 수 있는 곳은 매칭뿐이므로(답변·선택은 매칭 단위) 이 조건 하나로 분리됨

```sql
create or replace function register_user(
  p_user_id uuid,
  p_name text,
  p_phone text,
  p_instagram text,
  p_nickname text,
  p_privacy_agreed boolean,
  p_disclosure_agreed boolean,
  p_is_demo boolean
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_match_id uuid;
begin
  -- 가입·매칭은 한 번에 하나씩만 실행 (트랜잭션 끝나면 자동 해제)
  perform pg_advisory_xact_lock(hashtext('register_user'));

  insert into public.users (id, name, phone, instagram, nickname, privacy_agreed, disclosure_agreed, is_demo)
  values (p_user_id, p_name, p_phone, p_instagram, p_nickname, p_privacy_agreed, p_disclosure_agreed, p_is_demo);

  -- 같은 구분(실제/시연)에서 가장 오래 기다린 대기 매칭 하나
  select m.id into v_match_id
  from public.matches m
  join public.users u on u.id = m.user_a_id
  where m.user_b_id is null
    and u.is_demo = p_is_demo
  order by m.created_at
  limit 1;

  if v_match_id is not null then
    update public.matches set user_b_id = p_user_id where id = v_match_id;
  else
    insert into public.matches (user_a_id) values (p_user_id)
    returning id into v_match_id;
  end if;

  return v_match_id;
end;
$$;

-- Supabase는 public 스키마 함수를 anon 키로도 호출 가능하게 열어두므로 권한 회수 (service_role만 호출)
revoke execute on function register_user(uuid, text, text, text, text, boolean, boolean, boolean)
  from public, anon, authenticated;
```

---

## 8. API 명세

- 모든 API는 Route Handler로 구현
- 사용자는 Supabase Auth 로그인 세션으로 식별 (`/auth/*` 외 모든 API는 로그인 필요)
- 응답 형식: 성공 시 데이터 JSON, 실패 시 `{ "error": "에러코드", "message": "설명" }`

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/auth/login` | 구글 로그인 시작 (Route Handler, `/api` 밖) |
| GET | `/auth/callback` | 구글 로그인 완료, 세션 쿠키 저장 후 `/`로 이동 (실패·취소 시 `/?error=login_failed`) |
| POST | `/auth/logout` | 로그아웃 후 `/`로 이동 (GET은 405: 링크 미리 불러오기로 로그아웃되는 것 방지) |
| POST | `/api/users` | 로그인한 사용자의 개인정보 등록과 매칭 (`register_user` 호출) |
| GET | `/api/me` | 등록 여부, 내 닉네임, 상대 배정 여부(`matched`) 조회 |
| GET | `/api/calendar` | 1일 ~ 24일 칸별 상태 목록 |
| GET | `/api/questions/[day]` | 질문, 내 답변, 상대방 답변 (조건 충족 시) |
| POST | `/api/questions/[day]/answers` | 내 답변 등록 (`multipart/form-data`: `content`, `image`) |
| POST | `/api/decisions` | 최종 선택 등록 |
| GET | `/api/result` | 매칭 결과, 성공 시 상대방 프로필 카드 |

### 응답 예시: `GET /api/me`

```json
{ "registered": false, "suggestedName": "홍길동" }
{ "registered": true, "nickname": "졸린 루돌프", "matched": true }
```

### 요청·응답 예시: `POST /api/users`

```json
{ "name": "홍길동", "phone": "010-1234-5678", "instagram": "", "privacyAgreed": true, "disclosureAgreed": true }
```

- 성공 `201 { "nickname": "졸린 루돌프", "matched": false }`. 연락처 하나 이상·동의 2개 필수, 오류는 `INVALID_INPUT`, 재가입은 `ALREADY_REGISTERED`. 상세는 `docs/features/04-signup-matching.md`

- `suggestedName`은 구글 계정 이름(없으면 `null`), 등록 화면 이름 칸 기본값으로만 사용. 상세는 `docs/features/00-login.md`

### 응답 예시: `GET /api/questions/20`

```json
{
  "day": 20,
  "question": "올해 크리스마스에 꼭 먹고 싶은 음식은?",
  "partnerNickname": "졸린 루돌프",
  "status": "WAITING",
  "myAnswer": { "content": "케이크 한 판 혼자 다 먹기", "imageUrl": null },
  "partnerAnswer": null
}
```

### 응답 예시: `GET /api/result`

```json
{ "status": "NOT_DECIDED", "deadline": "2026-12-25T00:00:00+09:00" }
```
```json
{ "status": "PENDING", "deadline": "2026-12-25T00:00:00+09:00" }
```
```json
{ "status": "SUCCESS", "deadline": "2026-12-25T00:00:00+09:00", "partner": { "name": "홍길동", "phone": "01012345678", "instagram": null } }
```
```json
{ "status": "FAILED", "deadline": "2026-12-25T00:00:00+09:00" }
```

- `deadline`은 대기 화면에 보여 줄 마감 시각, 시연 모드(`DEMO_MODE=true`)면 `null`
- `POST /api/decisions`의 성공(201) 응답도 같은 형태

### 에러 코드

| 코드 | HTTP | 상황 |
|---|---|---|
| `UNAUTHORIZED` | 401 | 로그인하지 않았거나 세션이 만료됨 |
| `NOT_REGISTERED` | 403 | 로그인했지만 개인정보를 등록하지 않음 |
| `ALREADY_REGISTERED` | 409 | 이미 개인정보를 등록함 |
| `NOT_MATCHED` | 409 | 아직 상대방이 배정되지 않음 |
| `QUESTION_LOCKED` | 403 | 아직 열리지 않은 질문에 접근 |
| `ALREADY_ANSWERED` | 409 | 이미 답변한 질문에 다시 답변 |
| `DECISION_NOT_OPEN` | 403 | 24일 질문이 열리기 전이거나, 내가 24일 질문에 답하기 전에 최종 선택 시도 |
| `ALREADY_DECIDED` | 409 | 이미 최종 선택을 함 |
| `DECISION_CLOSED` | 403 | 마감(12/25 00:00 KST) 이후 최종 선택 시도 |
| `INVALID_INPUT` | 400 | 필수값 누락, 글자 수 초과 |
| `INTERNAL_ERROR` | 500 | DB 조회 실패 등 서버 오류 |
| `INVALID_MEDIA` | 400 | 답변 사진이 JPG·PNG가 아니거나 4MB 초과 |

### 공용 타입 (`types/index.ts`)

```ts
export type DayStatus = "LOCKED" | "OPEN" | "WAITING" | "REVEALED";
export type MatchStatus = "WAITING" | "ACTIVE"; // API에서 user_b_id로 계산
export type ResultStatus = "NOT_DECIDED" | "PENDING" | "SUCCESS" | "FAILED"; // API에서 decisions로 계산
export type Choice = "ACCEPT" | "DECLINE";
export type ContactType = "PHONE" | "INSTAGRAM";

export interface CalendarDay {
  day: number;
  status: DayStatus;
}

export interface AnswerView {
  content: string | null;
  imageUrl: string | null; // 서명 URL, 1시간 유효
}

export interface QuestionDetail {
  day: number;
  question: string;
  partnerNickname: string; // 상대 닉네임, 답변 여부와 관계없이 항상 포함
  status: Exclude<DayStatus, "LOCKED">;
  myAnswer: AnswerView | null;
  partnerAnswer: AnswerView | null;
}
```

---

## 9. 시연 모드

- **배포는 하나이고, 그 배포를 시연용으로 씀** (Vercel 환경 변수 `DEMO_MODE=true`). 실제 서비스용 배포를 따로 두지 않음
- `DEMO_MODE=true`이면 실제 날짜와 관계없이 1일 ~ 24일 모든 질문을 **모든 계정에** 열어 줌 (시연 계정 여부를 따지지 않음)
  - 가입하면 서버가 `is_demo`에 `DEMO_MODE` 값을 그대로 넣으므로, 이 배포에서 가입한 계정은 모두 `is_demo = true`이고 서로 매칭됨
  - `is_demo` 컬럼과 `register_user`의 같은 구분끼리 매칭 조건은 남겨 둠 (나중에 실제 서비스 배포를 따로 만들면 그때 분리에 쓰임)
  - 로컬 개발은 `.env.local`의 `DEMO_MODE`로 날짜 제한을 켜고 끔
- 최종 선택도 날짜 제한과 마감 없이 가능
- 날짜 판단은 전부 `lib/date.ts`를 거치므로 그 파일 한 곳에서만 분기 처리
- 테스트 사용자 두 명으로 답변 교환 시연 (**구글 계정 두 개** 필요, 브라우저 두 개 또는 시크릿 창으로 각각 로그인)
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
2. 1:1 연결 (`register_user`)
3. 일일 질문과 답변 공개
4. 최종 매칭 선택
5. 개인정보 카드

### MVP 제외 기능
- 사전 필수 질문과 취향 입력
- 실시간 채팅과 알림 (Supabase Realtime 포함)
- AI 궁합 분석
- 프로필 사진과 꾸미기
- 재매칭과 다중 매칭
- 구글 외 로그인 수단 (카카오, 이메일 등)
- 신고, 차단
- 봇 가입 방지

---

## 11. 개인정보 보호 원칙

- 개인정보 수집과 매칭 성사 시 상대방 공개에 대해 명확히 동의받기
- 양측 수락 전까지 개인정보 비공개 (API 응답에도 포함하지 않음)
- 브라우저에서 Supabase 직접 접근 금지, service role 키는 서버 전용
- 매칭 실패 시 개인정보 미공개, 보관 기간에 따라 삭제
- 시연 시 실제 개인정보 대신 가상 데이터 사용
- 로그인 세션은 Supabase Auth 쿠키로만 관리하고, 토큰을 URL이나 localStorage에 두지 않음
- 구글 계정 이메일은 상대방에게 공개하지 않음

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
| 매칭 방식 | 가입 순서대로 2명씩 / 랜덤 | 가입 순서대로 2명씩, 성별 무관 |
| 홀수 인원 처리 | 다음 사용자가 올 때까지 대기 화면 | 보류 (현재는 대기 화면) |
| 일일 질문 24개 | 질문 목록 확정 후 `schema.sql` 시드에 반영 | 확정, `schema.sql` 시드와 원격 DB에 반영 (마이그레이션 `seed_daily_questions`) |
| 답변 수정 | 불가 / 상대방이 답변하기 전까지만 가능 | 불가 |
| 답변 글자 수 제한 | 기본 200자 | 500자 |
| 답변 사진 | 없음 / 사진 / 사진·영상 | 사진 1장(JPG·PNG, 4MB), 서버 경유 업로드, EXIF 유지 |
| 스타일링 | Tailwind CSS / 기타 | 프론트 개발자 재량 |
| 공개 연락처 | 전화번호 / 인스타그램 ID | 각각 입력, 하나 이상 필수 (`phone`, `instagram`) |
| 회원가입·로그인 | 쿠키 토큰 / 구글 로그인 | 구글 로그인만 (Supabase Auth OAuth) |
| 서비스명 | | |

---

## 14. 구글 로그인 설정 체크리스트

- [ ] Google Cloud Console에서 OAuth 클라이언트(웹 애플리케이션) 생성
- [ ] 승인된 리디렉션 URI에 Supabase 콜백 `https://<project-ref>.supabase.co/auth/v1/callback` 등록
- [ ] Supabase 대시보드 Authentication → Providers → Google에 클라이언트 ID·시크릿 입력
- [ ] Supabase Authentication → URL Configuration의 Redirect URLs에 `http://localhost:3000/auth/callback`, 배포 도메인의 `/auth/callback` 등록
- [ ] 테스트 상태 동안 Google Auth Platform → Audience → Test users에 팀원·시연 계정 등록
- [x] 배포 후 `/privacy` 개인정보처리방침 페이지 작성 (보관 기간: 12월 31일 일괄 삭제)
- [ ] Google Auth Platform → Branding에 홈페이지 URL, 개인정보처리방침 URL, 승인된 도메인 입력
- [ ] 구글 OAuth 동의 화면을 "프로덕션"으로 게시 (테스트 상태면 등록된 테스트 사용자만 로그인 가능)

---

## 15. AI 활용 규칙 (평가 항목 대응)

- 개발 중 AI 도구를 쓸 때 이 파일을 함께 컨텍스트로 넣어서 팀 전체가 같은 기준으로 생성하게 함
- AI가 브라우저용 Supabase 클라이언트로 데이터를 직접 읽는 코드를 만들면 반영하지 않고 Route Handler 방식으로 고침 (2장 핵심 원칙)
- AI를 사용할 때마다 공용 History 시트에 한 줄씩 기록

```
| 시간 | 담당자 | 단계 | 사용 도구 | 목적 | 프롬프트 요약 | AI 결과 | 사람이 수정하거나 판단한 내용 |
```

- AI가 생성한 코드는 반드시 사람이 리뷰한 뒤 반영
- AI 결과를 고친 사례(특히 틀렸던 부분)는 스크린샷과 함께 남겨서 보고서의 대표 사례로 사용

---

## 16. 변경 이력

| 날짜 | 내용 |
|---|---|
| 12/19 | 팀 결정 반영: 성별 무관 매칭, 답변 수정 불가, 500자 제한, 연락처는 전화번호 또는 인스타 ID, 신고·차단·봇 방지는 MVP 제외 |
| 12/19 | 기술 보완: `join_match`에 advisory lock 추가 및 anon 실행 권한 회수, 최종 결과는 저장하지 않고 `decisions`로 계산 |
| 12/19 | 회원가입을 구글 로그인(Supabase Auth OAuth)으로 변경: 쿠키 토큰 제거, `users.id`를 `auth.users` 참조로, 로그인 Route Handler·proxy 추가, 인앱 브라우저 안내, 설정 체크리스트 추가 |
| 12/19 | `users.contact_type`(PHONE/INSTAGRAM) 추가, 연락처 정규화·형식 검사 규칙과 결과 카드 표시 규칙 추가 |
| 12/19 | 닉네임 규칙 추가: 서버 자동 생성(형용사 + 크리스마스 단어), 수정 불가, 중복 허용 |
| 12/19 | 매칭 구조 변경: `matches.status` 삭제(대기 여부는 `user_b_id`로 판단), `join_match`를 가입+매칭을 한 번에 처리하는 `register_user`로 교체, 중복 매칭 방지 제약 추가, 시연 계정 분리를 위한 `users.is_demo` 추가(같은 Supabase, 별도 Vercel 시연 배포), 가입 동의 필수 check 추가 |
| 12/19 | 최종 선택 마감 12/25 00:00 KST 추가: 마감까지 미선택은 거절로 간주, 마감 후 결과 공개, `DECISION_CLOSED` 에러 추가 |
| 12/19 | 운영 기간 24일(24칸)로 변경, 지난 날짜 늦은 답변 허용, 최종 선택은 24일 내 답변 후에만 가능, 선택 확인 창, `/decision` 답변 요약 제거, 결과 상태 `NOT_DECIDED` 추가, 실패 화면 "처음으로" 버튼, 상세는 `docs/features/03-decision-result.md` |
| 12/19 | `users` 원격 DB 적용(마이그레이션 `create_users`): 이름 1~50자 check 추가, anon/authenticated 테이블 권한 회수 |
| 12/19 | 구글 로그인 구현: `POST /auth/logout` 추가, `/api/me` 응답 확정(매칭 상태는 매칭 작업에서), 로그인 실패 시 `/?error=login_failed`, `INTERNAL_ERROR`(500) 추가, 설정 체크리스트에 테스트 사용자·개인정보처리방침·Branding 항목 추가 |
| 12/19 | 답변에 사진 첨부 추가: JPG·PNG 1장 4MB, 비공개 버킷 `answer-images` + 서명 URL, 서버가 multipart로 받아 업로드(브라우저 직접 업로드 없음), HEIC·영상 제외, EXIF 유지, `answers.image_path` 추가·`content` nullable, `INVALID_MEDIA` 에러, `QuestionDetail` 답변을 `AnswerView` 객체로 변경 |
| 12/19 | 시안 1-2에 맞춰 `users` 변경(마이그레이션 `alter_users_contacts`): `contact_type`/`contact` → `phone`/`instagram`(하나 이상 필수), `consent_agreed` → `privacy_agreed`/`disclosure_agreed`. `matches`·`register_user` 원격 적용(`create_matches`), `POST /api/users` 요청·응답 확정, `/api/me`에 `matched` 추가, `/api/result` 상대 정보는 `{ name, phone, instagram }` |
| 12/19 | 최종 선택·결과 구현: `decisions` 원격 적용(마이그레이션 `create_decisions`), `POST /api/decisions`, `GET /api/result`. 결과 응답에 `deadline`(마감 시각, 시연 모드면 `null`) 추가, 마감은 `lib/date.ts`의 `DECISION_DEADLINE` |
| 12/19 | 시연 방식 변경: 별도 시연 배포 대신 배포 하나를 시연용으로 씀(`DEMO_MODE=true`), 날짜 제한 해제는 시연 계정 여부와 관계없이 모든 계정에 적용 |
| 12/19 | 일일 질문 24개 문구 확정: `schema.sql` 시드 교체, 원격 DB 반영(마이그레이션 `seed_daily_questions`) |
| 12/19 | 질문 상세 응답(`GET`·`POST /api/questions/[day]`)에 `partnerNickname` 추가 (프론트 요청, 이름·연락처는 계속 미포함) |
