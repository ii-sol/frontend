import React, { useState } from "react";
import tw from "twin.macro";
import { Navigate, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { setLoanDetails } from "../../../store/action";
import NextButton from "../../../components/Loan/NextButton";
import Keypad from "../../../components/Loan/KeyPad";
import Header from "../../../components/common/Header";
import { MdArrowBackIos } from "react-icons/md";
import * as S from "../../../styles/GlobalStyles";
import SolImage from "~/assets/img/common/curiousSol.svg";

const Money = () => {
  const loan = useSelector((state) => state.loan);
  const childId = useSelector((state) => state.user.userInfo?.sn);
  const [amount, setAmount] = useState(() => String(loan.amount || 0));
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const loanLimit = Math.min(loan.loanLimit * 10000, 2147483647);

  if (!childId || loan.childId !== childId || !loan.parentId || !(loanLimit >= 1000)) {
    return <Navigate to="/loan/who" replace />;
  }

  const formatAmount = (amount) => {
    return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  const handleButtonClick = (value) => {
    if (value === "←") {
      setAmount((prev) => (prev.length > 1 ? prev.slice(0, -1) : "0"));
    } else {
      setAmount((prev) => (prev === "0" ? String(Number(value)) : (prev + value).slice(0, 10)));
    }
    setError("");
  };

  const handleNext = () => {
    const amountNumber = parseInt(amount.replace(/,/g, ""), 10);
    if (Number.isSafeInteger(amountNumber) && amountNumber >= 1000 && amountNumber <= loanLimit) {
      dispatch(setLoanDetails({ amount: amountNumber }));
      navigate("/loan/period");
    } else {
      setError(
        `1,000원 ~ ${loanLimit.toLocaleString()}원 사이에서 빌릴 수 있어요.`
      );
    }
  };

  return (
    <>
      <Header
        left={<MdArrowBackIos />}
        title={"돈 빌리기"}
        onLeftClick={() => {
          navigate("/loan/who");
        }}
      />
      <div tw="flex flex-col justify-between">
        <S.Question>얼마를 빌릴까요?</S.Question>
        <div tw="flex justify-center">
          <img src={SolImage} alt="sol" tw="w-[143px] h-[135px] my-5" />
        </div>
        <main tw="flex flex-col items-center flex-grow justify-start mt-2">
          <div tw="bg-gray-100 rounded-2xl p-2 pl-3 pr-3 flex items-center justify-center mt-2">
            <p tw="text-xl">{formatAmount(amount)} 원</p>
          </div>
          {error && (
            <div role="alert" tw="text-red-500 text-sm text-center mt-2">{error}</div>
          )}
          <Keypad onButtonClick={handleButtonClick} />
          <div tw="mt-3 w-full pb-6">
            <NextButton onClick={handleNext} />
          </div>
        </main>
      </div>
    </>
  );
};

export default Money;
