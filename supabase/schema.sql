-- =====================================================================
-- yapp-30 DB 스키마 (기준: PLANNING.md 7장)
-- 이 파일은 전체 스키마의 현재 상태입니다. 원격 DB에는 섹션별로
-- 마이그레이션으로 적용합니다 (Supabase MCP apply_migration, 이름은 각 섹션 제목).
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. users (마이그레이션: create_users, alter_users_contacts)
--    구글 로그인(auth.users) 1계정 = 회원 1명. 이름·연락처는 매칭 성사 시에만 공개.
--    alter_users_contacts: contact_type/contact/consent_agreed → phone/instagram, 동의 2개로 분리 (시안 1-2)
-- ---------------------------------------------------------------------
create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,  -- 구글 로그인 계정 id
  name text not null check (char_length(btrim(name)) between 1 and 50),
  nickname text not null,                                  -- 서버 자동 생성 (형용사 + 크리스마스 단어)
  is_demo boolean not null default false,                  -- 시연 배포(DEMO_MODE=true)에서 가입한 계정
  created_at timestamptz not null default now(),
  phone text,                                              -- 숫자만 (010-1234-5678 → 01012345678)
  instagram text,                                          -- @ 제거, 소문자
  privacy_agreed boolean not null check (privacy_agreed),        -- [필수] 개인정보 수집·이용 동의
  disclosure_agreed boolean not null check (disclosure_agreed),  -- [필수] 성사 시 상대에게 정보 공개 동의
  constraint users_phone_format check (phone is null or phone ~ '^01[0-9]{8,9}$'),
  constraint users_instagram_format check (instagram is null or instagram ~ '^[a-z0-9._]{1,30}$'),
  constraint users_contact_required check (phone is not null or instagram is not null)  -- 연락처 하나 이상
);

comment on table public.users is '회원. 이름·연락처는 양측 ACCEPT 시에만 상대에게 공개 (API에서 제어)';

-- RLS 켜고 정책은 만들지 않음 → anon/publishable 키로는 접근 불가, service_role만 접근
alter table public.users enable row level security;

-- 이 프로젝트는 새 테이블에 anon/authenticated 권한을 기본으로 주므로 명시적으로 회수 (RLS와 이중 방어)
revoke all on table public.users from anon, authenticated;


-- ---------------------------------------------------------------------
-- 2. matches (마이그레이션: create_matches)
--    1:1 익명 매칭. 상태 컬럼 없음: 대기 = user_b_id is null, 결과는 decisions로 계산
-- ---------------------------------------------------------------------
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_a_id uuid not null unique references public.users (id),  -- 먼저 가입해서 기다린 사람
  user_b_id uuid unique references public.users (id),           -- null이면 상대방 대기 중
  created_at timestamptz not null default now(),
  check (user_a_id <> user_b_id)
);

alter table public.matches enable row level security;
revoke all on table public.matches from anon, authenticated;


-- ---------------------------------------------------------------------
-- 3. register_user (마이그레이션: create_matches)
--    회원 저장 + 매칭을 한 트랜잭션으로. /api/users가 service role로 rpc 호출.
--    advisory lock으로 한 번에 하나씩, is_demo가 같은 사람끼리만 매칭.
--    중복 가입은 users 기본키 위반(23505), 형식·동의 위반은 check 위반(23514).
-- ---------------------------------------------------------------------
create or replace function public.register_user(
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

-- public 스키마 함수는 기본적으로 누구나 실행 가능하므로 회수 (service_role만 호출)
revoke execute on function public.register_user(uuid, text, text, text, text, boolean, boolean, boolean)
  from public, anon, authenticated;


-- 4. daily_questions (마이그레이션: create_daily_questions, 문구는 seed_daily_questions)
--    12/1~24 하루 하나, 모든 매칭이 같은 질문. 그 날 00:00 KST(open_at)에 열림.
--    문구를 바꿀 때는 update로 content만 바꾼다 (open_at·day는 그대로).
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
select v.day, v.content, make_timestamptz(2026, 12, v.day, 0, 0, 0, 'Asia/Seoul')
from (values
  (1, '쉬는 날엔 보통 뭐 하면서 시간을 보내요?'),
  (2, '요즘 가장 빠져 있는 게 뭐예요?'),
  (3, '가장 좋아하는 음식은 뭐예요?'),
  (4, '집에서 노는 게 좋아요, 밖에서 노는 게 좋아요?'),
  (5, '요즘 자주 듣는 노래는 뭐예요?'),
  (6, '가장 좋아하는 계절은 언제예요?'),
  (7, '커피파인가요, 차파인가요?'),
  (8, '최근 가장 재미있게 본 콘텐츠는 뭐예요?'),
  (9, '여행은 계획파인가요, 즉흥파인가요?'),
  (10, '친구들이 나를 어떤 사람이라고 말하나요?'),
  (11, '하루 중 가장 좋아하는 시간은 언제예요?'),
  (12, '스트레스받을 때 주로 어떻게 풀어요?'),
  (13, '갑자기 하루가 비면 뭘 하고 싶어요?'),
  (14, '친구들 사이에서 주로 어떤 역할인가요?'),
  (15, '처음 만난 사람과 빨리 친해지는 편인가요?'),
  (16, '연락은 칼답파인가요, 느긋한 편인가요?'),
  (17, '약속은 미리 잡는 편인가요, 즉흥적으로 잡는 편인가요?'),
  (18, '누군가에게 호감이 생기면 티가 나는 편인가요?'),
  (19, '처음 만나는 사람과 어떤 이야기를 나누는 게 좋아요?'),
  (20, '상대방에게 가장 궁금한 건 뭐예요?'),
  (21, '친해지고 싶은 사람에게 먼저 다가가는 편인가요?'),
  (22, '둘이 만난다면 어디서 시간을 보내고 싶어요?'),
  (23, '이번 크리스마스에 가장 하고 싶은 일은 뭐예요?'),
  (24, '우리 둘이 만나면 가장 먼저 뭘 하고 싶어요?')
) as v(day, content);


-- ---------------------------------------------------------------------
-- 5. answers (마이그레이션: create_answers)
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
-- 6. answer-images 버킷 (마이그레이션: create_answer_images_bucket)
--    비공개 버킷: storage.objects에 정책을 만들지 않으므로 anon/authenticated는 읽기·쓰기 불가.
--    업로드는 서버(service_role)만, 보기는 서버가 만든 서명 URL(1시간)로만.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('answer-images', 'answer-images', false, 4194304, array['image/jpeg', 'image/png']);


-- ---------------------------------------------------------------------
-- 7. decisions (마이그레이션: create_decisions)
--    최종 선택. 24일 답변 후 한 번만, 변경 불가 (중복은 23505 → ALREADY_DECIDED).
--    결과(SUCCESS/FAILED 등)는 저장하지 않고 두 행과 마감(12/25 00:00 KST)으로 /api/result에서 계산.
-- ---------------------------------------------------------------------
create table public.decisions (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id),
  user_id uuid not null references public.users (id),
  choice text not null check (choice in ('ACCEPT', 'DECLINE')),
  created_at timestamptz not null default now(),
  constraint decisions_one_per_user unique (match_id, user_id)
);

comment on table public.decisions is '최종 선택. 한 번만, 변경 불가. 결과는 저장하지 않고 두 행과 마감 시각으로 /api/result에서 계산';

alter table public.decisions enable row level security;
revoke all on table public.decisions from anon, authenticated;
