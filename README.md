# yapp-30

크리스마스를 앞둔 솔로끼리 1:1 익명 매칭하고, 12월 19일부터 24일까지 매일 질문 하나에 답하며 서로를 알아가는 웹서비스.

기획과 구현 규칙은 [`PLANNING.md`](./PLANNING.md)를 기준으로 합니다.

## 시작하기

```bash
npm install
cp .env.example .env.local   # 값 채우기 (service role 키는 Git에 올리지 않기)
npm run dev                  # http://localhost:3000
```

## 구조

Next.js(App Router) 앱 하나에 화면과 API를 함께 두고 Vercel에 배포합니다.

| 경로 | 내용 | 주 담당 |
|---|---|---|
| `PLANNING.md` | 팀 공용 기획 문서 (AI 도구에도 함께 넣어 사용) | 전원 |
| `app/` (`app/api` 제외) | 화면 | 프론트 |
| `app/api/` | Route Handler (DB 접근은 여기서만) | 백엔드 |
| `lib/`, `types/` | 서버 유틸, 공용 타입 | 백엔드 (타입은 공동) |
| `supabase/` | 스키마, 함수, 질문 시드 | 백엔드 |
| `docs/AI_HISTORY_frontend.md` | 프론트 AI 활용 History | 프론트 |
| `docs/AI_HISTORY_backend.md` | 백엔드 AI 활용 History | 백엔드 |
| `docs/ai-logs/` | AI 대화 원본 (export 파일, 스크린샷) | 전원 |
