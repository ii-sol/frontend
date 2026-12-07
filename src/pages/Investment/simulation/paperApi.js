import { useEffect, useState } from "react";
import { baseInstance } from "../../../services/api";

const idle = { data: null, error: null, pending: false };

export function paperUrl(path, params = {}) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== "")
  ).toString();
  return `/v2${path}${query ? `?${query}` : ""}`;
}

export function usePaperData(url, revision = 0, keepPrevious = false) {
  const [request, setRequest] = useState(null);
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    const context = { url, revision };
    setRequest((previous) => ({
      ...context,
      data: keepPrevious && previous?.url === url ? previous.data : null,
      error: null,
      pending: true,
    }));
    baseInstance
      .get(url, {
        signal: controller.signal,
        timeout: /\/(?:candles|quote|extended-quote|order-book)(?:\?|$)/.test(url) ? 10_000 : baseInstance.defaults.timeout,
      })
      .then(({ data }) => {
        if (data?.success !== true) throw new Error("응답을 확인할 수 없어요.");
        if (!controller.signal.aborted) {
          setRequest({ ...context, data: data.response, error: null, pending: false });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setRequest((previous) => ({
            ...context,
            data: keepPrevious && previous?.url === url ? previous.data : null,
            error: errorMessage(error),
            pending: false,
          }));
        }
      });
    return () => controller.abort();
  }, [url, revision, keepPrevious]);
  if (!url) return idle;
  return request?.url === url && request.revision === revision
    ? request
    : { ...idle, data: keepPrevious && request?.url === url ? request.data : null, pending: true };
}

export async function paperPost(path, payload, key) {
  const options = key ? { headers: { "Idempotency-Key": key } } : undefined;
  const { data } = await baseInstance.post(paperUrl(path), payload, options);
  if (data?.success !== true || !data.response) {
    throw new Error("처리 결과를 확인할 수 없어요.");
  }
  return data.response;
}

export function errorMessage(error) {
  const response = error.response?.data;
  const message = response?.error?.message ?? response?.message ?? response?.detail;
  if (typeof message === "string" && message.trim()) return message;
  if (error.response?.status === 503) return "시세 서비스를 잠시 이용할 수 없어요.";
  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") return "응답이 지연되고 있어요. 잠시 뒤 다시 조회해 주세요.";
  if (!error.response) return "연결 상태를 확인하고 다시 시도해 주세요.";
  return "요청을 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.";
}

export function paperRequestKey() {
  // Local previews may use HTTP on a trusted LAN where randomUUID is unavailable.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
