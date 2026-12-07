import React, { useEffect, useRef, useState } from "react";
import { CheckIcon, UserIcon } from "@heroicons/react/24/outline";
import { Link, useLocation } from "react-router-dom";
import { formatMoneyInput, readMoneyInput } from "../../../utils/moneyInput";
import { errorMessage, paperPost, paperRequestKey } from "./paperApi";
import { fxRate, instantMillis, localTime, money, orderStatus, unitPrice } from "./paperFormat";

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

function exactPrice(value) {
  if (!/^\d+(?:\.\d+)?$/.test(String(value))) return null;
  const [whole, fraction = ""] = String(value).split(".");
  const digits = fraction.replace(/0+$/, "");
  return `${whole.replace(/^0+(?=\d)/, "")}${digits ? `.${digits}` : ""}`;
}

function OrderPrice({ limitPrice, currency, side }) {
  return (
    <div className="paper-order-bound">
      <span>가격 한도</span>
      <strong>{unitPrice(limitPrice, currency)} {side === "BUY" ? "이하로 매수" : "이상으로 매도"}</strong>
    </div>
  );
}

function ApprovalGuardian({ family, request, selected, onSelect, onRetry, disabled }) {
  return (
    <fieldset className="paper-guardian-group" disabled={disabled}>
      <legend>승인을 요청할 보호자</legend>
      {request.pending ? (
        <p className="paper-muted" role="status">연결된 보호자를 확인하는 중이에요.</p>
      ) : request.error || !Array.isArray(request.data) ? (
        <div className="paper-notice paper-error" role="status">
          <span>보호자를 불러오지 못했어요.</span>
          <button className="paper-quiet" type="button" onClick={onRetry}>다시 조회</button>
        </div>
      ) : family.length ? family.map(({ sn, name }) => (
        <label className="paper-guardian-card" key={sn}>
          <input name="paper-order-parent" type="radio" value={sn} checked={selected === String(sn)}
            onChange={(event) => onSelect(event.currentTarget.value)} />
          <span className="paper-guardian-avatar" aria-hidden="true"><UserIcon /></span>
          <strong>{name?.trim() || "연결된 보호자"}</strong>
          <span className="paper-guardian-check" aria-hidden="true"><CheckIcon /></span>
        </label>
      )) : (
        <div className="paper-notice">
          <span>연결된 보호자가 있어야 승인을 요청할 수 있어요.</span>
          <Link className="paper-quiet" to="/mypage/member">보호자 연결하기</Link>
        </div>
      )}
    </fieldset>
  );
}

