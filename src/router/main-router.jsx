import * as React from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import MainLayout from "../pages/layout/MainLayout";
import RouteError from "../pages/layout/RouteError";

// pages
import Home from "../pages/Home/Home";
import Signup from "../pages/Auth/Signup";
import Login from "../pages/Auth/Login";
import Notification from "../pages/Notification/Notification";
import MyPage from "../pages/MyPage/MyPage";
import MemberManagement from "../pages/MyPage/MemberManagement";

import AllowanceRequest from "../pages/Allowance/Child/AllowanceRequest";
import NewAllowanceRequest, { ReviewAllowanceRequest } from "../pages/Allowance/Child/NewAllowanceRequest";
import AllowanceRequestHistory from "../pages/Allowance/Child/AllowanceRequestHistory.jsx";
import AllowanceRequestDetail from "../pages/Allowance/Child/AllowanceRequestDetail";
import AccountHistory from "../pages/Account/History";
import RegularPlans, { RegularPlanDetail } from "../pages/Allowance/Child/RegularPlans";

import Mission from "../pages/Mission/Child/Mission";
import MissionHistory from "../pages/Mission/Child/MissionHistory.jsx";
import MissionDetail from "../pages/Mission/Child/MissionDetail.jsx";
import CreateMission from "../pages/Mission/Child/CreateMission.jsx";
import CreateMissionPrice from "../pages/Mission/Child/CreateMissionPrice.jsx";
import CreateMissionMember from "../pages/Mission/Child/CreateMissionMember.jsx";
import CreateMissionComplete from "../pages/Mission/Child/CreateMissionComplete.jsx";


import Main from "../pages/Loan/Child/Main";
import FromWho from "../pages/Loan/Child/FromWho";
import Money from "../pages/Loan/Child/Money";
import Period from "../pages/Loan/Child/Period";
import Message from "../pages/Loan/Child/Message";
import LoanReview from "../pages/Loan/Child/Review";
import Complete from "../pages/Loan/Child/Complete";
import LoanHistory from "../pages/Loan/Child/LoanHistory";
import LoanDetail from "../pages/Loan/Child/DetailRequest.jsx";
import LoanDetailOnGoing from "../pages/Loan/Child/DetailAccept.jsx";
import RepaymentReview from "../pages/Loan/Child/RepaymentReview";
import RepaymentReceipt from "../pages/Loan/Child/RepaymentReceipt";
import SelectAccount from "../pages/Account/SelectAccount.jsx";
import AccountMoney from "../pages/Account/Money.jsx";
import Send from "../pages/Account/Send.jsx";
import SendMoneyComplete from "../pages/Account/SendComplete.jsx";
import CreditScoreInfo from "../pages/Loan/Child/Credit.jsx";
import PrivateRoute from "../utils/PrivateRoute";
import Goals from "../pages/Education/Goals";
import GoalDetail from "../pages/Education/GoalDetail";
import GoalEditor from "../pages/Education/GoalEditor";
import EducationReview from "../pages/Education/EducationReview";

const PaperInvest = React.lazy(() => import("../pages/Investment/simulation/PaperInvest"));
const InvestHistory = React.lazy(() => import("../pages/Investment/InvestHistory"));
const SuggestionDetail = React.lazy(() => import("../pages/Investment/SuggestionDetail"));
const TradeHistory = React.lazy(() => import("../pages/Investment/TradeHistory"));
const InvestAccountHistory = React.lazy(() => import("../pages/Investment/InvestAccountHistory"));
const MoneyCalendar = React.lazy(() => import("../pages/Activity/MoneyCalendar"));
const Practice = React.lazy(() => import("../pages/Education/Practice"));

