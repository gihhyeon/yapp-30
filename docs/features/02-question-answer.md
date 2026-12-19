# 2. 질문·답변

그 날의 질문에 텍스트, 이미지, 영상으로 답하면 상대방 답변이 열립니다 (give-to-get). 이 규칙은 화면이 아니라 서버에서 지키며, 첨부 파일에도 똑같이 적용합니다.

## 화면

| 경로 | 내용 |
|---|---|
| `/calendar/[day]` | 질문, 내 답변 입력(텍스트 + 첨부 1개) 또는 내 답변, 상대방 답변 영역 |

### 상대방 답변 영역

| 내 답변 | 상대방 답변 | 표시 |
|---|---|---|
| 없음 | 상관없음 | "내 답변을 등록하면 상대방 답변을 볼 수 있어요" (잠김) |
| 있음 | 없음 | "상대방이 아직 답변하지 않았어요" (대기) |
| 있음 | 있음 | 상대방 답변 공개 (텍스트, 이미지 또는 영상) |

- 제출 버튼 근처에 "제출하면 수정할 수 없어요"를 표시합니다.
- 첨부는 업로드가 끝나야 제출 버튼이 활성화됩니다. 업로드 중에는 진행 상태를 보여 줍니다.
- 24일 칸에서 내 답변이 있으면 "최종 선택하기" 버튼을 보여 줍니다 (`/decision`으로 이동). 상대 답변 여부와 관계없습니다.

## 답변 구성

| 항목 | 규칙 |
|---|---|
| 텍스트 | 앞뒤 공백을 뺀 0 ~ 500자 |
| 첨부 | 0 ~ 1개, 이미지 또는 영상 |
| 최소 조건 | 텍스트와 첨부 중 하나는 있어야 함 |
| 이미지 | `image/jpeg`, `image/png`, `image/webp`, 최대 5MB (제안) |
| 영상 | `video/mp4`, `video/quicktime`, `video/webm`, 최대 50MB (제안) |

## 첨부 저장 (Supabase Storage)

- 버킷: `answer-media`, **비공개(private)** 버킷입니다. 공개 버킷을 쓰면 URL만으로 누구나 상대 답변을 볼 수 있어 give-to-get이 깨집니다.
- 파일 경로: `{matchId}/{day}/{userId}/{무작위 id}.{확장자}`
- 보기: 서버가 `createSignedUrl`로 만료 시간이 있는 URL(1시간, 제안)을 만들어 응답에 넣습니다. 상대 첨부의 URL은 `partnerAnswer`를 내려줄 수 있을 때만 만듭니다.
- 업로드: 서버가 `createSignedUploadUrl`로 이 경로 하나에만 쓸 수 있는 업로드 URL을 발급하고, 브라우저는 그 URL로 파일을 직접 올립니다. 브라우저는 supabase-js 없이 `fetch`로만 올립니다.

> 업로드만은 브라우저가 Storage로 직접 보냅니다. Vercel Route Handler는 요청 본문이 약 4.5MB로 제한되어 영상을 받을 수 없기 때문입니다. 브라우저는 서버가 발급한 경로 하나에 한 번 쓸 수 있을 뿐이고, DB나 다른 파일은 읽을 수 없습니다. PLANNING.md 2장 "DB 접근은 서버에서만, 예외는 로그인뿐" 원칙에 예외를 하나 더 두는 것이므로 팀 확인이 필요합니다.

```mermaid
sequenceDiagram
  participant B as 브라우저
  participant S as Route Handler
  participant ST as Storage
  B->>S: POST media-upload (타입, 크기)
  S-->>B: 경로 + 업로드 URL
  B->>ST: 파일 업로드
  B->>S: POST answers (텍스트, 경로)
  S->>ST: 경로에 파일이 있는지 확인
  S-->>B: 저장된 답변 + 서명 URL
```

## API

### `GET /api/questions/[day]`

```json
{
  "day": 20,
  "question": "올해 크리스마스에 꼭 먹고 싶은 음식은?",
  "status": "WAITING",
  "myAnswer": {
    "content": "케이크 한 판 혼자 다 먹기",
    "media": { "type": "image", "url": "https://...signed-url..." }
  },
  "partnerAnswer": null
}
```

- `myAnswer`, `partnerAnswer`는 `{ content, media }` 객체 또는 `null`입니다. 텍스트나 첨부가 없으면 그 필드가 `null`입니다.

### `POST /api/questions/[day]/media-upload`

업로드 URL을 발급합니다. 답변을 저장하지는 않습니다.

요청:

```json
{ "mimeType": "video/mp4", "size": 18000000 }
```

응답 (`201`):

```json
{ "path": "match-id/20/user-id/abc123.mp4", "uploadUrl": "https://...signed-upload-url..." }
```

### `POST /api/questions/[day]/answers`

요청:

```json
{ "content": "케이크 한 판 혼자 다 먹기", "mediaPath": "match-id/20/user-id/abc123.mp4" }
```

