import React from "react";
import tw from "twin.macro";
import { styled } from "styled-components";
import { LuDelete } from "react-icons/lu";

const Keypad = ({ className, onNumberClick, onBackspace }) => {
  return (
    <Container className={className} role="group" aria-label="숫자 키패드">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9", "00", "0"].map((number) => (
        <Button key={number} type="button" onClick={() => onNumberClick(number)}>{number}</Button>
      ))}
      <Button type="button" aria-label="마지막 숫자 지우기" onClick={onBackspace}>
        <LuDelete aria-hidden="true" />
      </Button>
    </Container>
  );
};

export default Keypad;

const Container = styled.div`
  ${tw`
  grid
  mb-2
  items-center
  bg-[#F0F7FF]
  rounded-[15px]
  `}

  width: 100%;
  height: auto;
  grid-template-columns: 1fr 1fr 1fr;
`;

const Button = styled.button`
  display: grid;
  place-items: center;
  width: 100%;
  height: 80px;
  font-weight: 500;
  font-size: 26px;
  border-radius: 15px;
  color: black;
  &:active {
    background-color: #e9f2ff;
    -webkit-tap-highlight-color: #e9f2ff;
  }

  &:hover {
    background-color: #e9f2ff;
    -webkit-tap-highlight-color: #e9f2ff;
  }
`;
