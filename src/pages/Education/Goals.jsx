import React, { useState } from "react";
import { Link } from "react-router-dom";
import { LuBookOpen, LuChevronRight, LuPlus } from "react-icons/lu";
import EducationLayout, { EducationPages, EducationReadState } from "./EducationLayout";
import { educationDate, goalPath, goalsPath, goalsUrl, goalVisibility, practicePath } from "./educationApi";
import { won } from "../../services/command";
import { useOwnedRead } from "../../services/useOwnedRead";
import solIllustration from "../../assets/img/common/happySol.svg";

export default function Goals() {
  const [archived, setArchived] = useState(false);
  const [page, setPage] = useState(0);
  const size = 20;
  const query = new URLSearchParams({ page, size, archived });
  const resource = useOwnedRead(goalsUrl + "?" + query, "저축 목표를 불러오지 못했어요.");
  const goals = resource.current?.value;

  function selectArchive(next) {
    setArchived(next);
    setPage(0);
  }

  return (
    <EducationLayout title="저축 목표" description="무엇을 위해 모을지 정하고, 얼마씩 모을지 계획해요." illustration={solIllustration}>
      <nav aria-label="목표 메뉴" className="education-actions">
        <Link className="education-button education-primary" to={goalsPath + "/new"}><LuPlus aria-hidden="true" />목표 만들기</Link>
        <Link className="education-button" to={practicePath}><LuBookOpen aria-hidden="true" />생활 금융 연습</Link>
      </nav>
      <EducationReadState resource={resource} loading="저축 목표를 불러오고 있어요." />
      <section className="education-panel" aria-label="저축 목표 목록">
        <div role="group" aria-label="목표 상태" className="education-actions">
          <button type="button" className="education-button" aria-pressed={!archived} onClick={() => selectArchive(false)}>모으는 목표</button>
          <button type="button" className="education-button" aria-pressed={archived} onClick={() => selectArchive(true)}>쉬는 목표</button>
        </div>
        {goals?.length === 0 && <p className="education-notice">{page ? "이 페이지에 목표가 없어요." : archived ? "쉬는 목표가 없어요." : "아직 모으는 목표가 없어요."}</p>}
        {goals?.length > 0 && (
          <ul className="education-goals">
            {goals.map((goal) => (
              <li key={goal.id}>
                <Link to={goalPath(goal.id)} className="education-goal-link">
                  <div><strong>{goal.title}</strong><span>{goalVisibility(goal)}<LuChevronRight aria-hidden="true" /></span></div>
                  <progress className="education-progress" aria-label={goal.title + " 달성도"} value={Math.min(goal.savedWon, goal.targetWon)} max={goal.targetWon} />
                  <div><small>모은 돈 {won(goal.savedWon)} · 목표 {won(goal.targetWon)}</small>
                    {goal.targetDate && <small>목표일 {educationDate(goal.targetDate)}</small>}</div>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <EducationPages page={page} hasMore={goals?.length === size} onPage={setPage} />
      </section>
    </EducationLayout>
  );
}
