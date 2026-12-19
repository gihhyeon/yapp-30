# 구글 로그인 (범위 A) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Supabase Auth 구글 OAuth 로그인·로그아웃, 세션 갱신 proxy, API용 로그인 확인 도우미, `GET /api/me`를 만든다.

**Architecture:** 로그인 시작·콜백·로그아웃은 Route Handler에서 `@supabase/ssr` 서버 클라이언트(publishable 키 + 쿠키)로 처리한다. `proxy.ts`가 요청마다 `getClaims()`로 세션을 갱신하고 보호 경로의 미로그인 사용자를 `/`로 보낸다. 테이블 조회는 service role 클라이언트로만 한다.

**Tech Stack:** Next.js 16.5.3 (App Router, `proxy.ts`), `@supabase/ssr` 0.12.7, `@supabase/supabase-js` 2.120.1, `server-only` 0.0.1

**Spec:** `docs/superpowers/specs/2026-12-19-google-login-design.md` (PLANNING.md 2·6·8장 기준)

커밋은 매번 Co-Authored-By 트레일러를 붙이고, 스테이징된 다른 변경이 섞이지 않게 `git add -- <경로>`로 해당 파일만 올린다.

## Global Constraints

- 브라우저 코드(`"use client"` 컴포넌트)에서 supabase-js를 import하지 않는다
- 권한 판단은 `supabase.auth.getClaims()`의 `sub`만 쓴다. `getSession()`의 user는 쓰지 않는다
- service role 클라이언트 파일 첫 줄은 `import "server-only";`
- 환경 변수: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- 실패 응답 형식 `{ "error": "<코드>", "message": "<설명>" }`, 코드·HTTP는 PLANNING.md 8장 표 그대로
- 패키지 버전은 정확히 고정(`--save-exact`)
- 응답에 `name`, `contact`, 구글 이메일을 넣지 않는다
- Next.js API는 `node_modules/next/dist/docs/`를, Supabase SSR은 `node_modules/@supabase/ssr` 문서·타입을 확인하고 쓴다
- 테스트 러너 없음: 각 Task의 "테스트"는 빌드·curl·실제 로그인 확인이다

## Review Focus

1. 콜백에 `code` 없이 접근하거나 이미 쓴 `code`로 재접근 → 500이 아니라 `/?error=login_failed`로 이동
2. 구글 동의 화면에서 "취소" → Supabase가 `?error=access_denied`로 콜백 → `/?error=login_failed`
3. 로그인 사용자가 `/calendar` 접근 → 리다이렉트되지 않음 (proxy가 갱신 쿠키를 응답에 실어 보냄)
4. 정적 파일(`/_next/static/...`, `/favicon.ico`)에는 proxy가 돌지 않음
5. `GET /auth/logout`(링크 prefetch) → 로그아웃되지 않음 (405)

각 항목의 확인은 소유 Task의 검증 단계에 들어 있다.

---

### Task 1: Supabase 클라이언트와 환경 설정

**Files:**
- Modify: `package.json`, `package-lock.json`
- Create: `.env.local` (Git 제외됨), `lib/supabase/session.ts`, `lib/supabase/server.ts`

**Interfaces:**
- Produces:
  - `createSessionClient(): Promise<SupabaseClient>` — `lib/supabase/session.ts`. `next/headers`의 `cookies()`로 `createServerClient`(publishable 키) 생성. `setAll`은 Server Component에서 호출될 때를 대비해 try/catch로 무시
  - `createServiceClient(): SupabaseClient` — `lib/supabase/server.ts`. `createClient(URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })`

- [ ] **Step 1: 패키지 설치**

Run: `npm install --save-exact @supabase/ssr@0.12.7 @supabase/supabase-js@2.120.1 server-only@0.0.1`
Expected: `package.json` dependencies에 `^` 없이 세 패키지

- [ ] **Step 2: `.env.local` 작성**

MCP `get_project_url`, `get_publishable_keys`(project `pznyhtnsuqaqyiwvdjef`)로 URL과 publishable 키를 채운다. `SUPABASE_SERVICE_ROLE_KEY`는 비워 두고 사용자에게 대시보드(Settings → API Keys)에서 직접 넣어 달라고 요청한다. `DEMO_MODE=false`.
Expected: `git check-ignore .env.local` → `.env.local` 출력

- [ ] **Step 3: `createSessionClient`, `createServiceClient` 작성**

- [ ] **Step 4: 빌드·린트**

Run: `npm run build && npm run lint`
Expected: 둘 다 오류 없음

- [ ] **Step 5: Commit**

```bash
git add -- package.json package-lock.json lib/supabase/session.ts lib/supabase/server.ts
git commit -m "feat(auth): Supabase 세션·service role 클라이언트 추가"
```

---

### Task 2: 로그인·콜백·로그아웃 Route Handler

