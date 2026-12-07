import React from "react";
import { BottomBtn } from "../../styles/GlobalStyles";

const NextButton = ({ onClick, disabled }) => {
  return <BottomBtn type="button" disabled={disabled} onClick={onClick}>다음</BottomBtn>;
};

export default NextButton;
