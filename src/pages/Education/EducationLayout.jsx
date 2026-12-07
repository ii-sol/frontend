import React from "react";
import { Link } from "react-router-dom";
import "./Education.css";

export default function EducationLayout({ title, description, backTo = "/", backState, children, pending }) {
  return (
    <main className="education-page">
      <div className="education-content">
        {!pending && <Link className="education-back" to={backTo} state={backState}>‹ {backTo === "/" ? "홈" : "이전"}</Link>}
        <header className="education-heading">
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </header>
        {children}
      </div>
    </main>
  );
}

export function EducationReadState({ resource, loading }) {
  if (!resource.current) return <p className="education-notice" role="status">{loading}</p>;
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
