import { readMoneyInput } from "../../utils/moneyInput";

export const goalsUrl = "/v2/education/goals";
export const goalsPath = "/education/goals";
export const practicePath = "/education/practice";

export function goalPath(id) {
  return goalsPath + "/" + encodeURIComponent(id);
}

export function goalIdValid(id) {
  return /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id);
}

export function goalUrl(id) {
  return goalsUrl + "/" + encodeURIComponent(id);
}

export const decisionLabels = {
  BUY_NOW: "지금 사기",
  WAIT: "기다리기",
  FIND_ALTERNATIVE: "다른 선택 찾기",
};

const date = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  dateStyle: "medium",
});

export function educationDate(value) {
  const stamp = Date.parse(value);
  return Number.isFinite(stamp) ? date.format(stamp) : "—";
}

export function goalVisibility(goal) {
  if (goal.archived) return goal.shared ? "공유 일시 중지 · 쉬는 목표" : "쉬는 목표";
  return goal.shared ? "보호자와 공유 중" : "내 기록";
}

export function wholeWon(value) {
  const text = String(value).trim();
  if (text === "") return 0;
  if (!/^(?:\d{1,10}|\d{1,3}(?:,\d{3}){1,3})$/.test(text)) return NaN;
  const amount = Number(text.replaceAll(",", ""));
  return amount <= 2147483647 ? amount : NaN;
}

export function readEducationAmount(input) {
  return /^[\d,]*$/.test(input.value) ? readMoneyInput(input, 10) : input.value;
}
