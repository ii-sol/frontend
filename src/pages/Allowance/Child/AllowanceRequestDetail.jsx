import React, { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useLocation, useParams } from "react-router-dom";
import { CommandButton, CommandIssue, CommandPanel, CommandRows, CommandLink } from "../../../components/common/CommandPanel";
import { baseInstance } from "../../../services/api";
import { commandError, unwrapResponse, won } from "../../../services/command";
import { allowanceStatus, allowanceTime, requestsPath } from "./allowanceActivity";

export default function AllowanceRequestDetail() {
  const childId = useSelector((state) => state.user.userInfo?.sn);
  const family = useSelector((state) => state.user.userInfo?.familyInfo);
  const { requestId } = useParams();
  const location = useLocation();
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelIssue, setCancelIssue] = useState(null);
  const lock = useRef(false);
  const identity = childId + ":" + requestId;
  const current = data?.identity === identity && data?.revision === revision ? data : null;
  const record = current?.record;
  const path = requestsPath + "/" + encodeURIComponent(requestId);
  const historyPage = location.state?.page || 0;
  const backTo = location.state?.fromHistory ? "/allowance/irregular/history?page=" + historyPage : "/allowance/irregular";

  useEffect(() => {
    if (!childId) return;
    const controller = new AbortController();
    baseInstance.get(path, { signal: controller.signal })
      .then(unwrapResponse)
      .then((item) => {
        if (!controller.signal.aborted) setData({ identity, revision, record: item });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setData({ identity, revision, issue: commandError(error, "용돈 요청 상세를 불러오지 못했어요.") });
      });
    return () => controller.abort();
  }, [childId, identity, path, revision]);

  async function cancel() {
    if (lock.current || record?.status !== 1 || confirm !== identity) return;
    lock.current = true;
    setCancelling(true);
    setCancelIssue(null);
    try {
      const item = unwrapResponse(await baseInstance.post(path + "/cancel"));
      setData({ identity, revision, record: item });
      setConfirm(null);
    } catch (error) {
      setConfirm(null);
      setCancelIssue({ identity, message: commandError(error, "취소 결과를 확인하지 못했어요.") });
      setRevision((value) => value + 1);
    } finally {
      setCancelling(false);
      lock.current = false;
    }
  }

  return (
    <CommandPanel backTo={backTo} pending={cancelling} title="용돈 요청 상세">
      {!current && <p role="status">용돈 요청을 확인 중이에요.</p>}
      {current?.issue && (
        <>
          <CommandIssue role="alert">{current.issue}</CommandIssue>
          <CommandButton type="button" onClick={() => setRevision((value) => value + 1)}>다시 조회</CommandButton>
        </>
      )}
      {record && (
        <>
          <p role="status">{allowanceStatus(record.status)}</p>
          <CommandRows>
            <div><dt>받는 보호자</dt><dd>{family?.find((member) => member.sn === record.parentId)?.name ?? "보호자"}</dd></div>
            <div><dt>요청 금액</dt><dd>{won(record.amountWon)}</dd></div>
            <div><dt>요청 이유</dt><dd>{record.message}</dd></div>
            <div><dt>보낸 시각</dt><dd>{allowanceTime(record.createdAt)}</dd></div>
            {record.dueAt && <div><dt>응답 기한</dt><dd>{allowanceTime(record.dueAt)}</dd></div>}
          </CommandRows>
          {record.status === 4 && <CommandLink to="/allowance/history">계좌 입출금 내역</CommandLink>}
          {record.status === 1 && (confirm === identity ? (
            <>
              <p>이 용돈 요청을 취소할까요?</p>
              <CommandButton type="button" disabled={cancelling} onClick={cancel}>
                {cancelling ? "취소 결과 확인 중" : "취소 확정"}
              </CommandButton>
              {!cancelling && <button type="button" onClick={() => setConfirm(null)}>요청 유지</button>}
            </>
          ) : <CommandButton type="button" onClick={() => setConfirm(identity)}>요청 취소</CommandButton>)}
        </>
      )}
      {cancelIssue?.identity === identity && record?.status !== 6 && <CommandIssue role="alert">{cancelIssue.message}</CommandIssue>}
    </CommandPanel>
  );
}
