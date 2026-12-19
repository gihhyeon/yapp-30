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
