import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Header from "../../components/Investment/Header";
import { baseInstance } from "../../services/api";
import { commandError, unwrapResponse } from "../../services/command";
import { localTime } from "./simulation/paperFormat";
import "./simulation/PaperInvest.css";

const statuses = { 1: "대기", 3: "승인", 4: "체결", 5: "거절" };

export default function SuggestionDetail() {
  const { id } = useParams();
  const valid = /^\d{1,10}$/.test(id) && Number(id) > 0 && Number(id) <= 2147483647;
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const current = result?.id === id && result.revision === revision ? result : null;

  useEffect(() => {
    if (!valid) return;
    const controller = new AbortController();
    baseInstance.get("/proposal/invest/" + id, { signal: controller.signal })
      .then(unwrapResponse)
      .then((data) => {
        if (String(data?.requestProposal?.id) !== id) throw new Error("Invalid proposal response");
        if (!controller.signal.aborted) setResult({ id, revision, data });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ id, revision, error: commandError(error, "이전 투자 제안을 불러오지 못했어요.") });
      });
    return () => controller.abort();
  }, [id, revision, valid]);

  const proposal = current?.data?.requestProposal;
  const answer = current?.data?.responseProposal;

  return (
    <main className="paper-shell">
      <Header title="이전 투자 제안" type="none" />
      <section className="paper-card">
        {!valid && <p role="alert">제안 번호를 확인해 주세요.</p>}
        {valid && !current && <div className="isol-skeleton" role="status" aria-label="제안 조회 중" aria-busy="true">
          <div className="isol-skeleton-line" style={{ "--isol-line-width": "75%" }} />
        </div>}
        {current?.error && <>
          <p role="alert">{current.error}</p>
          <button className="isol-back-link" type="button" onClick={() => setRevision((value) => value + 1)}>다시 조회</button>
        </>}
        {proposal && (
          <>
            <h2>{proposal.ticker}</h2>
            <p className="paper-muted">{proposal.tradingCode === 1 ? "매수" : "매도"} {proposal.quantity}주 · {statuses[proposal.status] ?? "이전 기록"}</p>
            <section>
              <h3>제안 메시지</h3>
              <p>{proposal.message || "등록된 메시지가 없어요."}</p>
              <p className="paper-muted">{localTime(proposal.createDate)}</p>
            </section>
            {answer && <section>
              <h3>보호자 응답</h3>
              <p>{answer.message || "등록된 메시지가 없어요."}</p>
              <p className="paper-muted">{localTime(answer.createDate)}</p>
            </section>}
          </>
        )}
      </section>
    </main>
  );
}
