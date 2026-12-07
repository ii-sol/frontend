import React, { useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  AcademicCapIcon, ArrowRightIcon, BellIcon, CalendarDaysIcon, ChartBarIcon, ChevronDownIcon,
  ClipboardDocumentListIcon, CurrencyDollarIcon, PaperAirplaneIcon, UserCircleIcon, WalletIcon,
} from "@heroicons/react/24/outline";
import happySol from "../../assets/img/common/happySol.svg";
import smartMoli from "../../assets/img/common/smartMoli.svg";
import isLogin from "../../utils/isLogin";
import { won } from "../../services/command";
import { useOwnedRead } from "../../services/useOwnedRead";
import "./Home.css";

const activities = [
  ["/activity/calendar", "돈 캘린더 보기", "쓴 돈과 예정 확인", CalendarDaysIcon],
  ["/allowance/irregular", "용돈 요청", "지급 일정과 요청", WalletIcon],
  ["/mission", "미션", "부탁받은 일과 보상", ClipboardDocumentListIcon],
  ["/loan/main", "빌리기와 상환", "신청과 상환 일정", CurrencyDollarIcon],
];

const exercises = [
  ["/education/practice", "생활 금융 연습", "거스름돈부터 구독과 낯선 결제까지", AcademicCapIcon],
  ["/invest", "모의투자", "교육용 가상계좌에서 국내·미국 종목 살펴보기", ChartBarIcon],
];

export default function Home() {
  const loggedIn = isLogin();
  const user = useSelector((state) => state.user.userInfo);

  return (
    <main className="child-home" aria-labelledby="child-home-title">
      <div className="child-home-inner">
        <header className="child-home-top">
          <Link className="child-wordmark" to="/" aria-label="iSOL 홈">iSOL</Link>
          {loggedIn && (
            <nav aria-label="내 정보" className="child-home-profile">
              <Link to="/notification" aria-label="알림"><BellIcon aria-hidden="true" /></Link>
              <Link to="/mypage" aria-label="마이페이지"><UserCircleIcon aria-hidden="true" /></Link>
            </nav>
          )}
        </header>
        {loggedIn ? (
          <>
            <div className="child-home-hero">
              <div className="child-home-intro">
                <div>
                  <h1 id="child-home-title">{user?.name ? <><span>{user.name}님의</span> 돈 관리</> : "나의 돈 관리"}</h1>
                  <p>오늘 쓸 돈과 모아 둘 돈을 살펴봐요.</p>
                </div>
                <img src={happySol} alt="" width="225" height="189" />
              </div>
              <AllowanceBalance />
            </div>
            <div className="child-home-day">
              <FeatureGroup title="나의 활동" items={activities} />
              <GoalPreview />
            </div>
          </>
        ) : <GuestIntro />}
        <FeatureGroup title="금융 연습" items={exercises} exercise />
        {loggedIn && <AccountRules />}
      </div>
    </main>
  );
}

function AllowanceBalance() {
  const resource = useOwnedRead("/account/1", "용돈 잔액을 불러오지 못했어요.", false);
  const account = resource.current?.value;
  const balance = account?.balance;
  const validBalance = (typeof balance === "number" && Number.isSafeInteger(balance)) || /^-?\d+$/.test(balance);
  return (
    <section className="child-balance-card" aria-labelledby="child-balance-title">
      <h2 id="child-balance-title" className="child-card-heading">
        <WalletIcon aria-hidden="true" /> 용돈 계좌
      </h2>
      <p className="child-balance-meta">지금 쓸 수 있는 돈</p>
      {validBalance && <p className="child-balance-value">{won(balance)}</p>}
      {!resource.current && (
        <div className="isol-skeleton child-balance-skeleton" role="status" aria-label="용돈 잔액 확인 중" aria-busy="true">
          <div className="isol-skeleton-line" />
        </div>
      )}
      {resource.current && !validBalance && (
        <div className="child-balance-state">
          <p role="status">{resource.current.error ?? "잔액을 확인할 수 없어요."}</p>
          <button type="button" className="child-home-action" onClick={resource.refresh}>잔액 다시 보기</button>
        </div>
      )}
      {account?.accountNum && (
        <details className="child-account-number">
          <summary>계좌번호 보기 <ChevronDownIcon aria-hidden="true" /></summary>
          <p>{account.accountNum}</p>
        </details>
      )}
      <nav className="child-home-actions" aria-label="용돈 계좌 메뉴">
        <Link className="child-home-action child-balance-action" to="/account/select"><PaperAirplaneIcon aria-hidden="true" />돈 보내기</Link>
        <Link className="child-home-action" to="/account/history"><ClipboardDocumentListIcon aria-hidden="true" />계좌 입출금 내역</Link>
      </nav>
    </section>
  );
}

