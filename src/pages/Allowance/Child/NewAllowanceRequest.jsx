import React, { useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { CommandButton, CommandForm, CommandIssue, CommandPanel, CommandRows } from "../../../components/common/CommandPanel";
import { baseInstance } from "../../../services/api";
import { commandError, isUnconfirmed, requestKey, unwrapResponse, won } from "../../../services/command";
import { requestsPath } from "./allowanceActivity";

const emptyFamily = [];
const activityPath = "/allowance/irregular";
const createPath = activityPath + "/create";

export default function NewAllowanceRequest() {
  const navigate = useNavigate();
  const childId = useSelector((state) => state.user.userInfo?.sn);
  const family = useSelector((state) => state.user.userInfo?.familyInfo ?? emptyFamily);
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
    <CommandPanel backTo={activityPath} title="용돈 요청하기">
      {family.length ? (
        <CommandForm onSubmit={review} onChange={() => setIssue("")}>
          <label htmlFor="allowance-parent">보호자</label>
          <select id="allowance-parent" value={parentId} onChange={(event) => setParentId(event.target.value)}>
            <option value="">부탁드릴 보호자를 선택해 주세요</option>
            {family.map((member) => <option key={member.sn} value={member.sn}>{member.name}</option>)}
          </select>
          <label htmlFor="allowance-amount">요청 금액 (원)</label>
          <input id="allowance-amount" inputMode="numeric" maxLength={10} value={amount}
            onChange={(event) => setAmount(event.target.value.replace(/\D/g, ""))} />
          <label htmlFor="allowance-message">용돈이 필요한 이유</label>
          <textarea id="allowance-message" rows={4} maxLength={200} value={message}
            onChange={(event) => setMessage(event.target.value)} />
          <p>{message.length}/200자</p>
          {issue && <CommandIssue role="alert">{issue}</CommandIssue>}
          <CommandButton>요청 검토</CommandButton>
        </CommandForm>
      ) : (
        <>
          <p>용돈을 요청할 보호자를 먼저 연결해 주세요.</p>
          <Link to="/mypage/member">보호자 연결</Link>
        </>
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
    <CommandPanel backTo={unconfirmed ? undefined : createPath} backState={{ draft }} pending={pending} title="용돈 요청 검토">
      <CommandRows>
        <div><dt>받는 보호자</dt><dd>{draft.parentName}</dd></div>
        <div><dt>요청 금액</dt><dd>{won(draft.amountWon)}</dd></div>
        <div><dt>요청 이유</dt><dd>{draft.message}</dd></div>
      </CommandRows>
      {pending && <p role="status">용돈 요청을 보내는 중이에요.</p>}
      {issue && <CommandIssue role="alert">{issue}</CommandIssue>}
      <CommandButton type="button" disabled={pending} onClick={submit}>
        {unconfirmed ? "같은 요청 다시 확인" : "용돈 요청 보내기"}
      </CommandButton>
    </CommandPanel>
  );
}
