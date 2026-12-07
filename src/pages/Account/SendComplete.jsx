import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { LuCheck, LuHome, LuList } from "react-icons/lu";
import styled from "styled-components";
import { CommandButton, CommandIssue, CommandPanel, CommandSkeleton } from "../../components/common/CommandPanel";
import { MoneyCard, MoneyFacts, MoneyLink, MoneyTotal } from "../../components/common/MoneyCard";
import { baseInstance } from "../../services/api";
import { commandError, unwrapResponse, won } from "../../services/command";

const receiptTime = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Seoul",
});

export default function SendComplete() {
  const { transferId } = useParams();
  const [response, setResponse] = useState(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!transferId) return;
    const controller = new AbortController();
    baseInstance.get("/v2/transfers/" + encodeURIComponent(transferId), { signal: controller.signal })
      .then(unwrapResponse)
      .then((receipt) => {
        if (!controller.signal.aborted) setResponse({ transferId, revision, receipt });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResponse({ transferId, revision, issue: commandError(error, "송금 결과를 조회하지 못했어요.") });
      });
    return () => controller.abort();
  }, [transferId, revision]);

  const current = response?.transferId === transferId && response?.revision === revision ? response : null;
  const receipt = current?.receipt;
  const succeeded = receipt?.status === "SUCCEEDED";
  const createdAt = Date.parse(receipt?.createdAt);

  return (
    <CommandPanel title={succeeded ? "돈 보내기 완료" : "송금 결과"}>
      {!transferId && <p>확인할 영수증이 없어요.</p>}
      {transferId && !current && <CommandSkeleton label="송금 결과 조회 중" />}
      {current?.issue && (
        <>
          <CommandIssue role="alert">{current.issue}</CommandIssue>
          <CommandButton type="button" onClick={() => setRevision((value) => value + 1)}>결과 다시 조회</CommandButton>
        </>
      )}
      {receipt && !succeeded && <p role="status">송금 처리 상태를 확인 중이에요.</p>}
      {succeeded && (
        <TransferCard aria-label="송금 영수증">
          <MoneyTotal><LuCheck aria-hidden="true" /><span>보낸 금액</span><strong>{won(receipt.amountWon)}</strong></MoneyTotal>
          <MoneyFacts>
            <div><dt>받는 분</dt><dd>{receipt.receiverName}</dd></div>
            <div><dt>송금 후 잔액</dt><dd>{won(receipt.senderBalanceWon)}</dd></div>
            {Number.isFinite(createdAt) && <div><dt>보낸 시각</dt><dd><time dateTime={new Date(createdAt).toISOString()}>{receiptTime.format(createdAt)}</time></dd></div>}
          </MoneyFacts>
        </TransferCard>
      )}
      <Links>
        {succeeded && <MoneyLink to="/account/history"><LuList aria-hidden="true" />계좌 입출금 내역</MoneyLink>}
        <MoneyLink to="/"><LuHome aria-hidden="true" />홈으로 가기</MoneyLink>
      </Links>
    </CommandPanel>
  );
}

const TransferCard = styled(MoneyCard)`
  background: linear-gradient(110deg, #edf9f5, #eaf5ff);
  svg { box-sizing: content-box; width: 20px; height: 20px; padding: 9px; margin-bottom: 6px; border-radius: 12px; background: #d9f3e8; color: #235e4c; }
`;

const Links = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;
