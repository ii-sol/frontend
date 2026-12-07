export const requestsPath = "/v2/allowance/requests";

const statusLabels = {
  1: "응답 대기",
  4: "지급 완료",
  5: "거절",
  6: "취소",
  7: "지급 확인 중",
  8: "지급 보류",
};
const statusTones = { 1: "amber", 4: "green", 5: "rose", 7: "blue", 8: "amber" };

export function allowanceStatus(status) {
  return statusLabels[status] ?? "처리 상태 확인 중";
}

export function allowanceTone(status) {
  return statusTones[status];
}

export function guardianName(family, parentId) {
  return family?.find(({ sn }) => String(sn) === String(parentId))?.name ?? "보호자";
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
