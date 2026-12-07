import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowDownIcon, ArrowUpIcon, MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { PaperOrderForm } from "./PaperCommands";
import { paperUrl, usePaperData } from "./paperApi";
import { localTime, marketLabel, money, sourceLabel } from "./paperFormat";
import StockMark from "./StockMark";
import MarketLoading from "./MarketLoading";

const PaperChart = lazy(() => import("./PaperChart"));
const validMarkets = { KR: "국내", US: "미국" };
const validAssets = { STOCK: "주식", ETF: "ETF" };
const pageSize = 24;

export function ResourceState({ request, pendingText, onRetry, loadingVariant }) {
  if (request.error) {
    return (
      <div role="status" className="paper-notice paper-error">
        <span>{request.error}</span>
        {onRetry && <button type="button" className="paper-quiet" onClick={onRetry}>다시 조회</button>}
      </div>
    );
  }
  if (!request.pending) return null;
  if (loadingVariant && !request.data) return <MarketLoading label={pendingText} variant={loadingVariant} />;
  return <p role="status" className="paper-notice">{pendingText}</p>;
}

function Filter({ label, value, options, onChange, includeAll = true }) {
  return (
    <div role="group" aria-label={label} className="paper-filter">
      {Object.entries(includeAll ? { "": "전체", ...options } : options).map(([key, text]) => (
        <button type="button" key={key} aria-pressed={key === value} onClick={() => onChange(key)}>{text}</button>
      ))}
    </div>
  );
}

