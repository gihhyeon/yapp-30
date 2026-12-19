# 기능 문서

기능별 구현 기준입니다. 전체 규칙은 [`PLANNING.md`](../../PLANNING.md)를 따르고, 이 문서들은 기능마다 화면, API, 규칙, 완료 기준을 정리합니다. 둘이 다르면 PLANNING.md를 먼저 고치고 여기를 맞춥니다.

| 순서 | 문서 | 화면 | API |
|---|---|---|---|
| 0 | [구글 로그인](./00-login.md) | `/` | `GET /auth/login`, `GET /auth/callback`, `POST /auth/logout`, `GET /api/me` |
| 1 | [캘린더](./01-calendar.md) | `/calendar` | `GET /api/calendar` |
| 2 | [질문·답변](./02-question-answer.md) | `/calendar/[day]` | `GET /api/questions/[day]`, `POST /api/questions/[day]/media-upload`, `POST /api/questions/[day]/answers` |
| 3 | [최종 선택·결과](./03-decision-result.md) | `/decision`, `/result` | `POST /api/decisions`, `GET /api/result` |
| 4 | [개인정보 등록·매칭](./04-signup-matching.md) | `/` (정보 입력) | `POST /api/users` |
| 후순위 | [시연 모드](./99-demo-mode.md) | - | - |

## 공통 규칙

- DB는 Route Handler에서만 접근합니다. 브라우저에서 Supabase를 호출하지 않습니다.
- 사용자는 구글 로그인(Supabase Auth) 세션으로 식별합니다. 모든 API는 `lib/auth.ts`에서 로그인 사용자를 확인합니다.
- 날짜 판단은 모두 `lib/date.ts`의 KST 함수를 거칩니다.
- 실패 응답은 `{ "error": "에러코드", "message": "설명" }`이고, 에러 코드는 PLANNING.md 8장을 따릅니다.
- 상대방의 `name`, `contact`는 `GET /api/result`의 매칭 성공 응답에만 들어갑니다.
