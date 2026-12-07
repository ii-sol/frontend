import React from "react";
import styled from "styled-components";
import { LuArrowLeft } from "react-icons/lu";

export default function Header({ onLeftClick, title, right, onRightClick, rightLabel }) {
  return (
    <Container>
      {onLeftClick && (
        <Action type="button" aria-label="뒤로 가기" onClick={onLeftClick}>
          <LuArrowLeft aria-hidden="true" size={19} />
        </Action>
      )}
      <Title>{title}</Title>
      {right && (onRightClick
        ? <Action $right type="button" aria-label={rightLabel} onClick={onRightClick}>{right}</Action>
        : <Side>{right}</Side>)}
    </Container>
  );
}

const Container = styled.header`
  display: grid;
  grid-template-columns: minmax(44px, 1fr) minmax(0, 2fr) minmax(44px, 1fr);
  align-items: center;
  gap: 6px;
  min-height: 46px;
  margin-bottom: 16px;
`;

const Title = styled.h1`
  grid-column: 2;
  grid-row: 1;
  color: #142e54;
  font-size: clamp(20px, 4.5vw, 27px);
  font-weight: 750;
  line-height: 1.2;
  overflow-wrap: anywhere;
  text-align: center;
`;

const Action = styled.button`
  grid-column: ({ $right }) => $right ? 3 : 1;
  grid-row: 1;
  justify-self: ({ $right }) => $right ? "end" : "start";
  display: grid;
  place-items: center;
  min-width: 44px;
  min-height: 44px;
  padding: 4px 8px;
  color: #174985;
  font-weight: 650;
  line-height: 1.25;
  overflow-wrap: anywhere;
  border: 1px solid #dce6f3;
  border-radius: 9px;
  background: #fff;
  &:hover { background: #e6effb; }
`;

const Side = styled.div`
  grid-column: 3;
  grid-row: 1;
  justify-self: end;
`;
