import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { setContent, setDueDate, setInitialState } from "../../../store/reducers/Mission/mission";
import tw from "twin.macro";
import styled from "styled-components";
import * as S from "../../../styles/GlobalStyles";
import { BottomSheet } from "react-spring-bottom-sheet";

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
  const [openMissionList, setOpenMissionList] = useState(false);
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
    setOpenMissionList(false);
  };

  const canContinue = Boolean(requestData.dueDate && requestData.content.trim());

  const filteredMissions = missionList.filter((mission) => mission.type === selectedOption.status);

  return (
    <S.Container>
      <Header left={"<"} onLeftClick={handleLeftClick} title={"미션"} right={"취소"} onRightClick={handleRightClick} />
      <CreationPanel>
        <S.Question>어떤 미션을 요청할까요?</S.Question>
        <Img src={MissionMainImg} alt="" />
        <InputHeading>
          <label htmlFor="mission-request-content">미션 내용</label>
          <button type="button" onClick={() => setOpenMissionList(true)}>추천 미션</button>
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

      <BottomSheet open={openMissionList} onDismiss={handleDismissMissionList}>
        <div style={{ height: "82vh", padding: "0 30px 30px 30px" }}>
          <S.Question>미션함</S.Question>
          <MissionOptionWrapper>
            {missionOptions.map((option) => (
              <MissionOption key={option.status} type="button" aria-pressed={selectedOption?.status === option.status} onClick={() => handleOptionClick(option)}>
                {option.label}
              </MissionOption>
            ))}
          </MissionOptionWrapper>
          <S.CardContainer tw="m-1">
            {filteredMissions.map((mission) => (
              <MissionCard type="button" key={mission.id} onClick={() => handleMissionCardClick(mission.content)}>
                <MissionContent>{mission.content}</MissionContent>
                <MissionImage src={mission.img} alt={mission.content} $special={mission.id === 8 || mission.id === 20} />
              </MissionCard>
            ))}
          </S.CardContainer>
          <Create type="button" onClick={handleDismissMissionList}>직접 만들기</Create>
        </div>
      </BottomSheet>

      <ConfirmAction open={confirmCancel} title="미션 작성을 취소할까요?"
        description="입력한 내용은 사라져요." cancelLabel="계속 작성" confirmLabel="작성 취소"
        onCancel={() => setConfirmCancel(false)} onConfirm={discardDraft} />
    </S.Container>
  );
};

export default CreateMission;

const CreationPanel = styled.section`
  display: grid;
  gap: 12px;
  width: min(100%, 520px);
  margin: 0 auto 24px;
`;

const Img = styled.img`
  width: clamp(84px, 25vw, 124px);
  height: auto;
  justify-self: center;
`;

const InputHeading = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #18365d;
  font-weight: 700;

  button {
    min-height: 40px;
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
  background: #f7faff;
  color: #18365d;
  font: inherit;
  resize: vertical;
`;

const NextButton = styled.button`
  min-height: 46px;
  border-radius: 12px;
  background: #245bac;
  color: #fff;
  font-weight: 700;
  cursor: pointer;

  &:disabled { background: #e7eef9; color: #546c8e; cursor: default; }
`;

const MissionOptionWrapper = styled.div`
  ${tw`flex gap-3 my-7 overflow-x-auto`}
`;

const MissionOption = styled.button`
  ${tw`px-4 py-2 rounded-[15px] font-bold border-none whitespace-nowrap`}
  filter: drop-shadow(0px 0px 2px rgba(151, 178, 221, 0.40));

  &[aria-pressed="true"] { ${tw`bg-[#CDE1FF] text-[#154B9B]`} }
  &[aria-pressed="false"] { ${tw`bg-[#F5F5F5] text-[#000]`} }
`;

const MissionCard = styled.button`
  ${tw`
    flex
    flex-col
    justify-between
    p-5
    gap-1
    relative
  `}
  font-size: 18px;
  width: 143px;
  height: 120px;
  border-radius: 15px;
  box-shadow: 0px 0px 15px 0px rgba(151, 178, 221, 0.4);
  cursor: pointer;
  position: relative;
`;

const MissionContent = styled.div`
  ${tw`text-lg font-bold text-left`}
`;

const Create = styled.button`
  position: fixed;
  left: 50%;
  transform: translate(-50%, 0);
  bottom: 15px;
  min-height: 44px;
  padding: 0 16px;
  border-radius: 10px;
  background: #e7f0ff;
  color: #245bac;
  font-weight: 700;
`;

const MissionImage = styled.img`
  position: absolute;
  right: 10px;
  bottom: 10px;
  width: ${({ $special }) => ($special ? "auto" : "40%")};
  height: ${({ $special }) => ($special ? "55%" : "auto")};
  object-fit: cover;
`;
