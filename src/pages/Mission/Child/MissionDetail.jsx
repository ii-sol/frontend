import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { LuList } from "react-icons/lu";
import { useSelector } from "react-redux";
import styled from "styled-components";
import Header from "../../../components/common/Header";
import { CommandIssue, CommandLink } from "../../../components/common/CommandPanel";
import { missionDateFromApi, missionStatusLabel } from "../../../components/Mission/missionDeadlineUtils";
import { acceptMissionRequest, fetchMissionDetail } from "../../../services/mission";
import { commandError, won } from "../../../services/command";
import Sol from "~/assets/img/common/sdamSol.svg";

export default function MissionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const parents = useSelector((state) => state.user.userInfo?.familyInfo ?? []);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const [pending, setPending] = useState(false);
  const [decision, setDecision] = useState(null);
  const [issue, setIssue] = useState("");
  const inFlight = useRef(false);
  const current = result?.id === id && result.revision === revision ? result : null;
  const mission = current?.mission;
  const accepting = mission?.status === 2;
  const active = mission?.status === 3;
  const parentName = parents.find((parent) => String(parent.sn) === String(mission?.parentsSn))?.name ?? "보호자";

  useEffect(() => {
    const controller = new AbortController();
    fetchMissionDetail(id, controller.signal).then((data) => {
      if (!data?.id || String(data.id) !== id) throw new Error("Invalid mission response");
      if (!controller.signal.aborted) setResult({ id, revision, mission: data });
    }).catch((error) => {
      if (!controller.signal.aborted) setResult({ id, revision, error: commandError(error, "미션을 불러오지 못했어요.") });
    });
    return () => controller.abort();
  }, [id, revision]);

  async function answer(choice) {
    if (inFlight.current || !(accepting || active)) return;
    inFlight.current = true;
    setPending(true);
    setIssue("");
    try {
      await acceptMissionRequest({
        id: mission.id, childSn: mission.childSn, parentsSn: mission.parentsSn, answer: choice,
      });
      navigate("/mission");
    } catch (error) {
      setIssue(commandError(error, "응답을 저장하지 못했어요. 잠시 후 다시 시도해 주세요."));
      inFlight.current = false;
      setPending(false);
    }
  }

  return (
    <Page>
      <Header title="미션 상세" onLeftClick={pending ? undefined : () => navigate("/mission")} />
      {!current && (
        <Card className="isol-skeleton" role="status" aria-label="미션을 불러오는 중" aria-busy="true">
          <div className="isol-skeleton-line" style={{ "--isol-line-width": "45%", "--isol-line-height": "24px" }} />
          <div className="isol-skeleton-line" />
          <div className="isol-skeleton-line" style={{ "--isol-line-width": "65%" }} />
        </Card>
      )}
      {current?.error && (
        <Card>
          <CommandIssue role="alert">{current.error}</CommandIssue>
          <button className="isol-back-link" type="button" onClick={() => setRevision((value) => value + 1)}>다시 조회</button>
        </Card>
      )}
      {mission && (
        <Card aria-labelledby="mission-content-title">
          <Heading>
            <div>
              <span>{missionStatusLabel(mission)}</span>
              <h2 id="mission-content-title">{mission.content}</h2>
            </div>
            <img src={Sol} alt="" />
          </Heading>
          <Facts>
            <div><dt>보호자</dt><dd>{parentName}</dd></div>
            <div><dt>약속한 보상</dt><dd>{won(mission.price)}</dd></div>
            <div><dt>완료일</dt><dd>{missionDateFromApi(mission.dueDate)}</dd></div>
          </Facts>
          {["PENDING", "FAILED"].includes(mission.rewardStatus) && <Review>
            <p>{mission.rewardStatus === "PENDING" ? "네 용돈 계좌에 보상을 보내고 있어요." : "보호자가 보상 지급을 다시 확인할 수 있어요."}</p>
            <button className="isol-back-link" type="button" onClick={() => setRevision((value) => value + 1)}>보상 상태 확인</button>
          </Review>}
          {mission.rewardStatus === "PAID" && <CommandLink to="/account/history">
            <LuList aria-hidden="true" size={16} /> 입출금 내역
          </CommandLink>}
          {issue && <CommandIssue role="alert">{issue}</CommandIssue>}
          {accepting && (
            <Actions>
              <button type="button" disabled={pending} onClick={() => answer(false)}>거절</button>
              <button type="button" disabled={pending} onClick={() => answer(true)}>
                {pending ? "처리 중…" : "수락"}
              </button>
            </Actions>
          )}
          {active && (decision === null ? <Actions>
            <button type="button" onClick={() => setDecision(false)}>그만하기</button>
            <button type="button" onClick={() => setDecision(true)}>완료하기</button>
          </Actions> : <Review aria-labelledby="mission-action-heading">
            <h3 id="mission-action-heading">{decision ? "미션을 완료했나요?" : "미션을 그만할까요?"}</h3>
            {decision && <p>보호자에게 완료 확인 요청을 보내요.</p>}
            <Actions>
              <button type="button" disabled={pending} onClick={() => setDecision(null)}>돌아가기</button>
              <button type="button" disabled={pending} onClick={() => answer(decision)}>
                {pending ? "처리 중…" : decision ? "완료 요청 보내기" : "미션 그만하기"}
              </button>
            </Actions>
          </Review>)}
        </Card>
      )}
    </Page>
  );
}

const Page = styled.main`
  width: min(100%, 540px);
  margin: 0 auto 24px;
`;

const Card = styled.section`
  display: grid;
  gap: 16px;
  padding: clamp(15px, 4vw, 23px);
  border: 1px solid #d5e8f8;
  border-radius: 24px;
  background: #fafdff;
  color: #17386a;
`;

const Heading = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  span { color: #39639a; font-size: 14px; font-weight: 650; }
  h2 { font-size: clamp(21px, 6vw, 28px); font-weight: 750; overflow-wrap: anywhere; }
  img { width: clamp(52px, 17vw, 84px); flex: none; }
`;

const Facts = styled.dl`
  display: grid;
  gap: 8px;
  padding: 12px 14px;
  border-radius: 15px;
  background: #eaf5ff;
  font-size: 15px;

  > div { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 14px; }
  dt { color: #3a5882; }
  dd { font-weight: 680; margin: 0; overflow-wrap: anywhere; }
`;

const Actions = styled.div`
  display: grid;
  grid-template-columns: minmax(80px, 1fr) minmax(0, 2fr);
  gap: 8px;

  button {
    min-height: 48px;
    padding: 8px;
    border-radius: 14px;
    background: #eaf5ff;
    color: #285389;
    font-weight: 700;
  }
  button:last-child { background: #285ca9; color: #fff; }
  button:disabled { opacity: .65; }
`;

const Review = styled.section`
  display: grid;
  gap: 9px;
  padding: 13px;
  border: 1px solid #d7e7f5;
  border-radius: 15px;
  background: #f1f7ff;
  h3 { font-weight: 740; }
  p { color: #3a5882; font-size: .9rem; }
`;
