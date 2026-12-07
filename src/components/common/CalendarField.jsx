import React, { useId, useRef, useState } from "react";
import DatePicker from "react-datepicker";
import ko from "date-fns/locale/ko";
import { FiCalendar, FiCheck, FiChevronRight, FiX } from "react-icons/fi";
import { todayInSeoul } from "../../pages/Activity/calendarDate";
import { calendarDateKey, dateKeyToCalendarDate } from "../../utils/calendarDateKey";
import "react-datepicker/dist/react-datepicker.css";
import "./CalendarField.css";

const koreanDate = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "UTC", year: "numeric", month: "long", day: "numeric", weekday: "long",
});
const compactKoreanDate = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric",
});

function dateLabel(value, compact = false) {
  return dateKeyToCalendarDate(value) ? (compact ? compactKoreanDate : koreanDate).format(new Date(`${value}T00:00:00Z`)) : "";
}

export default function CalendarField({
  label, title, placeholder = "날짜 선택", value = "", min, max, emptyOption, onChange,
  disabled = false, manualEntry = true, compactLabel = false,
}) {
  const dialog = useRef(null);
  const trigger = useRef(null);
  const titleId = useId();
  const dialogId = useId();
  const inputId = useId();
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(false);
  const today = todayInSeoul();
  const minDate = dateKeyToCalendarDate(min);
  const maxDate = dateKeyToCalendarDate(max);
  const entered = dateKeyToCalendarDate(draft);
  const selected = (!min || draft >= min) && (!max || draft <= max) ? entered : null;
  const empty = emptyOption && draft === emptyOption.value;
  const currentLabel = dateLabel(value, compactLabel) || (value && value === emptyOption?.value ? value : placeholder);
  const draftLabel = selected ? dateLabel(draft) : empty ? emptyOption.label : "";
  let prompt = draftLabel || "날짜를 선택해 주세요";
  if (!draftLabel && draft.length === 10) {
    if (!entered) prompt = "달력에 있는 날짜를 입력해 주세요.";
    else if (max && draft > max) prompt = `${dateLabel(max)}까지 선택할 수 있어요.`;
    else if (min && draft < min) prompt = `${dateLabel(min)}부터 선택할 수 있어요.`;
  }

  function openCalendar() {
    setDraft(value ?? "");
    setOpen(true);
    dialog.current.showModal();
  }

  function apply() {
    if (!selected && !empty) return;
    onChange(draft);
    dialog.current.close();
  }

  return (
    <div className="calendar-field">
      <button ref={trigger} type="button" className="calendar-field-trigger" aria-haspopup="dialog"
        aria-controls={dialogId} aria-expanded={open} disabled={disabled} onClick={openCalendar}>
        <span className="calendar-field-icon"><FiCalendar aria-hidden="true" /></span>
        <span className="calendar-field-trigger-text"><span>{label}</span><strong>{currentLabel}</strong></span>
        <FiChevronRight aria-hidden="true" />
      </button>
      <dialog id={dialogId} ref={dialog} className="calendar-field-dialog" aria-labelledby={titleId} onClose={() => {
        setOpen(false);
        trigger.current?.focus({ preventScroll: true });
      }} onKeyDownCapture={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          dialog.current.close();
        }
      }} onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current.close();
      }}>
        <div className="calendar-field-panel">
          <header className="calendar-field-heading">
            <span className="calendar-field-icon"><FiCalendar aria-hidden="true" /></span>
            <h2 id={titleId}>{title}</h2>
            <button type="button" className="calendar-field-close" onClick={() => dialog.current.close()} aria-label="달력 닫기"><FiX aria-hidden="true" /></button>
          </header>
          {open && <div className="calendar-field-calendar">
            <DatePicker inline locale={ko} dateFormatCalendar="yyyy년 M월" minDate={minDate} maxDate={maxDate}
              openToDate={selected || dateKeyToCalendarDate(today)} selected={selected}
              dayClassName={(date) => calendarDateKey(date) === today ? "calendar-field-today" : undefined}
              onChange={(date) => date && setDraft(calendarDateKey(date))} showDisabledMonthNavigation
              previousMonthAriaLabel="이전 달" nextMonthAriaLabel="다음 달"
              previousMonthButtonLabel="이전 달" nextMonthButtonLabel="다음 달" />
          </div>}
          {manualEntry && <div className="calendar-field-manual">
            <label htmlFor={inputId}>날짜 직접 입력</label>
            <input id={inputId} type="text" inputMode="numeric" placeholder="YYYYMMDD" value={draft.replace(/\D/g, "")}
              onChange={(event) => {
                const digits = event.target.value.replace(/\D/g, "").slice(0, 8);
                setDraft([digits.slice(0, 4), digits.slice(4, 6), digits.slice(6)].filter(Boolean).join("-"));
              }} onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  apply();
                }
              }} />
          </div>}
          {emptyOption && <button type="button" className="calendar-field-none" aria-pressed={empty}
            onClick={() => setDraft(emptyOption.value)}>
            <span className="calendar-field-check" aria-hidden="true">{empty && <FiCheck />}</span>{emptyOption.label}
          </button>}
          <div className="calendar-field-footer">
            <span aria-live="polite">{prompt}</span>
            <button type="button" className="calendar-field-confirm" disabled={!draftLabel} onClick={apply}>확인</button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
