import { formatMoneyInput, readMoneyInput } from "../../utils/moneyInput";
import React, { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { CommandButton, CommandForm, CommandIssue, CommandPanel, CommandSkeleton } from "../../components/common/CommandPanel";
import { baseInstance } from "../../services/api";
import { commandError, requestKey, unwrapResponse, won } from "../../services/command";
import { transferDestination } from "../../services/familyTransfers";

export default function AccountMoney() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const recipient = state?.recipient;
  const childId = useSelector((store) => store.user.userInfo?.sn);
  const [amount, setAmount] = useState(state?.amountWon?.toString() || "");
  const [sender, setSender] = useState(null);
  const [issue, setIssue] = useState("");
  const [lookupIssue, setLookupIssue] = useState("");
  const [revision, setRevision] = useState(0);
  const validRecipient = childId && recipient?.childId === childId && Boolean(transferDestination(recipient));

  useEffect(() => {
    if (!validRecipient) return;
    const controller = new AbortController();
    setLookupIssue("");
    baseInstance.get("/account/1", { signal: controller.signal })
      .then(unwrapResponse)
      .then((account) => {
        if (!controller.signal.aborted) setSender(account);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setLookupIssue(commandError(error, "보낼 수 있는 금액을 확인하지 못했어요."));
      });
    return () => controller.abort();
  }, [childId, validRecipient, revision]);

  if (!validRecipient) return <Navigate to="/account/select" replace />;

  function review(event) {
    event.preventDefault();
    if (!sender) return;
    const amountWon = Number(amount);
    if (!Number.isSafeInteger(amountWon) || amountWon < 1 || amountWon > 2147483647) {
      setIssue("보낼 금액을 원 단위로 입력해 주세요.");
      return;
    }
    if (amountWon > Number(sender.balance)) {
      setIssue("보낼 수 있는 금액을 초과했어요.");
      return;
    }
    navigate("/account/send", { state: { recipient, senderAccountNum: sender.accountNum, amountWon, key: requestKey() } });
  }

  return (
    <CommandPanel backTo="/account/select" backState={{ recipient }} title="얼마를 보낼까요?">
      <p>받는 분 {recipient.receiverName} · {recipient.maskedAccountNum}</p>
      {sender ? (
        <CommandForm onSubmit={review}>
          <label htmlFor="transfer-amount">보낼 금액 (원)</label>
          <input id="transfer-amount" type="text" inputMode="numeric" value={formatMoneyInput(amount)}
            onChange={(event) => { setAmount(readMoneyInput(event.currentTarget, 10)); setIssue(""); }} />
          <p>보낼 수 있는 금액 {won(sender.balance)}</p>
          {issue && <CommandIssue role="alert">{issue}</CommandIssue>}
          <CommandButton>송금 검토</CommandButton>
        </CommandForm>
      ) : lookupIssue ? (
        <>
          <CommandIssue role="alert">{lookupIssue}</CommandIssue>
          <CommandButton type="button" onClick={() => setRevision((value) => value + 1)}>잔액 다시 조회</CommandButton>
        </>
      ) : <CommandSkeleton label="보낼 수 있는 금액 조회 중" />}
    </CommandPanel>
  );
}
