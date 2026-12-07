import React, { useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { baseInstance } from "../../../services/api";
import { commandError, hasUnconfirmedAttempt, isUnconfirmed, recordUnconfirmedAttempt, unwrapResponse, won } from "../../../services/command";
import { CommandButton, CommandIssue, CommandPanel, CommandRows, CommandLink } from "../../../components/common/CommandPanel";

export default function Review() {
  const navigate = useNavigate();
  const draft = useLocation().state?.loanReview;
  const childId = useSelector((state) => state.user.userInfo?.sn);
  const [pending, setPending] = useState(false);
  const [issue, setIssue] = useState("");
  const [unconfirmed, setUnconfirmed] = useState(() => draft && hasUnconfirmedAttempt(draft.key));
  const lock = useRef(false);

  if (!draft || draft.childId !== childId) return <Navigate to="/loan/who" replace />;

  async function submit() {
    if (lock.current || unconfirmed) return;
    lock.current = true;
    setPending(true);
    setIssue("");
    const { amount, parentId, period, title, message } = draft;
    recordUnconfirmedAttempt(draft.key, true);
    try {
      unwrapResponse(await baseInstance.post("/child/loan/create", { amount, parentId, period, title, message }));
      recordUnconfirmedAttempt(draft.key, false);
      navigate("/loan/complete", { replace: true, state: { loanReceipt: {
        childId, amount, parentName: draft.parentName, period,
      } } });
    } catch (error) {
      const unknown = isUnconfirmed(error);
      if (!unknown) recordUnconfirmedAttempt(draft.key, false);
      setUnconfirmed(unknown);
      setIssue(commandError(error, "대출 신청을 처리하지 못했어요."));
    } finally {
      setPending(false);
      lock.current = false;
    }
  }

  return (
    <CommandPanel backTo={unconfirmed ? undefined : "/loan/message"} pending={pending} title="대출 신청 검토">
      <CommandRows>
        <div><dt>요청할 보호자</dt><dd>{draft.parentName}</dd></div>
        <div><dt>신청 금액</dt><dd>{won(draft.amount)}</dd></div>
        <div><dt>신청 기간</dt><dd>{draft.period}개월</dd></div>
        <div><dt>제목</dt><dd>{draft.title}</dd></div>
        <div><dt>메시지</dt><dd>{draft.message}</dd></div>
      </CommandRows>
      <p>신청을 보내면 보호자가 요청을 확인해요.</p>
      {pending && <p role="status">신청 접수를 확인 중이에요.</p>}
      {unconfirmed ? (
        <>
          <CommandIssue role="alert">접수 결과를 확인하지 못했어요. 신청 목록에서 먼저 확인해 주세요.</CommandIssue>
          <CommandLink to="/loan/main">신청 목록 확인</CommandLink>
        </>
      ) : (
        <>
          {issue && <CommandIssue role="alert">{issue}</CommandIssue>}
          <CommandButton type="button" onClick={submit} disabled={pending}>대출 신청 보내기</CommandButton>
        </>
      )}
    </CommandPanel>
  );
}
