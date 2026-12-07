import React, { useState } from "react";
import tw from "twin.macro";
import styled from "styled-components";
import NextButton from "../../../components/Loan/NextButton";
import { Navigate, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { setLoanDetails } from "../../../store/action";
import Header from "../../../components/common/Header";
import { MdArrowBackIos } from "react-icons/md";
import * as S from "../../../styles/GlobalStyles";
import PeriodImage from "~/assets/img/common/smartMoli.svg";

const ScrollContainer = styled.div`
  ${tw`overflow-y-scroll h-48 w-full max-w-xs bg-blue-100 rounded-xl p-2`}
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* Internet Explorer 10+ */
  &::-webkit-scrollbar {
    display: none; /* Safari and Chrome */
  }
`;

const Option = styled.button`
  ${tw`block w-full text-center text-xl py-2 cursor-pointer`}
  &[aria-pressed="true"] { ${tw`bg-blue-200 rounded-lg`} }
`;

const Period = () => {
  const loan = useSelector((state) => state.loan);
  const childId = useSelector((state) => state.user.userInfo?.sn);
  const [selectedPeriod, setSelectedPeriod] = useState(loan.period || 1);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const options = Array.from({ length: 12 }, (_, i) => i + 1);

  const handleNext = () => {
    dispatch(setLoanDetails({ period: selectedPeriod }));
    navigate("/loan/message");
  };

  if (!childId || loan.childId !== childId || !loan.parentId || !loan.amount) {
    return <Navigate to="/loan/who" replace />;
  }

  return (
    <>
      <Header
        left={<MdArrowBackIos />}
        title={"돈 빌리기"}
        onLeftClick={() => {
          navigate("/loan/money");
        }}
      />
      <div tw="flex flex-col items-center">
        <S.Question>얼마 동안 빌릴까요?</S.Question>
        <img src={PeriodImage} alt="Calendar" tw="w-2/5 my-10" />
        <p tw="text-4xl text-center mt-5 mb-10">{selectedPeriod}개월</p>
        <ScrollContainer>
          {options.map((option) => (
            <Option
              key={option}
              type="button"
              aria-pressed={option === selectedPeriod}
              onClick={() => setSelectedPeriod(option)}
            >
              {option}개월
            </Option>
          ))}
        </ScrollContainer>
      </div>
      <footer tw="fixed bottom-2 left-0 right-0 w-full p-4">
        <NextButton onClick={handleNext} />
      </footer>
    </>
  );
};

export default Period;