const MainRouter = createBrowserRouter([
  {
    path: "/",
    errorElement: <RouteError />,
    element: <MainLayout />,
    children: [
      { path: "", handle: { title: "홈" }, element: <Home /> },
      { path: "signup", handle: { title: "회원가입" }, element: <Signup /> },
      { path: "login", handle: { title: "로그인" }, element: <Login /> },
      { path: "education/practice", handle: { title: "생활 금융 연습" }, element: <Practice /> },
    ],
  },
  {
    path: "/",
    errorElement: <RouteError />,
    element: (
      <PrivateRoute>
        <MainLayout />
      </PrivateRoute>
    ),
    children: [
      { path: "notification", handle: { title: "알림" }, element: <Notification /> },
      { path: "activity/calendar", handle: { title: "돈 캘린더" }, element: <MoneyCalendar /> },
      {
        path: "education/goals",
        children: [
          { path: "", handle: { title: "저축 목표" }, element: <Goals /> },
          { path: "new", handle: { title: "저축 목표 만들기" }, element: <GoalEditor /> },
          { path: "new/review", handle: { title: "저축 목표 확인" }, element: <EducationReview /> },
          { path: ":goalId", handle: { title: "저축 목표 상세" }, element: <GoalDetail /> },
          { path: ":goalId/edit", handle: { title: "저축 목표 수정" }, element: <GoalEditor /> },
          { path: ":goalId/decisions/review", handle: { title: "저축 기록 확인" }, element: <EducationReview decision /> },
        ],
      },
      {
        path: "mypage",
        children: [
          { path: "", handle: { title: "마이페이지" }, element: <MyPage /> },
          { path: "member", handle: { title: "보호자 연결" }, element: <MemberManagement /> },
        ],
      },
      {
        path: "allowance",
        children: [
          { path: "history", element: <Navigate to="/account/history" replace /> },
          { path: "regular", handle: { title: "정기 용돈 약정" }, element: <RegularPlans /> },
          { path: "regular/:planId", handle: { title: "정기 용돈 회차" }, element: <RegularPlanDetail /> },
          {
            path: "irregular",
            children: [
              { path: "", handle: { title: "용돈" }, element: <AllowanceRequest /> },
              { path: "create", handle: { title: "용돈 요청하기" }, element: <NewAllowanceRequest /> },
              { path: "review", handle: { title: "용돈 요청 확인" }, element: <ReviewAllowanceRequest /> },
              { path: "history", handle: { title: "용돈 요청 내역" }, element: <AllowanceRequestHistory /> },
              { path: ":requestId", handle: { title: "용돈 요청 상세" }, element: <AllowanceRequestDetail /> },
            ],
          },
        ],
      },
      {
        path: "mission",
        children: [
          { path: "", handle: { title: "미션" }, element: <Mission /> },
          { path: ":id", handle: { title: "미션 상세" }, element: <MissionDetail /> },
          { path: "history", handle: { title: "미션 기록" }, element: <MissionHistory /> },
          { path: "create", handle: { title: "미션 요청하기" }, element: <CreateMission /> },
          { path: "amount", handle: { title: "미션 보상 입력" }, element: <CreateMissionPrice /> },
          { path: "member", handle: { title: "미션을 요청할 보호자" }, element: <CreateMissionMember /> },
          { path: "complete", handle: { title: "미션 요청 완료" }, element: <CreateMissionComplete /> },
          { path: "request/send/:id", handle: { title: "보낸 미션 상세" }, element: <MissionDetail /> },
          { path: "request/receive/:id", handle: { title: "받은 미션 상세" }, element: <MissionDetail /> },
        ],
      },
      {
        path: "invest",
        children: [
          { path: "", handle: { title: "모의투자", views: { market: "시장 탐색", account: "모의 계좌", activity: "모의투자 거래 기록", fx: "모의 환전" } }, element: <PaperInvest /> },
          ...["start", "trading", "member", "suggest", "send", "stocklist"].map((path) => ({
            path,
            element: <Navigate to="/invest" replace />,
          })),
          { path: "history", handle: { title: "모의투자 제안 기록" }, element: <InvestHistory /> },
          { path: "history/:id", handle: { title: "모의투자 제안 상세" }, element: <SuggestionDetail /> },
          { path: "tradehistory", handle: { title: "모의투자 거래 기록" }, element: <TradeHistory /> },
          { path: "investhistory", handle: { title: "모의투자 계좌 기록" }, element: <InvestAccountHistory /> },
        ],
      },
      {
        path: "/loan",
        children: [
          { path: "main", handle: { title: "대출" }, element: <Main /> },
          { path: "who", handle: { title: "대출을 요청할 보호자" }, element: <FromWho /> },
          { path: "money", handle: { title: "대출 금액 입력" }, element: <Money /> },
          { path: "period", handle: { title: "대출 기간 선택" }, element: <Period /> },
          { path: "message", handle: { title: "대출 요청 내용" }, element: <Message /> },
          { path: "review", handle: { title: "대출 신청 확인" }, element: <LoanReview /> },
          { path: "complete", handle: { title: "대출 신청 완료" }, element: <Complete /> },
          { path: "history", handle: { title: "대출 기록" }, element: <LoanHistory /> },
          { path: "detail/:loanId", handle: { title: "대출 상세" }, element: <LoanDetail /> },
          { path: "detail/:loanId/repay", handle: { title: "대출 상환 확인" }, element: <RepaymentReview /> },
          { path: "detail/:loanId/repayments/:repaymentId", handle: { title: "상환 영수증" }, element: <RepaymentReceipt /> },
          { path: "detailOnGoing/:loanId", handle: { title: "진행 중인 대출" }, element: <LoanDetailOnGoing /> },
          { path: "credit", handle: { title: "신뢰도" }, element: <CreditScoreInfo /> },
        ],
      },
      {
        path: "/account",
        children: [
          { path: "history", handle: { title: "계좌 입출금 내역" }, element: <AccountHistory status={1} /> },
          { path: "simulation", element: <Navigate to="/invest?view=account" replace /> },
          {
            path: "select",
            handle: { title: "보낼 계좌 선택" }, element: <SelectAccount />,
          },
          {
            path: "money",
            handle: { title: "보낼 금액 입력" }, element: <AccountMoney />,
          },
          {
            path: "send",
            handle: { title: "송금 확인" }, element: <Send />,
          },
          {
            path: "complete",
            handle: { title: "송금 완료" }, element: <SendMoneyComplete />,
          },
          { path: "complete/:transferId", handle: { title: "송금 완료" }, element: <SendMoneyComplete /> },
        ],
      },
    ],
  },
], { basename: import.meta.env.BASE_URL });

export default MainRouter;
