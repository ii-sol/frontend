import React, { useEffect, useState } from "react";
import { LuArrowLeft, LuChevronRight, LuPlus } from "react-icons/lu";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import styled from "styled-components";
import { CommandIssue } from "../../../components/common/CommandPanel";
import { missionDateFromApi, missionStatusNames } from "../../../components/Mission/missionDeadlineUtils";
import { commandError, won } from "../../../services/command";
import { fetchOngoingMissions, fetchPendingMissions } from "../../../services/mission";
import MissionMain from "~/assets/img/Mission/missionMain.svg";

export default function Mission() {
  const user = useSelector((state) => state.user.userInfo);
  const owner = user?.sn;
  const family = user?.familyInfo ?? [];
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const current = result?.owner === owner && result.revision === revision ? result : null;

  useEffect(() => {
    if (!owner) return;
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([fetchPendingMissions(signal), fetchOngoingMissions(signal)]).then(([pending, ongoing]) => {
      if (!Array.isArray(pending) || !Array.isArray(ongoing)) throw new Error("Invalid mission list");
      if (!signal.aborted) setResult({ owner, revision, pending, ongoing });
    }).catch((error) => {
      if (!signal.aborted) setResult({ owner, revision, error: commandError(error, "미션을 불러오지 못했어요.") });
    });
    return () => controller.abort();
  }, [owner, revision]);

  return (
    <Page>
      <Link className="isol-back-link" to="/"><LuArrowLeft aria-hidden="true" />홈으로</Link>
      <Hero>
        <div>
          <h1>미션</h1>
          <nav aria-label="미션 메뉴">
            <Link to="/mission/create"><LuPlus aria-hidden="true" /> 미션 요청하기</Link>
            <Link to="/mission/history">지난 미션</Link>
          </nav>
        </div>
        <img src={MissionMain} alt="" />
      </Hero>
      {!current && (
        <section className="isol-skeleton" role="status" aria-label="미션 목록을 불러오는 중" aria-busy="true">
          <Placeholder className="isol-skeleton-line" />
          <Placeholder className="isol-skeleton-line" />
        </section>
      )}
      {current?.error && (
        <section>
          <CommandIssue role="alert">{current.error}</CommandIssue>
          <button className="isol-back-link" type="button" onClick={() => setRevision((value) => value + 1)}>다시 조회</button>
        </section>
      )}
      {current?.pending && (
        <Board>
          <MissionGroup title="받은 미션" rows={current.pending.filter((item) => item.status === 2)} family={family}
            emptyLabel="새로운 미션이 없어요." />
          <MissionGroup title="보낸 미션" rows={current.pending.filter((item) => item.status === 1)} family={family}
            emptyLabel="응답을 기다리는 미션이 없어요." />
          <MissionGroup title="진행 중인 미션" rows={current.ongoing.filter((item) => item.status === 3 || item.status === 6)}
            family={family} emptyLabel="진행 중인 미션이 없어요." />
        </Board>
      )}
    </Page>
  );
}

function MissionGroup({ title, rows, family, emptyLabel }) {
  return (
    <Group aria-label={title}>
      <h2>{title}</h2>
      {rows.length ? (
        <ul>
          {rows.toReversed().map((item) => {
            const parent = family.find((member) => String(member.sn) === String(item.parentsSn));
            const path = item.status === 1 ? "/mission/request/send/"
              : item.status === 2 ? "/mission/request/receive/" : "/mission/";
            return (
              <li key={item.id}>
                <Link to={path + item.id} aria-label={item.content + " 상세"}>
                  <span>
                    <strong>{item.content}</strong>
                    <small>{parent?.name || "보호자"} · {missionDateFromApi(item.dueDate)}</small>
                  </span>
                  <span>
                    <strong>{won(item.price)}</strong>
                    <small>{missionStatusNames[item.status]}</small>
                  </span>
                  <LuChevronRight aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : <p>{emptyLabel}</p>}
    </Group>
  );
}

const Page = styled.main`
  display: grid;
  gap: 14px;
  width: min(100%, 950px);
  margin: 0 auto 24px;
  color: #193e6e;
`;

const Hero = styled.header`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: clamp(12px, 3vw, 24px);
  border: 1px solid #d8ebfb;
  border-radius: 24px;
  background: linear-gradient(115deg, #e4f4ff, #eeedff);

  h1 { font-size: clamp(26px, 7vw, 38px); font-weight: 780; margin-bottom: 10px; }
  nav { display: flex; flex-wrap: wrap; gap: 8px; }
  a {
    display: inline-flex;
    gap: 5px;
    align-items: center;
    min-height: 44px;
    padding: 7px 12px;
    border-radius: 12px;
    background: #fff;
    color: #244c85;
    text-decoration: none;
    font-size: 14px;
    font-weight: 680;
  }
  a:first-child { background: #285ca9; color: #fff; }
  img { width: clamp(72px, 20vw, 145px); height: auto; flex: none; }
`;

const Board = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;

  > section:last-child { grid-column: 1 / -1; }
  @media (max-width: 640px) { grid-template-columns: minmax(0, 1fr); }
`;

const Group = styled.section`
  min-width: 0;
  padding: clamp(12px, 3vw, 20px);
  border: 1px solid #e0edf9;
  border-radius: 20px;
  background: #fdfeff;

  h2 { margin-bottom: 10px; font-size: 17px; font-weight: 740; }
  p { color: #526985; font-size: 14px; }
  li + li { margin-top: 7px; }
  a {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 7px;
    min-height: 62px;
    padding: 8px 10px;
    border-radius: 11px;
    background: #edf6ff;
    color: #193e6e;
    text-decoration: none;
    overflow-wrap: anywhere;
  }
  a:hover { background: #e4f0ff; }
  a span:nth-child(2) { text-align: right; }
  strong { display: block; font-size: 14px; font-weight: 700; }
  small { display: block; color: #4c6688; font-size: 12px; }
`;

const Placeholder = styled.div`
  --isol-line-height: 66px;
  & + & { margin-top: 10px; }
`;
