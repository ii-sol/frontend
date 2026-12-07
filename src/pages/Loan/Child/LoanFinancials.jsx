import { formatMoneyInput, readMoneyInput } from "../../../utils/moneyInput";
import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { LuCalendarDays, LuChevronRight, LuReceipt, LuWallet } from "react-icons/lu";
import styled from "styled-components";
import { CommandButton, CommandForm, CommandIssue } from "../../../components/common/CommandPanel";
import { MoneyButton, MoneyCard, MoneyFacts, MoneyLink, MoneyStatus, MoneyTotal } from "../../../components/common/MoneyCard";
import { requestKey, won } from "../../../services/command";
import { fullDayLabel, isCalendarDate } from "../../Activity/calendarDate";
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
const installmentTones = { UPCOMING: "blue", DUE: "amber", OVERDUE: "rose", PAID: "green" };
const loanTones = { REQUESTED: "amber", APPROVED: "blue", FUNDING: "amber", ACTIVE: "blue", REPAID: "green", REJECTED: "rose" };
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
      <LoanSummary aria-labelledby="loan-balance-title" $funded={funded}>
        <FinanceHeading>
          <h2 id="loan-balance-title"><LuWallet aria-hidden="true" />지급과 상환</h2>
          <MoneyStatus role="status" data-tone={loanTones[loan.status]}>{title}</MoneyStatus>
        </FinanceHeading>
        {loan.status === "APPROVED" && <p>보호자가 승인했어요. 지급이 확인되면 상환 일정이 생겨요.</p>}
        {loan.status === "FUNDING" && <p>계좌에 입금됐는지 확인하고 있어요.</p>}
        {loan.status === "LEGACY" && <p>이 신청의 입금과 상환 내역은 원장에서 확인할 수 없어요.</p>}
        {funded && (
          <>
            <MoneyTotal><span>남은 원금</span><strong>{won(loan.remainingPrincipalWon)}</strong></MoneyTotal>
            <MoneyFacts>
              <div><dt>지급받은 원금</dt><dd>{won(loan.principalWon)}</dd></div>
              <div><dt>지급 시각</dt><dd>{loanDateTime(loan.fundedAt)}</dd></div>
              {loan.annualRate != null && loan.termMonths > 0 && (
                <div><dt>약정 조건</dt><dd>{loan.termMonths}개월 · 연 {loan.annualRate}%</dd></div>
              )}
            </MoneyFacts>
          </>
        )}
      </LoanSummary>
      {loan.canRepay && next && <RepaymentAmount key={loan.id + ":" + next.id} loanId={loan.id} installment={next} owner={owner} />}
      {installments.length > 0 && (
        <MoneyCard aria-labelledby="loan-installments-title">
          <h2 id="loan-installments-title">상환 일정</h2>
          <ScheduleList>
            {installments.map((item, index) => (
              <Installment key={item.id} item={item} number={index + 1} next={next?.id === item.id} />
            ))}
          </ScheduleList>
        </MoneyCard>
      )}
      {repayments.length > 0 && (
        <MoneyCard aria-labelledby="loan-repayments-title">
          <h2 id="loan-repayments-title">상환 내역</h2>
          <FinanceList>
            {repayments.map((payment) => (
              <li key={payment.id}>
                <ReceiptLink to={backTo + "/repayments/" + encodeURIComponent(payment.id)}>
                  <LuReceipt aria-hidden="true" />
                  <span>
                    {repaymentLabels[payment.status] || "상환 결과"}
                    <small>{payment.status === "DECLINED" ? "잔액 부족"
                      : payment.occurredAt ? loanDateTime(payment.occurredAt) : "납부 결과 확인 중"}</small>
                  </span>
                  <strong>{won(payment.amountWon)}</strong>
                  <LuChevronRight aria-hidden="true" />
                </ReceiptLink>
              </li>
            ))}
          </FinanceList>
        </MoneyCard>
      )}
    </>
  );
}

