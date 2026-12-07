import React, { useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { CommandButton, CommandIssue, CommandPanel, CommandRows } from "../../components/common/CommandPanel";
import { baseInstance } from "../../services/api";
import { commandError, isUnconfirmed, unwrapResponse, won } from "../../services/command";
import { transferDestination } from "../../services/familyTransfers";

export default function Send() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const childId = useSelector((store) => store.user.userInfo?.sn);
  const [pending, setPending] = useState(false);
  const [issue, setIssue] = useState("");
  const [unconfirmed, setUnconfirmed] = useState(false);
  const lock = useRef(false);

  const destination = transferDestination(state?.recipient);
  if (!childId || state?.recipient?.childId !== childId || !destination || !state?.amountWon || !state?.key) {
    return <Navigate to="/account/select" replace />;
  }
  const { recipient, amountWon, senderAccountNum, key } = state;

  async function send() {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    setIssue("");
    try {
      const receipt = unwrapResponse(await baseInstance.post("/v2/transfers", {
        ...destination,
        sendStatus: 1,
        amountWon,
      }, { headers: { "Idempotency-Key": key } }));
      if (!receipt.id) throw new Error("Missing receipt ID");
      navigate("/account/complete/" + encodeURIComponent(receipt.id), { replace: true });
    } catch (error) {
      const unknown = isUnconfirmed(error);
      setUnconfirmed(unknown);
      setIssue(unknown
        ? "송금 결과를 확인하지 못했어요. 같은 요청으로 다시 확인할 수 있어요."
        : commandError(error, "송금을 처리하지 못했어요."));
    } finally {
      setPending(false);
      lock.current = false;
    }
  }

  return (
    <CommandPanel backTo={unconfirmed ? undefined : "/account/money"} backState={{ recipient, amountWon }}
      pending={pending} title="송금 검토">
      <CommandRows>
        <div><dt>받는 분</dt><dd>{recipient.receiverName}</dd></div>
        <div><dt>받는 계좌</dt><dd>{recipient.maskedAccountNum}</dd></div>
        <div><dt>출금 계좌</dt><dd>{senderAccountNum}</dd></div>
        <div><dt>보낼 금액</dt><dd>{won(amountWon)}</dd></div>
      </CommandRows>
      {pending && <p role="status">송금 결과를 확인 중이에요.</p>}
      {issue && <CommandIssue role="alert">{issue}</CommandIssue>}
      <CommandButton type="button" onClick={send} disabled={pending}>{unconfirmed ? "같은 요청 다시 확인" : "보내기"}</CommandButton>
    </CommandPanel>
  );
}
