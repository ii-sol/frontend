const currencyFormat = {
  KRW: new Intl.NumberFormat("ko-KR", {
    style: "currency",
    currency: "KRW",
    maximumFractionDigits: 0,
  }),
  USD: new Intl.NumberFormat("ko-KR", {
    style: "currency",
    currency: "USD",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }),
};
const wonPerUsd = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 4 });
const seoulDay = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const seoulTime = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function isDecimal(value) {
  return value != null && /^-?\d+(?:\.\d+)?$/.test(String(value));
}

export function money(value, currency) {
  return isDecimal(value) && currencyFormat[currency] ? currencyFormat[currency].format(value) : "—";
}

export function fxRate(value) {
  return isDecimal(value) ? `1 USD = ${wonPerUsd.format(value)}원` : "—";
}

export function localDate(value) {
  const date = typeof value === "string" ? new Date(value) : value;
  return date && Number.isFinite(date.getTime()) ? seoulDay.format(date) : "";
}

export function localTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? seoulTime.format(date) : "—";
}

export function marketLabel(market) {
  return market === "US" ? "미국" : "국내";
}

export function sourceLabel(source) {
  return source === "MERITZ_REST" ? "메리츠증권" : source;
}

export function orderStatus(status) {
  return ({
    AWAITING_APPROVAL: "승인 대기",
    FILLED: "모의 체결",
    REJECTED: "거절",
    CANCELLED: "취소",
    EXPIRED: "만료",
    ACCEPTED: "접수",
  })[status] || "처리 중";
}

export function paperActivity(account) {
  const orders = (account?.orders ?? []).map((order) => ({
    kind: "order",
    at: order.filledAt || order.createdAt,
    ...order,
  }));
  const exchanges = (account?.exchanges ?? []).map((exchange) => ({
    kind: "exchange",
    at: exchange.createdAt,
    ...exchange,
  }));
  return [...orders, ...exchanges]
    .filter((event) => localDate(event.at))
    .sort((left, right) => Date.parse(right.at) - Date.parse(left.at));
}
