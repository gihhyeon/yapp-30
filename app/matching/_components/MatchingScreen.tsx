import { RudolphWaitingLayout } from "@/app/result/waiting/RudolphWaitingLayout";

export function MatchingScreen({ nickname = "졸린 루돌프" }: { nickname?: string }) {
  return (
    <RudolphWaitingLayout
      headline={
        <>
          {nickname}님과 함께할
          <br />
          루돌프를 찾고 있어요
        </>
      }
      actionLabel="매칭 중"
    />
  );
}
