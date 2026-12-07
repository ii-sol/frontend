import React from "react";
import styled from "styled-components";
import { CommandButton } from "../common/CommandPanel";

const NextButton = ({ onClick, disabled }) => {
  return <Next type="button" disabled={disabled} onClick={onClick}>다음</Next>;
};

export default NextButton;

const Next = styled(CommandButton)`
  display: block;
  width: min(100%, 480px);
  min-height: 48px;
  margin: 8px auto 0;
  border-radius: 11px;
  &:disabled { opacity: 1; background: #e3ebf6; color: #536782; }
`;
