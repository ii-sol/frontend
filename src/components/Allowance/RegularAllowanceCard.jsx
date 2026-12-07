import React from "react";
import styled from "styled-components";
import { LuCalendarDays } from "react-icons/lu";
import { fullDayLabel, isCalendarDate } from "../../pages/Activity/calendarDate";
import { won } from "../../services/command";

function calendarDate(value) {
  if (Array.isArray(value) && value.length >= 3) {
    return value.slice(0, 3).map((part) => String(part).padStart(2, "0")).join("-");
  }
  return typeof value === "string" ? value.slice(0, 10) : "";
}

export default function RegularAllowanceCard({ regularAllowance }) {
  const plans = Array.isArray(regularAllowance) ? regularAllowance : [regularAllowance].filter(Boolean);
  if (!plans.length) return <Empty>아직 정기 용돈이 없어요.</Empty>;

  return (
    <PlanList>
      {plans.map((plan) => {
        const from = calendarDate(plan.createDate);
        const through = calendarDate(plan.dueDate);
        return (
          <li key={plan.id}>
            <span>{plan.name || "보호자"}의 정기 용돈</span>
            <strong>{won(plan.amount)}</strong>
            {isCalendarDate(from) && isCalendarDate(through) && <div className="plan-period">
              <LuCalendarDays aria-hidden="true" />
              <small><time dateTime={from}>{fullDayLabel(from)}</time>부터 <time dateTime={through}>{fullDayLabel(through)}</time>까지</small>
            </div>}
          </li>
        );
      })}
    </PlanList>
  );
}

const PlanList = styled.ul`
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;

  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: baseline;
    gap: 4px 10px;
    border: 1px solid #e0ecf7;
    border-radius: 13px;
    padding: 11px 12px;
    background: #f6fbff;
  }

  span, strong { overflow-wrap: anywhere; }
  strong { color: #174985; font-variant-numeric: tabular-nums; }
  .plan-period { display: flex; align-items: baseline; gap: 6px; grid-column: 1 / -1; color: #496681; }
  .plan-period svg { flex: none; width: 14px; align-self: center; }
`;

const Empty = styled.p`
  border-radius: 10px;
  padding: 13px 12px;
  background: #f5f8fc;
  color: #536782;
`;
