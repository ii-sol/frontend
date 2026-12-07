export const NO_MISSION_DEADLINE = "완료일 없음";

const koreanDate = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "long",
  day: "numeric",
  weekday: "long",
});

export function calendarDateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function dateKeyToCalendarDate(key) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return calendarDateKey(date) === key ? date : null;
}

export function missionDeadlineTimestamp(key) {
  if (key === NO_MISSION_DEADLINE) return null;
  if (!dateKeyToCalendarDate(key)) return undefined;
  return Date.parse(`${key}T23:59:59+09:00`);
}

export function missionDeadlineLabel(key) {
  const timestamp = missionDeadlineTimestamp(key);
  if (timestamp === null) return NO_MISSION_DEADLINE;
  return timestamp === undefined ? "" : koreanDate.format(timestamp);
}

export function missionDateFromApi(value) {
  if (value == null) return NO_MISSION_DEADLINE;
  const date = typeof value === "number" ? new Date(value) : new Date(String(value));
  return Number.isFinite(date.getTime()) ? koreanDate.format(date) : "완료일 확인 중";
}

export const missionStatusNames = {
  1: "보호자 응답 대기",
  2: "받은 미션",
  3: "진행 중",
  4: "완료",
  5: "취소",
  6: "보호자 확인 중",
};
