# 구글 로그인 설계 (범위 A: 로그인 토대)

## 목적
프론트 화면과 다른 API들이 바로 쓸 수 있는 로그인 토대를 먼저 깐다. PLANNING.md 2·6·8장의 "Supabase Auth 구글 OAuth, DB 접근은 서버에서만" 원칙을 그대로 따른다.

## 목표 / 비목표
- 목표: 구글 로그인 시작·완료·로그아웃, 요청마다 세션 갱신, API용 로그인 사용자 확인 도우미, `/api/me`, 프론트용 기능 문서
- 비목표: 가입(`/api/users`), 매칭 테이블·`register_user`(매칭 PR에서), 온보딩 화면 UI(프론트 담당), 개인정보처리방침 페이지
- 실패로 보는 것: 브라우저에 supabase-js가 들어가는 것, `getSession()`의 user로 권한 판단, 이름·연락처·구글 이메일이 응답에 새는 것

## 제약
- Next.js 16.5 App Router(`proxy.ts`), Supabase 프로젝트 `yapp-30-seoul`, 구글 OAuth 동의 화면은 테스트 상태(등록된 테스트 사용자만 로그인 가능)
- 테스트 러너 없음

## 접근 방식
| 방식 | 판단 |
|---|---|
| **서버 Route Handler + `@supabase/ssr` (PKCE)** | 채택. PLANNING.md에서 정한 방식. 프론트는 `<a href="/auth/login">`만 걸면 됨 |
| 브라우저에서 `signInWithOAuth` | 기각. 브라우저에 supabase-js가 들어가 "서버에서만" 원칙 위반 |
| Server Action으로 로그인 시작 | 기각. 로그인이 특정 폼 컴포넌트에 묶임 |

## 흐름
```text
GET /auth/login     → signInWithOAuth(google, redirectTo = {요청 origin}/auth/callback) → 구글로 302
GET /auth/callback  → exchangeCodeForSession(code) → / 로 302 (실패 시 /?error=login_failed)
POST /auth/logout   → signOut → / 로 303
```

## 구성
| 파일 | 역할 |
|---|---|
| `proxy.ts`, `lib/supabase/proxy.ts` | 요청마다 `getClaims()`로 세션 갱신, 미로그인 사용자가 `/calendar`·`/decision`·`/result` 이하 접근 시 `/`로. 정적 파일 제외 matcher |
| `lib/supabase/session.ts` | publishable 키 + 쿠키 서버 클라이언트. 사용자 확인 전용 |
| `lib/supabase/server.ts` | service role 클라이언트(`import "server-only"`). 테이블 접근 전용 |
| `lib/auth.ts` | 로그인 사용자 id(claims `sub`) 확인. 미로그인 401 `UNAUTHORIZED`, 미등록 403 `NOT_REGISTERED` 도우미 |
| `lib/errors.ts` | PLANNING.md 8장 에러 코드, `{ error, message }` 응답 도우미 |
| `app/auth/{login,callback,logout}/route.ts` | 위 흐름 |
| `app/api/me/route.ts` | 아래 응답 |
| `docs/features/00-login.md` | 프론트용: 로그인 링크, 로그아웃 폼, `/api/me` 상태별 화면 분기, `?error=login_failed`, 인앱 브라우저 안내 |

```json
// GET /api/me  (미로그인: 401 UNAUTHORIZED)
{ "registered": false, "suggestedName": "홍길동" }
{ "registered": true, "nickname": "졸린 루돌프" }
```

## 내가 정한 것 (사용자 승인)
- 로그아웃은 POST (prefetch로 인한 의도치 않은 로그아웃 방지)
- proxy는 로그인 여부만 확인. 등록 여부는 화면이 `/api/me`로 확인 (매 요청 DB 조회 회피)
- `/api/me`의 매칭 상태는 매칭 PR에서 추가
- `suggestedName`은 claims의 `user_metadata.full_name`(표시용 기본값, 권한 판단에 쓰지 않음)
- 검증: 빌드·린트, 로컬 실제 로그인(테스트 사용자), MCP로 `auth.users` 조회, curl로 401·리다이렉트 확인
- 패키지 `@supabase/ssr`, `@supabase/supabase-js`, `server-only` 정확한 버전 고정
- PLANNING.md: 로그아웃·`/api/me` 응답·개인정보처리방침 페이지·테스트 사용자 체크리스트 반영

## 구현자에게 남긴 것
- 쿠키 처리 세부와 proxy matcher 패턴은 설치된 `@supabase/ssr`·Next.js 문서(`node_modules/next/dist/docs/`)를 따른다
