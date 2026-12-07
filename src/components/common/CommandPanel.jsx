import React from "react";
import { Link } from "react-router-dom";
import { LuArrowLeft } from "react-icons/lu";
import styled from "styled-components";

export function CommandPanel({ backTo, backState, backLabel, pending, title, className, children }) {
  return (
    <Content className={className}>
      {backTo && !pending && (
        <Link to={backTo} state={backState} className="isol-back-link">
          <LuArrowLeft aria-hidden="true" />
          {backLabel ?? (backTo === "/" ? "홈으로" : "이전 단계")}
        </Link>
      )}
      <h1>{title}</h1>
      {children}
    </Content>
  );
}

export const CommandRows = styled.dl`
  padding: 14px 16px;
  border: 1px solid #dce6f3;
  border-radius: 12px;
  background: #f5f8fc;

  > div {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 4px 12px;
    padding: 8px 0;
    align-items: baseline;
  }

  > div + div { border-top: 1px solid #dce6f3; }
  dt { color: #536782; }
  dd { margin: 0; text-align: right; font-weight: 650; overflow-wrap: anywhere; white-space: pre-wrap; }
`;

export const CommandButton = styled.button`
  min-height: 44px;
  padding: 10px 14px;
  border-radius: 8px;
  background: #1b5fc4;
  color: #fff;
  font-weight: 650;
  &:disabled { opacity: .65; }
`;

export const CommandLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  justify-self: start;
  min-height: 44px;
  padding: 9px 14px;
  border: 1px solid #cbd9ee;
  border-radius: 10px;
  background: #fff;
  color: #164884;
  font-weight: 650;
  text-align: center;
  text-decoration: none;

  &:hover { border-color: #a6bfdf; background: #eef5ff; }
`;

export function CommandSkeleton({ label }) {
  return (
    <div className="isol-skeleton" role="status" aria-label={label} aria-busy="true">
      <div className="isol-skeleton-line" />
      <div className="isol-skeleton-line" />
      <div className="isol-skeleton-line" />
    </div>
  );
}

export const CommandIssue = styled.p`
  padding: 10px 12px;
  border-radius: 8px;
  background: #fff1f1;
  color: #972941;
`;

export const CommandForm = styled.form`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
  > :is(input, select, textarea) {
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    min-height: 44px;
    border: 1px solid #bdcce1;
    border-radius: 8px;
    padding: 8px 10px;
  }
  > textarea { resize: vertical; }
`;

const Content = styled.main`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  width: 100%;
  max-width: 500px;
  margin: 20px auto;
  color: #16315c;

  h1 { margin: 0; font-size: clamp(22px, 6vw, 30px); font-weight: 720; }
  h2 { margin-bottom: 6px; font-size: 17px; font-weight: 700; }
  p { line-height: 1.55; }
  :where(a:not(.isol-back-link)) { color: #1b5fc4; text-underline-offset: 3px; }
  :is(a, button, input, select, textarea):focus-visible { outline: 2px solid #2272db; outline-offset: 3px; }
`;
