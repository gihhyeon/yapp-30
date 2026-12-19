# AI 활용 History — 백엔드

> 해커톤(12/19) 동안 **백엔드** 작업에서 AI를 사용한 기록입니다.
> 시간순으로 한 줄씩 추가하고, 원본 대화는 `docs/ai-logs/`에 저장하거나 공유 링크를 붙입니다.

## 작성 규칙

- **한 작업 = 한 줄**. 시각은 실제 시각(HH:MM)으로 적습니다.
- **사람이 판단·수정한 점**은 반드시 채웁니다. (검증, 수정, 채택/기각 이유)
- AI 제안을 **버린 경우**도 기록합니다. 판단 과정을 보여주는 근거가 됩니다.
- 증거: Claude Code는 `/export` 파일을 `docs/ai-logs/`에, 웹 도구는 공유 링크를, 코드는 커밋 링크를 붙입니다.
- ⚠️ 커밋 전에 API 키, `.env` 값, 개인정보가 로그에 없는지 확인하고 가립니다.
- 단계: `조사` · `기획` · `디자인` · `개발` · `테스트` · `배포` · `발표`

## 기록

| # | 시각 | 담당 | 단계 | 도구 | 목적 | 핵심 프롬프트 (요약) | AI 결과 | 사람이 판단·수정한 점 | 증거 |
|---|---|---|---|---|---|---|---|---|---|
| 0 | 12/19 | 팀 공통 | 조사·기획 | Claude Code | 레퍼런스 조사, 서비스 구체화 | "단계적 공개형 소개팅·크리스마스 매칭 레퍼런스 조사 → 방향 질문 → 매칭·공개 순서·시연 모드·리스크·사업성 정리" | 레퍼런스 표(운영 여부 표시), 서비스명 후보, 날짜별 공개 순서, 4시간 범위·역할·타임라인 | 방향 질문 3개에 직접 답해 범위를 정함(누구나 가입 / 성별 선택 + 친구 모드 / 카드 + 연락처 공개). 실시간 채팅·결제·본인 인증 제외 확정 | `docs/ai-logs/` 에 export 추가 예정 |
| 1 | 12/19 14:55 | 백엔드 | 개발 | Claude Code + Supabase MCP | `users` 테이블 생성·검증 | "PLANNING.md 7장 기준으로 회원 스키마 작성, 원격 DB에 마이그레이션 적용 후 제약·권한 테스트" | `supabase/schema.sql` users 섹션, 마이그레이션 `create_users`, 제약 테스트 9개 통과(트랜잭션 롤백으로 데이터 미잔류) | 회원가입을 쿠키 토큰에서 구글 로그인으로 바꾸기로 직접 결정, 연락처 종류 구분·시연 계정 분리(`is_demo`) 방식 선택. AI가 프로젝트 기본 권한이 anon에게 열려 있음을 발견해 권한 회수 추가 | 마이그레이션 `create_users` |
| 2 | 12/19 | 백엔드 | 인프라 | Claude Code + Supabase MCP | DB 리전 변경 | "프로젝트 리전 확인" | 첫 프로젝트가 런던(eu-west-2)이라 한국 사용자·Vercel 기준 지연이 크다고 지적, 서울/런던 유지 두 안 제시 | 데이터가 없는 지금 서울(ap-northeast-2) 프로젝트 `yapp-30-seoul`로 다시 만들기로 결정, 같은 마이그레이션 재적용 후 테스트 9개 재통과 | 마이그레이션 `create_users` (yapp-30-seoul) |
| 3 | 12/19 15:04 | 백엔드 | 개발 | Claude Code (skill-creator) | AI 활용 History 기록 스킬 제작 | "AI_HISTORY_backend.md에 AI 활용 기록을 남길 수 있도록 스킬 하나 만들어보자" | .claude/skills/ai-history (SKILL.md + 표에 한 줄을 추가하는 append_row.py). 번호 자동, 한국 시각 기본값, \| 이스케이프, 예시 줄 정리, 필수 칸 검사. 복사본으로 테스트 5개 통과 | 스킬 위치(레포에 커밋해 팀 공유), 기록 시점(요청 시 + 작업 후 제안), 사람의 판단 칸 채우는 방식(대화에서 찾고 없으면 질문), 테스트 수준(실제 작업으로 가벼운 확인)을 AI가 제시한 선택지에서 직접 결정 | PR #4 (`.claude/skills/ai-history/`) |
| 4 | 12/19 14:52 | 팀 공통 | 기획 | Claude Code (pm-skills discover, grilling) | 캘린더·질문 답변 규칙 확정과 기능 문서화 | "캘린더, 질문 답변에 관해 그릴링 → 그릴링한 영역만 team-repo docs에 feature별로 문서화" | 질문 2라운드(13개)로 규칙 확정, docs/features/01-calendar.md·02-question-answer.md·99-demo-mode.md·README.md 작성. 칸 상태 4종, KST 열림, give-to-get 서버 검증, 수정 불가, 완료 기준 표 포함. 원격 PLANNING.md(구글 로그인 전환)와 비교해 인증·시연 문구를 맞춘 뒤 커밋 | AI 추천(19~24일 6칸)과 달리 12/1~24 24칸으로 결정, 상대 답변 여부는 내가 답하기 전까지 감추기로 선택(AI는 공개 추천). 글자 수는 그릴링의 200자 대신 팀 결정 500자로 정리. 시연 모드는 후순위로 미루고 별도 문서로 분리. AI가 그릴링하지 않은 가입·매칭, 최종 선택 문서까지 쓴 것을 지적해 삭제 | PR #1 (docs/features/) |
| 5 | 12/19 14:52 | 팀 공통 | 기획 | Claude Code | 질문 답변에 이미지·영상 첨부 설계 | "질문 답변에 이미지나 영상 같은 리소스도 가능하도록 문서 수정, Supabase Storage 사용" | 02-question-answer.md에 첨부 규칙 추가: 비공개 버킷 + 서명 URL로 상대 첨부도 give-to-get 유지, 서버 발급 업로드 URL로 브라우저가 fetch 업로드(Vercel 본문 4.5MB 제한 때문), answers 스키마·AnswerView 타입·INVALID_MEDIA 에러, 첨부 테스트 7개. 원칙 예외(브라우저 직접 업로드)와 EXIF·얼굴 사진 문제를 열린 질문으로 남김 | 답변에 이미지·영상을 허용하기로 직접 결정하고 저장소로 Supabase Storage 지정. 형식·용량 제한과 직접 업로드 예외는 팀 확인 사항으로 보류 | PR #1 (docs/features/02-question-answer.md) |
| 6 | 12/19 15:05 | 팀 공통 | 기획 | Claude Code (grilling) | 최종 선택·결과 규칙 확정과 문서화 | "PLANNING 문서 기반으로 회원 쪽 제외하고 남은 기능들 그릴링 → 기능 문서 추가와 PLANNING 반영" | 질문 2라운드(12개)로 확정, docs/features/03-decision-result.md 추가(결과 상태 NOT_DECIDED/PENDING/SUCCESS/FAILED, 화면별 이동, 완료 기준 14개). PLANNING.md에 24칸 운영 기간, 24일 답변 후 선택, 확인 창, NOT_DECIDED, 실패 화면 반영 | /decision 답변 요약은 AI 추천(둘 다 답한 칸 요약)과 달리 빼기로 결정. 거절한 쪽에 즉시 종료 화면을 보여주자는 AI 추천을 거절하고, 상대도 선택하거나 마감이 지나야 결과를 보게 함. 실패 화면 버튼은 캘린더 다시 보기 대신 처음으로. 마감 후 미선택은 실패로 간주, 개인정보 삭제는 MVP에서 제외 | PR #2 (docs/features/03-decision-result.md, PLANNING.md) |
| 7 | 12/19 15:45 | 백엔드 | 개발 | Claude Code (superpowers brainstorming·writing-plans·executing-plans) + Supabase MCP | 구글 소셜 로그인 구현 | superpowers 활용해서 구글 소셜 로그인 기능 만드는 작업 진행해보자 | 설계 문서·구현 계획 작성 후 구현: /auth/login·callback·logout Route Handler, 세션 갱신 proxy.ts, lib/auth.ts(getClaims sub로 사용자 확인), lib/errors.ts, GET /api/me, 프론트용 docs/features/00-login.md. curl로 리다이렉트·401·405 확인, 테스트 사용자로 실제 로그인 후 auth.users 생성 확인, 임시 회원 행으로 registered:true 확인 후 삭제 | 범위를 로그인 기반만(가입·매칭 제외)으로 직접 정함. Google Cloud OAuth 클라이언트와 Supabase Google 공급자는 시크릿이 대화에 남지 않도록 대시보드에서 직접 설정(AI의 Management API 제안 거절). 동의 화면 게시는 개인정보처리방침 URL이 필요해 배포 후로 미루고 테스트 사용자로 진행하기로 결정. 실제 로그인·보호 화면 접근을 브라우저에서 직접 확인 | PR #6 (`docs/superpowers/specs/2026-12-19-google-login-design.md`, `docs/features/00-login.md`) |
| 8 | 12/19 15:46 | 백엔드 | 개발 | Claude Code | 질문·답변 API와 답변 사진 첨부 구현 | "질문과 답 작업 진행, 답은 이미지 첨부 가능하게. 저장은 Supabase Storage, 업로드는 빠르게 개발할 수 있는 방식, 크기는 문제없는 크기, jpg·png·HEIF 같은 사진 형식만" | GET /api/calendar, GET /api/questions/[day], POST /api/questions/[day]/answers(multipart, 서버가 비공개 버킷 answer-images에 업로드 후 서명 URL 응답), lib/date·match·questions·answer-input, types/index.ts, schema.sql에 daily_questions·answers·버킷 섹션, 기능 문서·PLANNING 반영. 기존 문서의 서명 업로드 URL 2단계 대신 서버 경유 1단계(4MB, Vercel 4.5MB 한도 안)를 제안해 브라우저 직접 업로드 예외를 없앰. 매직 바이트 형식 판별, 입력 검사 경계값 12개 통과, build·lint 통과 | HEIC는 Safari 외 브라우저에서 안 보인다는 AI 지적을 듣고 AI 추천(받되 프론트에서 JPEG 변환)과 달리 아예 받지 않기로 결정. EXIF 위치정보 제거 추천도 MVP에서 하지 않기로 결정. matches 테이블은 회원 담당 세션이 만들기로 정함 | PR #8 (app/api/questions/, docs/features/02-question-answer.md), 마이그레이션 `create_daily_questions`·`create_answer_images_bucket` (yapp-30-seoul) |
| 9 | 12/19 16:14 | 백엔드 | 개발 | Claude Code (superpowers brainstorming·writing-plans·executing-plans) + Supabase MCP | 개인정보 등록·1:1 매칭 구현 | 매칭 작업 시작하자 / 회원 쪽 받는 거에 해당 필드들 다 들어있는지 점검 (디자인 시안 1-2 첨부) | 시안과 스키마를 대조해 연락처 칸 2개·동의 2개 불일치를 찾아 users 변경(alter_users_contacts), matches·register_user 적용(create_matches, advisory lock 한 트랜잭션). 롤백 트랜잭션으로 짝짓기·대기·시연 분리·중복 23505·형식/동의 위반 23514 확인, anon 실행 권한 없음. lib/contact.ts·nickname.ts(스크립트로 RED→GREEN), POST /api/users, /api/me matched, 프론트용 04-signup-matching.md. 질문·답변 세션과 matches 적용 시점·공유 파일(lib/match.ts, lib/date.ts)을 조율 | 시안을 근거로 연락처를 하나 이상 필수로 결정. +82 국제 표기 처리는 MVP에 불필요하다며 AI 제안 제외. 속도를 위해 2계정 실제 가입 테스트는 나중으로 미룸 | 마이그레이션 alter_users_contacts, create_matches, docs/features/04-signup-matching.md |
| 10 | 12/19 16:33 | 백엔드 | 개발 | Claude Code + Supabase MCP | 일일 질문 24개 문구 DB 반영 | "christmas_advent_questions.md 읽어서 질문 DB에 데이터 넣어줘" | 파일을 파싱해 1~24일 번호 검사 후 update SQL 생성, 마이그레이션 seed_daily_questions로 원격 적용(open_at 유지). schema.sql 시드를 실제 문구로 교체하고 임시 테이블에 실행해 원격과 24행 일치 확인, PLANNING 13장·기능 문서 반영 | 질문 문구는 팀이 작성해 파일로 전달, AI는 옮기기만 함. repo 반영은 PR로 하기로 결정 | 마이그레이션 seed_daily_questions (yapp-30-seoul), supabase/schema.sql |
| 11 | 12/19 16:38 | 백엔드 | 개발 | Claude Code | 질문 상세 응답에 상대 닉네임 추가 | "질문 상세 응답에 partnerNickname 추가 PR" | 프론트 코드(lib/api/questions.ts)의 TODO(백엔드)를 AI가 발견해 제안. types/index.ts QuestionDetail에 partnerNickname 추가, getQuestionDetail에서 답변 조회와 병렬로 users.nickname 조회. 프론트 타입(ApiQuestionDetail & { partnerNickname })과 호환, build·lint 통과 | 추가 여부를 결정. 프론트 파일은 백엔드 담당 범위 밖이라 건드리지 않음 | lib/questions.ts, types/index.ts |
| 12 | 12/19 16:39 | 백엔드 | 개발 | Claude Code + Supabase MCP | 최종 선택·결과 API 구현 | 최종 선택·결과 작업 시작하자 | decisions 테이블 적용(create_decisions, 롤백 테스트로 중복 23505·잘못된 choice 23514 확인), POST /api/decisions(24일 답변·마감·중복 검사), GET /api/result. 결과는 저장하지 않고 resultStatus(내 선택, 상대 선택, 마감) 순수 함수로 계산해 14개 조합을 스크립트로 RED→GREEN 확인, 마감 경계(12/25 00:00 KST)와 시연 모드 확인. 상대 이름·연락처는 SUCCESS 분기에서만 조회. 질문·답변 세션과 담당 겹침과 재사용 함수(getQuestion, hasAnswered)를 먼저 확인 | 작업 범위와 진행을 승인. 시연 사이트에서는 마감을 적용하지 않기로 한 팀 결정(배포 = 시연 사이트)을 그대로 따름. 대기 화면용 deadline 필드 추가는 AI 제안을 수용 | 마이그레이션 create_decisions, app/api/decisions/, app/api/result/ |

## 버린 제안 / 실패 기록

| # | 시각 | AI 제안 | 버린 이유 |
|---|---|---|---|
| 1 | 12/19 | PRD와 시나리오 문서를 Claude Docs 아티팩트로 작성 | 아티팩트가 아니라 팀 레포 docs 안에 기능별로 문서화하기로 함 |
| 2 | 12/19 15:05 | 내가 거절하면 상대 선택과 관계없이 바로 종료 화면 표시 | 상대방도 선택까지 마친 뒤에 결과 이후 화면을 볼 수 있어야 함 |
| 3 | 12/19 15:05 | 최종 선택 화면에 둘 다 답한 칸의 답변 요약 표시 | 프로토타입에서는 성공 시 이름·연락처, 실패 시 별도 화면만 필요 |
| 4 | 12/19 15:46 | HEIC도 받고 프론트 파일 선택 창 설정으로 JPEG 변환 유도, EXIF 위치정보는 서버에서 제거 | HEIC는 아예 받지 않고 JPG·PNG만 허용, EXIF 처리는 MVP 범위 밖으로 결정 |
| 5 | 12/19 16:14 | 전화번호 +82 국제 표기를 010으로 바꿔 받기 | MVP용이라 불필요, 빠르게 진행 |

