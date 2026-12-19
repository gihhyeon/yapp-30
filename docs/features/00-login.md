# 0. 구글 로그인

구글 계정으로 로그인하고, 로그인 상태와 개인정보 등록 여부에 따라 화면을 나눕니다. 개인정보 등록·매칭은 [`04-signup-matching.md`](./04-signup-matching.md)에 있습니다.

## 화면

| 위치 | 내용 |
|---|---|
| `/` (로그인 전) | "구글로 시작하기" 버튼 = `<a href="/auth/login">`. 버튼 대신 `fetch`로 부르면 안 됨 (구글 화면으로 페이지 자체가 이동해야 함) |
| `/` (로그인 후, 미등록) | 개인정보 등록 화면. 이름 칸 기본값은 `/api/me`의 `suggestedName` |
| `/` (로그인 후, 등록 완료) | `/calendar`로 이동 |
| `/?error=login_failed` | "로그인에 실패했어요. 다시 시도해 주세요." 안내 + 로그인 버튼 |
| 로그아웃 | `<form method="post" action="/auth/logout"><button>로그아웃</button></form>`. 링크(`<a>`)로 만들면 안 됨 (GET은 405) |

루트 화면은 로그인 여부를 서버에서 확인하고, 로그인한 사용자는 `/api/me`로 등록 상태를 확인합니다. 미등록 사용자는 이름, 연락처, 인스타그램 아이디와 필수 동의 항목을 입력합니다. 현재 화면은 입력 검증까지 구현되어 있으며, 저장과 매칭은 아직 구현되지 않은 `POST /api/users`에 연결해야 합니다.

## API

### `GET /auth/login`

구글 로그인 화면으로 이동합니다. 로그인을 마치면 `/auth/callback`을 거쳐 `/`로 돌아옵니다.

### `GET /auth/callback`

구글이 돌려보내는 주소입니다. 화면에서 직접 부르지 않습니다. 성공하면 `/`, 실패하거나 사용자가 구글 화면에서 취소하면 `/?error=login_failed`로 이동합니다.

### `POST /auth/logout`

세션을 지우고 `/`로 이동합니다(303).

### `GET /api/me`

화면이 처음 열릴 때 호출해 어떤 화면을 보여줄지 정합니다. 쿠키는 같은 도메인이라 자동으로 붙습니다.

| 상태 | 응답 | 화면 |
|---|---|---|
| 로그인 안 함 | `401 { "error": "UNAUTHORIZED", "message": "로그인이 필요해요." }` | 로그인 버튼 |
| 로그인, 미등록 | `200 { "registered": false, "suggestedName": "홍길동" }` | 개인정보 등록 |
| 로그인, 등록, 상대 배정됨 | `200 { "registered": true, "nickname": "졸린 루돌프", "matched": true }` | 캘린더 |
| 로그인, 등록, 상대 대기 중 | `200 { "registered": true, "nickname": "졸린 루돌프", "matched": false }` | "상대를 찾는 중" 안내 (캘린더 API는 `NOT_MATCHED`) |

- `suggestedName`은 구글 계정 이름이고 없으면 `null`입니다. 입력 칸 기본값으로만 쓰고, 사용자가 고칠 수 있습니다.
- 응답에 이름·연락처·구글 이메일은 들어가지 않습니다.
- `matched`는 상대가 배정됐는지입니다. 등록은 [`04-signup-matching.md`](./04-signup-matching.md)를 봅니다.

## 규칙

- `/calendar`, `/decision`, `/result`(하위 경로 포함)는 로그인하지 않으면 서버(`proxy.ts`)가 `/`로 보냅니다. 등록 여부는 화면이 `/api/me`로 확인합니다.
- 로그인 세션은 `proxy.ts`가 요청마다 갱신합니다. 화면에서 따로 할 일은 없습니다.
- 카카오톡·인스타그램 같은 인앱 브라우저에서는 구글이 로그인을 막습니다(`403 disallowed_useragent`). user agent로 인앱 브라우저를 감지하면 로그인 버튼 대신 "Safari/Chrome에서 열기" 안내를 보여 주세요.
- 구글 OAuth 동의 화면이 테스트 상태인 동안에는 Google Cloud Console에 테스트 사용자로 등록한 계정만 로그인할 수 있습니다.

## 완료 기준

| ID | 상황 | 기대 결과 |
|---|---|---|
| L1 | 로그인 버튼 클릭 | 구글 로그인 화면으로 이동, 로그인 후 `/`로 돌아옴 |
| L2 | 구글 화면에서 취소 | `/?error=login_failed` |
| L3 | `code` 없이 `/auth/callback` 접근 | `/?error=login_failed` (500 아님) |
| L4 | 로그인 안 하고 `/calendar` 접근 | `/`로 이동 |
| L5 | 로그인하고 `/calendar` 접근 | `/`로 튕기지 않음 |
| L6 | 로그인 안 하고 `GET /api/me` | 401 `UNAUTHORIZED` |
| L7 | 로그인, 미등록 | `registered: false`, `suggestedName`에 구글 이름 |
| L8 | 로그인, 등록 완료 | `registered: true`, `nickname`만 있고 이름·연락처 없음 |
| L9 | `GET /auth/logout` (링크 미리 불러오기 등) | 405, 로그아웃되지 않음 |
| L10 | 로그아웃 버튼 | 세션 삭제 후 `/`, 이후 `/api/me`는 401 |
