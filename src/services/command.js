export function unwrapResponse({ data }) {
  if (data?.success === true && data.response != null) return data.response;
  const error = new Error(apiError(data?.error) || "처리 결과를 확인하지 못했어요.");
  error.unconfirmed = data?.success !== false;
  throw error;
}

function apiError(error) {
  if (typeof error === "string") return error;
  return typeof error?.message === "string" ? error.message : "";
}

export function commandError(error, fallback) {
  return apiError(error.response?.data?.error) || (error.unconfirmed === false ? error.message : fallback);
}

export function isUnconfirmed(error) {
  if (typeof error.unconfirmed === "boolean") return error.unconfirmed;
  const status = error.response?.status;
  return status == null || status === 408 || status >= 500;
}

const numberFormat = new Intl.NumberFormat("ko-KR");

export function won(amount) {
  return `${numberFormat.format(amount)}원`;
}

export function requestKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function hasUnconfirmedAttempt(key) {
  try {
    return sessionStorage.getItem(`isol:submitted:${key}`) === "1";
  } catch {
    return false;
  }
}

export function recordUnconfirmedAttempt(key, started) {
  try {
    if (started) sessionStorage.setItem(`isol:submitted:${key}`, "1");
    else sessionStorage.removeItem(`isol:submitted:${key}`);
  } catch {
    // The pending and error controls also work in memory without browser storage.
  }
}
