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
