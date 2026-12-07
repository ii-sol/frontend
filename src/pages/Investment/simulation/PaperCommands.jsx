import React, { useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { formatMoneyInput, readMoneyInput } from "../../../utils/moneyInput";
import { errorMessage, paperPost, paperRequestKey } from "./paperApi";
import { fxRate, localTime, money, orderStatus } from "./paperFormat";

function useCommand() {
  const lock = useRef(false);
  const [pending, setPending] = useState(false);
  const [issue, setIssue] = useState("");

  async function run(work) {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    setIssue("");
    try {
      await work();
    } catch (error) {
      setIssue(errorMessage(error));
    } finally {
      lock.current = false;
      setPending(false);
    }
  }

  return { pending, issue, setIssue, run };
}

function CommandNotice({ issue }) {
  return issue && <p role="alert" className="paper-notice paper-error">{issue}</p>;
}

function formatExchangeAmount(value) {
  const [whole, fraction] = value.split(".");
  return formatMoneyInput(whole) + (fraction === undefined ? "" : "." + fraction);
}

function readExchangeAmount(input, currency) {
  if (currency === "KRW") return readMoneyInput(input, 12);
  const entered = input.value;
  const amount = entered.replaceAll(",", "");
  if (!/^\d{0,11}(?:\.\d{0,2})?$/.test(amount)) return null;
  const displayed = formatExchangeAmount(amount);
  if (displayed !== entered) {
    const rawCaret = entered.slice(0, input.selectionStart ?? entered.length).replaceAll(",", "").length;
    let caret = 0;
    let significant = 0;
    while (significant < rawCaret && caret < displayed.length) {
      if (displayed[caret] !== ",") significant++;
      caret++;
    }
    input.value = displayed;
    input.setSelectionRange(caret, caret);
  }
  return amount;
}

export function PaperExchangeForm({ balances, onAccountChanged }) {
  const [fromCurrency, setFromCurrency] = useState("KRW");
  const [amount, setAmount] = useState("");
  const [quote, setQuote] = useState(null);
  const [result, setResult] = useState(null);
  const key = useRef(null);
  const location = useLocation();
  const returnInstrument = new URLSearchParams(location.search).get("instrument");
  const command = useCommand();
  const toCurrency = fromCurrency === "KRW" ? "USD" : "KRW";
  const available = balances?.find((balance) => balance.currency === fromCurrency)?.available;
  const canQuote = fromCurrency === "KRW"
    ? /^[1-9]\d{0,11}$/.test(amount)
    : /^(?:0|[1-9]\d{0,10})(?:\.\d{1,2})?$/.test(amount) && /[1-9]/.test(amount);

  function updateQuote(event) {
    event.preventDefault();
    if (!canQuote) return;
    command.run(async () => {
      setResult(null);
      const next = await paperPost("/simulation/fx-quotes", { fromCurrency, toCurrency, amount });
      key.current = paperRequestKey();
      setQuote(next);
    });
  }

  function exchange() {
    command.run(async () => {
      const receipt = await paperPost("/simulation/exchanges", { quoteId: quote.id }, key.current);
      setResult(receipt);
      setQuote(null);
      setAmount("");
      onAccountChanged();
    });
  }

  function resetPreview() {
    setQuote(null);
    command.setIssue("");
  }

  return (
    <section className="paper-panel paper-command" aria-label="모의 환전">
      <div className="paper-section-head"><h2>모의 환전</h2><span className="paper-badge">가상 자금</span></div>
      {result && (
        <div className="paper-notice paper-success" role="status">
          <span>{money(result.fromAmount, result.fromCurrency)} → {money(result.toAmount, result.toCurrency)} 환전 완료</span>
          {returnInstrument && (
            <Link className="paper-quiet" to={`/invest?${new URLSearchParams({ view: "market", instrument: returnInstrument })}`} state={location.state}>
              보던 종목으로 돌아가기
            </Link>
          )}
        </div>
      )}
      {quote ? (
        <div className="paper-confirm">
          <div><span>보내는 금액</span><strong>{money(quote.fromAmount, quote.fromCurrency)}</strong></div>
          <div><span>받는 금액</span><strong>{money(quote.toAmount, quote.toCurrency)}</strong></div>
          <div><span>기준환율</span><strong>{fxRate(quote.rate)}</strong></div>
          <p className="paper-muted">고시 {quote.rateDate ?? "—"} · 견적 만료 {localTime(quote.expiresAt)}</p>
          <div className="paper-actions">
            <button type="button" className="paper-quiet" onClick={resetPreview} disabled={command.pending}>견적 닫기</button>
            <button type="button" className="paper-primary" onClick={exchange} disabled={command.pending}>
              {command.pending ? "환전 확인 중" : "모의 환전 확정"}
            </button>
          </div>
        </div>
      ) : (
        <form className="paper-form" onSubmit={updateQuote}>
          <label htmlFor="paper-exchange-direction">환전 방향</label>
          <select id="paper-exchange-direction" value={fromCurrency} disabled={command.pending} onChange={(event) => {
            setFromCurrency(event.target.value);
            setAmount("");
          }}>
            <option value="KRW">원화(KRW) → 달러(USD)</option>
            <option value="USD">달러(USD) → 원화(KRW)</option>
          </select>
          <label htmlFor="paper-exchange-amount">보내는 금액 ({fromCurrency})</label>
          <input id="paper-exchange-amount" value={formatExchangeAmount(amount)} disabled={command.pending} onChange={(event) => {
            const value = readExchangeAmount(event.target, fromCurrency);
            if (value !== null) setAmount(value);
          }} inputMode={fromCurrency === "KRW" ? "numeric" : "decimal"} />
          <p className="paper-muted">사용 가능 {money(available, fromCurrency)}</p>
          <button className="paper-primary" disabled={command.pending || !canQuote}>
            {command.pending ? "환율 확인 중" : "환전 견적 보기"}
          </button>
        </form>
      )}
      <CommandNotice issue={command.issue} />
    </section>
  );
}

export function PaperOrderForm({ instrument, balances, family, onAccountChanged }) {
  const location = useLocation();
  const savedDraft = location.state?.paperDraft;
  const draft = savedDraft?.instrumentId === instrument.id ? savedDraft : null;
  const [side, setSide] = useState(draft?.side === "SELL" ? "SELL" : "BUY");
  const [quantity, setQuantity] = useState(draft?.quantity ?? "1");
  const [preview, setPreview] = useState(null);
  const [parent, setParent] = useState("");
  const [result, setResult] = useState(null);
  const submission = useRef(null);
  const command = useCommand();
  const available = balances?.find((balance) => balance.currency === instrument.currency)?.available;
  const validQuantity = /^[1-9]\d{0,5}$/.test(quantity);

  function previewOrder(event) {
    event.preventDefault();
    if (!validQuantity) return;
    command.run(async () => {
      setResult(null);
      const next = await paperPost("/simulation/order-previews", {
        instrumentId: instrument.id, side, quantity: Number(quantity),
      });
      submission.current = null;
      setParent("");
      setPreview(next);
    });
  }

  function submit() {
    if (preview.approvalRequired && !parent) return;
    command.run(async () => {
      if (!submission.current) {
        const payload = { previewId: preview.id };
        if (preview.approvalRequired) payload.parentId = Number(parent);
        submission.current = { key: paperRequestKey(), payload };
      }
      const { key, payload } = submission.current;
      const receipt = await paperPost("/simulation/orders", payload, key);
      setResult(receipt);
      setPreview(null);
      onAccountChanged();
    });
  }

  return (
    <section className="paper-panel paper-command" aria-label="모의 주문">
      <div className="paper-section-head"><h2>모의 주문</h2><span className="paper-badge">{instrument.currency}</span></div>
      {result && (
        <p className="paper-notice paper-success" role="status">
          {orderStatus(result.status)} · {instrument.name} {result.quantity}주 · {money(result.total, result.currency)}
        </p>
      )}
      {preview ? (
        <div className="paper-confirm">
          <div><span>{preview.side === "BUY" ? "매수" : "매도"} {preview.quantity}주 · 예상 단가</span><strong>{money(preview.price, preview.currency)}</strong></div>
          <div><span>예상 거래 금액</span><strong>{money(preview.total, preview.currency)}</strong></div>
          <p className="paper-muted">검토 만료 {localTime(preview.expiresAt)}</p>
          {preview.approvalRequired && (
            <div className="paper-form">
              <label htmlFor="paper-order-parent">승인을 요청할 보호자</label>
              {family.length ? (
                <select id="paper-order-parent" value={parent} onChange={(event) => setParent(event.target.value)} disabled={command.pending || !!submission.current}>
                  <option value="">보호자를 선택해 주세요</option>
                  {family.map(({ sn, name }) => <option key={sn} value={String(sn)}>{name}</option>)}
                </select>
              ) : (
                <Link className="paper-quiet" to="/mypage/member">보호자 연결하기</Link>
              )}
            </div>
          )}
          <div className="paper-actions">
            <button type="button" className="paper-quiet" disabled={command.pending} onClick={() => {
              setPreview(null);
              command.setIssue("");
            }}>주문 검토 닫기</button>
            <button type="button" className="paper-primary" onClick={submit}
              disabled={command.pending || (preview.approvalRequired && !parent)}>
              {command.pending ? "주문 확인 중" : preview.approvalRequired ? "보호자에게 요청" : "모의 주문 확정"}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={previewOrder} className="paper-form">
          <fieldset className="paper-choice" disabled={command.pending}>
            <legend>거래 방향</legend>
            <label><input type="radio" name="paper-order-side" checked={side === "BUY"} onChange={() => setSide("BUY")} /> 매수</label>
            <label><input type="radio" name="paper-order-side" checked={side === "SELL"} onChange={() => setSide("SELL")} /> 매도</label>
          </fieldset>
          <label htmlFor="paper-order-quantity">수량 (주)</label>
          <input id="paper-order-quantity" inputMode="numeric" maxLength={6} value={quantity} disabled={command.pending}
            onChange={(event) => setQuantity(event.target.value)} />
          <p className="paper-muted">주문 가능 금액 {money(available, instrument.currency)}</p>
          <div className="paper-actions">
            {instrument.currency === "USD" && (
              <Link className="paper-quiet" to={`/invest?${new URLSearchParams({ view: "account", instrument: instrument.id })}#paper-fx`}
                state={{ paperDraft: { instrumentId: instrument.id, side, quantity } }}>달러 환전</Link>
            )}
            <button className="paper-primary" disabled={command.pending || !validQuantity}>
              {command.pending ? "주문 검토 중" : "모의 주문 검토"}
            </button>
          </div>
        </form>
      )}
      <CommandNotice issue={command.issue} />
    </section>
  );
}
