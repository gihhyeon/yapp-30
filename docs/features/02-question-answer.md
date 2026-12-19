# 2. 질문·답변

그 날의 질문에 텍스트나 사진으로 답하면 상대방 답변이 열립니다 (give-to-get). 이 규칙은 화면이 아니라 서버에서 지키며, 사진에도 똑같이 적용합니다.

## 화면

| 경로 | 내용 |
|---|---|
| `/calendar/[day]` | 질문, 내 답변 입력(텍스트 + 사진 1장) 또는 내 답변, 상대방 답변 영역 |

### 상대방 답변 영역

| 내 답변 | 상대방 답변 | 표시 |
|---|---|---|
| 없음 | 상관없음 | "내 답변을 등록하면 상대방 답변을 볼 수 있어요" (잠김) |
| 있음 | 없음 | "상대방이 아직 답변하지 않았어요" (대기) |
| 있음 | 있음 | 상대방 답변 공개 (텍스트, 사진) |

- 제출 버튼 근처에 "제출하면 수정할 수 없어요"를 표시합니다.
- 사진은 제출 버튼을 누를 때 텍스트와 함께 한 번에 올라갑니다. 제출 중에는 버튼을 막고 진행 상태를 보여 줍니다.
- 파일 선택 창은 `accept="image/jpeg,image/png"`로 둡니다. 아이폰은 이렇게 두면 HEIC 사진을 JPEG로 바꿔서 올립니다.
- 24일 칸에서 내 답변이 있으면 "최종 선택하기" 버튼을 보여 줍니다 (`/decision`으로 이동). 상대 답변 여부와 관계없습니다.

## 답변 구성

| 항목 | 규칙 |
|---|---|
| 텍스트 | 앞뒤 공백을 뺀 0 ~ 500자 |
| 사진 | 0 ~ 1장, JPG(`image/jpeg`) 또는 PNG(`image/png`), 최대 4MB |
| 최소 조건 | 텍스트와 사진 중 하나는 있어야 함 |

- 형식은 브라우저가 보낸 MIME 타입이 아니라 서버가 파일 앞부분(매직 바이트)으로 판별합니다.
- HEIC/HEIF, WebP, GIF, 영상은 받지 않습니다. HEIC는 Safari 외 브라우저에서 보이지 않아 상대가 못 볼 수 있기 때문입니다.
- 4MB는 Vercel 요청 본문 한도(4.5MB) 안에 텍스트와 함께 들어가는 크기입니다. 휴대폰 원본이 더 크면 프론트에서 줄여서 올립니다(선택).
- EXIF(촬영 위치 등)는 지우지 않고 그대로 저장합니다 (MVP 결정).

## 사진 저장 (Supabase Storage)

- 버킷: `answer-images`, **비공개(private)** 버킷. 공개 버킷을 쓰면 URL만으로 누구나 상대 답변을 볼 수 있어 give-to-get이 깨집니다. 버킷에도 4MB·JPG/PNG 제한을 걸어 둡니다.
- 파일 경로: `{matchId}/{day}/{userId}/{무작위 id}.{jpg|png}`
- 업로드: 브라우저가 `multipart/form-data`로 답변 API에 보내면 **서버가** service role로 버킷에 올립니다. 브라우저는 Storage에 직접 접근하지 않으므로 PLANNING.md 2장 "DB 접근은 서버에서만" 원칙에 예외가 없습니다.
- 보기: 서버가 `createSignedUrls`로 1시간짜리 서명 URL을 만들어 응답에 넣습니다. 상대 사진의 URL은 `partnerAnswer`를 내려줄 수 있을 때만 만듭니다. 화면을 오래 열어 두면 URL이 만료되니 다시 조회합니다.
- 답변 저장에 실패하면 방금 올린 사진을 지웁니다. 업로드만 남는 파일이 생기지 않습니다.

```mermaid
sequenceDiagram
  participant B as 브라우저
  participant S as Route Handler
  participant ST as Storage
  participant DB as DB
  B->>S: POST answers (content, image)
  S->>S: 로그인·매칭·열림·형식·중복 확인
  S->>ST: 사진 업로드 (service role)
  S->>DB: answers insert
  S->>ST: 서명 URL 생성
  S-->>B: 201 저장된 답변 + 서명 URL
```

## API

### `GET /api/questions/[day]`

```json
{
  "day": 20,
  "question": "올해 크리스마스에 꼭 먹고 싶은 음식은?",
  "partnerNickname": "졸린 루돌프",
  "status": "WAITING",
  "myAnswer": {
    "content": "케이크 한 판 혼자 다 먹기",
    "imageUrl": "https://...supabase.co/storage/v1/object/sign/answer-images/...?token=..."
  },
  "partnerAnswer": null
}
```

- `status`는 `OPEN` / `WAITING` / `REVEALED` 중 하나입니다 (`LOCKED`면 403).
- `myAnswer`, `partnerAnswer`는 `{ content, imageUrl }` 객체 또는 `null`입니다. 텍스트나 사진이 없으면 그 필드가 `null`입니다.

