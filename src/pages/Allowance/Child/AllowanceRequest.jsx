import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useSearchParams } from "react-router-dom";
import styled from "styled-components";
import RegularAllowanceCard from "../../../components/Allowance/RegularAllowanceCard";
import { CommandButton, CommandIssue, CommandPanel } from "../../../components/common/CommandPanel";
import { baseInstance } from "../../../services/api";
import { commandError, unwrapResponse, won } from "../../../services/command";
import { allowanceStatus, allowanceTime, requestsPath } from "./allowanceActivity";

const size = 20;

export default function AllowanceRequest({ history = false }) {
  const [params, setParams] = useSearchParams();
  const childId = useSelector((state) => state.user.userInfo?.sn);
  const family = useSelector((state) => state.user.userInfo?.familyInfo);
  const pageParam = params.get("page");
  const page = history && /^\d{1,6}$/.test(pageParam) ? Number(pageParam) : 0;
  const [revision, setRevision] = useState(0);
  const [activity, setActivity] = useState(null);
  const current = activity?.page === page && activity?.revision === revision && activity?.childId === childId ? activity : null;
  const rows = (current?.rows || []).filter((row) => history || [1, 7, 8].includes(row.status));

  useEffect(() => {
    if (!childId) return;
    const controller = new AbortController();
    baseInstance.get(requestsPath, { params: { page, size }, signal: controller.signal })
      .then(unwrapResponse)
      .then((list) => {
        if (!Array.isArray(list)) throw new Error("Invalid activity response");
        if (!controller.signal.aborted) setActivity({ childId, page, revision, rows: list });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setActivity({ childId, page, revision, error: commandError(error, "용돈 요청을 불러오지 못했어요.") });
      });
    return () => controller.abort();
  }, [childId, page, revision]);

  function move(offset) {
    const next = page + offset;
    setParams(next > 0 ? { page: String(next) } : {});
  }

  return (
    <CommandPanel backTo={history ? "/allowance/irregular" : "/"} title={history ? "용돈 요청 내역" : "용돈 조르기"}>
      {!history && <RegularAllowance childId={childId} />}
      <Actions aria-label="용돈 메뉴">
        <Link to="/allowance/irregular/create">용돈 요청하기</Link>
        {history ? <Link to="/allowance/history">계좌 입출금 내역</Link> : <Link to="/allowance/irregular/history">요청 내역 전체 보기</Link>}
      </Actions>
      <section aria-label="내 용돈 요청">
        <h2>{history ? "보낸 요청" : "최근 진행 중인 요청"}</h2>
        {!current && <p role="status">요청을 불러오고 있어요.</p>}
        {current?.error && (
          <>
            <CommandIssue role="alert">{current.error}</CommandIssue>
            <CommandButton type="button" onClick={() => setRevision((value) => value + 1)}>다시 조회</CommandButton>
          </>
        )}
        {current?.rows && !rows.length && <p>{history ? "이 페이지에 용돈 요청이 없어요." : "진행 중인 최근 요청이 없어요."}</p>}
        <Activity>
          {rows.map((request) => (
            <li key={request.id}>
              <Link to={"/allowance/irregular/" + request.id} state={history ? { fromHistory: true, page } : undefined}>
                <span>{family?.find((member) => member.sn === request.parentId)?.name ?? "보호자"}</span>
                <strong>{won(request.amountWon)}</strong>
                <span>{allowanceStatus(request.status)}</span>
                <small>{allowanceTime(request.createdAt)}</small>
              </Link>
            </li>
          ))}
        </Activity>
        {history && (
          <Actions aria-label="요청 내역 페이지">
            <CommandButton type="button" onClick={() => move(-1)} disabled={page === 0}>이전</CommandButton>
            <span>{page + 1}페이지</span>
            <CommandButton type="button" onClick={() => move(1)} disabled={current?.rows?.length !== size}>다음</CommandButton>
          </Actions>
        )}
      </section>
    </CommandPanel>
  );
}

function RegularAllowance({ childId }) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!childId) return;
    const controller = new AbortController();
    baseInstance.get("/allowance/monthly", { signal: controller.signal })
      .then(({ data }) => {
        if (data?.success !== true) throw new Error("Invalid regular allowance response");
        if (!controller.signal.aborted) setResult({ childId, value: data.response });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ childId, error: "정기 용돈을 불러오지 못했어요." });
      });
    return () => controller.abort();
  }, [childId]);

  const current = result?.childId === childId ? result : null;
  return (
    <section aria-label="정기 용돈">
      <h2>정기 용돈</h2>
      {!current ? <p role="status">정기 용돈 조회 중이에요.</p> : current.error ? (
        <CommandIssue role="status">{current.error}</CommandIssue>
      ) : <RegularAllowanceCard regularAllowance={current.value} />}
      <Link to="/allowance/regular">회차별 지급 확인</Link>
    </section>
  );
}

const Actions = styled.nav`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 16px;
`;

const Activity = styled.ul`
  list-style: none;
  padding: 0;
  margin: 8px 0;
  li + li { margin-top: 8px; }
  a {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: baseline;
    gap: 4px 12px;
    background: #f5f8fc;
    padding: 10px;
    border: 1px solid #dce6f3;
    border-radius: 8px;
    text-decoration: none;
    font-size: 14px;
    overflow-wrap: anywhere;
  }
  small { color: #536782; }
  strong, small { text-align: right; }
`;
