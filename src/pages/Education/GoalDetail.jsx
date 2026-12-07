import React, { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { PencilSquareIcon } from "@heroicons/react/24/outline";
import EducationLayout, { EducationPages, EducationReadState } from "./EducationLayout";
import { decisionLabels, educationDate, goalIdValid, goalPath, goalsPath, goalUrl, goalVisibility, readEducationAmount, wholeWon } from "./educationApi";
import { formatMoneyInput } from "../../utils/moneyInput";
import { requestKey, won } from "../../services/command";
import { useOwnedRead } from "../../services/useOwnedRead";

export default function GoalDetail() {
  const { goalId } = useParams();
  const valid = goalIdValid(goalId);
  const location = useLocation();
  const resource = useOwnedRead(valid ? goalUrl(goalId) : null, "목표를 불러오지 못했어요.", false);
  const goal = resource.current?.value;
  const notice = location.state?.owner === resource.owner ? location.state?.educationNotice : "";
  const remaining = goal ? Math.max(goal.targetWon - goal.savedWon, 0) : 0;
  const progress = goal ? Math.min(goal.savedWon, goal.targetWon) : 0;

  return (
    <EducationLayout title={goal?.title || "저축 목표"} backTo={goalsPath}>
      {valid && <EducationReadState resource={resource} loading="목표를 확인 중이에요." />}
      {!valid && <p className="education-notice" role="alert">목표를 찾을 수 없어요.</p>}
      {goal && (
        <div className="education-goal-layout">
          <section className="education-panel education-goal-summary" aria-label="목표의 현재 계획">
            {notice && <p className="education-notice" role="status">{notice}</p>}
            <div className="education-goal-progress-summary">
              <div className="education-goal-summary-top">
                <div>
                  <p className="education-muted">모은 돈</p>
                  <h2>{won(goal.savedWon)}</h2>
                  <p className="education-muted">목표 {won(goal.targetWon)}</p>
                </div>
                <span className="education-goal-status">{goalVisibility(goal)}</span>
              </div>
              <progress className="education-progress" aria-label="목표 달성도" value={progress} max={goal.targetWon} />
            </div>
            <dl className="education-goal-figures">
              <div><dt>목표까지 남은 돈</dt><dd>{remaining === 0 ? "목표 달성" : won(remaining)}</dd></div>
              <div><dt>매주 모을 돈</dt><dd>{won(goal.weeklyWon)}</dd></div>
              {goal.targetDate && <div><dt>원하는 목표일</dt><dd><time dateTime={goal.targetDate}>{educationDate(goal.targetDate)}</time></dd></div>}
            </dl>
            <Link className="education-button education-goal-edit" to={goalPath(goal.id) + "/edit"}>
              <PencilSquareIcon aria-hidden="true" />목표 고치기
            </Link>
          </section>
          {!goal.archived && <PurchasePractice key={goal.id} goal={goal} owner={resource.owner} remaining={remaining} />}
          <DecisionHistory key={goal.id} goalId={goal.id} />
        </div>
      )}
    </EducationLayout>
  );
}

function weeksRequired(remaining, weekly, firstWeek = weekly) {
  if (remaining <= 0) return 0;
  if (weekly <= 0) return null;
  return 1 + Math.ceil(Math.max(remaining - firstWeek, 0) / weekly);
}

const count = new Intl.NumberFormat("ko-KR");

function weeksLabel(weeks) {
  if (weeks === null) return "매주 모을 돈부터 정해요";
  return weeks === 0 ? "목표 달성" : count.format(weeks) + "주";
}

function PurchasePractice({ goal, owner, remaining }) {
  const navigate = useNavigate();
  const savedDraft = useLocation().state?.educationDraft;
  const previous = savedDraft?.owner === owner && savedDraft?.goalId === goal.id ? savedDraft : null;
  const [price, setPrice] = useState(previous ? String(previous.payload.priceWon) : "");
  const [budget, setBudget] = useState(previous?.budget ?? "");
  const [choice, setChoice] = useState(previous?.payload.choice || "");
  const [reason, setReason] = useState(previous?.payload.reason || "");
  const [issue, setIssue] = useState("");
  const weekly = goal.weeklyWon;
  const regularWeeks = weeksRequired(remaining, weekly);
  const waitingWeek = weeksRequired(remaining, weekly, 0);
  const priceWon = wholeWon(price);
  const budgetWon = wholeWon(budget);
  const validPrice = priceWon > 0;
  const budgetValid = Number.isInteger(budgetWon);
  const gap = validPrice && budgetValid ? Math.max(priceWon - budgetWon, 0) : null;
  const withinPlan = gap !== null && gap <= weekly;
  const spendingWeeks = withinPlan ? weeksRequired(remaining, weekly, weekly - gap) : null;

  function review(event) {
    event.preventDefault();
    if (!validPrice || !budgetValid || !Object.hasOwn(decisionLabels, choice) || !reason.trim() || reason.trim().length > 240) {
      setIssue("가격과 선택, 이유를 확인해 주세요.");
      return;
    }
    const educationDraft = {
      owner, goalId: goal.id, key: requestKey(), budget,
      payload: { choice, priceWon, reason: reason.trim() },
    };
    navigate(goalPath(goal.id) + "/decisions/review", { state: { educationDraft } });
  }

  return (
    <section className="education-panel" aria-labelledby="purchase-title">
      <h2 id="purchase-title">구매 선택 연습</h2>
      <p className="education-muted">계획에서 돈을 쓰면 목표까지 얼마나 걸리는지 비교해요.</p>
      <form className="education-form" onSubmit={review} onChange={() => setIssue("")}>
        <div className="education-miniform">
          <label htmlFor="purchase-price">사고 싶은 것의 가격 (원)
            <input id="purchase-price" inputMode="numeric" maxLength={14} value={formatMoneyInput(price)}
              onChange={(event) => setPrice(readEducationAmount(event.target))} />
          </label>
          <label htmlFor="purchase-budget">이번 주 따로 쓸 돈 (원)
            <input id="purchase-budget" inputMode="numeric" maxLength={14} value={formatMoneyInput(budget)} placeholder="0"
              onChange={(event) => setBudget(readEducationAmount(event.target))} />
          </label>
        </div>
        <dl className="education-rows education-compare" aria-live="polite">
          <div><dt>계획대로 모으기</dt><dd>{weeksLabel(regularWeeks)}</dd></div>
          <div><dt>이번 주 적립 쉬기</dt><dd>{weeksLabel(waitingWeek)}</dd></div>
          {gap !== null && (
            <div>
              <dt>{gap === 0 ? "따로 쓸 돈에서 사기" : "부족한 돈을 이번 주 적립에서 쓰기"}</dt>
              <dd>{withinPlan ? weeksLabel(spendingWeeks) : won(gap - weekly) + " 더 필요"}</dd>
            </div>
          )}
        </dl>
        {gap > 0 && withinPlan && <p className="education-muted">이번 주 적립에 {won(weekly - gap)}을 남겨요.</p>}
        <p className="education-muted">이번 주 이후에는 매주 {won(weekly)}씩 모은다고 가정해요.</p>
        <fieldset className="education-choice">
          <legend>내 선택</legend>
          {Object.entries(decisionLabels).map(([value, label]) => (
            <label key={value}>
              <input type="radio" name="purchase-choice" value={value} checked={choice === value} onChange={() => setChoice(value)} /> {label}
            </label>
          ))}
        </fieldset>
        <label htmlFor="purchase-reason">왜 그렇게 골랐나요?</label>
        <textarea id="purchase-reason" maxLength={240} rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />
        <p className="education-muted">내 선택과 이유는 내 기록에만 남아요. 사용한 돈은 돈 캘린더에 기록해요.</p>
        {issue && <p className="education-notice" role="alert">{issue}</p>}
        <button className="education-button education-primary">선택 검토</button>
      </form>
    </section>
  );
}

function DecisionHistory({ goalId }) {
  const [page, setPage] = useState(0);
  const size = 20;
  const query = new URLSearchParams({ page, size });
  const resource = useOwnedRead(goalUrl(goalId) + "/decisions?" + query, "구매 선택 기록을 불러오지 못했어요.");
  const rows = resource.current?.value;

  return (
    <section className="education-panel" aria-labelledby="decision-history-title">
      <h2 id="decision-history-title">내가 내린 결정</h2>
      <p className="education-muted">내 기록</p>
      <EducationReadState resource={resource} loading="선택 기록을 확인 중이에요." />
      {rows?.length === 0 && <p className="education-notice">{page ? "이 페이지에 기록이 없어요." : "아직 남긴 선택이 없어요."}</p>}
      {rows?.length > 0 && (
        <ul className="education-history">
          {rows.map((item) => (
            <li key={item.id}>
              <strong>{decisionLabels[item.choice] ?? "구매 선택"} · {won(item.priceWon)}</strong>
              <p>{item.reason}</p><small>{educationDate(item.createdAt)}</small>
            </li>
          ))}
        </ul>
      )}
      <EducationPages page={page} hasMore={rows?.length === size} onPage={setPage} />
    </section>
  );
}
