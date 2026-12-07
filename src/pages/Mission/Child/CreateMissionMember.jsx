import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { FiCheck } from "react-icons/fi";
import { styled } from "styled-components";
import { setChildSn, setParentSn, setInitialState } from "../../../store/reducers/Mission/mission";
import { createMissionRequest } from "../../../services/mission";
import { fetchFamilyInfo } from "../../../services/user";
import { commandError } from "../../../services/command";
import { missionDeadlineLabel, missionDeadlineTimestamp } from "../../../components/Mission/missionDeadlineUtils.js";
import { normalizeNumber } from "../../../utils/normalizeNumber";
import * as S from "../../../styles/GlobalStyles";

import Header from "~/components/common/Header";
import ConfirmAction from "~/components/common/ConfirmAction";
import CharacterImage from "~/assets/img/common/character/character_sol.svg";
import availableProfiles from "../../../assets/data/profileImages";

function memberId(value) {
  const id = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

const CreateMissionMember = () => {
  const navigate = useNavigate();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const dispatch = useDispatch();
  const requestData = useSelector((state) => state.mission);
  const childSn = memberId(useSelector((state) => state.user.userInfo?.sn));
  const [familyResult, setFamilyResult] = useState(null);
  const [revision, setRevision] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const submission = useRef(false);

  const family = familyResult?.childSn === childSn && familyResult?.revision === revision ? familyResult : null;
  const parents = family?.members ?? [];
  const selectedParentSn = memberId(requestData.parentSn);
  const selectedParent = parents.find((member) => memberId(member.sn) === selectedParentSn);
  const dueDate = missionDeadlineTimestamp(requestData.dueDate);
  const content = requestData.content.trim();
  const price = Number(requestData.price);
  const hasDraft = dueDate !== undefined && content && Number.isInteger(price) && price > 0;

  useEffect(() => {
    if (!childSn) return;
    const controller = new AbortController();
    const { signal } = controller;
    fetchFamilyInfo(signal).then((data) => {
      if (data?.success !== true || !Array.isArray(data.response)) {
        throw new Error("Invalid family response");
      }
      const members = data.response.map((member) => ({ ...member, sn: memberId(member?.sn) }));
      if (members.some((member) => member.sn === null)) throw new Error("Invalid family member");
      if (!signal.aborted) setFamilyResult({ childSn, revision, members });
    }).catch(() => {
      if (!signal.aborted) setFamilyResult({ childSn, revision, failed: true });
    });
    return () => controller.abort();
  }, [childSn, revision]);

  const goBack = () => {
    if (!submission.current) navigate("/mission/amount");
  };

  const cancel = () => {
    if (!submission.current) setConfirmCancel(true);
  };

  const discardDraft = () => {
    dispatch(setInitialState());
    navigate("/mission");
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
      navigate("/mission/complete", { state: { parentName: selectedParent.name } });
    } catch (requestError) {
      setError(commandError(requestError, "미션 요청을 완료하지 못했어요. 잠시 후 다시 시도해 주세요."));
      if (requestError.response?.status === 403) setRevision((value) => value + 1);
      submission.current = false;
      setSubmitting(false);
    }
  };

  return (
    <S.Container>
      <Header left="<" onLeftClick={goBack} title="미션" right="취소" onRightClick={cancel} />
      <RequestSection>
        <RecipientHeading>
          <h2>누구에게 미션을 요청할까요?</h2>
          <img src={CharacterImage} alt="" />
        </RecipientHeading>
        {hasDraft && (
          <Summary>
            <strong>{content}</strong>
            <span>{normalizeNumber(price)}원</span>
            <small>{missionDeadlineLabel(requestData.dueDate)}</small>
          </Summary>
        )}
        {!childSn && <Feedback role="alert">자녀 계정 정보를 확인할 수 없어요. 다시 로그인해 주세요.</Feedback>}
        {childSn && !family && <Feedback role="status">연결된 보호자를 확인하고 있어요.</Feedback>}
        {family?.failed && (
          <FamilyNotice>
            <Feedback role="alert">보호자 목록을 불러오지 못했어요.</Feedback>
            <button type="button" className="isol-back-link" onClick={() => setRevision((value) => value + 1)}>다시 조회</button>
          </FamilyNotice>
        )}
        {parents.length > 0 && (
          <MemberRows aria-label="연결된 보호자">
            {parents.map((member) => {
              const id = member.sn;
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
        )}
        {family?.members?.length === 0 && (
          <FamilyNotice>
            <Feedback>연결된 보호자가 없어요. 보호자를 연결한 뒤 미션을 요청할 수 있어요.</Feedback>
            <Link className="isol-back-link" to="/mypage/member" state={{ returnToMission: true }}>보호자 연결하기</Link>
          </FamilyNotice>
        )}
        {!hasDraft && <Feedback>이전 단계에서 미션 내용, 금액, 완료일을 확인해 주세요.</Feedback>}
        {error && <Feedback role="alert">{error}</Feedback>}
        <RequestButton type="button" onClick={handleNext} disabled={!selectedParent || !childSn || !hasDraft || submitting}>
          {submitting ? "요청하는 중…" : "요청하기"}
        </RequestButton>
      </RequestSection>
      <ConfirmAction open={confirmCancel} title="미션 작성을 취소할까요?"
        description="입력한 내용은 사라져요." cancelLabel="계속 작성" confirmLabel="작성 취소"
        onCancel={() => setConfirmCancel(false)} onConfirm={discardDraft} />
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

const RecipientHeading = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 22px;
  background: linear-gradient(110deg, #e8f6ff, #f1eeff);
  color: #1d4376;
  h2 { font-size: clamp(19px, 5vw, 24px); font-weight: 750; }
  img { flex: none; width: clamp(48px, 12vw, 66px); }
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

const FamilyNotice = styled.div`
  display: grid;
  gap: 8px;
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
