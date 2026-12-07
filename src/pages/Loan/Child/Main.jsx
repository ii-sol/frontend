import React, { useState, useEffect } from "react";
import { LuArrowLeftRight, LuChevronRight, LuPlus } from "react-icons/lu";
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

  const pending = loans.filter((loan) => loan.status === 1);
  const approved = loans.filter((loan) => loan.status === 3);

  return (
    <Page>
      <Header title="빌리기" onLeftClick={() => navigate("/")} right="신뢰도"
        onRightClick={() => navigate("/loan/credit")} />

      <CreditCard type="button" onClick={() => setIsSelected((value) => !value)}>
        <span>
          <small>{isSelected ? `${userName}님의 예상 신청 금리` : `${userName}님의 신뢰도`}</small>
          <strong>{isSelected ? (baseRate === null ? "확인 중" : `${baseRate}%`) : (grad ?? "확인 중")}</strong>
        </span>
        <span><LuArrowLeftRight aria-hidden="true" /> {isSelected ? "신뢰도 보기" : "예상 금리 보기"}</span>
      </CreditCard>

      <Actions>
        <button type="button" onClick={() => navigate("/loan/who")}><LuPlus aria-hidden="true" /> 빌리기 부탁하기</button>
        <button type="button" onClick={() => navigate("/loan/history")}>지난 기록 <LuChevronRight aria-hidden="true" /></button>
      </Actions>

      <section aria-label="응답 대기 중인 대출">
        <h2>응답 대기 중</h2>
        {pending.length ? (
          <Cards>{pending.map((loan) => (
            <RequestCard key={loan.id} status={loan.status} name={loan.parentName} title={loan.title}
              onClick={() => navigate(`/loan/detail/${loan.id}`)} />
          ))}</Cards>
        ) : <Empty>응답을 기다리는 대출 신청이 없어요.</Empty>}
      </section>

      <section aria-label="진행 중인 대출">
        <h2>진행 중인 대출</h2>
        {approved.length ? (
          <Cards>{approved.map((loan) => (
            <LoanCard key={loan.id} amount={loan.amount} period={loan.period} title={loan.title}
              onClick={() => navigate(`/loan/detailOnGoing/${loan.id}`)} />
          ))}</Cards>
        ) : <Empty>진행 중인 대출이 없어요.</Empty>}
      </section>
    </Page>
  );
};

export default Main;

const Page = styled.main`
  display: grid;
  width: min(100%, 780px);
  margin: 0 auto 28px;
  gap: 16px;
  color: #16315c;

  header { margin-bottom: 0; }
  h2 { margin-bottom: 8px; font-size: 17px; font-weight: 720; }
`;

const CreditCard = styled.button`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  text-align: left;
  gap: 12px 8px;
  padding: clamp(14px, 3vw, 24px);
  border-radius: 16px;
  background: #193d73;
  color: #fff;
  line-height: 1.35;

  &:hover { background: #214a87; }
  small { font-size: 14px; color: #d9e9ff; overflow-wrap: anywhere; }
  strong { display: block; font-size: 28px; font-weight: 750; }
  span:last-child { display: flex; align-items: center; gap: 6px; font-size: 13px; }
`;

const Actions = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;

  button {
    display: inline-flex;
    justify-content: center;
    align-items: center;
    gap: 6px;
    min-height: 48px;
    padding: 8px 12px;
    border: 1px solid #cddcf0;
    border-radius: 10px;
    color: #184b90;
    background: #fff;
    font-weight: 700;
  }
  button:hover { background: #edf5ff; }
  button:first-child { border-color: #1b5fc4; background: #1b5fc4; color: #fff; }
  button:first-child:hover { background: #154fa8; }
`;

const Cards = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
  gap: 8px;
`;

const Empty = styled.p`
  padding: 14px;
  border: 1px solid #dce6f3;
  border-radius: 11px;
  background: #fff;
  color: #536782;
  line-height: 1.5;
`;
