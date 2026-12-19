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
-- 2. daily_questions (마이그레이션: create_daily_questions)
--    12/1~24 하루 하나, 모든 매칭이 같은 질문. 그 날 00:00 KST(open_at)에 열림.
--    문구는 임시. 확정되면 update로 content만 바꾼다.
-- ---------------------------------------------------------------------
create table public.daily_questions (
  day int primary key check (day between 1 and 24),
  content text not null check (char_length(btrim(content)) > 0),
  open_at timestamptz not null
);

comment on table public.daily_questions is '일일 질문. open_at 전에는 API가 문구를 내려주지 않음';

alter table public.daily_questions enable row level security;
revoke all on table public.daily_questions from anon, authenticated;

insert into public.daily_questions (day, content, open_at)
select d, format('[임시] %s일의 질문', d), make_timestamptz(2026, 12, d, 0, 0, 0, 'Asia/Seoul')
from generate_series(1, 24) as d;


-- ---------------------------------------------------------------------
-- 3. answers (마이그레이션: create_answers) — matches 테이블이 있어야 적용 가능
--    질문당 1개, 수정 불가. 텍스트(0~500자)와 사진(0~1장) 중 하나는 있어야 함.
--    사진은 answer-images 버킷 경로만 저장: {match_id}/{day}/{user_id}/{uuid}.{jpg|png}
-- ---------------------------------------------------------------------
create table public.answers (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id),
  user_id uuid not null references public.users (id),
  day int not null references public.daily_questions (day),
  content text check (char_length(btrim(content)) between 1 and 500),  -- 앞뒤 공백 제거 후 저장
  image_path text,
  created_at timestamptz not null default now(),
  constraint answers_one_per_day unique (match_id, user_id, day),
  constraint answers_has_body check (content is not null or image_path is not null)
);

comment on table public.answers is '일일 답변. 상대 답변은 내 답변이 있을 때만 API가 내려줌 (give-to-get)';

alter table public.answers enable row level security;
revoke all on table public.answers from anon, authenticated;


-- ---------------------------------------------------------------------
-- 4. answer-images 버킷 (마이그레이션: create_answer_images_bucket)
--    비공개 버킷: storage.objects에 정책을 만들지 않으므로 anon/authenticated는 읽기·쓰기 불가.
--    업로드는 서버(service_role)만, 보기는 서버가 만든 서명 URL(1시간)로만.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('answer-images', 'answer-images', false, 4194304, array['image/jpeg', 'image/png']);