**Files:**
- Create: `app/auth/login/route.ts`, `app/auth/callback/route.ts`, `app/auth/logout/route.ts`

**Interfaces:**
- Consumes: `createSessionClient()` (Task 1)
- Produces: `GET /auth/login`, `GET /auth/callback`, `POST /auth/logout`

- [ ] **Step 1: `GET /auth/login`**

`signInWithOAuth({ provider: "google", options: { redirectTo: \`${origin}/auth/callback\` } })`, `origin`은 `new URL(request.url).origin`. 성공 시 `data.url`로 302, 오류 시 `/?error=login_failed`로 302.

- [ ] **Step 2: `GET /auth/callback`**

`code` 쿼리가 있으면 `exchangeCodeForSession(code)`, 성공 시 `${origin}/`로 302. `code`가 없거나(`error` 쿼리 포함) 교환 실패 시 `${origin}/?error=login_failed`로 302.

- [ ] **Step 3: `POST /auth/logout`**

`signOut()` 후 `${origin}/`로 303. `GET` export는 두지 않는다(Next.js가 405 반환).

- [ ] **Step 4: 개발 서버로 확인**

Run: `npm run dev` (백그라운드) 후
- `curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" http://localhost:3000/auth/login`
  Expected: `302 https://pznyhtnsuqaqyiwvdjef.supabase.co/auth/v1/authorize?provider=google...`
- `curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" http://localhost:3000/auth/callback`
  Expected: `302 http://localhost:3000/?error=login_failed` (Review Focus 1)
- `curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" "http://localhost:3000/auth/callback?error=access_denied"`
  Expected: `302 http://localhost:3000/?error=login_failed` (Review Focus 2)
- `curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/auth/logout`
  Expected: `405` (Review Focus 5)

- [ ] **Step 5: 실제 로그인 (사용자와 함께)**

사용자에게 브라우저로 `http://localhost:3000/auth/login` 접속 → 테스트 사용자 계정으로 로그인을 요청. MCP `execute_sql`: `select id, created_at, raw_app_meta_data->>'provider' as provider from auth.users order by created_at desc limit 1;`
Expected: 방금 만든 행, `provider = google`. 브라우저는 `/`에 도착하고 `sb-pznyhtnsuqaqyiwvdjef-auth-token` 쿠키가 생김

- [ ] **Step 6: Commit**

```bash
git add -- app/auth && git commit -m "feat(auth): 구글 로그인·콜백·로그아웃 Route Handler 추가"
```

---

### Task 3: 세션 갱신 proxy

**Files:**
- Create: `lib/supabase/proxy.ts`, `proxy.ts`

**Interfaces:**
- Consumes: 환경 변수 (Task 1)
- Produces: `updateSession(request: NextRequest): Promise<NextResponse>` — `lib/supabase/proxy.ts`. `createServerClient`의 `setAll`에서 `request.cookies`와 응답 쿠키를 함께 갱신하고 전달된 캐시 헤더를 응답에 설정, `getClaims()` 호출. claims가 없고 경로가 `/calendar`, `/decision`, `/result`(이하 포함)이면 `/`로 리다이렉트(갱신 쿠키 유지)

- [ ] **Step 1: `updateSession` 작성** (Supabase 공식 Next.js 예제의 쿠키 처리 패턴을 따름)

- [ ] **Step 2: `proxy.ts` 작성**

`export async function proxy(request: NextRequest)`가 `updateSession` 반환. `config.matcher`는 `_next/static`, `_next/image`, `favicon.ico`, 이미지 확장자(svg|png|jpg|jpeg|gif|webp)를 제외하는 음수 패턴.

- [ ] **Step 3: 확인**

Run: `npm run dev` 후
- `curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" http://localhost:3000/calendar`
  Expected: `307 http://localhost:3000/` (또는 리다이렉트 상태 코드 + `/`)
- `curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/favicon.ico`
  Expected: `200` (Review Focus 4)
- 로그인한 브라우저에서 `/calendar` 접속
  Expected: `/`로 튕기지 않음 (페이지가 없으므로 404 화면이면 정상, Review Focus 3)

- [ ] **Step 4: 빌드·린트 후 Commit**

```bash
npm run build && npm run lint
git add -- proxy.ts lib/supabase/proxy.ts && git commit -m "feat(auth): 요청마다 세션을 갱신하는 proxy 추가"
```

---

### Task 4: 로그인 확인 도우미, 에러 응답, `GET /api/me`

**Files:**
- Create: `lib/errors.ts`, `lib/auth.ts`, `app/api/me/route.ts`

