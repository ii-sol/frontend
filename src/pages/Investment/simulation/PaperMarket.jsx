import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { ArrowDownIcon, ArrowPathIcon, ArrowUpIcon, MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { PaperOrderForm } from "./PaperCommands";
import { paperUrl, usePaperData } from "./paperApi";
import { localTime, marketLabel, money, priceChange, sourceLabel, unitPrice } from "./paperFormat";
import StockMark from "./StockMark";
import MarketLoading from "./MarketLoading";
import "./PaperMarketDetails.css";

const PaperChart = lazy(() => import("./PaperChart"));
const orderBookLifetimeMs = 15_000;
const validMarkets = { KR: "국내", US: "미국" };
const validAssets = { STOCK: "주식", ETF: "ETF" };
const sortOptions = { marketCap: "시가총액순", name: "종목명순" };
const capFormatter = new Intl.NumberFormat("ko-KR", { notation: "compact", maximumFractionDigits: 1 });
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

function InstrumentList({ selected, onSelect, request, onRetry, query, setQuery, market, assetType, sort, onFilter, page, setPage }) {
  const instruments = request.data?.slice(0, pageSize) || [];
  const hasNext = (request.data?.length ?? 0) > pageSize;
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
      <div className="paper-list-sort">
        <Filter label="종목 정렬" value={sort} options={sortOptions} onChange={(value) => onFilter("sort", value)} includeAll={false} />
        {sort === "marketCap" && (
          <p className="paper-muted">{assetType === "ETF" ? "ETF는 종목명순으로 보여요." : "시가총액은 원화 기준이에요. 금액이 없는 종목은 뒤에 보여요."}</p>
        )}
        {query.trim() && <p className="paper-muted">검색어와 일치하는 종목이 먼저 보여요.</p>}
      </div>
      <ResourceState request={request} pendingText="종목을 불러오는 중이에요." onRetry={onRetry} loadingVariant="list" />
      {request.data && instruments.length === 0 && <p className="paper-notice">조건에 맞는 종목이 없어요.</p>}
      {instruments.length > 0 && (
        <ul className="paper-stock-list">
          {instruments.map((instrument) => {
            const cap = /^[1-9]\d*$/.test(instrument.marketCapKrw ?? "") ? capFormatter.format(instrument.marketCapKrw) + "원" : null;
            return (
              <li key={instrument.id}>
                <button type="button" aria-pressed={instrument.id === selected} onClick={() => onSelect(instrument.id)}>
                  <StockMark instrument={instrument} />
                  <span className="paper-stock-copy"><strong>{instrument.name}</strong><span>{instrument.symbol} · {instrument.venue}</span></span>
                  <span className="paper-stock-trailing">
                    {sort === "marketCap" && cap && <strong aria-label={`시가총액 ${cap}`}>{cap}</strong>}
                    <span className="paper-stock-tags">{marketLabel(instrument.market)} · {validAssets[instrument.assetType] ?? instrument.assetType}</span>
                  </span>
                </button>
              </li>
            );
          })}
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

function QuoteChange({ change, label }) {
  if (!change) return null;
  const { amount, percent, direction } = change;
  const detail = amount && percent ? `${amount} (${percent})` : amount || percent;
  return (
    <p className="paper-market-change" data-direction={direction}>
      <span>{label}</span><strong>{detail}</strong>
    </p>
  );
}

function QuoteSummary({ request, extended, instrument, onRefresh }) {
  const quote = request.data;
  const { currency, market } = instrument;
  const phase = extended.data?.phase;
  const sessionQuote = extended.data?.quote;
  const hasExtended = sessionQuote?.session === "PRE" || sessionQuote?.session === "AFTER";
  const canShowExtended = hasExtended && !extended.pending && !extended.error;
  return (
    <div className="paper-price-summary">
      {quote ? (
        <div className="paper-regular-price">
          <div className="paper-quote-group">
            <span className="paper-muted">{market === "US" ? "정규장 시세" : "현재가"}</span>
            <strong className="paper-market-amount">{money(quote.price, currency)}</strong>
            <QuoteChange label="전일 대비" change={priceChange(quote.changeAmount, quote.changePercent, currency)} />
            {quote.previousClose != null && <span className="paper-muted">전일 종가 {money(quote.previousClose, currency)}</span>}
            <span className="paper-muted">
              {sourceLabel(quote.source)} · {quote.delayed ? "지연 시세 · " : ""}{localTime(quote.receivedAt)} (한국)
            </span>
          </div>
          <button type="button" className="paper-quiet paper-refresh-prices" onClick={onRefresh} disabled={request.pending}
            aria-label="시세 새로고침" title="시세 새로고침"><ArrowPathIcon aria-hidden="true" /></button>
        </div>
      ) : <ResourceState request={request} pendingText="현재가를 불러오는 중이에요." onRetry={onRefresh} loadingVariant="quote" />}
      {quote && <ResourceState request={request} pendingText="시세를 갱신하는 중이에요." onRetry={onRefresh} />}
      {market === "US" && canShowExtended && (
        <div className="paper-session-price" aria-label="시간외 시세">
          <div className="paper-quote-group">
            <span>{phase === "CLOSED" ? "최근 조회한 시간외 시세" : sessionQuote.session === "PRE" ? "프리마켓" : "애프터마켓"}</span>
            <strong className="paper-market-amount">{money(sessionQuote.price, currency)}</strong>
            <QuoteChange label={sessionQuote.reference === "REGULAR_PRICE" ? "직전 정규장 종가 대비" : "메리츠 기준가 대비"}
              change={priceChange(sessionQuote.changeAmount, sessionQuote.changePercent, currency)} />
          </div>
          <div className="paper-session-source">
            {sessionQuote.referencePrice != null && <span>기준가 {money(sessionQuote.referencePrice, currency)}</span>}
            <span>{sessionQuote.delayed ? "지연 시세 · " : ""}{sessionQuote.source === "MERITZ_REST_MINUTE" ? "1분봉 기준 · " : ""}{sourceLabel(sessionQuote.source)}</span>
            <span>{sessionQuote.observedAt ? "관측" : "조회"} {localTime(sessionQuote.observedAt || sessionQuote.receivedAt, market)} (미 동부)</span>
          </div>
        </div>
      )}
      {market === "US" && extended.error && (
        <p className="paper-muted" role="status">시간외 시세를 불러오지 못했어요.</p>
      )}
      {market === "US" && !hasExtended && (phase === "PRE" || phase === "AFTER") && (
        <p className="paper-muted" role="status">확인된 시간외 시세가 없어요.</p>
      )}
    </div>
  );
}

function OrderBook({ request, onRetry, currency, selectedPrice, onSelect, selectable, orderLocked }) {
  const book = request.data;
  const [expiredBook, setExpiredBook] = useState(null);
  useEffect(() => {
    if (!book || request.pending || request.error) return;
    const timer = setTimeout(() => setExpiredBook(book), orderBookLifetimeMs);
    return () => clearTimeout(timer);
  }, [book, request.error, request.pending]);
  const expired = book && expiredBook === book;
  const bestAsk = Number(book?.asks?.[0]?.price);
  const bestBid = Number(book?.bids?.[0]?.price);
  const hasBook = bestAsk > bestBid && bestBid > 0;
  const usable = !request.pending && !request.error && !book?.delayed && !expired && hasBook;
  const canSelect = selectable && !orderLocked && usable;
  return (
    <section className="paper-book" aria-label="종목 호가">
      <div className="paper-section-head">
        <div>
          <h3>매수·매도 호가</h3>
          {book && <p className="paper-muted">{book.delayed ? "지연 · " : ""}{localTime(book.receivedAt)} · {sourceLabel(book.source)}</p>}
        </div>
        {book && <button type="button" className="paper-quiet" onClick={onRetry} disabled={request.pending}>호가 새로고침</button>}
      </div>
      <ResourceState request={request} pendingText="호가를 불러오는 중이에요." onRetry={book ? undefined : onRetry} />
      {book && !(book.asks?.length || book.bids?.length) && <p className="paper-notice">확인된 호가가 없어요.</p>}
      {book && !!(book.asks?.length || book.bids?.length) && (
        <>
          {canSelect && <p className="paper-muted paper-book-hint">가격을 누르면 그 가격을 한도로 주문할 수 있어요.</p>}
          {selectable && !book.delayed && !request.pending && !request.error && (expired || !hasBook) && (
            <p className="paper-muted paper-book-hint" role="status">가격을 선택하려면 최신 호가를 받아 주세요.</p>
          )}
          {book.delayed && <p className="paper-muted paper-book-hint">지연 호가는 조회용으로 표시돼요.</p>}
          <div className="paper-book-grid">
            <BookLevels title="매도 호가" direction="BUY" currency={currency} levels={book.asks ?? []} selectedPrice={selectedPrice}
              onSelect={selectable ? onSelect : undefined} disabled={!canSelect} />
            <BookLevels title="매수 호가" direction="SELL" currency={currency} levels={book.bids ?? []} selectedPrice={selectedPrice}
              onSelect={selectable ? onSelect : undefined} disabled={!canSelect} />
          </div>
        </>
      )}
    </section>
  );
}

function BookLevels({ title, direction, currency, levels = [], selectedPrice, onSelect, disabled }) {
  const volumeFormat = new Intl.NumberFormat("ko-KR");
  const directionLabel = direction === "BUY" ? "이하로 매수" : "이상으로 매도";
  return (
    <table className={`paper-book-side paper-book-${direction === "BUY" ? "ask" : "bid"}`}>
      <caption>{direction === "BUY" ? <ArrowDownIcon aria-hidden="true" /> : <ArrowUpIcon aria-hidden="true" />} {title}</caption>
      <thead><tr><th scope="col">가격</th><th scope="col">잔량</th></tr></thead>
      <tbody>
        {levels.length ? levels.map(({ price, quantity }, index) => {
          const label = unitPrice(price, currency);
          const value = String(price);
          const valid = /^\d{1,14}(?:\.\d{1,10})?$/.test(value) && Number(value) > 0
            && (currency !== "KRW" || !/\.\d*[1-9]/.test(value));
          return (
            <tr key={`${value}:${index}`}>
              <td>{onSelect && valid ? (
                <button type="button" className="paper-book-price" aria-label={`${label} ${directionLabel}`}
                  aria-pressed={selectedPrice.limitPrice === value && selectedPrice.side === direction}
                  onClick={() => onSelect({ side: direction, limitPrice: value })} disabled={disabled}>{label}</button>
              ) : label}</td>
              <td>{quantity == null ? "—" : volumeFormat.format(quantity)}</td>
            </tr>
          );
        }) : <tr><td colSpan="2">확인된 호가 없음</td></tr>}
      </tbody>
    </table>
  );
}

function InstrumentView({ instrument, account, familyRequest, onRetryFamily, onAccountChanged, detailSection }) {
  const location = useLocation();
  const orderSection = useRef(null);
  const [interval, setInterval] = useState("1d");
  const [pricingRevision, setPricingRevision] = useState(0);
  const [bookRevision, setBookRevision] = useState(0);
  const [chartRevision, setChartRevision] = useState(0);
  const [detail, setDetail] = useState("chart");
  const [orderLocked, setOrderLocked] = useState(false);
  const [terms, setTerms] = useState(() => {
    const draft = location.state?.paperDraft;
    return draft?.instrumentId === instrument.id
      ? { side: draft.side === "SELL" ? "SELL" : "BUY", limitPrice: draft.limitPrice || "" }
      : { side: "BUY", limitPrice: "" };
  });
  const basePath = `/market/instruments/${encodeURIComponent(instrument.id)}`;
  const quote = usePaperData(paperUrl(`${basePath}/quote`), pricingRevision, true);
  const extended = usePaperData(instrument.market === "US" ? paperUrl(`${basePath}/extended-quote`) : null, pricingRevision);
  const book = usePaperData(detail === "book" ? paperUrl(`${basePath}/order-book`) : null, pricingRevision + bookRevision, true);
  const candle = usePaperData(detail === "chart" ? paperUrl(`${basePath}/candles`, { interval }) : null, chartRevision, true);

  function refreshPrices() {
    setPricingRevision((value) => value + 1);
    if (detail === "chart") refreshCandles();
  }

  function refreshCandles() {
    setChartRevision((value) => value + 1);
  }

  function selectBookPrice(selection) {
    if (orderLocked) return;
    setTerms(selection);
    orderSection.current?.focus({ preventScroll: true });
    orderSection.current?.scrollIntoView({ block: "nearest" });
  }

  return (
    <div className={`paper-market-detail${account ? " paper-market-detail-with-order" : ""}`} aria-label={`${instrument.name} 종목 상세`}>
      <section ref={detailSection} className="paper-panel paper-detail-panel" aria-labelledby="paper-instrument-title" tabIndex={-1}>
        <div className="paper-detail-header">
          <StockMark instrument={instrument} />
          <div><h2 id="paper-instrument-title">{instrument.name}</h2><p className="paper-muted">{instrument.symbol} · {instrument.venue} · {instrument.currency}</p></div>
        </div>
        <QuoteSummary request={quote} extended={extended} instrument={instrument} onRefresh={refreshPrices} />
        {account && <a className="paper-quiet paper-market-order-jump" href="#paper-market-order">주문으로 이동</a>}
      </section>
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
          <OrderBook request={book} currency={instrument.currency} onRetry={() => setBookRevision((version) => version + 1)} selectedPrice={terms}
            onSelect={selectBookPrice} selectable={Boolean(account)} orderLocked={orderLocked} />
        )}
      </section>
      {account && <PaperOrderForm instrument={instrument} balances={account.balances} familyRequest={familyRequest} onRetryFamily={onRetryFamily}
        onAccountChanged={onAccountChanged} terms={terms} onTermsChange={setTerms} onOrderLock={setOrderLocked} sectionRef={orderSection} />}
      {!account && <Link className="paper-quiet" to="/invest?view=account">모의계좌 상태 확인</Link>}
    </div>
  );
}

export default function PaperMarket({ account, familyRequest, onRetryFamily, onAccountChanged }) {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get("q") || "");
  const [search, setSearch] = useState(query);
  const [paging, setPaging] = useState(null);
  const [revision, setRevision] = useState(0);
  const detailSection = useRef(null);
  const requestedInstrument = useRef(null);
  const market = Object.hasOwn(validMarkets, params.get("market")) ? params.get("market") : "";
  const assetType = Object.hasOwn(validAssets, params.get("assetType")) ? params.get("assetType") : "";
  const sort = Object.hasOwn(sortOptions, params.get("sort")) ? params.get("sort") : "marketCap";

  useEffect(() => {
    const timeout = setTimeout(() => setSearch(query.trim()), 260);
    return () => clearTimeout(timeout);
  }, [query]);

  const searchKey = JSON.stringify([search, market, assetType, sort]);
  const page = paging?.searchKey === searchKey ? paging.page : 0;
  const request = usePaperData(paperUrl("/market/instruments", {
    q: search, market, assetType, sort, offset: page * pageSize, limit: pageSize + 1,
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
    if ((name === "market" || name === "assetType") && (params.get(name) || "") !== value) next.delete("instrument");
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
        query={query} setQuery={setQuery} market={market} assetType={assetType} sort={sort} onFilter={setParam}
        page={page} setPage={(next) => setPaging({ searchKey, page: next })} />
      {instrument ? (
        <InstrumentView key={instrument.id} instrument={instrument} account={account} familyRequest={familyRequest} onRetryFamily={onRetryFamily}
          onAccountChanged={onAccountChanged} detailSection={detailSection} />
      ) : (
        <ResourceState request={fallback} pendingText="종목 정보를 불러오는 중이에요." onRetry={() => setRevision((value) => value + 1)} />
      )}
    </div>
  );
}
