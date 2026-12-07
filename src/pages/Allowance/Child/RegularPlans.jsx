import React from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { LuArrowLeft, LuCalendarDays, LuChevronLeft, LuChevronRight, LuList, LuWallet } from "react-icons/lu";
import happySol from "../../../assets/img/common/happySol.svg";
import { CommandIssue, CommandSkeleton } from "../../../components/common/CommandPanel";
import EmptyState from "../../../components/common/EmptyState";
import { won } from "../../../services/command";
import { useOwnedRead } from "../../../services/useOwnedRead";
import { dayLabel, isCalendarDate, normalizeSeoulDate, todayInSeoul } from "../../Activity/calendarDate";
import { allowanceTime } from "./allowanceActivity";
import "./RegularPlans.css";

const plansPath = "/allowance/regular";
const plansUrl = "/v2/allowance-plans";
const pageSize = 20;
const statuses = {
  ACTIVE: ["진행 중", "blue"], COMPLETED: ["지급 종료", "neutral"],
  SCHEDULED: ["받을 예정", "blue"], PROCESSING: ["지급 확인 중", "amber"], PAID: ["받음", "green"],
  RETRYABLE: ["다시 지급 확인 중", "amber"], FAILED: ["지급 실패", "rose"],
  MISSED: ["기한 지남", "amber"], CANCELLED: ["취소", "neutral"],
};
const fullDate = new Intl.DateTimeFormat("ko-KR", {
  year: "numeric", month: "long", day: "numeric", timeZone: "UTC",
});

function dateText(date) {
  return fullDate.format(new Date(date + "T00:00:00Z"));
}

function pagePath(page) {
  return page > 0 ? `${plansPath}?page=${page}` : plansPath;
}

function guardianName(family, parentId) {
  return family?.find(({ sn }) => String(sn) === String(parentId))?.name ?? "보호자";
}

function StatusBadge({ status }) {
  const [label, tone] = statuses[status] ?? ["상태 확인 중", "neutral"];
  return <span className="regular-plan-status" data-tone={tone}>{label}</span>;
}

function PlanHeader({ backTo, backLabel, title }) {
  return (
    <header className="regular-plan-header">
      <Link to={backTo} className="isol-back-link"><LuArrowLeft aria-hidden="true" />{backLabel}</Link>
      <h1>{title}</h1>
    </header>
  );
}

function PlanCard({ plan, guardian, page }) {
  return (
    <Link className="regular-plan-card" to={`${plansPath}/${plan.planId}`} state={{ page }}>
      <div className="regular-plan-card-top">
        <span className="regular-plan-icon"><LuWallet aria-hidden="true" /></span>
        <h2>{guardian}의 정기 용돈</h2>
        <StatusBadge status={plan.status} />
      </div>
      <div className="regular-plan-card-amount"><span>매달</span><strong>{won(plan.amountWon)}</strong></div>
      <div className="regular-plan-card-end">
        {isCalendarDate(plan.endsOn) && <p><time dateTime={plan.endsOn}>{dateText(plan.endsOn)}</time>까지</p>}
        <span>지급 일정 보기 <LuChevronRight aria-hidden="true" /></span>
      </div>
    </Link>
  );
}

export default function RegularPlans() {
  const family = useSelector((state) => state.user.userInfo?.familyInfo);
  const [params, setParams] = useSearchParams();
  const pageParam = params.get("page");
  const page = /^\d{1,6}$/.test(pageParam) ? Number(pageParam) : 0;
  const resource = useOwnedRead(plansUrl + "?" + new URLSearchParams({ page, size: pageSize }), "정기 용돈 약정을 불러오지 못했어요.");
  const plans = resource.current?.value;

  return (
    <main className="regular-plan-page">
      <PlanHeader title="정기 용돈 약정" backTo="/allowance/irregular" backLabel="용돈으로" />
      <PlanReadState resource={resource} />
      {plans?.length === 0 && <EmptyState>{page === 0 ? "아직 등록된 정기 용돈이 없어요." : "이 페이지에 정기 용돈 약정이 없어요."}</EmptyState>}
      {plans?.length > 0 && (
        <ul className="regular-plan-list" aria-label="정기 용돈 약정 목록">
          {plans.map((plan) => (
            <li key={plan.planId}><PlanCard plan={plan} guardian={guardianName(family, plan.parentId)} page={page} /></li>
          ))}
        </ul>
      )}
      {(page > 0 || plans?.length === pageSize) && (
        <nav className="regular-plan-pagination" aria-label="정기 용돈 약정 페이지">
          <button className="regular-plan-action" type="button" disabled={page === 0}
            onClick={() => setParams(page === 1 ? {} : { page: String(page - 1) })}>
            <LuChevronLeft aria-hidden="true" />이전
          </button>
          <span aria-live="polite">{page + 1}페이지</span>
          <button className="regular-plan-action" type="button" disabled={plans?.length !== pageSize}
            onClick={() => setParams({ page: String(page + 1) })}>
            다음<LuChevronRight aria-hidden="true" />
          </button>
        </nav>
      )}
    </main>
  );
}

