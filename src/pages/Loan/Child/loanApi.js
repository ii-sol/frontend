import { useEffect, useState } from "react";
import { baseInstance } from "../../../services/api";
import { commandError, unwrapResponse } from "../../../services/command";

export function loanIdValid(id) {
  return /^[1-9]\d{0,9}$/.test(id) && Number(id) <= 2147483647;
}

export function loanDetailPath(id) {
  return "/loan/detail/" + encodeURIComponent(id);
}

export function loanApiPath(id) {
  return "/v2/loans/" + encodeURIComponent(id);
}

export function useLoanResource(owner, path, failureMessage, optional = false) {
  const [revision, setRevision] = useState(0);
  const [response, setResponse] = useState(null);

  useEffect(() => {
    if (!owner || !path) return;
    const controller = new AbortController();
    const scope = { owner, path, revision };
    baseInstance.get(path, { signal: controller.signal })
      .then(unwrapResponse)
      .then((value) => {
        if (!controller.signal.aborted) setResponse({ ...scope, value });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        const missing = optional && error.response?.status === 404;
        setResponse(missing ? { ...scope, value: null }
          : { ...scope, error: commandError(error, failureMessage) });
      });
    return () => controller.abort();
  }, [failureMessage, optional, owner, path, revision]);

  const current = response?.owner === owner && response?.path === path && response?.revision === revision ? response : null;
  return { current, refresh: () => setRevision((value) => value + 1) };
}
