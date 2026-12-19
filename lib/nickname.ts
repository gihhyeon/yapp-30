// 닉네임 자동 생성 (PLANNING.md 6장 "닉네임"): "형용사 + 크리스마스 단어". 사용자가 정하거나 고칠 수 없음, 중복 허용.

const ADJECTIVES = [
  "졸린", "수줍은", "반짝이는", "포근한", "설레는",
  "따뜻한", "조용한", "느긋한", "다정한", "말랑한",
  "용감한", "엉뚱한", "부지런한", "몽글몽글한", "새침한",
];

const CHRISTMAS_WORDS = [
  "루돌프", "눈사람", "트리", "산타", "양말",
  "썰매", "진저쿠키", "종", "별", "눈꽃",
  "선물상자", "호빵", "벙어리장갑", "목도리", "캐롤",
];

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/** 예: "졸린 루돌프" */
export function generateNickname(): string {
  return `${pick(ADJECTIVES)} ${pick(CHRISTMAS_WORDS)}`;
}
