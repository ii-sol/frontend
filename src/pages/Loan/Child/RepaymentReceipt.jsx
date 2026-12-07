import React, { useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import { CommandButton, CommandIssue, CommandPanel, CommandRows, CommandLink, CommandSkeleton } from "../../../components/common/CommandPanel";
import { baseInstance } from "../../../services/api";
import { commandError, unwrapResponse, won } from "../../../services/command";
import { loanDateTime } from "./LoanFinancials";
import { loanApiPath, loanDetailPath, loanIdValid, useLoanResource } from "./loanApi";

export default function RepaymentReceipt() {
  const { loanId, repaymentId } = useParams();
  const owner = useSelector((state) => state.user.userInfo?.sn);
  const valid = loanIdValid(loanId) && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(repaymentId);
  const path = valid ? loanApiPath(loanId) + "/repayments/" + encodeURIComponent(repaymentId) : null;
  const { current, refresh } = useLoanResource(owner, path, "상환 결과를 조회하지 못했어요.");
  const [pending, setPending] = useState(false);
  const [issue, setIssue] = useState(null);
  const lock = useRef(false);
  const receipt = current?.value;
  const confirmed = receipt?.status === "CONFIRMED";
  const declined = receipt?.status === "DECLINED";
  const resume = useLoanResource(owner, receipt?.status === "PENDING" ? loanApiPath(loanId) : null,
    "지금 상환을 다시 확인할 수 있는지 조회하지 못했어요.");
  const canResume = resume.current?.value?.enabled === true;
  const backTo = loanIdValid(loanId) ? loanDetailPath(loanId) : "/loan/main";

  async function retry() {
    if (!path || !canResume || lock.current) return;
    lock.current = true;
    setPending(true);
    setIssue(null);
    try {
      unwrapResponse(await baseInstance.post(path + "/retry"));
    } catch (error) {
      setIssue({ path, message: commandError(error, "상환 결과를 다시 확인해 주세요.") });
    } finally {
      refresh();
      setPending(false);
      lock.current = false;
    }
  }

  return (
    <CommandPanel title={confirmed ? "상환 완료" : declined ? "상환 미처리" : "상환 결과"} backTo={backTo} pending={pending}>
      {!valid && <CommandIssue role="alert">상환 영수증 번호를 확인해 주세요.</CommandIssue>}
      {valid && !current && <CommandSkeleton label="상환 결과 조회 중" />}
      {current?.error && (
        <>
          <CommandIssue role="alert">{current.error}</CommandIssue>
          <CommandButton type="button" onClick={refresh}>다시 조회</CommandButton>
        </>
      )}
      {receipt && (
        <>
          <CommandRows>
            <div><dt>회차</dt><dd>{receipt.installmentId}</dd></div>
            <div><dt>{confirmed ? "납부한 금액" : "요청 금액"}</dt><dd>{won(receipt.amountWon)}</dd></div>
            {confirmed && (
              <>
                <div><dt>원금</dt><dd>{won(receipt.principalWon)}</dd></div>
                <div><dt>이자</dt><dd>{won(receipt.interestWon)}</dd></div>
                <div><dt>납부 시각</dt><dd>{loanDateTime(receipt.occurredAt)}</dd></div>
              </>
            )}
          </CommandRows>
          {receipt.status === "PENDING" && (
            <>
              <p role="status">상환금 반영을 확인하고 있어요.</p>
              {issue?.path === path && <CommandIssue role="alert">{issue.message}</CommandIssue>}
              {!resume.current && <p>다시 확인할 수 있는지 조회하고 있어요.</p>}
              {resume.current?.error && (
                <>
                  <CommandIssue role="alert">{resume.current.error}</CommandIssue>
                  <CommandButton type="button" onClick={resume.refresh}>다시 조회</CommandButton>
                </>
              )}
              {resume.current?.value && !canResume && <p>상환 기능이 활성화되면 이 화면에서 다시 확인할 수 있어요.</p>}
              {canResume && (
                <CommandButton type="button" disabled={pending} onClick={retry}>
                  {pending ? "상환 결과 확인 중" : "이 상환 요청 다시 확인"}
                </CommandButton>
              )}
            </>
          )}
          {declined && (
            <>
              <CommandIssue role="status">잔액이 부족해 상환금이 반영되지 않았어요.</CommandIssue>
              <CommandLink to={backTo}>금액을 다시 선택</CommandLink>
            </>
          )}
          {confirmed && <CommandLink to={backTo}>상환 일정 확인</CommandLink>}
        </>
      )}
    </CommandPanel>
  );
}
