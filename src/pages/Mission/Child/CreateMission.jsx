import React, { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { setContent, setDueDate, setInitialState } from "../../../store/reducers/Mission/mission";
import styled from "styled-components";

import missionOptions from "~/assets/data/missionOptions.json";
import { missionList } from "~/assets/data/missionList.jsx";

import MissionMainImg from "~/assets/img/Mission/missionMain.svg";

import Header from "~/components/common/Header";
import ConfirmAction from "~/components/common/ConfirmAction";
import MissionDeadline from "../../../components/Mission/MissionDeadline.jsx";

const CreateMission = () => {
  const [selectedOption, setSelectedOption] = useState(missionOptions[0]);
  const navigate = useNavigate();
  const [confirmCancel, setConfirmCancel] = useState(false);

  const requestData = useSelector((state) => state.mission);
  const recommendations = useRef(null);
  const dispatch = useDispatch();

  const handleLeftClick = () => {
    navigate("/mission");
  };

  const handleRightClick = () => {
    setConfirmCancel(true);
  };

  const discardDraft = () => {
    dispatch(setInitialState());
    navigate("/mission");
  };

  const handleInputChange = (content) => {
    dispatch(setContent(content));
  };

  const handleOptionClick = (option) => {
    setSelectedOption(option);
  };

  const handleMissionCardClick = (content) => {
    dispatch(setContent(content));
    handleDismissMissionList();
  };

  const handleDismissMissionList = () => {
    recommendations.current.close();
  };

  const canContinue = Boolean(requestData.dueDate && requestData.content.trim());

  const filteredMissions = missionList.filter((mission) => mission.type === selectedOption.status);

  return (
    <Page>
      <Header onLeftClick={handleLeftClick} title="미션 요청" right="취소" onRightClick={handleRightClick} />
      <CreationPanel>
        <MissionPrompt>
          <h2>어떤 미션을 요청할까요?</h2>
          <img src={MissionMainImg} alt="" />
        </MissionPrompt>
        <InputHeading>
          <label htmlFor="mission-request-content">미션 내용</label>
          <button type="button" onClick={() => recommendations.current.showModal()}>추천 미션</button>
        </InputHeading>
        <MissionInput
          id="mission-request-content"
          placeholder="예: 저녁 식사 후 설거지하기"
          maxLength={20}
          onChange={(event) => handleInputChange(event.target.value)}
          value={requestData.content}
        />
        <MissionDeadline value={requestData.dueDate} onChange={(date) => dispatch(setDueDate(date))} />
        <NextButton type="button" onClick={() => navigate("/mission/amount")} disabled={!canContinue}>다음</NextButton>
      </CreationPanel>

      <RecommendationDialog ref={recommendations} aria-labelledby="mission-recommendation-title">
        <SheetTitle id="mission-recommendation-title">추천 미션</SheetTitle>
        <Recommendations>
          <MissionOptionWrapper role="group" aria-label="미션 분야">
            {missionOptions.map((option) => (
              <MissionOption key={option.status} type="button" aria-pressed={selectedOption.status === option.status}
                onClick={() => handleOptionClick(option)}>{option.label}</MissionOption>
            ))}
          </MissionOptionWrapper>
          <MissionCards>
            {filteredMissions.map((mission) => (
              <li key={mission.id}>
                <MissionCard type="button" onClick={() => handleMissionCardClick(mission.content)}>
                  <span>{mission.content}</span>
                  <img src={mission.img} alt="" />
                </MissionCard>
              </li>
            ))}
          </MissionCards>
        </Recommendations>
        <RecommendationFooter>
          <Create type="button" onClick={handleDismissMissionList}>직접 만들기</Create>
        </RecommendationFooter>
      </RecommendationDialog>

      <ConfirmAction open={confirmCancel} title="미션 작성을 취소할까요?"
        description="입력한 내용은 사라져요." cancelLabel="계속 작성" confirmLabel="작성 취소"
        onCancel={() => setConfirmCancel(false)} onConfirm={discardDraft} />
    </Page>
  );
};

export default CreateMission;

const Page = styled.main`
  width: min(100%, 520px);
  margin: 0 auto 24px;
`;

const CreationPanel = styled.section`
  display: grid;
  gap: 12px;
  padding: clamp(14px, 4vw, 22px);
  border: 1px solid #dfebf7;
  border-radius: 22px;
  background: #f8fbff;
  box-shadow: 0 10px 26px #2449790a;
`;

const MissionPrompt = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 76px;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  border-radius: 16px;
  background: linear-gradient(115deg, #eaf7ff, #f1ecfd);
  h2 { margin: 0; color: #17345d; font-size: clamp(17px, 5.5vw, 22px); line-height: 1.35; word-break: keep-all; }
  img { display: block; width: 100%; height: 68px; object-fit: contain; }
`;

const InputHeading = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #18365d;
  font-weight: 700;

  button {
    min-height: 44px;
    padding: 0 12px;
    border-radius: 10px;
    background: #edf4ff;
    color: #245bac;
    font-size: 14px;
  }
`;

const MissionInput = styled.textarea`
  box-sizing: border-box;
  width: 100%;
  min-height: 68px;
  padding: 12px;
  border: 1px solid #d5e2f3;
  border-radius: 14px;
  background: #fff;
  color: #18365d;
  font: inherit;
  resize: vertical;
`;

const NextButton = styled.button`
  min-height: 46px;
  border-radius: 12px;
  background: #245bac;
  color: #fff;
  font: inherit;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;

  &:hover:not(:disabled) { background: #1a488f; }
  &:disabled { background: #e7eef9; color: #546c8e; cursor: default; }
`;

const RecommendationDialog = styled.dialog`
  width: min(calc(100% - 28px), 590px);
  max-height: min(620px, 88dvh);
  margin: auto;
  padding: 0;
  border: 1px solid #dae8f7;
  border-radius: 22px;
  background: #fbfdff;
  color: #17345d;
  box-shadow: 0 20px 65px #1e3d6640;

  &[open] { display: grid; grid-template-rows: auto minmax(0, 1fr) auto; }
  &::backdrop { background: #142c4e70; }

  @media (max-width: 639px) {
    width: 100%;
    max-width: 100%;
    margin: auto 0 0;
    border-radius: 22px 22px 0 0;
  }
`;

const SheetTitle = styled.h2`
  margin: 0;
  padding: 16px 16px 0;
  color: #17345d;
  font-size: 20px;
`;

const Recommendations = styled.div`
  min-height: 0;
  padding: 12px 16px 14px;
  overflow-y: auto;
  overscroll-behavior: contain;
`;

const MissionOptionWrapper = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-bottom: 14px;
`;

const MissionOption = styled.button`
  min-height: 44px;
  padding: 7px 12px;
  border: 1px solid #dce8f6;
  border-radius: 12px;
  background: #f7faff;
  color: #315477;
  font: inherit;
  font-size: 14px;
  font-weight: 700;

  &[aria-pressed="true"] { background: #e4efff; color: #194b89; border-color: #a9c9f1; }
  &:hover { border-color: #a9c9f1; }
`;

const MissionCards = styled.ul`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 124px), 1fr));
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

const MissionCard = styled.button`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 35px;
  align-items: center;
  gap: 6px;
  width: 100%;
  height: 100%;
  min-height: 74px;
  padding: 10px;
  color: #244361;
  border: 1px solid #dce8f6;
  border-radius: 14px;
  background: #f5f9ff;
  text-align: left;
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.35;
  overflow-wrap: anywhere;

  &:hover { background: #e8f2ff; }
  img { display: block; width: 100%; height: 39px; object-fit: contain; }
`;

const RecommendationFooter = styled.div`
  padding: 10px 16px max(10px, env(safe-area-inset-bottom));
  border-top: 1px solid #e2ecf7;
`;

const Create = styled.button`
  display: block;
  width: min(100%, 260px);
  min-height: 44px;
  margin: auto;
  padding: 0 16px;
  border-radius: 11px;
  background: #e7f0ff;
  color: #245bac;
  font: inherit;
  font-weight: 700;

  &:hover { background: #d9e8fe; }
`;
