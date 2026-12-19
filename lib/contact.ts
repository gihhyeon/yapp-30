// 연락처 정규화 (PLANNING.md 6장 "연락처"). DB check 제약(users_phone_format, users_instagram_format)과 같은 규칙.
// 서버(/api/users)에서 저장 전에 호출한다.

/** value가 null이면 미입력. ok:false는 입력했지만 형식이 틀림. */
export type ContactResult = { ok: true; value: string | null } | { ok: false };

const PHONE = /^01[0-9]{8,9}$/;
const INSTAGRAM = /^[a-z0-9._]{1,30}$/;

/** undefined·null·공백만 있는 문자열은 미입력, 문자열이 아닌 값은 형식 오류 */
function toTrimmed(input: unknown): string | null | undefined {
  if (input === undefined || input === null) return null;
  if (typeof input !== "string") return undefined;
  return input.trim() || null;
}

/** 전화번호: 숫자만 남김 (010-1234-5678 → 01012345678), 01로 시작하는 10~11자리 */
export function normalizePhone(input: unknown): ContactResult {
  const text = toTrimmed(input);
  if (text === undefined) return { ok: false };
  if (text === null) return { ok: true, value: null };
  const digits = text.replace(/\D/g, "");
  return PHONE.test(digits) ? { ok: true, value: digits } : { ok: false };
}

/** 인스타그램: 앞의 @ 제거, 소문자, 영문·숫자·.·_ 1~30자 */
export function normalizeInstagram(input: unknown): ContactResult {
  const text = toTrimmed(input);
  if (text === undefined) return { ok: false };
  if (text === null) return { ok: true, value: null };
  const id = text.replace(/^@/, "").trim().toLowerCase();
  if (!id) return { ok: true, value: null };
  return INSTAGRAM.test(id) ? { ok: true, value: id } : { ok: false };
}
