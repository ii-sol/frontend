import React from "react";
import { styled } from "styled-components";
import { won } from "../../services/command";

export default function LoanCard({ amount, period, title, onClick }) {
  return (
    <Card type="button" onClick={onClick}>
      <span>신청 승인</span>
      <strong>{title}</strong>
      <span>{won(amount)} · {period}개월</span>
    </Card>
  );
}

const Card = styled.button`
  width: 100%;
  min-height: 120px;
  display: grid;
  gap: 6px;
  align-content: center;
  justify-items: start;
  border: 1px solid #dce6f3;
  border-radius: 14px;
  padding: 12px;
  text-align: left;
  background: #fff;
  color: #16315c;
  overflow-wrap: anywhere;
  span { font-size: 13px; color: #536782; }
  span:first-child { color: #1b5fc4; font-weight: 650; }
  &:focus-visible { outline: 2px solid #2272db; outline-offset: 2px; }
`;