**Interfaces:**
- Consumes: `createSessionClient()`, `createServiceClient()` (Task 1)
- Produces:
  - `type ErrorCode` — PLANNING.md 8장의 코드 문자열 유니온(`UNAUTHORIZED`, `NOT_REGISTERED`, `ALREADY_REGISTERED`, `NOT_MATCHED`, `QUESTION_LOCKED`, `ALREADY_ANSWERED`, `DECISION_NOT_OPEN`, `ALREADY_DECIDED`, `DECISION_CLOSED`, `INVALID_INPUT` 및 8장 표에 있는 나머지 전부)
  - `errorResponse(code: ErrorCode, message?: string): NextResponse` — 코드별 HTTP 상태는 8장 표, 기본 message는 코드별 한국어 문장
  - `getAuthUser(): Promise<{ id: string; suggestedName: string | null } | null>` — `getClaims()`의 `sub`, `user_metadata.full_name`(없으면 `name`, 없으면 null)
  - `requireUser(): Promise<{ id: string; suggestedName: string | null } | NextResponse>` — 미로그인 시 `errorResponse("UNAUTHORIZED")`
  - `requireRegisteredUser(): Promise<{ id: string; nickname: string } | NextResponse>` — `users`에서 `id, nickname`만 select, 행이 없으면 `errorResponse("NOT_REGISTERED")`

- [ ] **Step 1: `lib/errors.ts`, `lib/auth.ts` 작성**

- [ ] **Step 2: `GET /api/me` 작성**

`requireUser()` → `users`에서 `nickname`만 조회 → 있으면 `{ registered: true, nickname }`, 없으면 `{ registered: false, suggestedName }`.

- [ ] **Step 3: 확인**

- `curl -s -w "\n%{http_code}\n" http://localhost:3000/api/me`
  Expected: `{"error":"UNAUTHORIZED","message":"..."}` / `401`
- 로그인한 브라우저에서 `/api/me`
  Expected: `{"registered":false,"suggestedName":"<구글 이름>"}`
- 등록 응답 확인: 브라우저 요청은 커밋된 데이터만 보므로 임시 행을 실제로 넣는다. MCP `execute_sql`로 `insert into public.users (id, name, contact_type, contact, nickname, consent_agreed) values ('<방금 로그인한 id>', '테스트', 'INSTAGRAM', 'test.only', '졸린 루돌프', true)` → 브라우저에서 `/api/me` 확인 → 바로 `delete from public.users where id = '<id>'`
  Expected: `{"registered":true,"nickname":"졸린 루돌프"}`, 응답에 `name`·`contact` 없음
- `npm run build && npm run lint` 통과

- [ ] **Step 4: Commit**

```bash
git add -- lib/errors.ts lib/auth.ts app/api/me/route.ts && git commit -m "feat(auth): 로그인 확인 도우미, 에러 응답, GET /api/me 추가"
```

---

### Task 5: 문서 (프론트용 기능 문서, PLANNING.md, AI 기록)

**Files:**
- Create: `docs/features/00-login.md`
- Modify: `docs/features/README.md`, `PLANNING.md`, `docs/AI_HISTORY_backend.md`

- [ ] **Step 1: `docs/features/00-login.md`**

기존 기능 문서 형식(화면 / API / 규칙 / 완료 기준). 내용: 로그인 링크 `<a href="/auth/login">`, 로그아웃 `<form method="post" action="/auth/logout">`, `/api/me` 세 상태(401 / `registered:false` / `registered:true`)별 화면 분기, `/?error=login_failed` 안내 문구, 인앱 브라우저 감지 시 외부 브라우저 안내, 테스트 상태에서는 등록된 테스트 사용자만 로그인 가능. 완료 기준 표에 Review Focus 1~5와 Task 2·4의 확인 항목을 옮긴다.

- [ ] **Step 2: `docs/features/README.md` 표에 0번 행 추가, "가입·매칭은 아직" 문장을 "가입·매칭(`/api/users`)은 매칭 작업에서 추가"로 수정**

- [ ] **Step 3: PLANNING.md**

8장 API 표에 `POST /auth/logout`, `/api/me` 응답 예시 2개 추가(`/auth/login`은 GET 유지), 14장 체크리스트에 "테스트 상태에서는 Audience → Test users에 팀원·시연 계정 등록", "배포 후 `/privacy` 개인정보처리방침 페이지 작성 → Branding에 홈페이지·개인정보처리방침 URL·승인된 도메인 입력 → Publish app" 추가, 16장 변경 이력 한 줄.

- [ ] **Step 4: AI 기록**

`ai-history` 스킬로 `docs/AI_HISTORY_backend.md`에 기록(증거는 PR 번호가 생기기 전이므로 파일 경로).

- [ ] **Step 5: Commit**

```bash
git add -- docs/features/00-login.md docs/features/README.md PLANNING.md docs/AI_HISTORY_backend.md && git commit -m "docs: 구글 로그인 기능 문서와 PLANNING.md 반영"
```
