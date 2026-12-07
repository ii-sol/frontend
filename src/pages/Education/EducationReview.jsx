import React, { useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { baseInstance } from "../../services/api";
import { commandError, hasUnconfirmedAttempt, isUnconfirmed, recordUnconfirmedAttempt, unwrapResponse, won } from "../../services/command";
import EducationLayout from "./EducationLayout";
import { decisionLabels, educationDate, goalIdValid, goalPath, goalsPath, goalsUrl } from "./educationApi";

export default function EducationReview({ decision = false }) {
  const { goalId } = useParams();
  const owner = useSelector((state) => state.user.userInfo?.sn);
  const draft = useLocation().state?.educationDraft;
  const navigate = useNavigate();
  const lock = useRef(false);
  const [pending, setPending] = useState(false);
  const [issue, setIssue] = useState("");
  const [unconfirmed, setUnconfirmed] = useState(() => !!draft?.key && hasUnconfirmedAttempt(draft.key));
  const goalValid = decision && goalIdValid(goalId);
  const backTo = decision ? goalValid ? goalPath(goalId) : goalsPath : goalsPath + "/new";
  const validScope = decision ? goalValid && draft?.goalId === goalId : !draft?.goalId;

  if (!owner || draft?.owner !== owner || !draft.key || !draft.payload || !validScope) return <Navigate to={backTo} replace />;

  const { payload, key } = draft;
  const title = decision ? "구매 선택 검토" : "저축 목표 검토";

  async function save() {
    if (lock.current) return;
    const url = decision ? goalsUrl + "/" + encodeURIComponent(goalId) + "/decisions" : goalsUrl;
    lock.current = true;
    recordUnconfirmedAttempt(key, true);
    setPending(true);
    setIssue("");
    try {
      const result = unwrapResponse(await baseInstance.post(url, payload, { headers: { "Idempotency-Key": key } }));
      if (!result.id) throw new Error("Missing education record ID");
      recordUnconfirmedAttempt(key, false);
      navigate(goalPath(decision ? goalId : result.id), { replace: true, state: {
        owner, educationNotice: decision ? "구매 선택을 기록했어요." : "목표를 만들었어요.",
      } });
    } catch (error) {
      const unknown = isUnconfirmed(error);
      if (!unknown) recordUnconfirmedAttempt(key, false);
      setUnconfirmed(unknown);
      if (!unknown) setIssue(commandError(error, "저장에 실패했어요. 입력한 내용을 확인해 주세요."));
    } finally {
      setPending(false);
      lock.current = false;
    }
  }

  return (
    <EducationLayout title={title} backTo={backTo} backState={{ educationDraft: draft }} pending={pending || unconfirmed}>
      <section className="education-panel education-narrow" aria-label={title}>
        <dl className="education-rows">
          {decision ? (
            <>
              <div><dt>생각한 가격</dt><dd>{won(payload.priceWon)}</dd></div>
              <div><dt>내 선택</dt><dd>{decisionLabels[payload.choice]}</dd></div>
              <div><dt>선택한 이유</dt><dd>{payload.reason}</dd></div>
              <div><dt>공개 범위</dt><dd>내 기록</dd></div>
            </>
          ) : (
            <>
              <div><dt>목표 이름</dt><dd>{payload.title}</dd></div>
              <div><dt>목표 금액</dt><dd>{won(payload.targetWon)}</dd></div>
              <div><dt>이미 모은 돈</dt><dd>{won(payload.savedWon)}</dd></div>
              <div><dt>매주 모을 돈</dt><dd>{won(payload.weeklyWon)}</dd></div>
              {payload.targetDate && <div><dt>원하는 목표일</dt><dd>{educationDate(payload.targetDate)}</dd></div>}
              <div><dt>공개 범위</dt><dd>{payload.shared ? "보호자와 목표 공유" : "내 기록"}</dd></div>
            </>
          )}
        </dl>
        {issue && <p className="education-notice" role="alert">{issue}</p>}
        {unconfirmed && !pending && (
          <>
            <p className="education-notice" role="alert">저장 결과를 확인하지 못했어요. 같은 기록으로 다시 확인할 수 있어요.</p>
            <Link className="education-button" to={decision ? backTo : goalsPath}>저장된 기록 확인</Link>
          </>
        )}
        {pending && <p role="status">저장 결과를 확인 중이에요.</p>}
        <button type="button" className="education-button education-primary" onClick={save} disabled={pending}>
          {unconfirmed ? "같은 기록 다시 확인" : decision ? "선택과 이유 저장" : "저축 목표 저장"}
        </button>
      </section>
    </EducationLayout>
  );
}
