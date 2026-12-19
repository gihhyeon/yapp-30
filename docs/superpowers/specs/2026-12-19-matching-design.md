# 개인정보 등록과 1:1 매칭 설계

## 목적

로그인한 사용자가 정보 입력 화면(시안 1-2)에서 이름·연락처를 등록하면, 회원 저장과 익명 1:1 매칭이 한 번에 처리되게 한다. 질문·답변(`answers.match_id`)이 `matches`를 참조하므로 이 작업이 그 기능의 선행 조건이다.

## 목표 / 비목표 / 실패 조건

- 목표: `matches` 테이블, `register_user` 함수, `POST /api/users`, 닉네임 자동 생성, `/api/me`의 매칭 여부
- 비목표: 홀수 인원 처리(마지막 사람은 다음 가입자를 기다림), 재매칭, 정보 수정, 탈퇴
- 실패 조건: 회원은 저장됐는데 매칭이 없는 사람이 생김 / 동시 가입으로 같은 대기자에게 두 명이 붙거나 둘 다 따로 대기 / 시연 계정과 실제 계정이 매칭됨 / 성사 전 응답에 이름·연락처가 실림

## 시안과의 차이로 바뀌는 스키마 (사용자 결정)

시안은 전화번호와 인스타그램 아이디를 각각 입력하고, 동의 체크가 2개다. 기존 `users`(`contact_type` + `contact` 하나, `consent_agreed` 하나)를 바꾼다. 원격 `users`는 0행이라 마이그레이션 하나로 바꾼다.

| 기존 | 변경 |
|---|---|
| `contact_type`, `contact` | `phone text null`(`^01[0-9]{8,9}$`), `instagram text null`(`^[a-z0-9._]{1,30}$`), **둘 중 하나 이상 필수** check |
| `consent_agreed` | `privacy_agreed`(개인정보 수집·이용), `disclosure_agreed`(성사 시 상대 공개), 둘 다 `true`여야 저장 |

- 정규화는 기존 규칙 그대로: 전화번호는 숫자만(`010-1234-5678` → `01012345678`), 인스타그램은 `@` 제거·소문자. 빈 문자열은 미입력(null)으로 본다.
- 결과 카드는 입력된 연락처를 모두 보여 준다. `/api/result`의 상대 정보는 `{ name, phone, instagram }`(없는 값은 null)로 바뀐다(`docs/features/03-decision-result.md` 예시 수정).

## 접근 방식

| 안 | 내용 | 판단 |
|---|---|---|
| A. DB 함수 `register_user` 한 번 호출 (채택) | 회원 insert + 대기자 찾기/매칭을 한 트랜잭션, advisory lock으로 직렬화 | PLANNING.md 7장 결정. 부분 성공·동시성 문제를 DB가 막음 |
| B. Route Handler에서 insert 후 matches 조회·갱신 | 쿼리 여러 번 | 중간 실패 시 매칭 없는 회원이 남고, 다시 가입하면 중복으로 막혀 복구 불가. 동시성 처리 불가 |

## 구성

- **마이그레이션 `alter_users_contacts`**: users 컬럼 교체(위 표). `supabase/schema.sql` users 섹션도 같은 모양으로 갱신
- **마이그레이션 `create_matches`**: PLANNING.md 7장의 `matches`(status 컬럼 없음) + RLS on + `revoke all ... from anon, authenticated`. `register_user(p_user_id, p_name, p_phone, p_instagram, p_nickname, p_privacy_agreed, p_disclosure_agreed, p_is_demo) returns uuid`: 7장 본문 그대로(lock → insert → 같은 `is_demo`의 가장 오래된 대기 매칭에 합류, 없으면 새 대기 매칭) + `revoke execute ... from public, anon, authenticated`. 질문·답변 세션이 기다리므로 API보다 먼저 적용하고 알린다
- **`lib/contact.ts`**: `normalizePhone`, `normalizeInstagram` (형식이 틀리면 null 대신 오류로 구분)
- **`lib/nickname.ts`**: `generateNickname()` — 형용사 15개 × 크리스마스 단어 15개 무작위, 중복 허용
- **`lib/match.ts`, `lib/date.ts`**: `feat/question-answer` 브랜치 파일을 **바이트 그대로** 가져온다(합칠 때 충돌 방지). `getActiveMatch`, `isDemoMode` 사용
- **`POST /api/users`**: 요청 `{ name, phone, instagram, privacyAgreed, disclosureAgreed }`
  - 미로그인 401, 검증 실패 400 `INVALID_INPUT`(이름 trim 1~50자, 연락처 둘 다 없음, 형식 오류, 동의 false), 중복 가입(`23505`) 409 `ALREADY_REGISTERED`
  - `is_demo`는 요청이 아니라 `isDemoMode()`로 정함
  - 성공 201 `{ nickname, matched }` — 이름·연락처는 응답에 넣지 않음
- **`GET /api/me`**: 등록 상태에 `matched: boolean` 추가
- **문서**: `docs/features/04-signup-matching.md`(프론트용), `docs/features/README.md`, PLANNING.md 6·7·8·13장과 변경 이력

## 검증

- 마이그레이션 후 SQL(롤백 트랜잭션): 두 명 가입 → 짝 / 세 번째 → 대기 / 시연·실제 분리 / 같은 id 재가입 → 23505 / 연락처 둘 다 없음·형식 오류·동의 false 거부 / anon·authenticated 실행 권한 없음 / `get_advisors`
- API: 빌드·린트, curl 401·400, 테스트 사용자 A로 실제 가입 → 201 `matched:false`, 재요청 409 → 두 번째 테스트 계정 B로 가입 → A·B 모두 `/api/me` `matched:true` → MCP로 matches 행 확인 후 테스트 users·matches 행 삭제(`users.id`가 `auth.users`를 참조해 SQL만으로 가짜 사용자를 만들기 어려움)

## 빌더 재량

닉네임 단어 목록, 검증 오류 메시지 문구, 파일 내 함수 분리.
