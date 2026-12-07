import React from "react";
import { useSelector } from "react-redux";
import EmptyState from "~/components/common/EmptyState";
import LoanHistoryCard from "~/components/Loan/LoanHistoryCard";
import { useOwnedRead } from "../../../services/useOwnedRead";

const monthFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit" });
const dateFormat = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "medium" });

function dateLabel(value) {
  const date = value ? new Date(value) : null;
  return date && Number.isFinite(date.getTime()) ? dateFormat.format(date) : null;
}

export default function LoanHistoryListItem() {
  const { status, year, month } = useSelector((state) => state.history);
  const { current, refresh } = useOwnedRead("/loan", "대출 기록을 불러오지 못했어요.");
  const data = current?.value;
  const error = current?.error;
  const selectedMonth = year + "-" + String(month).padStart(2, "0");
  const history = (data || []).filter((item) => {
    if ((item.status !== 4 && item.status !== 5) || (status !== 0 && status !== item.status)) return false;
    const date = new Date(item.createDate);
    return Number.isFinite(date.getTime()) && monthFormat.format(date) === selectedMonth;
  });

  if (error) return (
    <div className="loan-history-error" role="alert">
      <p>대출 기록을 불러오지 못했어요.</p>
      <button className="isol-back-link" type="button" onClick={refresh}>다시 조회</button>
    </div>
  );
  if (!data) return (
    <div className="isol-skeleton loan-history-skeleton" role="status" aria-label="대출 기록을 확인 중이에요" aria-busy="true">
      <div className="isol-skeleton-line" /><div className="isol-skeleton-line" />
    </div>
  );
  if (!history.length) return <EmptyState>선택한 달에 해당하는 대출 기록이 없어요.</EmptyState>;
  return (
    <ul className="loan-history-list" aria-label="대출 기록">
      {history.map((loan) => (
        <li key={loan.id}>
          <LoanHistoryCard status={loan.status} title={loan.title} amount={loan.amount}
            to={"/loan/detail/" + loan.id} createDate={dateLabel(loan.createDate) || "날짜 미확인"} />
        </li>
      ))}
    </ul>
  );
}
