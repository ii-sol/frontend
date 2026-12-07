import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useSearchParams } from "react-router-dom";
import { LuCalendarDays, LuChevronLeft, LuChevronRight, LuList, LuPlus, LuWallet } from "react-icons/lu";
import styled from "styled-components";
import RegularAllowanceCard from "../../../components/Allowance/RegularAllowanceCard";
import { CommandButton, CommandIssue, CommandPanel, CommandSkeleton } from "../../../components/common/CommandPanel";
import EmptyState from "../../../components/common/EmptyState";
import { MoneyButton, MoneyCard, MoneyLink, MoneyStatus } from "../../../components/common/MoneyCard";
import { baseInstance } from "../../../services/api";
import { commandError, unwrapResponse, won } from "../../../services/command";
import { allowanceStatus, allowanceTime, allowanceTone, guardianName, requestsPath } from "./allowanceActivity";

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
      <AllowanceMenu aria-label="용돈 메뉴">
        <AllowanceLink className="primary" to="/allowance/irregular/create">
          <LuPlus aria-hidden="true" /> 용돈 요청하기
        </AllowanceLink>
        <AllowanceLink to={history ? "/allowance/history" : "/allowance/irregular/history"}>
          <LuList aria-hidden="true" /> {history ? "계좌 입출금 내역" : "요청 내역 전체 보기"}
        </AllowanceLink>
      </AllowanceMenu>
      {!history && <RegularAllowance childId={childId} />}
      <MoneyCard aria-label="내 용돈 요청">
        <h2>{history ? "보낸 요청" : "최근 진행 중인 요청"}</h2>
        {!current && <CommandSkeleton label="용돈 요청 조회 중" />}
        {current?.error && (
          <>
            <CommandIssue role="alert">{current.error}</CommandIssue>
            <CommandButton type="button" onClick={() => setRevision((value) => value + 1)}>다시 조회</CommandButton>
          </>
        )}
        {current?.rows && !rows.length && <EmptyState>{history ? "이 페이지에 용돈 요청이 없어요." : "진행 중인 최근 요청이 없어요."}</EmptyState>}
        {rows.length > 0 && <Activity aria-label="용돈 요청 목록">
          {rows.map((request) => (
            <li key={request.id}>
              <Link to={"/allowance/irregular/" + request.id} state={history ? { fromHistory: true, page } : undefined}>
                <span className="request-icon"><LuWallet aria-hidden="true" /></span>
                <div className="request-person">
                  <strong>{guardianName(family, request.parentId)}</strong>
                  <small>{allowanceTime(request.createdAt)}</small>
                </div>
                <div className="request-amount">
                  <strong>{won(request.amountWon)}</strong>
                  <MoneyStatus data-tone={allowanceTone(request.status)}>{allowanceStatus(request.status)}</MoneyStatus>
                </div>
                <LuChevronRight className="request-chevron" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </Activity>}
        {history && (page > 0 || current?.rows?.length === size) && (
          <Actions aria-label="요청 내역 페이지">
            <MoneyButton type="button" onClick={() => move(-1)} disabled={page === 0}><LuChevronLeft aria-hidden="true" />이전</MoneyButton>
            <span aria-live="polite">{page + 1}페이지</span>
            <MoneyButton type="button" onClick={() => move(1)} disabled={current?.rows?.length !== size}>다음<LuChevronRight aria-hidden="true" /></MoneyButton>
          </Actions>
        )}
      </MoneyCard>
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
    <MoneyCard aria-label="정기 용돈">
      <h2>정기 용돈</h2>
      {!current ? <CommandSkeleton label="정기 용돈 조회 중" /> : current.error ? (
        <CommandIssue role="status">{current.error}</CommandIssue>
      ) : <RegularAllowanceCard regularAllowance={current.value} />}
      <AllowanceLink className="schedule" to="/allowance/regular">
        <LuCalendarDays aria-hidden="true" /> 회차별 지급 확인 <LuChevronRight aria-hidden="true" />
      </AllowanceLink>
    </MoneyCard>
  );
}

const Actions = styled.nav`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 10px 16px;
`;

const AllowanceMenu = styled.nav`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;

  @media (max-width: 350px) { grid-template-columns: 1fr; }
`;

const AllowanceLink = styled(MoneyLink)`
  min-height: 48px;
  &.primary { background: #225d97; border-color: #225d97; color: #fff; }
  &.primary:hover { background: #174d82; }
  &.schedule { justify-content: flex-start; }
  &.schedule svg:last-child { margin-left: auto; }
`;

const Activity = styled.ul`
  display: grid;
  gap: 7px;
  padding: 0;
  margin: 0;
  list-style: none;
  a {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) minmax(0, auto) auto;
    align-items: center;
    gap: 7px;
    padding: 10px 9px;
    border: 1px solid #e0ecf7;
    border-radius: 13px;
    background: #f6fbff;
    color: #173b61;
    text-decoration: none;
    overflow-wrap: anywhere;
  }
  a:hover { border-color: #a9c7e1; background: #eaf5ff; }
  .request-icon { display: grid; place-items: center; width: 33px; height: 33px; border-radius: 10px; background: #e4f1fd; color: #285d92; }
  .request-person, .request-amount { display: grid; gap: 3px; min-width: 0; font-size: .875rem; }
  .request-amount { justify-items: end; text-align: right; font-variant-numeric: tabular-nums; }
  small { color: #496681; font-size: .75rem; }
  .request-chevron { width: 14px; color: #416b91; }

  @media (max-width: 350px) {
    a { grid-template-columns: minmax(0, 1fr) minmax(0, auto) auto; }
    .request-icon { display: none; }
  }
`;