function Installment({ item, number, next }) {
  const date = isCalendarDate(item.dueDate) ? item.dueDate : null;
  return (
    <InstallmentRow id={"installment-" + item.id} data-next={next || undefined}>
      <div className="installment-header">
        <strong>{number}회차</strong>
        <MoneyStatus data-tone={installmentTones[item.status]}>{installmentStatus[item.status] ?? "일정 확인 중"}</MoneyStatus>
      </div>
      <div className="installment-date">
        {date ? <time dateTime={date}>{fullDayLabel(date)}</time> : <span>날짜 확인 중</span>}
        {date && <MoneyLink to={"/activity/calendar?" + new URLSearchParams({ date, kind: "repayment" })}
          aria-label={`${number}회차 ${fullDayLabel(date)} 달력 보기`}><LuCalendarDays aria-hidden="true" />달력</MoneyLink>}
      </div>
      <div className="installment-split"><span>원금 {won(item.principalWon)} · 이자 {won(item.interestWon)}</span><span>약정 {won(item.amountWon)}</span></div>
      <div className="installment-total"><span>남은 납부액</span><strong>{won(item.remainingWon)}</strong></div>
    </InstallmentRow>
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
    <MoneyCard aria-labelledby="loan-pay-title">
      <div>
        <h2 id="loan-pay-title">다음 회차 상환</h2>
        <p>{isCalendarDate(installment.dueDate) && <><time dateTime={installment.dueDate}>{fullDayLabel(installment.dueDate)}</time>까지 </>}{won(installment.remainingWon)}</p>
      </div>
      <RepaymentForm onSubmit={review}>
        <label htmlFor="loan-repayment-amount">납부할 금액 (원)</label>
        <div>
          <input id="loan-repayment-amount" value={formatMoneyInput(amount)} type="text" inputMode="numeric"
            onChange={(event) => { setAmount(readMoneyInput(event.currentTarget, 10)); setIssue(""); }} />
          <MoneyButton type="button" onClick={() => { setAmount(String(installment.remainingWon)); setIssue(""); }}>남은 금액 전부 입력</MoneyButton>
        </div>
        {issue && <CommandIssue role="alert">{issue}</CommandIssue>}
        <CommandButton>상환 검토</CommandButton>
      </RepaymentForm>
    </MoneyCard>
  );
}

const LoanSummary = styled(MoneyCard)`
  background: ${({ $funded }) => $funded ? "linear-gradient(110deg, #e4f4ff, #f2efff)" : "#fcfeff"};
`;

const FinanceHeading = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  h2 { display: flex; align-items: center; gap: 8px; }
  svg { color: #285d92; }
`;

const FinanceList = styled.ul`
  display: grid;
  gap: 9px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

const ScheduleList = styled(FinanceList)`
  @media (min-width: 700px) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
`;

const InstallmentRow = styled.li`
  display: grid;
  gap: 5px;
  padding: 10px 12px;
  border: 1px solid #e0ecf7;
  border-radius: 13px;
  background: #f8fbff;
  font-size: .875rem;
  &[data-next] { border-color: #b9d6f1; background: #eef7ff; }
  .installment-header, .installment-date, .installment-split, .installment-total {
    display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px;
  }
  .installment-date, .installment-split, .installment-total { justify-content: space-between; }
  .installment-date { font-weight: 690; }
  .installment-split { color: #496681; font-size: .8rem; }
  .installment-total { padding-top: 6px; border-top: 1px solid #dbeaf7; font-variant-numeric: tabular-nums; }
`;

const ReceiptLink = styled(MoneyLink)`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  text-align: left;
  overflow-wrap: anywhere;
  small { display: block; color: #496681; font-weight: 550; }
  strong { font-variant-numeric: tabular-nums; }
`;

const RepaymentForm = styled(CommandForm)`
  label { color: #345b80; font-size: .875rem; font-weight: 700; }
  > div { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 7px; }
  input { min-width: 0; min-height: 44px; padding: 8px 10px; border: 1px solid #bbd0e6; border-radius: 11px; color: #173b61; }
  @media (max-width: 360px) { > div { grid-template-columns: 1fr; } }
`;
