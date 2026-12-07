import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import styled from "styled-components";
import { CommandButton, CommandIssue, CommandPanel, CommandRows } from "../../../components/common/CommandPanel";
import { won } from "../../../services/command";
import { useOwnedRead } from "../../../services/useOwnedRead";
import { todayInSeoul } from "../../Activity/calendarDate";
import { allowanceTime } from "./allowanceActivity";

const plansPath = "/allowance/regular";
const plansUrl = "/v2/allowance-plans";
const planStatuses = { ACTIVE: "진행 중", COMPLETED: "지급 종료", CANCELLED: "취소" };
const occurrenceStatuses = {
  SCHEDULED: "받을 예정", PROCESSING: "지급 확인 중", PAID: "받음", RETRYABLE: "다시 지급 확인 중",
  FAILED: "지급 실패", MISSED: "기한 지남", CANCELLED: "취소",
};

export default function RegularPlans() {
  const family = useSelector((state) => state.user.userInfo?.familyInfo);
  const [page, setPage] = useState(0);
  const size = 20;
  const resource = useOwnedRead(plansUrl + "?" + new URLSearchParams({ page, size }), "정기 용돈 약정을 불러오지 못했어요.");
  const plans = resource.current?.value;

  return (
    <CommandPanel title="정기 용돈 약정" backTo="/allowance/irregular">
      <PlanReadState resource={resource} />
      {plans?.length === 0 && <p>이 페이지에 정기 용돈 약정이 없어요.</p>}
      {plans?.length > 0 && (
        <PlanList aria-label="정기 용돈 약정 목록">
          {plans.map((plan) => (
            <li key={plan.planId}>
              <Link to={plansPath + "/" + plan.planId}>
                <strong>{family?.find(({ sn }) => sn === plan.parentId)?.name ?? "보호자"} · {won(plan.amountWon)}</strong>
                <span>{planStatuses[plan.status] ?? "상태 확인 중"}</span>
                {plan.endsOn && <span>종료일 {plan.endsOn}</span>}
              </Link>
            </li>
          ))}
        </PlanList>
      )}
      {(page > 0 || plans?.length === size) && (
        <nav aria-label="정기 용돈 약정 페이지">
          <CommandButton type="button" onClick={() => setPage(page - 1)} disabled={page === 0}>이전</CommandButton>
          {" "}{page + 1}페이지{" "}
          <CommandButton type="button" onClick={() => setPage(page + 1)} disabled={plans?.length !== size}>다음</CommandButton>
        </nav>
      )}
    </CommandPanel>
  );
}

export function RegularPlanDetail() {
  const { planId } = useParams();
  const family = useSelector((state) => state.user.userInfo?.familyInfo);
  const valid = /^[1-9]\d{0,9}$/.test(planId) && Number(planId) <= 2147483647;
  const resource = useOwnedRead(valid ? plansUrl + "/" + encodeURIComponent(planId) + "/occurrences" : null,
    "정기 용돈 회차를 불러오지 못했어요.", false);
  const plan = resource.current?.value;
  const today = todayInSeoul();
  const next = plan?.occurrences?.find(({ status, dueDate }) => status === "SCHEDULED" && dueDate >= today);

  return (
    <CommandPanel title="정기 용돈 회차" backTo={plansPath}>
      {valid ? <PlanReadState resource={resource} /> : <CommandIssue role="alert">약정 번호를 확인해 주세요.</CommandIssue>}
      {plan && (
        <>
          <CommandRows>
            <div><dt>주는 보호자</dt><dd>{family?.find(({ sn }) => sn === plan.parentId)?.name ?? "보호자"}</dd></div>
            {next && (
              <>
                <div><dt>다음 지급일</dt><dd>{next.dueDate}</dd></div>
                <div><dt>받을 예정 금액</dt><dd>{won(next.amountWon)}</dd></div>
              </>
            )}
          </CommandRows>
          <p>계좌에 들어온 금액은 용돈 계좌에서 확인할 수 있어요.</p>
          {!plan.occurrences.length && <p>이 약정에서 확인할 수 있는 회차 기록이 없어요.</p>}
          {plan.occurrences.length > 0 && (
            <PlanList aria-label="지급 회차">
              {plan.occurrences.map((row) => (
                <li key={row.dueDate}>
                  <p><strong>{row.dueDate} · {won(row.amountWon)}</strong></p>
                  <p>{occurrenceStatuses[row.status] ?? "상태 확인 중"}</p>
                  {row.paidAt && row.status === "PAID" && <p>받은 시각 {allowanceTime(row.paidAt)}</p>}
                  <Link to={"/activity/calendar?date=" + encodeURIComponent(row.dueDate)}>이 날짜의 돈 기록 보기</Link>
                </li>
              ))}
            </PlanList>
          )}
        </>
      )}
    </CommandPanel>
  );
}

function PlanReadState({ resource }) {
  if (!resource.current) return <p role="status">정기 용돈 기록을 확인 중이에요.</p>;
  if (!resource.current.error) return null;
  return (
    <>
      <CommandIssue role="alert">{resource.current.error}</CommandIssue>
      <CommandButton type="button" onClick={resource.refresh}>다시 조회</CommandButton>
    </>
  );
}

const PlanList = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;
  li {
    display: grid;
    gap: 4px;
    margin-bottom: 6px;
    padding: 9px;
    border: 1px solid #dce6f3;
    border-radius: 8px;
    background: #f5f8fc;
    color: #16315c;
    font-size: 14px;
  }
  a { display: grid; gap: 4px; }
  span { font-size: 13px; color: #536782; }
`;