응답 (`201`): `GET /api/questions/[day]`와 같은 형태. 상대가 이미 답했다면 `partnerAnswer`가 바로 채워집니다.

### 공용 타입 변경 (`types/index.ts`)

```ts
export type MediaType = "image" | "video";

export interface AnswerView {
  content: string | null;
  media: { type: MediaType; url: string } | null;
}

export interface QuestionDetail {
  day: number;
  question: string;
  status: DayStatus;
  myAnswer: AnswerView | null;
  partnerAnswer: AnswerView | null;
}
```

### 스키마 변경 (`answers`)

```sql
alter table answers alter column content drop not null;
alter table answers add column media_path text;
alter table answers add column media_type text check (media_type in ('image', 'video'));
alter table answers add constraint answers_has_body
  check (content is not null or media_path is not null);
```

## 규칙

| 규칙 | 위반 시 |
|---|---|
| 열리지 않은 날짜는 질문 문구도, 업로드 URL도 내려주지 않음 | `QUESTION_LOCKED` (403) |
| 내 답변이 없으면 `partnerAnswer`는 항상 `null`이고, 상대 첨부의 서명 URL도 만들지 않음 | - |
| 텍스트와 첨부가 모두 없거나, 텍스트가 500자 초과 | `INVALID_INPUT` (400) |
| 첨부 형식이나 크기가 허용 범위 밖 | `INVALID_MEDIA` (400) |
| `mediaPath`가 내 경로(`{matchId}/{day}/{userId}/`)가 아니거나 업로드된 파일이 없음 | `INVALID_MEDIA` (400) |
| 질문당 답변 1개, 수정 불가 (첨부 교체도 불가) | `ALREADY_ANSWERED` (409) |
| 이미 답한 날짜에 업로드 URL 요청 | `ALREADY_ANSWERED` (409) |
| 매칭 상대가 없으면 접근 불가 | `NOT_MATCHED` (409) |

- 지난 날짜 칸에도 늦게 답할 수 있습니다. 답하면 같은 규칙으로 상대 답변이 열립니다.
- 질문 24개는 모든 매칭에 같습니다. 문구는 아직 미정이라 임시 질문으로 개발합니다.
- 업로드만 하고 제출하지 않은 파일은 Storage에 남습니다. MVP에서는 지우지 않습니다.

## 완료 기준

| ID | 상황 | 기대 결과 |
|---|---|---|
| H4 | 상대 미답변, 내가 오늘 칸에 답함 | 대기 표시, 상태 `WAITING` |
| H5 | 상대가 먼저 답함, 내가 답함 | 제출 직후 상대 답변 공개, 상태 `REVEALED` |
| H6 | 내 답만 있던 칸에 상대가 나중에 답함 | 다시 열면 상대 답변 공개 |
| H7 | 지난 칸에 늦게 답함 | 저장되고 상대 답변 또는 대기 표시 |
| M1 | 텍스트 + 이미지로 답함 | 내 답변에 이미지가 보이고, 상대도 답했으면 상대 첨부가 재생·표시됨 |
| M2 | 텍스트 없이 영상만으로 답함 | 저장됨 |
| E3 | 열리지 않은 날짜를 API로 직접 요청 | 403, 질문 문구 없음 |
| E4 | 텍스트도 첨부도 없이 제출 | 400 |
| E5 | 500자 답 | 저장됨 |
| E6 | 501자 답 | 400. 화면에서는 500자에서 입력이 막힘 |
| E7 | 같은 칸에 다시 답함 | 409, 처음 답이 그대로 남음 |
| E11 | 허용되지 않은 형식(예: `.exe`) 또는 크기 초과 파일 | 업로드 URL 발급 거부, 400 |
| E12 | 업로드 URL만 받고 파일을 올리지 않은 채 제출 | 400 |
| P1 | 내 답이 없는 칸의 응답을 개발자 도구로 확인 | `partnerAnswer`가 `null`, 응답 어디에도 상대 파일 URL 없음 |
| P5 | 다른 사용자의 파일 경로를 `mediaPath`로 넣어 제출 | 400 |
| P6 | 익명(anon) 키로 `answer-media` 버킷 파일을 직접 요청 | 거부됨 |
| P7 | 서명 URL을 만료 시간 뒤에 열기 | 거부됨 |

## 열린 질문

- 업로드를 브라우저에서 Storage로 직접 보내는 예외를 팀이 받아들일지 (받아들이지 않으면 영상은 4.5MB 이하로 제한)
- 첨부 형식과 크기 제한 (위 표의 값은 제안)
- 사진 EXIF의 위치정보를 지울지 (지우지 않으면 촬영 위치가 상대에게 넘어갈 수 있음)
- 얼굴 사진을 허용할지 ("얼굴보다 생각 먼저"라는 가치 제안과 충돌할 수 있음)
- 질문 24개 문구 작성 담당과 시점
