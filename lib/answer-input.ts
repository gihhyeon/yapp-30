// 답변 입력 검사 (DB·네트워크 없음). 규칙: docs/features/02-question-answer.md "답변 구성".

export const MAX_ANSWER_LENGTH = 500;
/** Vercel 요청 본문 한도(4.5MB) 안에 텍스트와 함께 들어가는 크기 */
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export type ImageKind = { mimeType: "image/jpeg" | "image/png"; ext: "jpg" | "png" };

export type AnswerInput = {
  content: string | null;
  image: { bytes: Uint8Array; kind: ImageKind } | null;
};

export type AnswerInputError = "INVALID_INPUT" | "INVALID_MEDIA";

/** 파일 앞부분(매직 바이트)으로 형식 판별. 브라우저가 보낸 MIME 타입은 믿지 않는다. */
export function detectImageKind(bytes: Uint8Array): ImageKind | null {
  const startsWith = (sig: number[]) => sig.every((b, i) => bytes[i] === b);
  if (startsWith([0xff, 0xd8, 0xff])) return { mimeType: "image/jpeg", ext: "jpg" };
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { mimeType: "image/png", ext: "png" };
  }
  return null;
}

/**
 * multipart 폼의 `content`(텍스트), `image`(파일)를 검사한다.
 * 텍스트는 앞뒤 공백을 빼고 비면 없음으로 본다. 글자 수는 DB char_length와 같게 코드 포인트로 센다.
 */
export async function parseAnswerForm(
  form: FormData,
): Promise<{ ok: true; value: AnswerInput } | { ok: false; error: AnswerInputError }> {
  const rawContent = form.get("content");
  const rawImage = form.get("image");

  if (rawContent !== null && typeof rawContent !== "string") return { ok: false, error: "INVALID_INPUT" };
  const trimmed = rawContent?.trim() ?? "";
  if (Array.from(trimmed).length > MAX_ANSWER_LENGTH) return { ok: false, error: "INVALID_INPUT" };
  const content = trimmed === "" ? null : trimmed;

  if (rawImage !== null && typeof rawImage === "string") return { ok: false, error: "INVALID_INPUT" };
  // 파일을 고르지 않은 <input type="file">은 크기 0인 빈 파일로 온다 → 첨부 없음
  const file = rawImage && rawImage.size > 0 ? rawImage : null;

  let image: AnswerInput["image"] = null;
  if (file) {
    if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: "INVALID_MEDIA" };
    const bytes = new Uint8Array(await file.arrayBuffer());
    const kind = detectImageKind(bytes);
    if (!kind) return { ok: false, error: "INVALID_MEDIA" };
    image = { bytes, kind };
  }

  if (!content && !image) return { ok: false, error: "INVALID_INPUT" };
  return { ok: true, value: { content, image } };
}
