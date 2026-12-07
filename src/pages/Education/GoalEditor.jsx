import React, { useRef, useState } from "react";
import CalendarField from "../../components/common/CalendarField";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { baseInstance } from "../../services/api";
import { commandError, requestKey, unwrapResponse } from "../../services/command";
import { useOwnedRead } from "../../services/useOwnedRead";
import { formatMoneyInput } from "../../utils/moneyInput";
import { isCalendarDate } from "../Activity/calendarDate";
import EducationLayout, { EducationReadState } from "./EducationLayout";
import { goalIdValid, goalPath, goalsPath, goalUrl, readEducationAmount, wholeWon } from "./educationApi";

const empty = { title: "", targetWon: "", savedWon: "", weeklyWon: "", targetDate: "", shared: false, archived: false };

export default function GoalEditor() {
  const { goalId } = useParams();
  const location = useLocation();
  const editing = !!goalId;
  const valid = !editing || goalIdValid(goalId);
  const resource = useOwnedRead(editing && valid ? goalUrl(goalId) : null, "목표를 불러오지 못했어요.", false);
  const goal = resource.current?.value;
  const previous = location.state?.educationDraft;
  const initial = editing ? goal : previous?.owner === resource.owner ? previous.payload : null;

  return (
    <EducationLayout title={editing ? "목표 고치기" : "목표 만들기"} backTo={editing && valid ? goalPath(goalId) : goalsPath}
      description="모은 돈과 매주 저축할 계획을 기록해요.">
      {editing && valid && <EducationReadState resource={resource} loading="목표를 확인 중이에요." />}
      {!valid && <p className="education-notice" role="alert">목표를 찾을 수 없어요.</p>}
      {(!editing || goal) && (
        <GoalForm key={editing ? goal.id + ":" + goal.version : "new"} initial={initial} goal={goal}
          owner={resource.owner} refresh={resource.refresh} />
      )}
    </EducationLayout>
  );
}

function GoalForm({ initial, goal, owner, refresh }) {
  const navigate = useNavigate();
  const lock = useRef(false);
  const [draft, setDraft] = useState({ ...empty, ...initial, targetDate: initial?.targetDate ?? "" });
  const [issue, setIssue] = useState("");
  const [pending, setPending] = useState(false);
  const [conflict, setConflict] = useState(false);

  function update(field, value) {
    setDraft((previous) => ({ ...previous, [field]: value }));
    if (!conflict) setIssue("");
  }

  async function save(event) {
    event.preventDefault();
    if (lock.current || conflict || !owner) return;
    const { title, shared, archived } = draft;
    const targetWon = wholeWon(draft.targetWon);
    const savedWon = wholeWon(draft.savedWon);
    const weeklyWon = wholeWon(draft.weeklyWon);
    const targetDate = draft.targetDate || null;
    const validAmounts = [targetWon, savedWon, weeklyWon].every(Number.isInteger);
    if (!title.trim() || title.trim().length > 80 || !validAmounts || targetWon === 0) {
      setIssue("목표 이름과 원 단위 목표 금액을 확인해 주세요.");
      return;
    }
    if (targetDate && (!isCalendarDate(targetDate) || Number(targetDate.slice(0, 4)) < 1000)) {
      setIssue("목표일을 확인해 주세요.");
      return;
    }
    const payload = { title: title.trim(), targetWon, savedWon, weeklyWon, targetDate, shared };
    if (!goal) {
      const educationDraft = { owner, payload, key: requestKey() };
      navigate(goalsPath + "/new/review", { state: { educationDraft } });
      return;
    }
    lock.current = true;
    setPending(true);
    setIssue("");
    try {
      const updated = unwrapResponse(await baseInstance.put(goalUrl(goal.id), {
        ...payload, archived, version: goal.version,
      }));
      navigate(goalPath(updated.id), { replace: true, state: { educationNotice: "목표를 고쳤어요.", owner } });
    } catch (error) {
      const changed = error.response?.status === 409;
      setConflict(changed);
      setIssue(changed ? "목표가 먼저 바뀌었어요. 최신 목표를 확인해 주세요."
        : commandError(error, "저장 결과를 확인하지 못했어요."));
    } finally {
      setPending(false);
      lock.current = false;
    }
  }

  return (
    <form className="education-form education-panel education-narrow" onSubmit={save}>
      <label htmlFor="goal-title">목표 이름</label>
      <input id="goal-title" maxLength={80} value={draft.title} onChange={(event) => update("title", event.target.value)} disabled={pending || conflict} />
      <label htmlFor="goal-target">목표 금액 (원)</label>
      <input id="goal-target" inputMode="numeric" maxLength={14} value={formatMoneyInput(draft.targetWon)}
        onChange={(event) => update("targetWon", readEducationAmount(event.target))} disabled={pending || conflict} />
      <label htmlFor="goal-saved">이미 모은 돈 (원)</label>
      <input id="goal-saved" inputMode="numeric" maxLength={14} value={formatMoneyInput(draft.savedWon)}
        onChange={(event) => update("savedWon", readEducationAmount(event.target))} disabled={pending || conflict} />
      <label htmlFor="goal-weekly">매주 모을 돈 (원)</label>
      <input id="goal-weekly" inputMode="numeric" maxLength={14} value={formatMoneyInput(draft.weeklyWon)}
        onChange={(event) => update("weeklyWon", readEducationAmount(event.target))} disabled={pending || conflict} />
      <CalendarField label="원하는 목표일 (선택)" title="목표일 선택" placeholder="목표일 정하기"
        min="1000-01-01" max="9999-12-31" value={draft.targetDate}
        emptyOption={{ value: "", label: "목표일을 정하지 않기" }}
        onChange={(value) => update("targetDate", value)} disabled={pending || conflict} />
      <label className="education-check">
        <input type="checkbox" checked={draft.shared} onChange={(event) => update("shared", event.target.checked)} disabled={pending || conflict} />
        보호자와 목표 공유
      </label>
      {draft.shared && <p className="education-muted">{draft.archived
        ? "목표를 다시 시작하면 연결된 보호자에게 공유돼요."
        : "연결된 보호자에게 목표 이름과 계획, 모은 금액이 보여요. 구매 선택과 이유는 내 기록에만 남아요."}</p>}
      {goal && (
        <label className="education-check">
          <input type="checkbox" checked={draft.archived} onChange={(event) => update("archived", event.target.checked)} disabled={pending || conflict} />
          목표 잠시 쉬기
        </label>
      )}
      {issue && <p className="education-notice" role="alert">{issue}</p>}
      {conflict ? <button type="button" className="education-button" onClick={refresh}>최신 목표 다시 읽기</button> : (
        <button className="education-button education-primary" disabled={pending || !owner}>
          {pending ? "저장 확인 중" : goal ? "목표 저장" : "목표 검토"}
        </button>
      )}
    </form>
  );
}
