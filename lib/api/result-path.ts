import type { ResultStatus } from "@/types";

export const resultPath = {
  NOT_DECIDED: "/decision",
  PENDING: "/result/waiting",
  SUCCESS: "/result/success",
  FAILED: "/result/fail",
} as const satisfies Record<ResultStatus, string>;