function GoalPreview() {
  const resource = useOwnedRead("/v2/education/goals?page=0&size=1&archived=false", "저축 목표를 불러오지 못했어요.");
  const goal = resource.current?.value?.[0];
  return (
    <section className="child-goal-card" aria-labelledby="child-goal-title">
      <div className="child-card-heading">
        <h2 id="child-goal-title">나의 저축 계획</h2>
        <img src={smartMoli} alt="" width="65" height="49" loading="lazy" />
      </div>
      {!resource.current && (
        <div className="isol-skeleton" role="status" aria-label="저축 목표 확인 중" aria-busy="true">
          <div className="isol-skeleton-line" />
          <div className="isol-skeleton-line" />
        </div>
      )}
      {resource.current?.error && <p className="child-home-muted" role="status">{resource.current.error}</p>}
      {resource.current?.value?.length === 0 && <p className="child-home-muted">무엇을 위해 모을지 목표를 정해 보세요.</p>}
      {goal && (
        <>
          <Link className="child-goal-name" to={"/education/goals/" + encodeURIComponent(goal.id)}>{goal.title}</Link>
          <progress className="child-goal-progress" aria-label={goal.title + " 달성도"}
            value={Math.min(goal.savedWon, goal.targetWon)} max={goal.targetWon} />
          <p className="child-goal-total"><strong>{won(goal.savedWon)}</strong><span>목표 {won(goal.targetWon)}</span></p>
        </>
      )}
      <Link className="child-home-action child-outline-action" to="/education/goals">저축 목표 <ArrowRightIcon aria-hidden="true" /></Link>
    </section>
  );
}

function GuestIntro() {
  return (
    <section className="child-guest-intro">
      <div>
        <h1 id="child-home-title">돈 관리, 오늘부터<br />하나씩 배워요.</h1>
        <p>용돈을 기록하고, 저축 목표를 세우고, 사고 싶은 물건이 있을 때 어떤 선택을 할지 연습해요.</p>
        <div className="child-home-actions">
          <Link to="/login" className="child-home-action child-balance-action">로그인</Link>
          <Link to="/signup" className="child-home-action">회원가입</Link>
        </div>
      </div>
      <img src={happySol} alt="" width="225" height="189" />
    </section>
  );
}

function FeatureGroup({ title, items, exercise = false }) {
  return (
    <section className="child-feature-group" aria-label={title}>
      <h2>{title}</h2>
      <ul className={"child-feature-grid" + (exercise ? " child-exercise-grid" : "")}>
        {items.map(([path, label, description, Icon]) => {
          const descriptionId = "child-feature-" + path.slice(1).replaceAll("/", "-");
          return (
            <li key={path}>
              <Link to={path} className="child-feature-link" aria-label={label} aria-describedby={descriptionId}>
                <span className="child-feature-icon"><Icon aria-hidden="true" /></span>
                <span className="child-feature-text"><strong>{label}</strong><small id={descriptionId}>{description}</small></span>
                <ArrowRightIcon className="child-feature-arrow" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function AccountRules() {
  const [open, setOpen] = useState(false);
  const resource = useOwnedRead(open ? "/users/child-manage" : null, "이용 조건을 불러오지 못했어요.", false);
  const rules = resource.current?.value;
  const validRule = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0;
  const values = rules ? [
    { label: "대출 기준 금리", value: validRule(rules.baseRate) ? `연 ${rules.baseRate}%` : null },
    { label: "대출 신청 한도", value: validRule(rules.loanLimit) ? won(rules.loanLimit * 10000) : null },
    { label: "모의투자 매수 한도", value: validRule(rules.investLimit) ? won(rules.investLimit * 10000) : null },
  ] : [];
  return (
    <details className="child-account-rules" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>대출·모의투자 이용 조건 <ChevronDownIcon aria-hidden="true" /></summary>
      {open && !resource.current && (
        <div className="isol-skeleton" role="status" aria-label="이용 조건 확인 중" aria-busy="true">
          <div className="isol-skeleton-line" />
          <div className="isol-skeleton-line" />
        </div>
      )}
      {resource.current?.error && (
        <div className="child-account-rules-error">
          <p role="alert">{resource.current.error}</p>
          <button className="child-home-action child-outline-action" type="button" onClick={resource.refresh}>다시 조회</button>
        </div>
      )}
      {rules && (values.some(({ value }) => value !== null) ? (
        <dl>{values.map(({ label, value }) => (
          <div key={label}><dt>{label}</dt><dd>{value ?? "미설정"}</dd></div>
        ))}</dl>
      ) : <p className="child-account-rules-error">설정된 이용 조건이 없어요.</p>)}
    </details>
  );
}
