import React, { useState, useEffect } from "react";
import Slider from "react-slick";
import tw from "twin.macro";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { MdArrowBackIos } from "react-icons/md";
import { useNavigate } from "react-router-dom";
import LoanCard from "../../../components/Loan/LoanCard";
import RequestCard from "../../../components/Loan/RequestCard.jsx";
import Header from "../../../components/common/Header.jsx";
import { styled } from "styled-components";
import { baseInstance } from "../../../services/api.jsx";
import { useSelector } from "react-redux";

const Main = () => {
  const navigate = useNavigate();
  const [isSelected, setIsSelected] = useState(false);
  const [loans, setLoans] = useState([]);
  const [grad, setGrad] = useState(null);
  const [baseRate, setBaseRate] = useState(null);
  const userName = useSelector((state) => state.user.userInfo.name);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  useEffect(() => {
    const fetchData = async () => {
      try {
        const loanResponse = await baseInstance.get("/loan");
        setLoans(loanResponse.data.response || []);

        const [creditResponse, scoreResponse] = await Promise.all([
          baseInstance.get("/users/child-manage"),
          baseInstance.get("/users/score"),
        ]);
        const { baseRate: configuredRate } = creditResponse.data.response;
        const fetchedScore = scoreResponse.data.response;
        if (!Number.isFinite(configuredRate) || !Number.isFinite(fetchedScore)) return;
        const adjustment = fetchedScore <= 19 ? 2 : fetchedScore <= 39 ? 1
          : fetchedScore <= 59 ? 0 : fetchedScore <= 79 ? -1 : -2;
        setBaseRate(Math.max(configuredRate + adjustment, 0));
        setGrad(fetchedScore <= 19 ? "매우 낮음"
          : fetchedScore <= 39 ? "낮음" : fetchedScore <= 59 ? "보통" : fetchedScore <= 79 ? "높음" : "매우 높음");
      } catch (error) {
        console.error("Failed to fetch data", error);
      }
    };

    fetchData();
  }, []);

  const handleSelect = () => {
    setIsSelected(!isSelected);
  };

  const handleCreateLoan = () => {
    navigate("/loan/who");
  };

  const handleHistory = () => {
    navigate("/loan/history");
  };

  const handleProgress = (loanId) => {
    navigate(`/loan/detailOnGoing/${loanId}`);
  };

  const handleRequestProgress = (loanId) => {
    navigate(`/loan/detail/${loanId}`);
  };

  const handleLeftClick = () => {
    navigate("/");
  };

  const sliderSettings = {
    dots: false,
    infinite: false,
    speed: 500,
    slidesToShow: 1,
    slidesToScroll: 1,
    arrows: true,
  };

  return (
    <>
      <div tw="flex flex-col h-screen">
        <Header
          left={<MdArrowBackIos />}
          title={"빌리기"}
          onLeftClick={handleLeftClick}
          right={"신뢰도"}
          onRightClick={() => navigate("/loan/credit")}
        />

        <main tw="flex flex-col flex-1 justify-start space-y-4 mt-1 mb-2">
          {/* Credit Score */}
          <div
            tw="flex flex-col items-center justify-center bg-blue-400 w-full rounded-2xl p-4 shadow-md"
            onClick={handleSelect}
          >
            {!isSelected ? (
              <>
                <div tw="flex items-center justify-center text-center">
                  <p tw="text-lg text-white font-bold">
                    현재 {userName}님의 신뢰도는?
                  </p>
                </div>
                <p tw="text-4xl font-bold mt-2 text-white text-center">
                  {grad ?? "확인 중"}
                </p>
              </>
            ) : (
              <>
                <div tw="flex items-center justify-center text-center">
                  <p tw="text-lg text-white font-bold">
                    {userName}님의 예상 신청 금리는?
                  </p>
                </div>
                <p tw="text-4xl font-bold mt-2 text-white text-center">
                  {baseRate === null ? "확인 중" : `${baseRate}%`}
                </p>
              </>
            )}
          </div>
          <Container tw="w-full rounded-2xl p-2">
            <Slider {...sliderSettings}>
              {loans
                .filter((loan) => loan.status === 1)
                .map((loan) => (
                  <RequestCard
                    key={loan.id}
                    status={loan.status}
                    name={loan.parentName}
                    title={loan.title}
                    onClick={() => handleRequestProgress(loan.id)}
                  />
                ))}
            </Slider>
          </Container>
          {/* Loan History Header */}
          <div tw="flex justify-between items-center w-full">
            <p tw="text-lg font-bold">대출 신청</p>
            <button tw="" onClick={handleHistory}>
              지난 기록 &gt;
            </button>
          </div>
          {/* Loan History */}
          <div tw="grid grid-cols-2 gap-5 w-full mb-4">
            <Card type="button" onClick={handleCreateLoan}>
              <p tw="font-bold text-2xl">빌리기</p>
              <p tw="font-bold text-2xl">부탁하기</p>
            </Card>

            {loans
              .filter((loan) => loan.status === 3)
              .map((loan) => (
                <LoanCard
                  key={loan.id}
                  amount={loan.amount}
                  period={loan.period}
                  title={loan.title}
                  onClick={() => handleProgress(loan.id)}
                />
              ))}
          </div>
        </main>
        <div tw="mb-3 h-10 w-12"></div>
      </div>
    </>
  );
};

export default Main;

const Container = styled.div`
  .slick-prev:before,
  .slick-next:before {
    font-family: "slick";
    font-size: 20px;
    line-height: 1;

    opacity: 0.75;
    color: #97b2dd;

    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  .slick-prev.slick-disabled:before,
  .slick-next.slick-disabled:before {
    opacity: 0.2;
  }
`;

const Card = styled.button`
  ${tw`
  w-full
  rounded-2xl
  p-4
  flex
  flex-col
  items-center
  justify-center
  `}
  height:232px;
  background: rgba(151, 178, 221, 0.4);
  box-shadow: 0px 0px 15px 0px rgba(151, 178, 221, 0.4);
`;