function NextAllowance({ guardian, next }) {
  return (
    <section className="regular-plan-summary" aria-labelledby="next-allowance-title">
      <div>
        <p className="regular-plan-guardian">{guardian}의 정기 용돈</p>
        <h2 id="next-allowance-title">다음에 받을 용돈</h2>
        {next ? <>
          <p className="regular-plan-next-amount">{won(next.amountWon)}</p>
          <time className="regular-plan-next-date" dateTime={next.dueDate}>
            <LuCalendarDays aria-hidden="true" />{dateText(next.dueDate)}
          </time>
        </> : <p className="regular-plan-no-next">예정된 지급이 없어요.</p>}
      </div>
      <img src={happySol} alt="" width="96" height="96" />
    </section>
  );
}

function OccurrenceRow({ row, next }) {
  const valid = isCalendarDate(row.dueDate);
  const paidDate = row.status === "PAID" && normalizeSeoulDate(row.paidAt);
  const calendarDate = paidDate || (valid ? row.dueDate : "");
  const calendarLink = "/activity/calendar?" + new URLSearchParams({ date: calendarDate, kind: "allowance" });
  const [year, month, day] = valid ? row.dueDate.split("-").map(Number) : [];

  return (
    <li className="regular-plan-occurrence" data-next={next || undefined}>
      {valid ? <time className="regular-plan-date-tile" dateTime={row.dueDate} aria-label={dateText(row.dueDate)}>
        <strong>{month}월 {day}일</strong><span>{year}년</span>
      </time> : <span className="regular-plan-date-tile">날짜 확인 중</span>}
      <div className="regular-plan-occurrence-body">
        <strong>{won(row.amountWon)}</strong>
        <StatusBadge status={row.status} />
        {paidDate && <small>받은 시각 {allowanceTime(row.paidAt)}</small>}
      </div>
      {calendarDate && <Link className="regular-plan-action" to={calendarLink} aria-label={`${dayLabel(calendarDate)} 달력 보기`}>
        <LuCalendarDays aria-hidden="true" />달력
      </Link>}
    </li>
  );
}

export function RegularPlanDetail() {
  const { planId } = useParams();
  const { state } = useLocation();
  const family = useSelector((profile) => profile.user.userInfo?.familyInfo);
  const valid = /^[1-9]\d{0,9}$/.test(planId) && Number(planId) <= 2147483647;
  const resource = useOwnedRead(valid ? `${plansUrl}/${encodeURIComponent(planId)}/occurrences` : null,
    "정기 용돈 회차를 불러오지 못했어요.", false);
  const plan = resource.current?.value;
  const today = todayInSeoul();
  const rows = plan?.occurrences;
  const next = rows?.find(({ status, dueDate }) => status === "SCHEDULED" && isCalendarDate(dueDate) && dueDate >= today);
  const isOpen = ({ dueDate, status }) => status === "PROCESSING" || status === "RETRYABLE"
    || (status === "SCHEDULED" && dueDate >= today);
  const upcoming = rows?.filter(isOpen);
  const processed = rows?.filter((row) => !isOpen(row)).reverse();
  const page = Number.isSafeInteger(state?.page) ? state.page : 0;

  return (
    <main className="regular-plan-page">
      <PlanHeader title="정기 용돈 회차" backTo={pagePath(page)} backLabel="정기 용돈 목록" />
      {valid ? <PlanReadState resource={resource} /> : <CommandIssue role="alert">약정 번호를 확인해 주세요.</CommandIssue>}
      {plan && <>
        <NextAllowance guardian={guardianName(family, plan.parentId)} next={next} />
        <section className="regular-plan-schedule" aria-labelledby="allowance-schedule-title">
          <div className="regular-plan-schedule-heading">
            <h2 id="allowance-schedule-title">지급 일정</h2>
            <Link className="regular-plan-action" to="/account/history"><LuList aria-hidden="true" />입출금 내역</Link>
          </div>
          {!rows?.length && <EmptyState>이 약정의 회차 기록이 없어요.</EmptyState>}
          {upcoming?.length > 0 && <ul className="regular-plan-occurrences" aria-label="지급 회차">
            {upcoming.map((row) => <OccurrenceRow key={row.dueDate} row={row} next={row === next} />)}
          </ul>}
          {processed?.length > 0 && <div className="regular-plan-processed">
            <h3>처리된 회차</h3>
            <ul className="regular-plan-occurrences" aria-label="처리된 지급 회차">
              {processed.map((row) => <OccurrenceRow key={row.dueDate} row={row} />)}
            </ul>
          </div>}
        </section>
      </>}
    </main>
  );
}

function PlanReadState({ resource }) {
  if (!resource.current) return <CommandSkeleton label="정기 용돈 기록을 확인 중이에요" />;
  if (!resource.current.error) return null;
  return <div className="regular-plan-error">
    <CommandIssue role="alert">{resource.current.error}</CommandIssue>
    <button className="regular-plan-action" type="button" onClick={resource.refresh}>다시 조회</button>
  </div>;
}