export function PaperOrderForm({
  instrument, balances, familyRequest, onRetryFamily, onAccountChanged, terms, onTermsChange, onOrderLock, sectionRef,
}) {
  const location = useLocation();
  const savedDraft = location.state?.paperDraft;
  const draft = savedDraft?.instrumentId === instrument.id ? savedDraft : null;
  const { side, limitPrice } = terms;
  const [quantity, setQuantity] = useState(draft?.quantity ?? "");
  const [preview, setPreview] = useState(null);
  const [expiredPreview, setExpiredPreview] = useState(null);
  const [parent, setParent] = useState("");
  const [result, setResult] = useState(null);
  const submission = useRef(null);
  const command = useCommand();
  const available = balances?.find((balance) => balance.currency === instrument.currency)?.available;
  const validQuantity = /^[1-9]\d{0,5}$/.test(quantity);
  const family = Array.isArray(familyRequest.data) && !familyRequest.pending && !familyRequest.error
    ? [...new Map(familyRequest.data.filter((member) => Number.isSafeInteger(Number(member?.sn)) && Number(member.sn) > 0)
      .map((member) => [Number(member.sn), member])).values()]
    : [];
  const selectedParent = submission.current?.payload.parentId != null
    ? String(submission.current.payload.parentId)
    : family.length === 1 ? String(family[0].sn) : family.some(({ sn }) => String(sn) === parent) ? parent : "";
  const deadline = instantMillis(preview?.expiresAt);
  const expired = preview && !submission.current && (expiredPreview === preview || Date.now() >= deadline);
  const retryingSubmission = Boolean(submission.current && command.issue);

  useEffect(() => {
    if (!preview || !Number.isFinite(deadline)) return;
    const timer = setTimeout(() => setExpiredPreview(preview), Math.max(deadline - Date.now(), 0));
    return () => clearTimeout(timer);
  }, [deadline, preview]);

  function previewOrder(event) {
    event?.preventDefault();
    if (!validQuantity) return;
    command.run(async () => {
      onOrderLock(true);
      setPreview(null);
      setResult(null);
      let next;
      try {
        next = await paperPost("/simulation/order-previews", {
          instrumentId: instrument.id, side, quantity: Number(quantity), ...(limitPrice ? { limitPrice } : {}),
        });
      } catch (error) {
        onOrderLock(false);
        throw error;
      }
      if (limitPrice && (!exactPrice(limitPrice) || exactPrice(next.limitPrice) !== exactPrice(limitPrice))) {
        command.setIssue("가격 조건을 확인할 수 없어요. 잠시 후 다시 시도해 주세요.");
        onOrderLock(false);
        return;
      }
      submission.current = null;
      setParent("");
      setPreview(next);
    });
  }

  function submit() {
    if (preview.approvalRequired && !selectedParent) return;
    if (!submission.current && Date.now() >= deadline) {
      setExpiredPreview(preview);
      return;
    }
    command.run(async () => {
      if (!submission.current) {
        const payload = { previewId: preview.id };
        if (preview.approvalRequired) payload.parentId = Number(selectedParent);
        submission.current = { key: paperRequestKey(), payload };
      }
      const { key, payload } = submission.current;
      const receipt = await paperPost("/simulation/orders", payload, key);
      setResult(receipt);
      setPreview(null);
      submission.current = null;
      onOrderLock(false);
      onAccountChanged();
    });
  }

  return (
    <section ref={sectionRef} id="paper-market-order" tabIndex={-1} className="paper-panel paper-command paper-order-ticket" aria-label="모의 주문">
      <div className="paper-section-head"><h2>모의 주문</h2><span className="paper-badge">{instrument.currency}</span></div>
      {result && (
        <p className="paper-notice paper-success" role="status">
          {orderStatus(result.status)} · {instrument.name} {result.quantity}주 · {money(result.total, result.currency)}
        </p>
      )}
      {preview ? (
        <div className="paper-confirm">
          <div><span>{preview.side === "BUY" ? "매수" : "매도"} {preview.quantity}주 · 예상 평균 단가</span><strong>{unitPrice(preview.price, preview.currency, { average: Boolean(preview.limitPrice) })}</strong></div>
          <div><span>예상 거래 금액</span><strong>{money(preview.total, preview.currency)}</strong></div>
          {preview.limitPrice && <>
            <OrderPrice limitPrice={preview.limitPrice} currency={preview.currency} side={preview.side} />
            <p className="paper-muted">{preview.approvalRequired ? "보호자가 승인할 때" : "주문을 확정할 때"} 호가를 다시 확인해요. {preview.side === "BUY" ? "매수 금액이 늘어나면" : "매도 금액이 줄어들면"} 주문이 체결되지 않아요.</p>
          </>}
          <p className="paper-muted">검토 만료 {localTime(preview.expiresAt)}</p>
          {expired && <p className="paper-notice" role="status">검토 시간이 지나 최신 호가로 다시 확인해야 해요.</p>}
          {preview.approvalRequired && !expired && (
            <ApprovalGuardian family={family} request={familyRequest} selected={selectedParent} onSelect={setParent}
              onRetry={onRetryFamily} disabled={command.pending || !!submission.current} />
          )}
          <div className="paper-actions">
            <button type="button" className="paper-quiet" disabled={command.pending} onClick={() => {
              setPreview(null);
              submission.current = null;
              onOrderLock(false);
              command.setIssue("");
            }}>주문 검토 닫기</button>
            {expired ? (
              <button type="button" className="paper-primary" onClick={() => previewOrder()}>최신 호가로 다시 검토</button>
            ) : (
              <button type="button" className="paper-primary" onClick={submit}
                disabled={command.pending || (preview.approvalRequired && !selectedParent)}>
                {command.pending ? "주문 확인 중" : retryingSubmission ? "같은 주문 다시 확인" : preview.approvalRequired ? "보호자에게 요청" : "모의 주문 확정"}
              </button>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={previewOrder} className="paper-form">
          <fieldset className="paper-choice" disabled={command.pending}>
            <legend>거래 방향</legend>
            <label><input type="radio" name="paper-order-side" checked={side === "BUY"} onChange={() => onTermsChange({ side: "BUY", limitPrice: "" })} /> 매수</label>
            <label><input type="radio" name="paper-order-side" checked={side === "SELL"} onChange={() => onTermsChange({ side: "SELL", limitPrice: "" })} /> 매도</label>
          </fieldset>
          {limitPrice ? (
            <div className="paper-order-price-rule" aria-live="polite">
              <OrderPrice limitPrice={limitPrice} currency={instrument.currency} side={side} />
              <p className="paper-muted">주문을 처리할 때 호가가 이 가격 조건을 충족해야 해요.</p>
              <button className="paper-quiet" type="button" disabled={command.pending}
                onClick={() => onTermsChange({ side, limitPrice: "" })}>가격 한도 해제</button>
            </div>
          ) : <p className="paper-muted">시장가로 주문해요. 가격 한도는 호가에서 선택할 수 있어요.</p>}
          <label htmlFor="paper-order-quantity">수량 (주)</label>
          <input id="paper-order-quantity" inputMode="numeric" maxLength={7} value={formatMoneyInput(quantity)}
            placeholder="주문할 주식 수 입력" required disabled={command.pending} onChange={(event) => setQuantity(readMoneyInput(event.currentTarget, 6))} />
          <p className="paper-muted">주문 가능 금액 {money(available, instrument.currency)}</p>
          <div className="paper-actions">
            {instrument.currency === "USD" && (
              <Link className="paper-quiet" to={`/invest?${new URLSearchParams({ view: "account", instrument: instrument.id })}#paper-fx`}
                state={{ paperDraft: { instrumentId: instrument.id, side, quantity, limitPrice } }}>달러 환전</Link>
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
