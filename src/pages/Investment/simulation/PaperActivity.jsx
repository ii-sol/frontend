import React, { useMemo, useState } from "react";
import { localDate, localTime, money, orderStatus, paperActivity } from "./paperFormat";

const weekdayNames = ["일", "월", "화", "수", "목", "금", "토"];

function monthCells(month) {
  const [year, number] = month.split("-").map(Number);
  const first = new Date(Date.UTC(year, number - 1, 1)).getUTCDay();
  const last = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return [
    ...Array(first).fill(null),
    ...Array.from({ length: last }, (_, index) => `${month}-${String(index + 1).padStart(2, "0")}`),
  ];
}

export default function PaperActivity({ account }) {
  const [calendar, setCalendar] = useState(false);
  const [day, setDay] = useState("");
  const today = localDate(new Date());
  const [month, setMonth] = useState(today.slice(0, 7));
  const events = useMemo(() => paperActivity(account), [account]);
  const days = useMemo(() => {
    const map = new Map();
    for (const event of events) {
      const date = localDate(event.at);
      if (!map.has(date)) map.set(date, []);
      map.get(date).push(event);
    }
    return map;
  }, [events]);
  const daysToShow = calendar
    ? [...days].filter(([date]) => date.startsWith(month) && (!day || date === day))
    : [...days];

  function moveMonth(offset) {
    const [year, number] = month.split("-").map(Number);
    const next = new Date(Date.UTC(year, number - 1 + offset, 1));
    setMonth(next.toISOString().slice(0, 7));
    setDay("");
  }

  return (
    <section className="paper-panel" aria-label="모의 거래 기록">
      <div className="paper-section-head">
        <div><h2>모의 거래 기록</h2><p className="paper-muted">모의 체결과 환전은 생활비 지출에 포함되지 않아요.</p></div>
        <button type="button" className="paper-quiet" onClick={() => setCalendar(!calendar)} aria-pressed={calendar}>
          {calendar ? "목록 보기" : "캘린더 보기"}
        </button>
      </div>
      {calendar && (
        <div className="paper-calendar">
          <div className="paper-calendar-controls">
            <button type="button" aria-label="이전 달" onClick={() => moveMonth(-1)}>‹</button>
            <strong>{month.replace("-", "년 ")}월</strong>
            <button type="button" aria-label="다음 달" onClick={() => moveMonth(1)}>›</button>
          </div>
          <div className="paper-month">
            {weekdayNames.map((name) => <span key={name} className="paper-weekday">{name}</span>)}
            {monthCells(month).map((date, index) => date ? (
              <button type="button" key={date} aria-label={`${date}, ${days.get(date)?.length || 0}건`}
                aria-current={date === today ? "date" : undefined} aria-pressed={day === date} onClick={() => setDay(day === date ? "" : date)}>
                {Number(date.slice(-2))}{days.has(date) && <small aria-hidden="true">{days.get(date).length}건</small>}
              </button>
            ) : <span key={index} />)}
          </div>
        </div>
      )}
      {!daysToShow.length && <p className="paper-notice">{day ? "선택한 날에 모의 거래가 없어요." : "표시할 모의 거래가 없어요."}</p>}
      {daysToShow.map(([date, entries]) => (
        <section className="paper-day-group" key={date}>
          <h3>{date}</h3>
          <ul className="paper-lines">
            {entries.map((entry) => (
              <li key={`${entry.kind}:${entry.id}`}>
                <div>
                  <strong>{entry.kind === "exchange" ? "모의 환전" : entry.name}</strong>
                  <span>{entry.kind === "exchange"
                    ? `${entry.fromCurrency} → ${entry.toCurrency}`
                    : `${entry.side === "BUY" ? "매수" : "매도"} ${entry.quantity}주 · ${orderStatus(entry.status)}`}
                  </span>
                </div>
                <div className="paper-line-value">
                  {entry.kind === "exchange" ? (
                    <><strong>+{money(entry.toAmount, entry.toCurrency)}</strong><span>−{money(entry.fromAmount, entry.fromCurrency)}</span></>
                  ) : (
                    <><strong>{money(entry.total, entry.currency)}</strong><span>{localTime(entry.at)}</span></>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