### `POST /api/questions/[day]/answers`

요청: `multipart/form-data`

| 필드 | 타입 | 설명 |
|---|---|---|
| `content` | 문자열 (선택) | 텍스트 답변 |
| `image` | 파일 (선택) | JPG·PNG, 4MB 이하 |

```ts
const form = new FormData();
form.append("content", text);
if (file) form.append("image", file);
await fetch(`/api/questions/${day}/answers`, { method: "POST", body: form });
// Content-Type 헤더는 직접 넣지 않습니다 (브라우저가 boundary와 함께 넣음)
```

응답 (`201`): `GET /api/questions/[day]`와 같은 형태. 상대가 이미 답했다면 `partnerAnswer`가 바로 채워집니다.

### 공용 타입 (`types/index.ts`)

```ts
export interface AnswerView {
  content: string | null;
  imageUrl: string | null; // 서명 URL, 1시간 유효
}

export interface QuestionDetail {
  day: number;
  question: string;
  partnerNickname: string; // 상대 닉네임, 답변 여부와 관계없이 항상 포함
  status: "OPEN" | "WAITING" | "REVEALED";
  myAnswer: AnswerView | null;
  partnerAnswer: AnswerView | null;
}
```

### 스키마 (`answers`)

```sql
create table public.answers (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id),
  user_id uuid not null references public.users (id),
  day int not null references public.daily_questions (day),
  content text check (char_length(btrim(content)) between 1 and 500),
  image_path text,
  created_at timestamptz not null default now(),
  constraint answers_one_per_day unique (match_id, user_id, day),
  constraint answers_has_body check (content is not null or image_path is not null)
);
```

## 규칙

| 규칙 | 위반 시 |
|---|---|
| 열리지 않은 날짜는 질문 문구를 내려주지 않고 답변도 받지 않음 | `QUESTION_LOCKED` (403) |
| 내 답변이 없으면 `partnerAnswer`는 항상 `null`이고, 상대 사진의 서명 URL도 만들지 않음 | - |
| 텍스트와 사진이 모두 없거나, 텍스트가 500자 초과, day가 1~24 정수가 아님 | `INVALID_INPUT` (400) |
| 사진 형식이 JPG·PNG가 아니거나 4MB 초과 | `INVALID_MEDIA` (400) |
| 질문당 답변 1개, 수정 불가 (사진 교체도 불가) | `ALREADY_ANSWERED` (409) |
| 매칭 상대가 없으면 접근 불가 | `NOT_MATCHED` (409) |

- 지난 날짜 칸에도 늦게 답할 수 있습니다. 답하면 같은 규칙으로 상대 답변이 열립니다.
- 질문 24개는 모든 매칭에 같습니다. 문구는 `supabase/schema.sql`의 `daily_questions` 시드에 있습니다.

## 완료 기준

| ID | 상황 | 기대 결과 |
|---|---|---|
| H4 | 상대 미답변, 내가 오늘 칸에 답함 | 대기 표시, 상태 `WAITING` |
| H5 | 상대가 먼저 답함, 내가 답함 | 제출 직후 상대 답변 공개, 상태 `REVEALED` |
| H6 | 내 답만 있던 칸에 상대가 나중에 답함 | 다시 열면 상대 답변 공개 |
| H7 | 지난 칸에 늦게 답함 | 저장되고 상대 답변 또는 대기 표시 |
| M1 | 텍스트 + 사진으로 답함 | 내 답변에 사진이 보이고, 상대도 답했으면 상대 사진이 보임 |
| M2 | 텍스트 없이 사진만으로 답함 | 저장됨 |
| E3 | 열리지 않은 날짜를 API로 직접 요청 | 403, 질문 문구 없음 |
| E4 | 텍스트도 사진도 없이 제출 | 400 |
| E5 | 500자 답 | 저장됨 |
| E6 | 501자 답 | 400. 화면에서는 500자에서 입력이 막힘 |
| E7 | 같은 칸에 다시 답함 | 409, 처음 답이 그대로 남음 |
| E11 | 허용되지 않은 형식(HEIC, 이름만 `.jpg`인 `.exe`) 또는 4MB 초과 사진 | 400 `INVALID_MEDIA`, 답변 저장 안 됨 |
| P1 | 내 답이 없는 칸의 응답을 개발자 도구로 확인 | `partnerAnswer`가 `null`, 응답 어디에도 상대 사진 URL 없음 |
| P6 | 익명(anon) 키로 `answer-images` 버킷 파일을 직접 요청 | 거부됨 |
| P7 | 서명 URL을 만료 시간 뒤에 열기 | 거부됨 |

## 열린 질문

- 얼굴 사진을 허용할지 ("얼굴보다 생각 먼저"라는 가치 제안과 충돌할 수 있음)
