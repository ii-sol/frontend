import React, { useRef, useState } from "react";
import { baseInstance } from "../../services/api";
import { commandError, isUnconfirmed, requestKey, unwrapResponse } from "../../services/command";
import { formatMoneyInput, readMoneyInput } from "../../utils/moneyInput";
import { isCalendarDate } from "./calendarDate";
import { calendarPath } from "./useCalendarQuery";

export default function SpendingEditor({ date, today, item, onClose, onSaved }) {
  const [recordDate, setRecordDate] = useState(item?.date ?? date);
  const [amount, setAmount] = useState(item?.amount ?? "");
  const [note, setNote] = useState(item?.title === "생활 지출" ? "" : item?.title ?? "");
  const [issue, setIssue] = useState("");
  const [pending, setPending] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const key = useRef(null);
  const lock = useRef(false);

  async function save(event) {
    event.preventDefault();
    if (lock.current) return;
    const amountWon = Number(amount);
    if (!isCalendarDate(recordDate) || recordDate > today || !Number.isSafeInteger(amountWon) || amountWon <= 0 || amountWon > 2147483647) {
      setIssue("오늘까지의 날짜와 원 단위 지출 금액을 입력해 주세요.");
      return;
    }
    lock.current = true;
    setPending(true);
    setIssue("");
    const payload = { date: recordDate, amountWon, note: note.trim() };
    try {
      const path = calendarPath + "/records";
      if (item) {
        unwrapResponse(await baseInstance.put(path + "/" + encodeURIComponent(item.id), payload));
      } else {
        key.current ||= requestKey();
        unwrapResponse(await baseInstance.post(path, payload, { headers: { "Idempotency-Key": key.current } }));
      }
      onSaved(recordDate);
    } catch (error) {
      const unknown = isUnconfirmed(error);
      setIssue(unknown ? "저장 결과를 확인하지 못했어요." : commandError(error, "지출 기록을 저장하지 못했어요."));
      if (!unknown) key.current = null;
      setUnconfirmed(unknown);
    } finally {
      setPending(false);
      lock.current = false;
    }
  }

  return (
    <form className="money-calendar-form" onSubmit={save}>
      <h3>{item ? "지출 기록 수정" : "지출 기록 추가"}</h3>
      <label htmlFor="money-record-date">지출 날짜</label>
      <input id="money-record-date" type="date" max={today} value={recordDate}
        onChange={(event) => setRecordDate(event.target.value)} disabled={pending || unconfirmed} />
      <label htmlFor="money-record-amount">지출 금액 (원)</label>
      <input id="money-record-amount" inputMode="numeric" value={formatMoneyInput(amount)}
        onChange={(event) => setAmount(readMoneyInput(event.target, 10))} disabled={pending || unconfirmed} />
      <label htmlFor="money-record-note">메모 (선택)</label>
      <textarea id="money-record-note" rows={2} maxLength={160} value={note}
        onChange={(event) => setNote(event.target.value)} disabled={pending || unconfirmed} />
      {issue && <p className="money-calendar-notice" role="alert">{issue}</p>}
      <div className="money-calendar-form-actions">
        <button className="money-calendar-button money-calendar-primary" disabled={pending}>
          {pending ? "저장 확인 중" : unconfirmed ? "같은 기록 다시 확인" : "지출 저장"}
        </button>
        <button className="money-calendar-button" type="button" disabled={pending} onClick={onClose}>
          {unconfirmed ? "날짜별 기록 확인" : "닫기"}
        </button>
      </div>
    </form>
  );
}
