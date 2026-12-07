import React from "react";
import { Link } from "react-router-dom";
import { LuArrowLeft } from "react-icons/lu";
import "./Education.css";

export default function EducationLayout({ title, description, backTo = "/", backState, children, pending, illustration }) {
  return (
    <main className="education-page">
      <div className="education-content">
        {!pending && (
          <Link className="isol-back-link education-back" to={backTo} state={backState}>
            <LuArrowLeft aria-hidden="true" />
            {backTo === "/" ? "홈으로" : "이전"}
          </Link>
        )}
        <header className={`education-heading${illustration ? " education-heading-illustrated" : ""}`}>
          <div>
            <h1>{title}</h1>
            {description && <p>{description}</p>}
          </div>
          {illustration && <img src={illustration} alt="" />}
        </header>
        {children}
      </div>
    </main>
  );
}

export function EducationReadState({ resource, loading }) {
  if (!resource.current) return (
    <div className="education-panel education-loading isol-skeleton" role="status">
      <span className="education-loading-status">{loading}</span>
      <span aria-hidden="true" className="isol-skeleton-line" />
      <span aria-hidden="true" className="isol-skeleton-line" />
    </div>
  );
  if (resource.current.error) return (
    <div className="education-status">
      <p className="education-notice" role="alert">{resource.current.error}</p>
      <button type="button" className="education-button" onClick={resource.refresh}>다시 조회</button>
    </div>
  );
  return null;
}

export function EducationPages({ page, hasMore, onPage }) {
  if (page === 0 && !hasMore) return null;
  return (
    <nav className="education-actions" aria-label="목록 페이지">
      <button type="button" className="education-button" onClick={() => onPage(page - 1)} disabled={page === 0}>이전</button>
      <span>{page + 1}페이지</span>
      <button type="button" className="education-button" onClick={() => onPage(page + 1)} disabled={!hasMore}>다음</button>
    </nav>
  );
}
