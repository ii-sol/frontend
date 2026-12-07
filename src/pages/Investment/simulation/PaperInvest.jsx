import React, { useEffect, useState } from "react";
import { ArrowLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import PaperActivity from "./PaperActivity";
import { PaperExchangeForm } from "./PaperCommands";
import PaperMarket, { ResourceState } from "./PaperMarket";
import { paperUrl, usePaperData } from "./paperApi";
import { money } from "./paperFormat";
import "./PaperInvest.css";

const sections = [
  ["market", "시장 탐색"],
  ["account", "모의 계좌"],
  ["activity", "거래 기록"],
];
const emptyFamily = [];

function PaperBalances({ request, onRetry }) {
  return (
    <section className="paper-balances" aria-label="통화별 가상 투자 가능액">
      <div className="paper-balances-head">
        <div>
          <p className="paper-eyebrow">가상 투자금</p>
          <h2>주문 가능 금액</h2>
        </div>
        <Link className="paper-balance-link" to="/invest?view=account#paper-fx">모의 환전</Link>
      </div>
      <ResourceState request={request} pendingText="모의계좌를 불러오는 중이에요." onRetry={onRetry} />
      {request.data && (
        <div className="paper-balance-grid">
          {["KRW", "USD"].map((currency) => (
            <div className="paper-balance" key={currency}>
              <span>{currency === "KRW" ? "원화" : "달러"} · {currency}</span>
              <strong>{money(request.data.balances?.find((item) => item.currency === currency)?.available, currency)}</strong>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function PaperAccount({ account, onAccountChanged }) {
  const positions = account.positions ?? [];
  return (
    <div className="paper-account-grid">
      <section className="paper-panel" aria-label="보유 종목">
        <div className="paper-section-head">
          <h2>보유 종목</h2><span className="paper-muted">{positions.length}종목</span>
        </div>
        {!positions.length && <p className="paper-notice">보유한 모의투자 종목이 없어요.</p>}
        {!!positions.length && (
          <ul className="paper-holdings">
            {positions.map((position) => (
              <li key={position.instrumentId}>
                <Link to={`/invest?${new URLSearchParams({ view: "market", instrument: position.instrumentId })}`}
                  aria-label={position.name + " 시세 보기"}>
                  <span><strong>{position.name}</strong><small>{position.quantity}주 · {position.currency}</small></span>
                  <span><strong>{money(position.averagePrice, position.currency)}</strong><small>평균 매입가</small></span>
                  <ChevronRightIcon aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div id="paper-fx"><PaperExchangeForm balances={account.balances} onAccountChanged={onAccountChanged} /></div>
    </div>
  );
}

export default function PaperInvest({ initialView = "market" }) {
  const [params] = useSearchParams();
  const location = useLocation();
  const [accountRevision, setAccountRevision] = useState(0);
  const storedFamily = useSelector((state) => state.user.userInfo?.familyInfo || emptyFamily);
  const viewParam = params.get("view");
  const view = sections.some(([key]) => key === viewParam) ? viewParam : initialView;
  const account = usePaperData(paperUrl("/simulation/account"), accountRevision, true);
  const liveFamily = usePaperData(view === "market" ? "/users/my-family" : null);
  const family = (Array.isArray(liveFamily.data) ? liveFamily.data : storedFamily)
    .filter(({ sn }) => Number.isSafeInteger(Number(sn)) && Number(sn) > 0);

  useEffect(() => {
    if (view === "account" && account.data && location.hash === "#paper-fx") {
      document.getElementById("paper-fx")?.scrollIntoView({ block: "start" });
    }
  }, [account.data, location.hash, view]);

  function refreshAccount() {
    setAccountRevision((revision) => revision + 1);
  }

  return (
    <main className="paper-shell">
      <div className="paper-content">
        <header className="paper-header">
          <Link to="/" className="isol-back-link"><ArrowLeftIcon aria-hidden="true" />홈으로</Link>
          <div className="paper-heading">
            <div><p className="paper-eyebrow">iSOL 투자연습</p><h1>모의투자</h1></div>
            <span className="paper-badge">교육용 가상계좌</span>
          </div>
        </header>
        <PaperBalances request={account} onRetry={refreshAccount} />
        <nav className="paper-nav" aria-label="모의투자 메뉴">
          {sections.map(([key, label]) => (
            <Link key={key} to={key === "market" ? "/invest" : `/invest?view=${key}`}
              aria-current={view === key ? "page" : undefined}>{label}</Link>
          ))}
        </nav>
        {view === "market" && <PaperMarket account={account.data} family={family} onAccountChanged={refreshAccount} />}
        {view === "account" && account.data && <PaperAccount account={account.data} onAccountChanged={refreshAccount} />}
        {view === "activity" && account.data && <PaperActivity account={account.data} />}
        <footer className="paper-footer">
          <Link className="paper-quiet" to="/invest/tradehistory">이전 거래 내역</Link>
          <Link className="paper-quiet" to="/invest/history">이전 투자 제안</Link>
          <Link className="paper-quiet" to="/invest/investhistory">이전 투자 계좌 내역</Link>
        </footer>
      </div>
    </main>
  );
}
