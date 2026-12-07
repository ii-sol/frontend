import { formatMoneyInput, readMoneyInput } from "../../../utils/moneyInput";
import React, { useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { LuCheck } from "react-icons/lu";
import styled from "styled-components";
import { CommandButton, CommandIssue, CommandLink, CommandPanel, CommandSkeleton } from "../../../components/common/CommandPanel";
import { MoneyCard, MoneyFacts, MoneyTotal } from "../../../components/common/MoneyCard";
import { baseInstance } from "../../../services/api";
import { commandError, isUnconfirmed, requestKey, unwrapResponse, won } from "../../../services/command";
import { useOwnedRead } from "../../../services/useOwnedRead";
import allowanceCharacter from "../../../assets/img/common/happySol.svg";
import { requestsPath } from "./allowanceActivity";

const activityPath = "/allowance/irregular";
const createPath = activityPath + "/create";

export default function NewAllowanceRequest() {
  const navigate = useNavigate();
  const childId = useSelector((state) => state.user.userInfo?.sn);
  const { current, refresh } = useOwnedRead("/users/my-family", "연결된 보호자를 불러오지 못했어요.");
  const family = current?.value ?? [];
  const previous = useLocation().state?.draft;
  const draft = previous?.childId === childId ? previous : null;
  const [parentId, setParentId] = useState(String(draft?.parentId || ""));
  const [amount, setAmount] = useState(String(draft?.amountWon || ""));
  const [message, setMessage] = useState(draft?.message || "");
  const [issue, setIssue] = useState("");

  function review(event) {
    event.preventDefault();
    const parent = family.find((member) => String(member.sn) === parentId);
    const amountWon = Number(amount);
    if (!childId || !parent || !Number.isSafeInteger(amountWon) || amountWon < 1 || amountWon > 2147483647 || !message.trim()) {
      setIssue("보호자와 요청 금액, 용돈이 필요한 이유를 확인해 주세요.");
      return;
    }
    navigate(activityPath + "/review", { state: { draft: {
      childId, parentId: parent.sn, parentName: parent.name, amountWon, message: message.trim(), key: requestKey(),
    } } });
  }

  return (
    <CommandPanel backTo={activityPath} backLabel="용돈으로" title="용돈 요청하기">
      {!current ? <CommandSkeleton label="연결된 보호자 조회 중" /> : current.error ? (
        <RequestCard>
          <CommandIssue role="alert">{current.error}</CommandIssue>
          <CommandButton type="button" onClick={refresh}>다시 조회</CommandButton>
        </RequestCard>
      ) : family.length ? (
        <RequestCard as="form" onSubmit={review} onChange={() => setIssue("")}>
          <GuardianGroup>
            <legend>누구에게 요청할까요?</legend>
            <img className="guardian-character" src={allowanceCharacter} alt="" width="58" height="58" />
            {family.map((member) => {
              const id = String(member.sn);
              return (
                <GuardianChoice key={id}>
                  <input name="allowance-parent" type="radio" value={id} checked={id === parentId}
                    onChange={(event) => setParentId(event.currentTarget.value)} />
                  <span>{member.name}</span>
                  <span className="choice-mark" aria-hidden="true"><LuCheck /></span>
                </GuardianChoice>
              );
            })}
          </GuardianGroup>
          <Field>
            <label htmlFor="allowance-amount">요청 금액 (원)</label>
            <AmountField>
              <input id="allowance-amount" type="text" inputMode="numeric" value={formatMoneyInput(amount)} placeholder="예: 5,000"
                onChange={(event) => setAmount(readMoneyInput(event.currentTarget, 10))} />
              <span aria-hidden="true">원</span>
            </AmountField>
          </Field>
          <Field>
            <label htmlFor="allowance-message">용돈이 필요한 이유</label>
            <textarea id="allowance-message" rows={3} maxLength={200} value={message} placeholder="예: 학교에서 쓸 준비물을 사고 싶어요."
              onChange={(event) => setMessage(event.target.value)} />
            <small>{message.length}/200자</small>
          </Field>
          {issue && <CommandIssue role="alert">{issue}</CommandIssue>}
          <CommandButton type="submit">요청 검토</CommandButton>
        </RequestCard>
      ) : (
        <RequestCard>
          <p>용돈을 요청할 보호자를 먼저 연결해 주세요.</p>
          <CommandLink to="/mypage/member">보호자 연결</CommandLink>
        </RequestCard>
      )}
    </CommandPanel>
  );
}

export function ReviewAllowanceRequest() {
  const navigate = useNavigate();
  const childId = useSelector((state) => state.user.userInfo?.sn);
  const draft = useLocation().state?.draft;
  const [pending, setPending] = useState(false);
  const [issue, setIssue] = useState("");
  const [unconfirmed, setUnconfirmed] = useState(false);
  const lock = useRef(false);

  if (!childId || draft?.childId !== childId || !draft?.key) return <Navigate to={createPath} replace />;

  async function submit() {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    setIssue("");
    const { parentId, amountWon, message, key } = draft;
    try {
      const result = unwrapResponse(await baseInstance.post(requestsPath, { parentId, amountWon, message }, {
        headers: { "Idempotency-Key": key },
      }));
      if (!result.id) throw new Error("Missing allowance request ID");
      navigate(activityPath + "/" + result.id, { replace: true });
    } catch (error) {
      const unknown = isUnconfirmed(error);
      setUnconfirmed(unknown);
      setIssue(unknown ? "접수 결과를 확인하지 못했어요. 같은 요청으로 다시 확인할 수 있어요."
        : commandError(error, "용돈 요청을 보내지 못했어요."));
    } finally {
      setPending(false);
      lock.current = false;
    }
  }

  return (
    <CommandPanel backTo={unconfirmed ? undefined : createPath} backLabel="요청 내용 수정" backState={{ draft }} pending={pending} title="용돈 요청 검토">
      <MoneyCard aria-label="보낼 요청">
        <MoneyTotal><span>요청 금액</span><strong>{won(draft.amountWon)}</strong></MoneyTotal>
        <MoneyFacts>
          <div><dt>받는 보호자</dt><dd>{draft.parentName}</dd></div>
        </MoneyFacts>
        <ReviewMessage><h2>요청 이유</h2><p>{draft.message}</p></ReviewMessage>
        {issue && <CommandIssue role="alert">{issue}</CommandIssue>}
        <CommandButton type="button" disabled={pending} onClick={submit}>
          {pending ? "요청 보내는 중…" : unconfirmed ? "같은 요청 다시 확인" : "용돈 요청 보내기"}
        </CommandButton>
      </MoneyCard>
    </CommandPanel>
  );
}

const RequestCard = styled.section`
  display: grid;
  gap: 18px;
  border: 1px solid #dce6f3;
  border-radius: 16px;
  padding: clamp(13px, 4vw, 22px);
  background: linear-gradient(165deg, #eef5ff, #f8faff 48%, #f8f6ff);

  > button { min-height: 48px; border-radius: 10px; }
`;

const GuardianGroup = styled.fieldset`
  display: grid;
  position: relative;
  min-width: 0;
  gap: 6px;
  padding: 0;
  border: 0;

  legend { padding: 0 66px 0 0; margin-bottom: 16px; font-weight: 700; }
  .guardian-character {
    position: absolute;
    inset-block-start: -50px;
    inset-inline-end: 1px;
    object-fit: contain;
    pointer-events: none;
  }
`;

const GuardianChoice = styled.label`
  display: grid;
  position: relative;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  min-height: 52px;
  padding: 8px 12px;
  border: 1px solid #d2e0f2;
  border-radius: 10px;
  background: #fbfdff;
  font-weight: 650;
  overflow-wrap: anywhere;
  cursor: pointer;

  input { position: absolute; inset-inline-start: 12px; width: 1px; height: 1px; opacity: 0; }
  .choice-mark {
    display: grid;
    place-items: center;
    width: 23px;
    height: 23px;
    border-radius: 50%;
    border: 1px solid #8ca6c9;
    background: #fff;
  }
  .choice-mark svg { visibility: hidden; }
  &:has(input:checked) { border-color: #447dca; background: #eaf2ff; }
  input:checked ~ .choice-mark { border-color: #1b5fc4; background: #1b5fc4; color: #fff; }
  input:checked ~ .choice-mark svg { visibility: visible; }
  &:has(input:focus-visible) { outline: 2px solid #2272db; outline-offset: 2px; }
`;

const Field = styled.div`
  display: grid;
  gap: 7px;
  min-width: 0;

  label { font-weight: 700; }
  input, textarea {
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    min-height: 48px;
    padding: 11px 12px;
    border: 1px solid #bdcce1;
    border-radius: 10px;
    background: #fff;
  }
  textarea { resize: vertical; }
  :is(input, textarea)::placeholder { color: #536782; }
  small { justify-self: end; color: #536782; }
`;

const AmountField = styled.div`
  position: relative;
  input { padding-inline-end: 42px; font-variant-numeric: tabular-nums; }
  span {
    position: absolute;
    inset-inline-end: 13px;
    inset-block-start: 50%;
    transform: translateY(-50%);
    color: #536782;
    pointer-events: none;
  }
`;

const ReviewMessage = styled.div`
  padding: 10px 12px;
  border-radius: 11px;
  background: #edf6ff;
  h2 { color: #345b80; font-size: .875rem; }
  p { white-space: pre-wrap; overflow-wrap: anywhere; }
`;
