import React, { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { FiCheck } from "react-icons/fi";
import { styled } from "styled-components";
import { setChildSn, setParentSn, setInitialState } from "../../../store/reducers/Mission/mission";
import { createMissionRequest } from "../../../services/mission";
import { missionDeadlineLabel, missionDeadlineTimestamp } from "../../../components/Mission/missionDeadlineUtils.js";
import { normalizeNumber } from "../../../utils/normalizeNumber";
import * as S from "../../../styles/GlobalStyles";

import Header from "~/components/common/Header";
import CharacterImage from "~/assets/img/common/character/character_sol.svg";
import availableProfiles from "../../../assets/data/profileImages";

function memberId(value) {
  return (typeof value === "number" || typeof value === "string") && /^\d{10}$/.test(String(value)) && Number(value) >= 1000000000
    ? Number(value)
    : null;
}

const CreateMissionMember = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const requestData = useSelector((state) => state.mission);
  const familyInfo = useSelector((state) => state.user.userInfo.familyInfo) || [];
  const childSn = memberId(useSelector((state) => state.user.userInfo.sn));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const submission = useRef(false);

  const parents = familyInfo.filter((member) => memberId(member?.sn) !== null);
  const selectedParentSn = memberId(requestData.parentSn);
  const selectedParent = parents.find((member) => memberId(member.sn) === selectedParentSn);
  const dueDate = missionDeadlineTimestamp(requestData.dueDate);
  const content = requestData.content.trim();
  const price = Number(requestData.price);
  const hasDraft = dueDate !== undefined && content && Number.isInteger(price) && price > 0;

  const goBack = () => {
    if (!submission.current) navigate("/mission/amount");
  };

  const cancel = () => {
    if (!submission.current && window.confirm("정말 취소하시겠습니까?")) {
      dispatch(setInitialState());
      navigate("/mission");
    }
  };

  const handleNext = async () => {
    if (submission.current || !selectedParent || !childSn || !hasDraft) return;
    submission.current = true;
    setSubmitting(true);
    setError("");

    try {
      const result = await createMissionRequest({ childSn, parentsSn: selectedParentSn, dueDate, price, content });
      if (!result?.id) throw new Error("Missing mission receipt");
      dispatch(setChildSn(childSn));
      navigate("/mission/complete");
    } catch (requestError) {
      const message = requestError.response?.data?.error?.message;
      setError(typeof message === "string" && message ? message : "미션 요청을 완료하지 못했어요. 잠시 후 다시 시도해 주세요.");
      submission.current = false;
      setSubmitting(false);
    }
  };

  return (
    <S.Container>
      <Header left="<" onLeftClick={goBack} title="미션" right="취소" onRightClick={cancel} />
      <RequestSection>
        <S.Question>누구에게 미션을 요청할까요?</S.Question>
        {hasDraft && (
          <Summary>
            <strong>{content}</strong>
            <span>{normalizeNumber(price)}원</span>
            <small>{missionDeadlineLabel(requestData.dueDate)}</small>
          </Summary>
        )}
        {parents.length ? (
          <MemberRows aria-label="연결된 보호자">
            {parents.map((member) => {
              const id = memberId(member.sn);
              const profile = availableProfiles.find((item) => Number(item.id) === Number(member.profileId));
              const selected = id === selectedParentSn;

              return (
                <MemberRow
                  key={id}
                  type="button"
                  aria-pressed={selected}
                  disabled={submitting}
                  onClick={() => {
                    dispatch(setParentSn(id));
                    setError("");
                  }}
                >
                  <img src={profile?.src ?? CharacterImage} alt="" />
                  <span>
                    <strong>{member.name}</strong>
                    <small>보호자</small>
                  </span>
                  <Check aria-hidden="true">{selected && <FiCheck />}</Check>
                </MemberRow>
              );
            })}
          </MemberRows>
        ) : (
          <Feedback>연결된 보호자가 없어요. 보호자를 연결한 뒤 미션을 요청할 수 있어요.</Feedback>
        )}
        {!hasDraft && <Feedback>이전 단계에서 미션 내용, 금액, 완료일을 확인해 주세요.</Feedback>}
        {error && <Feedback role="alert">{error}</Feedback>}
        <RequestButton type="button" onClick={handleNext} disabled={!selectedParent || !childSn || !hasDraft || submitting}>
          {submitting ? "요청하는 중…" : "요청하기"}
        </RequestButton>
      </RequestSection>
    </S.Container>
  );
};

export default CreateMissionMember;

const RequestSection = styled.section`
  display: grid;
  gap: 16px;
  width: min(100%, 520px);
  margin: 0 auto 28px;
`;

const Summary = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 4px 12px;
  padding: 12px 14px;
  border-radius: 12px;
  background: #f1f6ff;
  color: #18365d;
  overflow-wrap: anywhere;

  span { color: #245bac; font-weight: 700; }
  small { color: #526985; }
`;

const MemberRows = styled.div`
  display: grid;
  gap: 10px;
`;

const MemberRow = styled.button`
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 66px;
  padding: 8px 12px;
  border: 1px solid #d5e2f3;
  border-radius: 14px;
  background: #fff;
  color: #18365d;
  text-align: start;
  cursor: pointer;

  &:hover { background: #f7faff; border-color: #95b4e0; }
  &[aria-pressed="true"] { background: #edf4ff; border-color: #6492ce; }
  &:focus-visible { outline: 2px solid #245bac; outline-offset: 2px; }
  &:disabled { cursor: default; }

  img { width: 44px; height: 44px; object-fit: contain; border-radius: 50%; background: #eef4ff; }
  strong, small { display: block; overflow-wrap: anywhere; }
  small { color: #526985; }
`;

const Check = styled.span`
  display: grid;
  flex: 0 0 24px;
  height: 24px;
  margin-inline-start: auto;
  place-items: center;
  border: 1px solid #8aa3c7;
  border-radius: 50%;

  button[aria-pressed="true"] & { border-color: #245bac; background: #245bac; color: #fff; }
`;

const Feedback = styled.p`
  margin: 0;
  padding: 12px 14px;
  border-radius: 12px;
  background: #f1f6ff;
  color: #425778;

  &[role="alert"] { background: #fff1ef; color: #9b2d25; }
`;

const RequestButton = styled.button`
  min-height: 46px;
  border-radius: 12px;
  background: #245bac;
  color: #fff;
  font-weight: 700;
  cursor: pointer;

  &:focus-visible { outline: 2px solid #245bac; outline-offset: 2px; }
  &:disabled { background: #e7eef9; color: #546c8e; cursor: default; }
`;
