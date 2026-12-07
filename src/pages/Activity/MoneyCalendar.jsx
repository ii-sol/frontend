import React, { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { LuArrowLeft } from "react-icons/lu";
import { useSelector } from "react-redux";
import { baseInstance } from "../../services/api";
import { commandError, won } from "../../services/command";
import SpendingEditor from "./SpendingEditor";
import { calendarPath, useCalendarQuery } from "./useCalendarQuery";
import { dayLabel, isCalendarDate, isCalendarMonth, monthCells, monthLabel, nextMonth, todayInSeoul } from "./calendarDate";
import "./MoneyCalendar.css";

const filters = [
  ["all", "전체"],
  ["spending", "지출"],
  ["allowance", "용돈"],
  ["loan", "대출"],
  ["repayment", "상환"],
  ["investment", "모의투자"],
];
const kindLabels = {
  SPENDING: "지출", ALLOWANCE: "용돈", ALLOWANCE_SCHEDULED: "정기 용돈 지급", SIM_BUY: "모의 매수",
  SIM_SELL: "모의 매도", SIM_EXCHANGE: "모의 환전",
  LOAN_DISBURSEMENT: "대출 수령", LOAN_REPAYMENT: "상환", LOAN_INSTALLMENT: "납부 예정",
};
const sourceLabels = {
  MANUAL: "직접 기록", ALLOWANCE: "용돈 지급", ALLOWANCE_SCHEDULE: "정기 용돈 일정", SIMULATION: "모의투자", LOAN: "대출·상환",
};
const weekdays = ["월", "화", "수", "목", "금", "토", "일"];
const stateLabels = {
  RECORDED: "기록됨", CONFIRMED: "확정", PLANNED: "예정", OVERDUE: "기한 지남",
  SCHEDULED: "지급 예정", PROCESSING: "지급 확인 중", RETRYABLE: "지급 다시 확인 중", FAILED: "지급 실패", MISSED: "지급일 지남",
};
const dollar = new Intl.NumberFormat("ko-KR", {
  style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 4,
});
const compactWon = new Intl.NumberFormat("ko-KR", { notation: "compact", maximumFractionDigits: 1 });

function money(amount, currency) {
  if (amount == null) return "—";
  return currency === "USD" ? dollar.format(amount) : won(amount);
}

function visibleKind(kind, filter) {
  if (filter === "all") return true;
  if (filter === "spending") return kind === "SPENDING";
  if (filter === "allowance") return kind === "ALLOWANCE" || kind === "ALLOWANCE_SCHEDULED";
  if (filter === "loan") return kind === "LOAN_DISBURSEMENT";
  if (filter === "repayment") return kind === "LOAN_REPAYMENT" || kind === "LOAN_INSTALLMENT";
  return kind?.startsWith("SIM_");
}

function scheduledKind(kind) {
  return kind === "LOAN_INSTALLMENT" || kind === "ALLOWANCE_SCHEDULED";
}

function daysWithActivity(days, filter) {
  return new Map((days || []).map((day) => [
    day.date, {
      ...day,
      kinds: (day.kinds ?? day.totals.map(({ kind }) => kind)).filter((kind) => visibleKind(kind, filter)),
      totals: day.totals.filter(({ kind }) => visibleKind(kind, filter)),
    },
  ]));
}

function totalMarker(total) {
  if (!total) return null;
  const text = money(total.amount, total.currency);
  const amount = total.currency === "KRW" ? compactWon.format(total.amount) : text;
  const compact = scheduledKind(total.kind) ? "예정 " + amount : amount;
  return { text, compact, label: kindLabels[total.kind] };
}

function dayMarkers(day, filter) {
  if (!day) return [];
  const confirmed = totalMarker(day.totals.find(({ kind }) => !scheduledKind(kind)));
  const exchange = day.kinds.includes("SIM_EXCHANGE") && { text: "환전", label: "모의 환전" };
  const count = filter === "all" && { text: day.count + "건", label: "" };
  const planned = totalMarker(day.totals.find(({ kind }) => kind === "LOAN_INSTALLMENT"));
  const main = confirmed || exchange || (!planned && count);
  const allowance = totalMarker(day.totals.find(({ kind }) => kind === "ALLOWANCE_SCHEDULED"))
    || (day.kinds.includes("ALLOWANCE_SCHEDULED") && { text: "지급 확인", label: "정기 용돈" });
  return [main, planned, allowance].filter(Boolean);
}

export default function MoneyCalendar() {
  const [params, setParams] = useSearchParams();
  const owner = useSelector((state) => state.user.userInfo?.sn);
  const detailHeading = useRef(null);
  const today = todayInSeoul();
  const rawDate = params.get("date");
  const rawMonth = params.get("month");
  const requestedDate = isCalendarDate(rawDate) && isCalendarMonth(rawDate.slice(0, 7)) ? rawDate : null;
  const month = isCalendarMonth(rawMonth) ? rawMonth : (requestedDate || today).slice(0, 7);
  const date = requestedDate?.startsWith(month + "-") ? requestedDate : today.startsWith(month) ? today : month + "-01";
  const filter = filters.some(([key]) => key === params.get("kind")) ? params.get("kind") : "all";
  const view = params.get("view") === "list" ? "list" : "month";
  const [revision, setRevision] = useState(0);
  const [detailPage, setDetailPage] = useState(null);
  const [editor, setEditor] = useState(null);
  const [remove, setRemove] = useState(null);
  const [removeIssue, setRemoveIssue] = useState(null);
  const [removing, setRemoving] = useState(false);
  const removeLock = useRef(false);
  const identity = owner + ":" + date;
  const page = detailPage?.identity === identity && detailPage?.filter === filter ? detailPage.index : 0;
  const activeEditor = editor?.identity === identity ? editor : null;
  const activeRemove = remove?.identity === identity ? remove : null;
  const canOpenEditor = !activeEditor && !activeRemove && !removing;
  const monthly = useCalendarQuery(owner, calendarPath, { month }, revision);
  const detail = useCalendarQuery(owner, calendarPath + "/items", { date, page, size: 20 }, revision);
  const byDate = daysWithActivity(monthly?.value?.days, filter);

  function updateDate(nextDate, nextMonthValue = nextDate.slice(0, 7)) {
    const changed = new URLSearchParams(params);
    changed.set("date", nextDate);
    changed.set("month", nextMonthValue);
    setParams(changed);
    setDetailPage(null);
    setEditor(null);
    setRemove(null);
    setRemoveIssue(null);
  }

  function selectDay(nextDate) {
    updateDate(nextDate);
    focusDetail();
  }

  function focusDetail() {
    detailHeading.current?.focus({ preventScroll: true });
    if (matchMedia("(max-width: 760px)").matches) {
      detailHeading.current?.scrollIntoView({ block: "start" });
    }
  }

  function openEditor(item) {
    setRemove(null);
    setEditor({ identity, item });
    focusDetail();
  }

  function moveMonth(offset) {
    const moved = nextMonth(month, offset);
    const nextDate = today.startsWith(moved) ? today : moved + "-01";
    updateDate(nextDate, moved);
  }

  function pickOption(param, value, defaultValue) {
    const changed = new URLSearchParams(params);
    if (value === defaultValue) changed.delete(param);
    else changed.set(param, value);
    setParams(changed);
    if (param === "kind") setDetailPage(null);
  }

  function refresh() {
    setRevision((value) => value + 1);
  }

  function saveDate(recordDate) {
    updateDate(recordDate);
    refresh();
  }

  async function deleteRecord() {
    if (removeLock.current || !activeRemove) return;
    removeLock.current = true;
    setRemoving(true);
    setRemoveIssue(null);
    try {
      const response = await baseInstance.delete(calendarPath + "/records/" + encodeURIComponent(activeRemove.item.id));
      if (response.status !== 204 && response.data?.success !== true) throw new Error("Missing deletion result");
      setRemove(null);
      setDetailPage(null);
      refresh();
    } catch (error) {
      setRemove(null);
      setRemoveIssue({ identity, message: commandError(error, "삭제 결과를 확인하지 못했어요. 날짜 기록을 다시 확인해 주세요.") });
      refresh();
    } finally {
      setRemoving(false);
      removeLock.current = false;
    }
  }

  return (
    <main className="money-calendar-page">
      <div className="money-calendar-inner">
        <Link to="/" className="isol-back-link money-calendar-home"><LuArrowLeft aria-hidden="true" />홈으로</Link>
        <header className="money-calendar-heading">
          <h1>돈 캘린더</h1>
          {canOpenEditor && <button className="money-calendar-button money-calendar-primary" type="button"
            onClick={() => openEditor(null)}>지출 기록</button>}
        </header>
        <MonthSummary monthly={monthly?.value} />
        <div className="money-calendar-layout">
          <section className="money-calendar-panel" aria-label="월간 돈 기록">
            <div className="money-calendar-toolbar">
              <div>
                <button type="button" className="money-calendar-button" onClick={() => moveMonth(-1)}
                  disabled={!isCalendarMonth(nextMonth(month, -1))} aria-label="이전 달">‹</button>
                <h2 aria-live="polite">{monthLabel(month)}</h2>
                <button type="button" className="money-calendar-button" onClick={() => moveMonth(1)}
                  disabled={!isCalendarMonth(nextMonth(month, 1))} aria-label="다음 달">›</button>
                <button type="button" className="money-calendar-button" onClick={() => updateDate(today)}>오늘</button>
              </div>
              <div role="group" aria-label="기록 보기">
                <button type="button" className="money-calendar-button" aria-pressed={view === "month"}
                  onClick={() => pickOption("view", "month", "month")}>달력</button>
                <button type="button" className="money-calendar-button" aria-pressed={view === "list"}
                  onClick={() => pickOption("view", "list", "month")}>목록</button>
              </div>
            </div>
            <div role="group" aria-label="기록 유형" className="money-calendar-filters">
              {filters.map(([value, label]) => (
                <button key={value} type="button" className="money-calendar-button" aria-pressed={filter === value}
                  onClick={() => pickOption("kind", value, "all")}>{label}</button>
              ))}
            </div>
            {!monthly && <p className="money-calendar-notice" role="status">월별 기록을 확인 중이에요.</p>}
            <QueryIssue value={monthly} onRetry={refresh} />
            {view === "month" ? (
              <MonthGrid month={month} date={date} today={today} days={byDate} filter={filter} onSelect={selectDay} />
            ) : (
              <MonthList days={byDate} date={date} filter={filter} onSelect={selectDay} loaded={!!monthly?.value} />
            )}
            <Sources sources={monthly?.value?.sources} />
          </section>
          <section className="money-calendar-panel money-calendar-detail" aria-labelledby="money-calendar-detail-title">
            <div className="money-calendar-detail-header">
              <h2 id="money-calendar-detail-title" ref={detailHeading} tabIndex={-1}>{dayLabel(date)}</h2>
              {canOpenEditor && <button type="button" className="money-calendar-button" disabled={date > today}
                onClick={() => openEditor(null)}>지출 추가</button>}
            </div>
            {activeEditor && (
              <SpendingEditor key={activeEditor.item?.id ?? identity} date={date <= today ? date : today} today={today} item={activeEditor.item}
                onClose={() => { setEditor(null); refresh(); }} onSaved={saveDate} />
            )}
            {activeRemove && (
              <div className="money-calendar-form">
                <p>{activeRemove.item.title} 기록을 삭제할까요?</p>
                <div className="money-calendar-form-actions">
                  <button type="button" className="money-calendar-button money-calendar-primary" onClick={deleteRecord}
                    disabled={removing}>{removing ? "삭제 확인 중" : "기록 삭제 확정"}</button>
                  <button type="button" className="money-calendar-button" onClick={() => setRemove(null)} disabled={removing}>기록 유지</button>
                </div>
              </div>
            )}
            {removeIssue?.identity === identity && <p className="money-calendar-notice" role="alert">{removeIssue.message}</p>}
            {!detail && <p className="money-calendar-notice" role="status">날짜별 기록을 확인 중이에요.</p>}
            <QueryIssue value={detail} onRetry={refresh} />
            {detail?.value && (
              <DayRecords data={detail.value} filter={filter} page={page} onPage={(index) => setDetailPage({ identity, filter, index })}
                allowEdit={canOpenEditor}
                onEdit={openEditor} onRemove={(item) => setRemove({ identity, item })} />
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

function MonthSummary({ monthly }) {
  const totals = monthly?.totals || [];
  const ready = (key) => monthly?.sources?.some((source) => source.key === key && source.status === "READY");
  const amount = (kind) => totals.find((row) => row.kind === kind && row.currency === "KRW")?.amount || "0";
  return (
    <dl className="money-calendar-totals" aria-label="월간 돈 기록 요약">
      <div><dt>생활 지출</dt><dd>{ready("MANUAL") ? won(amount("SPENDING")) : "—"}</dd></div>
      <div><dt>이번 달 남은 상환</dt><dd>{ready("LOAN") ? won(amount("LOAN_INSTALLMENT")) : "—"}</dd></div>
      <div><dt>받은 용돈</dt><dd>{ready("ALLOWANCE") ? won(amount("ALLOWANCE")) : "—"}</dd></div>
      {monthly?.sources?.some(({ key }) => key === "ALLOWANCE_SCHEDULE") && (
        <div><dt>예정 용돈</dt><dd>{ready("ALLOWANCE_SCHEDULE") ? won(amount("ALLOWANCE_SCHEDULED")) : "—"}</dd></div>
      )}
    </dl>
  );
}

function QueryIssue({ value, onRetry }) {
  if (!value?.error) return null;
  return (
    <div>
      <p className="money-calendar-notice" role="alert">{value.error}</p>
      <button type="button" className="money-calendar-button" onClick={onRetry}>다시 조회</button>
    </div>
  );
}

function MonthGrid({ month, date, today, days, filter, onSelect }) {
  return (
    <div className="money-calendar-grid">
      {weekdays.map((day) => <span key={day} aria-hidden="true" className="money-calendar-weekday">{day}</span>)}
      {monthCells(month).map((cell, index) => {
        if (!cell) return <span aria-hidden="true" key={index} />;
        const day = days.get(cell);
        const marks = dayMarkers(day, filter);
        const label = [dayLabel(cell), ...marks.filter((mark) => mark.label).map(({ label, text }) => label === "모의 환전" ? label : label + " " + text),
          day?.count && filter === "all" && day.count + "건"].filter(Boolean).join(", ");
        return (
          <button type="button" key={cell} className="money-calendar-day" aria-label={label}
            aria-current={cell === today ? "date" : undefined} aria-pressed={cell === date} onClick={() => onSelect(cell)}>
            <span>{Number(cell.slice(-2))}</span>
            {marks.map((mark) => <small key={mark.label} aria-hidden="true">{mark.compact || mark.text}</small>)}
          </button>
        );
      })}
    </div>
  );
}

function MonthList({ days, date, filter, onSelect, loaded }) {
  const active = [...days.values()].map((day) => ({ ...day, markers: dayMarkers(day, filter) }))
    .filter((day) => day.markers.length).sort((left, right) => left.date.localeCompare(right.date));
  if (loaded && !active.length) return <p className="money-calendar-notice">이 달에 표시할 기록이 없어요.</p>;
  return (
    <ul className="money-calendar-date-list">
      {active.map((day) => (
        <li key={day.date}>
          <button type="button" aria-pressed={day.date === date} onClick={() => onSelect(day.date)}>
            <span>{dayLabel(day.date)} {filter === "all" && <small>{day.count}건</small>}</span>
            <span>{day.markers.map((mark) => <strong key={mark.label}>
              {["납부 예정", "정기 용돈 지급"].includes(mark.label) ? "예정 " : ""}{mark.text}
            </strong>)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Sources({ sources }) {
  if (!sources?.length) return null;
  const unavailable = sources.filter(({ status }) => status !== "READY");
  return (
    <div className="money-calendar-sources">
      {unavailable.length > 0 && (
        <p>조회할 수 없는 기록 · {unavailable.map(({ key }) => sourceLabels[key] || key).join(", ")}</p>
      )}
      {sources.some(({ key, status }) => key === "MANUAL" && status === "READY") && <p>지출에는 직접 적은 기록이 표시돼요.</p>}
    </div>
  );
}

function DayRecords({ data, filter, page, onPage, allowEdit, onEdit, onRemove }) {
  const rows = data.items.filter(({ kind }) => visibleKind(kind, filter));
  const recorded = rows.filter(({ kind }) => !scheduledKind(kind));
  const planned = rows.filter(({ kind }) => kind === "LOAN_INSTALLMENT");
  const allowance = rows.filter(({ kind }) => kind === "ALLOWANCE_SCHEDULED");
  return (
    <section aria-label="확인된 날짜별 기록">
      <h3>기록</h3>
      {!recorded.length && <p className="money-calendar-notice">{data.hasMore || page > 0 ? "이 페이지에 선택한 유형의 확정 기록이 없어요." : "표시할 확정 기록이 없어요."}</p>}
      {recorded.length > 0 && <DayItems items={recorded} allowEdit={allowEdit} onEdit={onEdit} onRemove={onRemove} />}
      {planned.length > 0 && (
        <section aria-label="예정된 상환">
          <h3>예정</h3>
          <DayItems items={planned} />
        </section>
      )}
      {allowance.length > 0 && (
        <section aria-label="정기 용돈 일정">
          <h3>정기 용돈 일정</h3>
          <DayItems items={allowance} />
        </section>
      )}
      {(data.hasMore || page > 0) && (
        <div role="group" aria-label="날짜 기록 페이지" className="money-calendar-form-actions">
          <button type="button" className="money-calendar-button" disabled={page === 0} onClick={() => onPage(page - 1)}>이전 기록</button>
          <button type="button" className="money-calendar-button" disabled={!data.hasMore} onClick={() => onPage(page + 1)}>다음 기록</button>
        </div>
      )}
    </section>
  );
}

function DayItems({ items, allowEdit, onEdit, onRemove }) {
  return (
    <ul className="money-calendar-events">
      {items.map((item) => (
        <li key={item.source + ":" + item.id}>
          {item.relatedLoanId ? <Link to={"/loan/detail/" + encodeURIComponent(item.relatedLoanId)}>{item.title || kindLabels[item.kind]}</Link>
            : item.relatedAllowancePlanId ? <Link to={"/allowance/regular/" + encodeURIComponent(item.relatedAllowancePlanId)}>
              {item.title || kindLabels[item.kind]}
            </Link> : <span>{item.title || kindLabels[item.kind]}</span>}
          <strong>{item.kind === "SIM_EXCHANGE"
            ? money(item.amount, item.currency) + " → " + money(item.toAmount, item.toCurrency)
            : money(item.amount, item.currency)}</strong>
          <small>{kindLabels[item.kind]} · {sourceLabels[item.source] || item.source} · {stateLabels[item.state] || "상태 확인 중"}</small>
          {item.source === "MANUAL" && allowEdit && (
            <div className="money-calendar-form-actions">
              <button type="button" className="money-calendar-button" onClick={() => onEdit(item)} aria-label={item.title + " 수정"}>수정</button>
              <button type="button" className="money-calendar-button" onClick={() => onRemove(item)} aria-label={item.title + " 삭제"}>삭제</button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
