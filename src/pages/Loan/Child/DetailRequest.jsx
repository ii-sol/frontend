import React from "react";
import { useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import styled from "styled-components";
import { CommandButton, CommandIssue, CommandPanel, CommandSkeleton } from "../../../components/common/CommandPanel";
import { MoneyCard, MoneyFacts, MoneyStatus, MoneyTotal } from "../../../components/common/MoneyCard";
import { won } from "../../../services/command";
import LoanFinancials from "./LoanFinancials";
import { loanApiPath, loanIdValid, useLoanResource } from "./loanApi";

const statuses = { 1: "승인 대기", 2: "취소", 3: "신청 승인", 4: "이전 완료 기록", 5: "거절" };
const tones = { 1: "amber", 3: "blue", 5: "rose" };
const date = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeZone: "Asia/Seoul" });

function labelDate(value) {
  const stamp = value ? new Date(value) : null;
  return stamp && Number.isFinite(stamp.getTime()) ? date.format(stamp) : "—";
}

function repaymentExample({ amount, interestRate, period }) {
  if (!Number.isInteger(amount) || amount < 1 || !Number.isFinite(interestRate) || interestRate < 0
      || !Number.isInteger(period) || period < 1 || period > 120) return [];
  const rate = interestRate / 1200;
  const payment = Math.round(rate === 0 ? amount / period : amount * rate / -Math.expm1(-period * Math.log1p(rate)));
  let remaining = amount;
  return Array.from({ length: period }, (_, index) => {
    const interest = Math.round(remaining * rate);
    const principal = index === period - 1 ? remaining : Math.min(remaining, Math.max(payment - interest, 0));
    remaining -= principal;
    return { month: index + 1, principal, interest, amount: principal + interest };
  });
}

export default function LoanDetail() {
  const { loanId } = useParams();
  const owner = useSelector((state) => state.user.userInfo?.sn);
  const valid = loanIdValid(loanId);
  const application = useLoanResource(owner, valid ? "/loan/detail/" + encodeURIComponent(loanId) : null,
    "대출 신청을 불러오지 못했어요.");
  const financials = useLoanResource(owner, valid ? loanApiPath(loanId) : null,
    "지급과 상환 내역을 불러오지 못했어요.", true);
  const loan = application.current?.value;
  const workflow = financials.current?.value;
  const hasFinancials = workflow?.enabled || !!workflow?.fundedAt;
  const example = loan && financials.current && !workflow?.fundedAt ? repaymentExample(loan) : [];

  return (
    <LoanDetailPanel backTo="/loan/main" backLabel="대출 관리로" title="대출 신청 상세">
      {!valid && <CommandIssue role="alert">대출 신청 번호를 확인해 주세요.</CommandIssue>}
      {valid && !application.current && <CommandSkeleton label="대출 신청 조회 중" />}
      {application.current?.error && (
        <>
          <CommandIssue role="alert">{application.current.error}</CommandIssue>
          <CommandButton type="button" onClick={application.refresh}>신청 다시 조회</CommandButton>
        </>
      )}
      {loan && (
        <ApplicationCard aria-label="신청 정보">
          <div className="application-heading">
            <h2>{loan.title}</h2>
            {!hasFinancials && <MoneyStatus role="status" data-tone={tones[loan.status]}>{statuses[loan.status] ?? "이전 기록"}</MoneyStatus>}
          </div>
          <MoneyTotal><span>신청 금액</span><strong>{won(loan.amount)}</strong></MoneyTotal>
          <MoneyFacts>
            <div><dt>요청한 보호자</dt><dd>{loan.parentName || "보호자"}</dd></div>
            <div><dt>신청 기간</dt><dd>{loan.period}개월</dd></div>
            <div><dt>신청 금리</dt><dd>연 {loan.interestRate}%</dd></div>
            <div><dt>신청일</dt><dd>{labelDate(loan.createDate)}</dd></div>
          </MoneyFacts>
          {loan.message && <div className="application-message"><strong>보낸 메시지</strong><p>{loan.message}</p></div>}
        </ApplicationCard>
      )}
      {valid && !financials.current && <CommandSkeleton label="지급과 상환 내역 조회 중" />}
      {financials.current?.error && (
        <>
          <CommandIssue role="alert">{financials.current.error}</CommandIssue>
          <CommandButton type="button" onClick={financials.refresh}>지급·상환 다시 조회</CommandButton>
        </>
      )}
      {hasFinancials && <LoanFinancials loan={workflow} owner={owner} />}
      {loan?.status === 3 && financials.current && !financials.current.error && !hasFinancials && (
        <p>보호자가 신청을 승인했어요. 자금 지급과 상환 관리는 아직 제공되지 않아요.</p>
      )}
      {example.length > 0 && (
        <Example>
          <summary>상환 계산 예시</summary>
          <p>신청 조건을 사용해 매달 내는 원금과 이자를 연습해요.</p>
          <table>
            <thead>
              <tr><th scope="col">회차</th><th scope="col">원금</th><th scope="col">이자</th><th scope="col">월 납부액</th></tr>
            </thead>
            <tbody>
              {example.map((row) => (
                <tr key={row.month}>
                  <th scope="row">{row.month}</th><td>{won(row.principal)}</td><td>{won(row.interest)}</td><td>{won(row.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Example>
      )}
    </LoanDetailPanel>
  );
}

const LoanDetailPanel = styled(CommandPanel)`max-width: 42rem;`;

const ApplicationCard = styled(MoneyCard)`
  .application-heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; }
  .application-heading h2 { margin: 0; overflow-wrap: anywhere; }
  .application-message { padding: 10px 12px; border-radius: 11px; background: #edf6ff; }
  .application-message strong { color: #345b80; font-size: .875rem; }
  .application-message p { white-space: pre-wrap; overflow-wrap: anywhere; }
`;

const Example = styled.details`
  border: 1px solid #d8e8f5;
  border-radius: 15px;
  padding: 7px 12px;
  background: #fcfeff;
  summary { min-height: 36px; align-content: center; font-weight: 700; cursor: pointer; }
  summary:focus-visible { outline: 2px solid #2272db; outline-offset: 3px; }
  p { padding: 6px 0; color: #496681; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; table-layout: fixed; }
  :is(td, th) { padding: 5px 2px; text-align: right; border-bottom: 1px solid #dce6f3; overflow-wrap: anywhere; }
  th:first-child { width: 36px; text-align: left; }
`;
