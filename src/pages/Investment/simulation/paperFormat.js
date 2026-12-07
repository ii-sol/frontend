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
const priceFormat = {
  KRW: new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW", maximumFractionDigits: 10 }),
  USD: new Intl.NumberFormat("ko-KR", {
    style: "currency", currency: "USD", currencyDisplay: "narrowSymbol", maximumFractionDigits: 10,
  }),
};
const averagePriceFormat = {
  KRW: new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW", maximumFractionDigits: 4 }),
  USD: currencyFormat.USD,
};
const wonPerUsd = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 4 });
const changePercent = new Intl.NumberFormat("ko-KR", {
  minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: "exceptZero",
});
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
const newYorkTime = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "America/New_York", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
});

function isDecimal(value) {
  return value != null && /^-?\d+(?:\.\d+)?$/.test(String(value));
}

export function money(value, currency) {
  return isDecimal(value) && currencyFormat[currency] ? currencyFormat[currency].format(value) : "—";
}

export function unitPrice(value, currency, { average = false } = {}) {
  const formatter = (average ? averagePriceFormat : priceFormat)[currency];
  return isDecimal(value) && formatter ? formatter.format(value) : "—";
}

export function priceChange(amount, percent, currency) {
  const hasAmount = isDecimal(amount) && currencyFormat[currency];
  const hasPercent = isDecimal(percent);
  if (!hasAmount && !hasPercent) return null;
  return {
    amount: hasAmount ? `${Number(amount) > 0 ? "+" : ""}${money(amount, currency)}` : "",
    percent: hasPercent ? `${changePercent.format(percent)}%` : "",
    direction: Math.sign(Number(hasAmount ? amount : percent)),
  };
}

export function fxRate(value) {
  return isDecimal(value) ? `1 USD = ${wonPerUsd.format(value)}원` : "—";
}

export function localDate(value) {
  const time = instantMillis(value);
  return Number.isFinite(time) ? seoulDay.format(time) : "";
}

export function localTime(value, market) {
  const time = instantMillis(value);
  return Number.isFinite(time) ? (market === "US" ? newYorkTime : seoulTime).format(time) : "—";
}

export function instantMillis(value) {
  if (typeof value === "number") return Math.abs(value) < 1e12 ? value * 1000 : value;
  if (value instanceof Date) return value.getTime();
  return typeof value === "string" ? Date.parse(value) : NaN;
}

export function marketLabel(market) {
  return market === "US" ? "미국" : "국내";
}

export function sourceLabel(source) {
  return ["MERITZ_REST", "MERITZ_REST_MINUTE", "MERITZ_REST_AFTER"].includes(source) ? "메리츠증권" : source;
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
