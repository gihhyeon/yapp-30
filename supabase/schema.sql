-- =====================================================================
-- yapp-30 DB 스키마 (기준: PLANNING.md 7장)
-- 이 파일은 전체 스키마의 현재 상태입니다. 원격 DB에는 섹션별로
-- 마이그레이션으로 적용합니다 (Supabase MCP apply_migration, 이름은 각 섹션 제목).
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. users (마이그레이션: create_users)
--    구글 로그인(auth.users) 1계정 = 회원 1명. 이름·연락처는 매칭 성사 시에만 공개.
-- ---------------------------------------------------------------------
create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,  -- 구글 로그인 계정 id
  name text not null check (char_length(btrim(name)) between 1 and 50),
  contact_type text not null check (contact_type in ('PHONE', 'INSTAGRAM')),
  contact text not null,                                   -- 서버에서 정규화한 값
  nickname text not null,                                  -- 서버 자동 생성 (형용사 + 크리스마스 단어)
  consent_agreed boolean not null check (consent_agreed),  -- 동의해야만 가입
  is_demo boolean not null default false,                  -- 시연 배포(DEMO_MODE=true)에서 가입한 계정
  created_at timestamptz not null default now(),
  constraint users_contact_format check (
    (contact_type = 'PHONE' and contact ~ '^01[0-9]{8,9}$') or
    (contact_type = 'INSTAGRAM' and contact ~ '^[a-z0-9._]{1,30}$')
  )
);

comment on table public.users is '회원. 이름·연락처는 양측 ACCEPT 시에만 상대에게 공개 (API에서 제어)';

-- RLS 켜고 정책은 만들지 않음 → anon/publishable 키로는 접근 불가, service_role만 접근
alter table public.users enable row level security;

-- 이 프로젝트는 새 테이블에 anon/authenticated 권한을 기본으로 주므로 명시적으로 회수 (RLS와 이중 방어)
revoke all on table public.users from anon, authenticated;


-- ---------------------------------------------------------------------
-- 2. matches (마이그레이션: create_matches)
--    회원 2명을 연결. user_b_id가 null이면 상대방 대기 중.
-- ---------------------------------------------------------------------
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_a_id uuid not null unique references public.users (id),
  user_b_id uuid unique references public.users (id),
  created_at timestamptz not null default now(),
  constraint matches_distinct_users check (user_a_id <> user_b_id)
);

alter table public.matches enable row level security;
revoke all on table public.matches from anon, authenticated;


-- ---------------------------------------------------------------------
-- 3. daily_questions (마이그레이션: create_daily_questions)
--    12월 1일~24일 공통 질문.
-- ---------------------------------------------------------------------
create table public.daily_questions (
  day int primary key check (day between 1 and 24),
  content text not null,
  open_at timestamptz not null
);

alter table public.daily_questions enable row level security;
revoke all on table public.daily_questions from anon, authenticated;

insert into public.daily_questions (day, content, open_at) values
  (1, '임시 질문 1: 요즘 가장 기대하는 일은 무엇인가요?', '2026-12-01 00:00:00+09'),
  (2, '임시 질문 2: 가장 좋아하는 계절과 그 이유는 무엇인가요?', '2026-12-02 00:00:00+09'),
  (3, '임시 질문 3: 하루 동안 꼭 지키는 나만의 루틴이 있나요?', '2026-12-03 00:00:00+09'),
  (4, '임시 질문 4: 최근에 새롭게 좋아하게 된 것이 있나요?', '2026-12-04 00:00:00+09'),
  (5, '임시 질문 5: 쉬는 날에는 보통 무엇을 하며 보내나요?', '2026-12-05 00:00:00+09'),
  (6, '임시 질문 6: 가장 좋아하는 음식은 무엇인가요?', '2026-12-06 00:00:00+09'),
  (7, '임시 질문 7: 요즘 자주 듣는 노래를 알려주세요.', '2026-12-07 00:00:00+09'),
  (8, '임시 질문 8: 기억에 남는 여행지가 있나요?', '2026-12-08 00:00:00+09'),
  (9, '임시 질문 9: 어린 시절의 꿈은 무엇이었나요?', '2026-12-09 00:00:00+09'),
  (10, '임시 질문 10: 기분이 좋아지는 작은 순간은 언제인가요?', '2026-12-10 00:00:00+09'),
  (11, '임시 질문 11: 가장 자신 있는 요리는 무엇인가요?', '2026-12-11 00:00:00+09'),
  (12, '임시 질문 12: 꼭 다시 보고 싶은 영화나 드라마가 있나요?', '2026-12-12 00:00:00+09'),
  (13, '임시 질문 13: 친구들이 나를 어떤 사람이라고 소개할까요?', '2026-12-13 00:00:00+09'),
  (14, '임시 질문 14: 최근에 고마움을 느낀 일이 있나요?', '2026-12-14 00:00:00+09'),
  (15, '임시 질문 15: 갖고 싶은 초능력이 하나 있다면 무엇인가요?', '2026-12-15 00:00:00+09'),
  (16, '임시 질문 16: 스트레스를 풀 때 주로 무엇을 하나요?', '2026-12-16 00:00:00+09'),
  (17, '임시 질문 17: 가장 좋아하는 날씨는 어떤 날씨인가요?', '2026-12-17 00:00:00+09'),
  (18, '임시 질문 18: 올해 새롭게 도전한 일이 있나요?', '2026-12-18 00:00:00+09'),
  (19, '임시 질문 19: 크리스마스 하면 가장 먼저 떠오르는 것은 무엇인가요?', '2026-12-19 00:00:00+09'),
  (20, '임시 질문 20: 올해 크리스마스에 꼭 먹고 싶은 음식은?', '2026-12-20 00:00:00+09'),
  (21, '임시 질문 21: 누군가에게 선물하고 싶은 것은 무엇인가요?', '2026-12-21 00:00:00+09'),
  (22, '임시 질문 22: 요즘 가장 자주 웃게 되는 이유는 무엇인가요?', '2026-12-22 00:00:00+09'),
  (23, '임시 질문 23: 올해 기억에 남는 순간 하나를 꼽는다면?', '2026-12-23 00:00:00+09'),
  (24, '임시 질문 24: 크리스마스이브에 가장 하고 싶은 일은 무엇인가요?', '2026-12-24 00:00:00+09');


-- ---------------------------------------------------------------------
-- 4. answers (마이그레이션: create_answers)
--    회원은 질문별 텍스트 답변을 한 번만 등록할 수 있음.
-- ---------------------------------------------------------------------
create table public.answers (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id),
  user_id uuid not null references public.users (id),
  day int not null references public.daily_questions (day),
  content text not null check (char_length(btrim(content)) between 1 and 500),
  created_at timestamptz not null default now(),
  constraint answers_match_user_day_unique unique (match_id, user_id, day)
);

alter table public.answers enable row level security;
revoke all on table public.answers from anon, authenticated;
