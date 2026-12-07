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
import AllowanceHistory from "../pages/Allowance/Child/AllowanceHistory";
import RegularPlans, { RegularPlanDetail } from "../pages/Allowance/Child/RegularPlans";

import Mission from "../pages/Mission/Child/Mission";
import MissionHistory from "../pages/Mission/Child/MissionHistory.jsx";
import MissionDetail from "../pages/Mission/Child/MissionDetail.jsx";
import CreateMission from "../pages/Mission/Child/CreateMission.jsx";
import CreateMissionPrice from "../pages/Mission/Child/CreateMissionPrice.jsx";
import CreateMissionMember from "../pages/Mission/Child/CreateMissionMember.jsx";
import CreateMissionComplete from "../pages/Mission/Child/CreateMissionComplete.jsx";
import MissionSendDetail from "../pages/Mission/Child/MissionSendDetail.jsx";
import MissionReceiveDetail from "../pages/Mission/Child/MissionReceiveDetail.jsx";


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
      { path: "", element: <Home /> },
      { path: "signup", element: <Signup /> },
      { path: "login", element: <Login /> },
      { path: "education/practice", element: <Practice /> },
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
      { path: "notification", element: <Notification /> },
      { path: "activity/calendar", element: <MoneyCalendar /> },
      {
        path: "education/goals",
        children: [
          { path: "", element: <Goals /> },
          { path: "new", element: <GoalEditor /> },
          { path: "new/review", element: <EducationReview /> },
          { path: ":goalId", element: <GoalDetail /> },
          { path: ":goalId/edit", element: <GoalEditor /> },
          { path: ":goalId/decisions/review", element: <EducationReview decision /> },
        ],
      },
      {
        path: "mypage",
        children: [
          { path: "", element: <MyPage /> },
          { path: "member", element: <MemberManagement /> },
        ],
      },
      {
        path: "allowance",
        children: [
          { path: "history", element: <AllowanceHistory /> },
          { path: "regular", element: <RegularPlans /> },
          { path: "regular/:planId", element: <RegularPlanDetail /> },
          {
            path: "irregular",
            children: [
              { path: "", element: <AllowanceRequest /> },
              { path: "create", element: <NewAllowanceRequest /> },
              { path: "review", element: <ReviewAllowanceRequest /> },
              { path: "history", element: <AllowanceRequestHistory /> },
              { path: ":requestId", element: <AllowanceRequestDetail /> },
            ],
          },
        ],
      },
      {
        path: "mission",
        children: [
          { path: "", element: <Mission /> },
          { path: ":id", element: <MissionDetail /> },
          { path: "history", element: <MissionHistory /> },
          { path: "create", element: <CreateMission /> },
          { path: "amount", element: <CreateMissionPrice /> },
          { path: "member", element: <CreateMissionMember /> },
          { path: "complete", element: <CreateMissionComplete /> },
          { path: "request/send/:id", element: <MissionSendDetail /> },
          { path: "request/receive/:id", element: <MissionReceiveDetail /> },
        ],
      },
      {
        path: "invest",
        children: [
          { path: "", element: <PaperInvest /> },
          ...["start", "trading", "member", "suggest", "send", "stocklist"].map((path) => ({
            path,
            element: <Navigate to="/invest" replace />,
          })),
          { path: "history", element: <InvestHistory /> },
          { path: "history/:id", element: <SuggestionDetail /> },
          { path: "tradehistory", element: <TradeHistory /> },
          { path: "investhistory", element: <InvestAccountHistory /> },
        ],
      },
      {
        path: "/loan",
        children: [
          { path: "main", element: <Main /> },
          { path: "who", element: <FromWho /> },
          { path: "money", element: <Money /> },
          { path: "period", element: <Period /> },
          { path: "message", element: <Message /> },
          { path: "review", element: <LoanReview /> },
          { path: "complete", element: <Complete /> },
          { path: "history", element: <LoanHistory /> },
          { path: "detail/:loanId", element: <LoanDetail /> },
          { path: "detail/:loanId/repay", element: <RepaymentReview /> },
          { path: "detail/:loanId/repayments/:repaymentId", element: <RepaymentReceipt /> },
          { path: "detailOnGoing/:loanId", element: <LoanDetailOnGoing /> },
          { path: "credit", element: <CreditScoreInfo /> },
        ],
      },
      {
        path: "/account",
        children: [
          { path: "simulation", element: <Navigate to="/invest?view=account" replace /> },
          {
            path: "select",
            element: <SelectAccount />,
          },
          {
            path: "money",
            element: <AccountMoney />,
          },
          {
            path: "send",
            element: <Send />,
          },
          {
            path: "complete",
            element: <SendMoneyComplete />,
          },
          { path: "complete/:transferId", element: <SendMoneyComplete /> },
        ],
      },
    ],
  },
], { basename: import.meta.env.BASE_URL });

export default MainRouter;
