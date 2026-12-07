import React, { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useLocation, useParams } from "react-router-dom";
import { LuList, LuWallet } from "react-icons/lu";
import styled from "styled-components";
import { CommandButton, CommandIssue, CommandPanel, CommandSkeleton } from "../../../components/common/CommandPanel";
import { MoneyButton, MoneyCard, MoneyFacts, MoneyLink, MoneyStatus, MoneyTotal } from "../../../components/common/MoneyCard";
import { baseInstance } from "../../../services/api";
import { commandError, unwrapResponse, won } from "../../../services/command";
import { allowanceStatus, allowanceTime, allowanceTone, guardianName, requestsPath } from "./allowanceActivity";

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
    <CommandPanel backTo={backTo} backLabel={location.state?.fromHistory ? "요청 내역으로" : "용돈으로"} pending={cancelling} title="용돈 요청 상세">
      {!current && <CommandSkeleton label="용돈 요청 상세 조회 중" />}
      {current?.issue && (
        <>
          <CommandIssue role="alert">{current.issue}</CommandIssue>
          <CommandButton type="button" onClick={() => setRevision((value) => value + 1)}>다시 조회</CommandButton>
        </>
      )}
      {record && (
        <>
          <Summary aria-label="요청 정보">
            <div className="request-status">
              <LuWallet aria-hidden="true" />
              <MoneyStatus role="status" data-tone={allowanceTone(record.status)}>{allowanceStatus(record.status)}</MoneyStatus>
            </div>
            <MoneyTotal><span>요청 금액</span><strong>{won(record.amountWon)}</strong></MoneyTotal>
            <p>{guardianName(family, record.parentId)}에게 보낸 요청이에요.</p>
          </Summary>
          <MoneyCard aria-label="요청 내용">
            {record.message && <Reason><h2>요청 이유</h2><p>{record.message}</p></Reason>}
            <MoneyFacts>
              <div><dt>보낸 시각</dt><dd>{allowanceTime(record.createdAt)}</dd></div>
              {record.dueAt && <div><dt>응답 기한</dt><dd>{allowanceTime(record.dueAt)}</dd></div>}
            </MoneyFacts>
            {record.status === 4 && <MoneyLink to="/allowance/history"><LuList aria-hidden="true" />계좌 입출금 내역</MoneyLink>}
          </MoneyCard>
          {record.status === 1 && (confirm === identity ? (
            <MoneyCard role="group" aria-label="용돈 요청 취소 확인">
              <h2>이 용돈 요청을 취소할까요?</h2>
              <Decision>
                <MoneyButton type="button" disabled={cancelling} onClick={() => setConfirm(null)}>요청 유지</MoneyButton>
                <CancelButton type="button" disabled={cancelling} onClick={cancel}>
                  {cancelling ? "취소 결과 확인 중" : "취소 확정"}
                </CancelButton>
              </Decision>
            </MoneyCard>
          ) : <CancelButton type="button" onClick={() => setConfirm(identity)}>요청 취소</CancelButton>)}
        </>
      )}
      {cancelIssue?.identity === identity && record?.status !== 6 && <CommandIssue role="alert">{cancelIssue.message}</CommandIssue>}
    </CommandPanel>
  );
}

const Summary = styled(MoneyCard)`
  gap: 4px;
  background: linear-gradient(110deg, #e4f4ff, #f2efff);
  .request-status { display: flex; align-items: center; justify-content: space-between; margin-bottom: 9px; }
  .request-status > svg { box-sizing: content-box; width: 19px; height: 19px; padding: 9px; border-radius: 12px; background: #fcfeff; color: #285d92; }
  > p:last-child { color: #345a80; font-size: .875rem; overflow-wrap: anywhere; }
`;

const Reason = styled.div`
  display: grid;
  gap: 4px;
  p { white-space: pre-wrap; overflow-wrap: anywhere; }
`;

const Decision = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
`;

const CancelButton = styled(MoneyButton)`
  justify-self: start;
  border-color: #f1d5db;
  background: #fff4f6;
  color: #8c3248;
  &:hover:not(:disabled) { border-color: #e5b9c5; background: #fde9ee; }
`;
