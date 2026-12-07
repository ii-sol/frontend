import { formatMoneyInput, readMoneyInput } from "../../../utils/moneyInput";
import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import styled from "styled-components";
import { CommandButton, CommandForm, CommandIssue, CommandRows } from "../../../components/common/CommandPanel";
import { requestKey, won } from "../../../services/command";
import { loanDetailPath } from "./loanApi";

const loanStatus = {
  REQUESTED: "승인 대기",
  APPROVED: "지급 대기",
  LEGACY: "이전 승인 기록",
  FUNDING: "지급 확인 중",
  ACTIVE: "상환 중",
  REPAID: "전액 상환",
  REJECTED: "거절",
};
const installmentStatus = { UPCOMING: "예정", DUE: "오늘 납부", OVERDUE: "기한 지남", PAID: "납부 완료" };
const repaymentLabels = { CONFIRMED: "상환 영수증", PENDING: "상환 결과 확인", DECLINED: "상환 미처리 내역" };
const fundedDate = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", dateStyle: "medium", timeStyle: "short",
});

export function loanDateTime(value) {
  const time = Date.parse(value);
  return Number.isFinite(time) ? fundedDate.format(time) : "—";
}

export default function LoanFinancials({ loan, owner }) {
  const installments = loan.installments || [];
  const repayments = loan.repayments || [];
  const next = installments.find((item) => item.remainingWon > 0 && item.status !== "PAID");
  const title = loanStatus[loan.status] ?? "처리 상태 확인 중";
  const funded = !!loan.fundedAt;
  const backTo = loanDetailPath(loan.id);

  return (
    <>
      <section aria-labelledby="loan-balance-title">
        <h2 id="loan-balance-title">지급과 상환</h2>
        <p role="status">{title}</p>
        {loan.status === "APPROVED" && <p>보호자가 승인했어요. 지급이 확인되면 상환 일정이 생겨요.</p>}
        {loan.status === "FUNDING" && <p>계좌에 입금됐는지 확인하고 있어요.</p>}
        {loan.status === "LEGACY" && <p>이 신청의 입금과 상환 내역은 원장에서 확인할 수 없어요.</p>}
        {funded && (
          <CommandRows>
            <div><dt>지급받은 원금</dt><dd>{won(loan.principalWon)}</dd></div>
            <div><dt>남은 원금</dt><dd>{won(loan.remainingPrincipalWon)}</dd></div>
            <div><dt>지급 시각</dt><dd>{loanDateTime(loan.fundedAt)}</dd></div>
            {loan.annualRate != null && loan.termMonths > 0 && (
              <div><dt>약정 조건</dt><dd>{loan.termMonths}개월 · 연 {loan.annualRate}%</dd></div>
            )}
          </CommandRows>
        )}
      </section>
      {installments.length > 0 && (
        <FinanceSection aria-labelledby="loan-installments-title">
          <h2 id="loan-installments-title">상환 일정</h2>
          <ul>
            {installments.map((item, index) => (
              <li key={item.id} id={"installment-" + item.id}>
                <div className="loan-row">
                  <strong>{index + 1}회차 <span>{installmentStatus[item.status] || "일정 확인 중"}</span></strong>
                  <Link to={"/activity/calendar?date=" + encodeURIComponent(item.dueDate)}>{item.dueDate}</Link>
                </div>
                <div className="loan-row"><span>원금 {won(item.principalWon)} · 이자 {won(item.interestWon)}</span><span>약정 {won(item.amountWon)}</span></div>
                <div className="loan-row"><span>남은 납부액</span><strong>{won(item.remainingWon)}</strong></div>
              </li>
            ))}
          </ul>
        </FinanceSection>
      )}
      {loan.canRepay && next && <RepaymentAmount key={loan.id + ":" + next.id} loanId={loan.id} installment={next} owner={owner} />}
      {repayments.length > 0 && (
        <FinanceSection aria-labelledby="loan-repayments-title">
          <h2 id="loan-repayments-title">상환 내역</h2>
          <ul>
            {repayments.map((payment) => (
              <li key={payment.id}>
                <div className="loan-row">
                  <Link to={backTo + "/repayments/" + encodeURIComponent(payment.id)}>
                    {repaymentLabels[payment.status] || "상환 결과"}
                  </Link>
                  <strong>{won(payment.amountWon)}</strong>
                </div>
                <small>{payment.status === "DECLINED" ? "잔액 부족"
                  : payment.occurredAt ? loanDateTime(payment.occurredAt) : "납부 결과 확인 중"}</small>
              </li>
            ))}
          </ul>
        </FinanceSection>
      )}
    </>
  );
}

function RepaymentAmount({ loanId, installment, owner }) {
  const navigate = useNavigate();
  const previous = useLocation().state?.repayment;
  const saved = previous?.owner === owner && String(previous.loanId) === String(loanId) && previous.installmentId === installment.id ? previous : null;
  const [amount, setAmount] = useState(saved ? String(saved.amountWon) : "");
  const [issue, setIssue] = useState("");

  function review(event) {
    event.preventDefault();
    const amountWon = Number(amount);
    if (!Number.isSafeInteger(amountWon) || amountWon <= 0 || amountWon > installment.remainingWon) {
      setIssue("이번 회차에 납부할 금액을 확인해 주세요.");
      return;
    }
    navigate(loanDetailPath(loanId) + "/repay", { state: { repayment: {
      owner, loanId, installmentId: installment.id, dueDate: installment.dueDate,
      amountWon, remainingWon: installment.remainingWon, key: requestKey(),
    } } });
  }

  return (
    <FinanceSection aria-labelledby="loan-pay-title">
      <h2 id="loan-pay-title">다음 회차 상환</h2>
      <p>{installment.dueDate}까지 {won(installment.remainingWon)}</p>
      <CommandForm onSubmit={review}>
        <label htmlFor="loan-repayment-amount">납부할 금액 (원)</label>
        <input id="loan-repayment-amount" value={formatMoneyInput(amount)} type="text" inputMode="numeric"
          onChange={(event) => { setAmount(readMoneyInput(event.currentTarget, 10)); setIssue(""); }} />
        <button type="button" onClick={() => { setAmount(String(installment.remainingWon)); setIssue(""); }}>남은 금액 전부 입력</button>
        {issue && <CommandIssue role="alert">{issue}</CommandIssue>}
        <CommandButton>상환 검토</CommandButton>
      </CommandForm>
    </FinanceSection>
  );
}

const FinanceSection = styled.section`
  ul { list-style: none; padding: 0; }
  li { padding: 9px; margin-top: 7px; border: 1px solid #dce6f3; border-radius: 8px; background: #f8faff; }
  .loan-row { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 3px 8px; font-size: 13px; }
  .loan-row + .loan-row { margin-top: 4px; }
  .loan-row span, small { color: #536782; }
  h2 + p { margin-bottom: 8px; }
`;
