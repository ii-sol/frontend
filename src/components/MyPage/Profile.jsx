import React, { useState } from "react";
import styled from "styled-components";
import { LuPencil } from "react-icons/lu";
import { getCredibility } from "../../utils/getCredibility";
import { updateUserInfo } from "../../services/user";
import { CommandButton, CommandForm, CommandIssue } from "../common/CommandPanel";
import BirthDatePicker from "../../pages/Auth/BirthDatePicker";
import { isCalendarDate, todayInSeoul } from "../../pages/Activity/calendarDate";
import profiles from "../../assets/data/profileImages";

function profileFields(userInfo) {
  const date = new Date(userInfo.birthDate ?? "");
  return {
    name: userInfo.name ?? "",
    birthDate: Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : "",
    phoneNum: userInfo.phoneNum ?? "",
    profileId: userInfo.profileId,
  };
}

export default function Profile({ userInfo }) {
  const [saved, setSaved] = useState(() => profileFields(userInfo));
  const [draft, setDraft] = useState(null);
  const [pending, setPending] = useState(false);
  const [issue, setIssue] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);
  const picture = profiles.find((item) => Number(item.id) === Number(saved.profileId)) ?? profiles[0];
  const credibility = Number.isFinite(userInfo.score) ? getCredibility(userInfo.score) : "확인 중";

  function change(event) {
    const { name, value } = event.target;
    setDraft((previous) => ({ ...previous, [name]: value }));
    setIssue("");
  }

  async function save(event) {
    event.preventDefault();
    if (pending) return;
    if (!/^[가-힣]{2,5}$/.test(draft.name)
        || !/^010-\d{4}-\d{4}$/.test(draft.phoneNum)
        || !isCalendarDate(draft.birthDate) || draft.birthDate > todayInSeoul()) {
      setIssue("이름, 생년월일과 휴대전화 번호를 다시 확인해 주세요.");
      return;
    }
    setPending(true);
    setIssue("");
    try {
      await updateUserInfo(draft);
      setSaved(draft);
      setDraft(null);
      setSavedNotice(true);
    } catch {
      setIssue("프로필을 저장하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Panel aria-labelledby="my-profile-title">
      <Heading>
        <img src={picture.src} alt="" />
        <h2 id="my-profile-title">내 프로필</h2>
        {!draft && <Secondary type="button" onClick={() => { setDraft({ ...saved }); setSavedNotice(false); }}>
          <LuPencil aria-hidden="true" /> 수정
        </Secondary>}
      </Heading>
      {draft ? (
        <CommandForm onSubmit={save}>
          <label htmlFor="profile-name">이름</label>
          <input id="profile-name" name="name" value={draft.name} onChange={change} maxLength={5} required />
          <BirthDatePicker value={draft.birthDate} max={todayInSeoul()} onChange={(birthDate) => {
            setDraft((previous) => ({ ...previous, birthDate }));
            setIssue("");
          }} />
          <label htmlFor="profile-phone">휴대전화 번호</label>
          <input id="profile-phone" name="phoneNum" type="tel" value={draft.phoneNum} onChange={change} maxLength={13} required />
          {issue && <CommandIssue role="alert">{issue}</CommandIssue>}
          <Actions>
            <Secondary type="button" disabled={pending} onClick={() => { setDraft(null); setIssue(""); }}>취소</Secondary>
            <CommandButton type="submit" disabled={pending}>{pending ? "저장 중…" : "저장"}</CommandButton>
          </Actions>
        </CommandForm>
      ) : (
        <Details>
          <div><dt>이름</dt><dd>{saved.name || "—"}</dd></div>
          <div><dt>생년월일</dt><dd>{saved.birthDate || "—"}</dd></div>
          <div><dt>휴대전화 번호</dt><dd>{saved.phoneNum || "—"}</dd></div>
          <div><dt>신뢰도</dt><dd>{credibility}</dd></div>
        </Details>
      )}
      {savedNotice && <p role="status">프로필을 저장했어요.</p>}
    </Panel>
  );
}

const Panel = styled.section`
  display: grid;
  gap: 14px;
  padding: clamp(13px, 3vw, 20px);
  border: 1px solid #dce6f3;
  border-radius: 16px;
  background: #fff;
`;

const Heading = styled.div`
  display: flex;
  align-items: center;
  gap: 9px;
  color: #16315c;

  img { flex: none; width: 48px; height: 48px; border-radius: 50%; object-fit: cover; }
  h2 { flex: 1; font-size: 17px; font-weight: 750; }
`;

const Secondary = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 44px;
  padding: 6px 11px;
  border: 1px solid #cddcf0;
  border-radius: 9px;
  background: #f5f8fc;
  color: #184b90;
  font-weight: 650;
  &:hover:not(:disabled) { background: #edf5ff; }
`;

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 8px;
`;

const Details = styled.dl`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;

  > div { padding: 9px; border-radius: 8px; background: #f5f8fc; }
  dt { color: #536782; font-size: 13px; }
  dd { color: #16315c; font-weight: 670; overflow-wrap: anywhere; }
`;
