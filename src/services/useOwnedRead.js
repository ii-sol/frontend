import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { baseInstance } from "./api";
import { commandError, unwrapResponse } from "./command";

export function useOwnedRead(path, message, list = true) {
  const owner = useSelector((state) => state.user.userInfo?.sn);
  const [revision, setRevision] = useState(0);
  const [request, setRequest] = useState(null);

  useEffect(() => {
    if (!owner || !path) return;
    const controller = new AbortController();
    const context = { owner, path, revision };
    baseInstance.get(path, { signal: controller.signal })
      .then(unwrapResponse)
      .then((value) => {
        if (list && !Array.isArray(value)) throw new Error("Invalid list response");
        if (!controller.signal.aborted) setRequest({ ...context, value });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setRequest({ ...context, error: commandError(error, message) });
      });
    return () => controller.abort();
  }, [list, message, owner, path, revision]);

  const current = request?.owner === owner && request?.path === path && request?.revision === revision ? request : null;
  return { owner, current, refresh: () => setRevision((value) => value + 1) };
}