function InstrumentList({ selected, onSelect, request, onRetry, query, setQuery, market, assetType, onFilter, page, setPage }) {
  const instruments = request.data?.slice(0, pageSize) || [];
  const hasNext = (request.data?.length ?? 0) > pageSize;
  const ranked = instruments.some((instrument) => /^[1-9]\d*$/.test(instrument.marketCapKrw ?? ""));
  return (
    <section className="paper-panel paper-market-list" aria-label="종목 목록">
      <div className="paper-section-head"><h2>종목 찾기</h2>{request.data && <span className="paper-muted">이 페이지 {instruments.length.toLocaleString("ko-KR")}종목</span>}</div>
      <label className="paper-search">
        <MagnifyingGlassIcon aria-hidden="true" />
        <input type="search" aria-label="종목명 또는 종목코드 검색" placeholder="종목명 또는 종목코드" maxLength={80}
          value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <div className="paper-list-filters">
        <Filter label="시장" value={market} options={validMarkets} onChange={(value) => onFilter("market", value)} />
        <Filter label="자산 종류" value={assetType} options={validAssets} onChange={(value) => onFilter("assetType", value)} />
      </div>
      {ranked && <p className="paper-muted paper-market-ranking">{query.trim() ? "일치 종목 우선 · 시가총액순" : "시가총액순"}</p>}
      <ResourceState request={request} pendingText="종목을 불러오는 중이에요." onRetry={onRetry} loadingVariant="list" />
      {request.data && instruments.length === 0 && <p className="paper-notice">조건에 맞는 종목이 없어요.</p>}
      {instruments.length > 0 && (
        <ul className="paper-stock-list">
          {instruments.map((instrument) => (
            <li key={instrument.id}>
              <button type="button" aria-pressed={instrument.id === selected} onClick={() => onSelect(instrument.id)}>
                <StockMark instrument={instrument} />
                <span className="paper-stock-copy"><strong>{instrument.name}</strong><span>{instrument.symbol} · {instrument.venue}</span></span>
                <span className="paper-stock-tags">{marketLabel(instrument.market)} · {validAssets[instrument.assetType] ?? instrument.assetType}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {(page > 0 || hasNext) && (
        <div className="paper-actions" role="group" aria-label="종목 검색 페이지">
          <button type="button" className="paper-quiet" disabled={page === 0 || request.pending} onClick={() => setPage(page - 1)}>이전</button>
          <span className="paper-muted" aria-live="polite">{page + 1}페이지</span>
          <button type="button" className="paper-quiet" disabled={!hasNext || request.pending} onClick={() => setPage(page + 1)}>다음</button>
        </div>
      )}
    </section>
  );
}

function OrderBook({ request, onRetry, currency }) {
  const book = request.data;
  return (
    <section className="paper-book" aria-label="종목 호가">
      <div className="paper-section-head">
        <h3>매수·매도 호가</h3>
        {book && <span className="paper-muted">{book.delayed ? "지연 · " : ""}{localTime(book.receivedAt)} · {sourceLabel(book.source)}</span>}
      </div>
      <ResourceState request={request} pendingText="호가를 불러오는 중이에요." onRetry={onRetry} />
      {book && !(book.asks?.length || book.bids?.length) && <p className="paper-notice">확인된 호가가 없어요.</p>}
      {book && !!(book.asks?.length || book.bids?.length) && (
        <div className="paper-book-grid">
          <BookLevels title="매도 호가" icon={<ArrowDownIcon aria-hidden="true" />} side="ask" currency={currency} levels={book.asks} />
          <BookLevels title="매수 호가" icon={<ArrowUpIcon aria-hidden="true" />} side="bid" currency={currency} levels={book.bids} />
        </div>
      )}
    </section>
  );
}

function BookLevels({ title, icon, side, currency, levels = [] }) {
  const volumeFormat = new Intl.NumberFormat("ko-KR");
  return (
    <table className={`paper-book-side paper-book-${side}`}>
      <caption>{icon} {title}</caption>
      <thead><tr><th scope="col">가격</th><th scope="col">잔량</th></tr></thead>
      <tbody>
        {levels.length ? levels.map(({ price, quantity }, index) => (
          <tr key={`${price}:${index}`}>
            <td>{money(price, currency)}</td><td>{quantity == null ? "—" : volumeFormat.format(quantity)}</td>
          </tr>
        )) : <tr><td colSpan="2">확인된 호가 없음</td></tr>}
      </tbody>
    </table>
  );
}

function InstrumentView({ instrument, account, family, onAccountChanged, detailSection }) {
  const [interval, setInterval] = useState("1d");
  const [pricingRevision, setPricingRevision] = useState(0);
  const [chartRevision, setChartRevision] = useState(0);
  const [detail, setDetail] = useState("chart");
  const basePath = `/market/instruments/${encodeURIComponent(instrument.id)}`;
  const quote = usePaperData(paperUrl(`${basePath}/quote`), pricingRevision);
  const book = usePaperData(detail === "book" ? paperUrl(`${basePath}/order-book`) : null, pricingRevision);
  const candle = usePaperData(detail === "chart" ? paperUrl(`${basePath}/candles`, { interval }) : null, chartRevision, true);

  function refreshPrices() {
    setPricingRevision((value) => value + 1);
    if (detail === "chart") refreshCandles();
  }

  function refreshCandles() {
    setChartRevision((value) => value + 1);
  }

  return (
    <div className={`paper-market-detail${account ? " paper-market-detail-with-order" : ""}`} aria-label={`${instrument.name} 종목 상세`}>
      <section ref={detailSection} className="paper-panel paper-detail-panel" aria-labelledby="paper-instrument-title" tabIndex={-1}>
        <div className="paper-detail-header">
          <StockMark instrument={instrument} />
          <div><h2 id="paper-instrument-title">{instrument.name}</h2><p className="paper-muted">{instrument.symbol} · {instrument.venue} · {instrument.currency}</p></div>
        </div>
        <div className="paper-quote-area">
          {quote.data ? (
            <div className="paper-quote">
              <div>
                <strong>{money(quote.data.price, instrument.currency)}</strong>
                <span>{sourceLabel(quote.data.source)} · {quote.data.delayed ? "지연 시세 · " : ""}{localTime(quote.data.receivedAt)}</span>
              </div>
              <button type="button" className="paper-quiet" onClick={refreshPrices}>시세 새로고침</button>
            </div>
          ) : (
            <ResourceState request={quote} pendingText="현재가를 불러오는 중이에요." onRetry={refreshPrices} loadingVariant="quote" />
          )}
        </div>
        <a className="paper-quiet paper-market-chart-jump" href="#paper-market-prices">차트·호가 보기</a>
      </section>
      {account && <PaperOrderForm instrument={instrument} balances={account.balances} family={family} onAccountChanged={onAccountChanged} />}
      <section id="paper-market-prices" className="paper-panel paper-market-prices" aria-label="차트와 호가">
        <div className="paper-controls">
          <Filter label="상세 보기" value={detail} options={{ chart: "차트", book: "호가" }} onChange={setDetail} includeAll={false} />
          {detail === "chart" && (
            <div className="paper-filter" role="group" aria-label="봉 간격">
              {[["1d", "일봉"], ["1m", "분봉"]].map(([key, label]) => (
                <button type="button" key={key} aria-pressed={interval === key} onClick={() => setInterval(key)}>{label}</button>
              ))}
            </div>
          )}
        </div>
        {detail === "chart" ? (
          <section aria-label="종목 차트">
            <ResourceState request={candle} pendingText="차트를 불러오는 중이에요." onRetry={refreshCandles} loadingVariant="chart" />
            {candle.data && (
              <Suspense fallback={<MarketLoading label="차트를 그리는 중이에요." variant="chart" />}>
                <p className="paper-muted paper-chart-source">{sourceLabel(candle.data.source)} · {instrument.currency === "USD" ? "미국 동부 시간" : "한국 시간"}{candle.data.delayed ? " · 지연 시세" : ""}</p>
                <PaperChart key={interval} candles={candle.data.items} interval={interval} instrument={instrument} />
              </Suspense>
            )}
          </section>
        ) : (
          <OrderBook request={book} currency={instrument.currency} onRetry={refreshPrices} />
        )}
      </section>
      {!account && <Link className="paper-quiet" to="/invest?view=account">모의계좌 상태 확인</Link>}
    </div>
  );
}

export default function PaperMarket({ account, family, onAccountChanged }) {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get("q") || "");
  const [search, setSearch] = useState(query);
  const [paging, setPaging] = useState(null);
  const [revision, setRevision] = useState(0);
  const detailSection = useRef(null);
  const requestedInstrument = useRef(null);
  const market = Object.hasOwn(validMarkets, params.get("market")) ? params.get("market") : "";
  const assetType = Object.hasOwn(validAssets, params.get("assetType")) ? params.get("assetType") : "";

  useEffect(() => {
    const timeout = setTimeout(() => setSearch(query.trim()), 260);
    return () => clearTimeout(timeout);
  }, [query]);

  const searchKey = JSON.stringify([search, market, assetType]);
  const page = paging?.searchKey === searchKey ? paging.page : 0;
  const request = usePaperData(paperUrl("/market/instruments", {
    q: search, market, assetType, offset: page * pageSize, limit: pageSize + 1,
  }), revision);
  const selected = params.get("instrument") || request.data?.[0]?.id || null;
  const inList = request.data?.find(({ id }) => id === selected);
  const fallback = usePaperData(selected && !inList ? paperUrl(`/market/instruments/${encodeURIComponent(selected)}`) : null, revision);
  const instrument = inList ?? fallback.data;

  useEffect(() => {
    if (!instrument || requestedInstrument.current !== instrument.id) return;
    requestedInstrument.current = null;
    detailSection.current?.focus();
  }, [instrument]);

  function setParam(name, value) {
    const next = new URLSearchParams(params);
    if (name !== "instrument" && (params.get(name) || "") !== value) next.delete("instrument");
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next);
  }

  function selectInstrument(id) {
    if (window.matchMedia("(max-width: 760px)").matches) {
      if (instrument?.id === id) detailSection.current?.focus();
      else requestedInstrument.current = id;
    }
    setParam("instrument", id);
  }

  return (
    <div className="paper-explorer">
      <InstrumentList selected={selected} onSelect={selectInstrument}
        request={request} onRetry={() => setRevision((value) => value + 1)}
        query={query} setQuery={setQuery} market={market} assetType={assetType} onFilter={setParam}
        page={page} setPage={(next) => setPaging({ searchKey, page: next })} />
      {instrument ? (
        <InstrumentView key={instrument.id} instrument={instrument} account={account} family={family}
          onAccountChanged={onAccountChanged} detailSection={detailSection} />
      ) : (
        <ResourceState request={fallback} pendingText="종목 정보를 불러오는 중이에요." onRetry={() => setRevision((value) => value + 1)} />
      )}
    </div>
  );
}
