import React, { useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { CommandButton, CommandIssue, CommandPanel, CommandRows, CommandLink } from "../../../components/common/CommandPanel";
import { baseInstance } from "../../../services/api";
import { commandError, hasUnconfirmedAttempt, isUnconfirmed, recordUnconfirmedAttempt, unwrapResponse, won } from "../../../services/command";
import { loanApiPath, loanDetailPath, loanIdValid } from "./loanApi";

export default function RepaymentReview() {
  const { loanId } = useParams();
  const owner = useSelector((state) => state.user.userInfo?.sn);
  const draft = useLocation().state?.repayment;
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [issue, setIssue] = useState("");
  const [unconfirmed, setUnconfirmed] = useState(() => !!draft?.key && hasUnconfirmedAttempt(draft.key));
  const lock = useRef(false);

  if (!loanIdValid(loanId) || !owner || draft?.owner !== owner || String(draft?.loanId) !== loanId || !draft?.key) {
    return <Navigate to={loanIdValid(loanId) ? loanDetailPath(loanId) : "/loan/main"} replace />;
  }

  async function submit() {
    if (lock.current) return;
    lock.current = true;
    recordUnconfirmedAttempt(draft.key, true);
    setIssue("");
    setPending(true);
    try {
      const result = unwrapResponse(await baseInstance.post(loanApiPath(loanId) + "/repayments", {
        installmentId: draft.installmentId,
        amountWon: draft.amountWon,
      }, { headers: { "Idempotency-Key": draft.key } }));
      if (!result.id) throw new Error("Missing repayment ID");
      recordUnconfirmedAttempt(draft.key, false);
      navigate(loanDetailPath(loanId) + "/repayments/" + encodeURIComponent(result.id), { replace: true });
    } catch (error) {
      const unknown = isUnconfirmed(error);
      if (!unknown) recordUnconfirmedAttempt(draft.key, false);
      setUnconfirmed(unknown);
      if (!unknown) setIssue(commandError(error, "상환 요청을 처리하지 못했어요."));
    } finally {
      setPending(false);
      lock.current = false;
    }
  }

  return (
    <CommandPanel backTo={unconfirmed ? undefined : loanDetailPath(loanId)} backState={{ repayment: draft }} pending={pending} title="상환 검토">
      <CommandRows>
        <div><dt>회차 납부일</dt><dd>{draft.dueDate}</dd></div>
        <div><dt>이번 회차 남은 금액</dt><dd>{won(draft.remainingWon)}</dd></div>
        <div><dt>지금 납부할 금액</dt><dd>{won(draft.amountWon)}</dd></div>
      </CommandRows>
      <p>상환금은 이자부터 납부하고, 남은 금액은 원금에 반영돼요.</p>
      {issue && <CommandIssue role="alert">{issue}</CommandIssue>}
      {unconfirmed && !pending && (
        <>
          <CommandIssue role="alert">상환 결과를 확인하지 못했어요. 같은 요청으로 다시 확인할 수 있어요.</CommandIssue>
          <CommandLink to={loanDetailPath(loanId)}>대출 상세에서 상태 확인</CommandLink>
        </>
      )}
      {pending && <p role="status">상환 결과를 확인 중이에요.</p>}
      <CommandButton type="button" disabled={pending} onClick={submit}>
        {unconfirmed ? "같은 상환 요청 다시 확인" : "상환 확정"}
      </CommandButton>
    </CommandPanel>
  );
}
