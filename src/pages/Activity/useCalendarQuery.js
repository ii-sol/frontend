import { useEffect, useState } from "react";
import { baseInstance } from "../../services/api";
import { commandError, unwrapResponse } from "../../services/command";

export const calendarPath = "/v2/activity/calendar";

export function useCalendarQuery(owner, path, params, revision) {
  const [response, setResponse] = useState(null);
  const url = path + "?" + new URLSearchParams(params);
  useEffect(() => {
    if (!owner) return;
    const controller = new AbortController();
    const scope = { owner, url, revision };
    baseInstance.get(url, { signal: controller.signal })
      .then(unwrapResponse)
      .then((value) => {
        if (!controller.signal.aborted) setResponse({ ...scope, value });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResponse({ ...scope, error: commandError(error, "돈 기록을 불러오지 못했어요.") });
      });
    return () => controller.abort();
  }, [owner, url, revision]);

  if (response?.owner !== owner || response?.url !== url || response?.revision !== revision) return null;
  return response;
}
