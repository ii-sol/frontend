export const requestsPath = "/v2/allowance/requests";

const statusLabels = {
  1: "응답 대기",
  4: "지급 완료",
  5: "거절",
  6: "취소",
  7: "지급 확인 중",
  8: "지급 보류",
};

export function allowanceStatus(status) {
  return statusLabels[status] ?? "처리 상태 확인 중";
}

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Seoul",
});

export function allowanceTime(timestamp) {
  const time = Date.parse(timestamp);
  return Number.isFinite(time) ? dateFormat.format(time) : "—";
}
