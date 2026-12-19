import type { ReactNode } from "react";
import { RudolphWaitingLayout } from "@/app/result/waiting/RudolphWaitingLayout";

export function MatchingScreen({
  nickname = "졸린 루돌프",
  children,
}: {
  nickname?: string;
  children?: ReactNode;
}) {
  return (
    <RudolphWaitingLayout
      headline={
        <>
          {nickname}님의
          <br />
          상대를 찾는 중이에요.
        </>
      }
      actionLabel="매칭 중"
      footerActions={children}
    />
  );
}
