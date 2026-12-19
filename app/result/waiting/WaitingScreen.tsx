import { RudolphWaitingLayout } from "./RudolphWaitingLayout";

const deadlineFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "long",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function WaitingScreen({ deadline }: { deadline: string | null }) {
  return (
    <RudolphWaitingLayout
      headline={<>상대방의<br />선택을 기다리고 있어요</>}
      actionLabel="결과 확인하기"
      actionHref="/result"
    >
      {deadline && (
        <p>선택 마감 <time dateTime={deadline}>{deadlineFormat.format(new Date(deadline))}</time></p>
      )}
    </RudolphWaitingLayout>
  );
}
