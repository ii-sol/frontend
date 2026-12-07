import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { LuCheck, LuSearch } from "react-icons/lu";
import styled from "styled-components";
import { useDispatch, useSelector } from "react-redux";
import { addMember, fetchContacts } from "../../services/user";
import { fetchFamilyInfo } from "../../store/reducers/Auth/user";
import Header from "~/components/common/Header";
import CompleteImage from "~/assets/img/common/complete.svg";
import NicknameImage from "~/assets/img/MyPage/nickname.svg";
import CharacterImage from "~/assets/img/common/character/character_sol.svg";
import availableProfiles from "../../assets/data/profileImages";

export default function MemberManagement() {
  const [step, setStep] = useState(0);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [alias, setAlias] = useState("");
  const [result, setResult] = useState(null);
  const [revision, setRevision] = useState(0);
  const [issue, setIssue] = useState("");
  const [sending, setSending] = useState(false);
  const active = useRef(false);
  const navigate = useNavigate();
  const returnPath = useLocation().state?.returnToMission === true ? "/mission/member" : "/mypage";
  const dispatch = useDispatch();
  const child = useSelector((state) => state.user.userInfo?.sn);

  useEffect(() => {
    const controller = new AbortController();
    fetchContacts(controller.signal).then((contacts) => {
      if (!controller.signal.aborted) setResult({ revision, contacts });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ revision, error: true });
    });
    return () => controller.abort();
  }, [revision]);

  const current = result?.revision === revision ? result : null;
  const query = search.replace(/[^0-9]/g, "");
  const filtered = current?.contacts?.filter((member) => !query || member.phoneNum.replace(/[^0-9]/g, "").includes(query)) ?? [];

  async function connect(event) {
    event.preventDefault();
    if (!selected || !alias.trim() || active.current) return;
    active.current = true;
    setSending(true);
    setIssue("");
    try {
      await addMember({ phoneNum: selected.phoneNum, parentsAlias: alias.trim() });
      setStep(2);
      dispatch(fetchFamilyInfo(child));
    } catch {
      setIssue("보호자를 연결하지 못했어요. 다시 시도해 주세요.");
    } finally {
      active.current = false;
      setSending(false);
    }
  }

  return (
    <Page>
      <Header title="연결 관리" onLeftClick={() => {
        if (active.current) return;
        if (step === 1) { setIssue(""); setStep(0); }
        else navigate(returnPath);
      }} />
      {step === 0 && (
        <Panel aria-labelledby="member-connect-heading">
          <h2 id="member-connect-heading">연결할 보호자를 선택해요</h2>
          <Search>
            <LuSearch aria-hidden="true" />
            <input type="tel" aria-label="보호자 연락처 검색" placeholder="연락처로 검색해봐요" value={search}
              onChange={(event) => { setSearch(event.target.value); setSelected(null); }} />
          </Search>
          {!current && <div className="isol-skeleton" role="status" aria-label="보호자 목록을 확인 중이에요" aria-busy="true">
            <div className="isol-skeleton-line" /><div className="isol-skeleton-line" />
          </div>}
          {current?.error && <div role="alert">
            <p>보호자 목록을 불러오지 못했어요.</p>
            <Secondary type="button" onClick={() => setRevision((value) => value + 1)}>다시 조회</Secondary>
          </div>}
          {current?.contacts && (filtered.length ? (
            <Members aria-label="검색한 보호자">
              {filtered.map((member) => (
                <li key={member.sn}>
                  <Option type="button" aria-pressed={member.sn === selected?.sn} onClick={() => setSelected(member)}>
                    <img src={availableProfiles.find(({ id }) => id === member.profileId)?.src ?? CharacterImage} alt="" />
                    <span className="contact-info">
                      <strong>{member.name}</strong>
                      <small>전화번호 끝 {member.phoneNum.slice(-4)}</small>
                    </span>
                    <span className="contact-check" aria-hidden="true">{member.sn === selected?.sn && <LuCheck />}</span>
                  </Option>
                </li>
              ))}
            </Members>
          ) : <p>입력한 연락처에 해당하는 보호자가 없어요.</p>)}
          <Primary type="button" disabled={!selected || !filtered.some((member) => member.sn === selected.sn)}
            onClick={() => setStep(1)}>다음</Primary>
        </Panel>
      )}
      {step === 1 && (
        <Panel as="form" onSubmit={connect}>
          <Illustration src={NicknameImage} alt="" />
          <h2>{selected.name}님을 어떻게 부를까요?</h2>
          <label htmlFor="guardian-alias">보호자 별명</label>
          <Field id="guardian-alias" placeholder="부모님을 뭐라고 부를까요?" maxLength={5} value={alias}
            onChange={(event) => { setIssue(""); setAlias(event.target.value); }} />
          {issue && <p role="alert">{issue}</p>}
          <Primary type="submit" disabled={sending || !alias.trim()}>{sending ? "연결하는 중…" : "추가하기"}</Primary>
        </Panel>
      )}
      {step === 2 && (
        <Panel>
          <Illustration src={CompleteImage} alt="" />
          <h2>{alias.trim()}님을 보호자로 연결했어요</h2>
          <Primary type="button" onClick={() => navigate(returnPath)}>완료</Primary>
        </Panel>
      )}
    </Page>
  );
}

const Page = styled.main`
  width: min(100%, 520px);
  margin-inline: auto;
  color: #17345d;
`;

const Panel = styled.section`
  display: grid;
  gap: 14px;
  padding: clamp(14px, 5vw, 22px);
  border: 1px solid #dce6f3;
  border-radius: 16px;
  background: #f6faff;
  h2 { margin: 0; font-size: clamp(17px, 5vw, 21px); overflow-wrap: anywhere; }
  label { font-weight: 680; }
  p { margin: 0; }
  [role="alert"] { color: #913428; }
`;

const Field = styled.input`
  box-sizing: border-box;
  min-width: 0;
  min-height: 46px;
  padding: 8px 10px;
  border: 1px solid #cddcf0;
  border-radius: 9px;
  background: #fff;
  color: #17345d;
  font: inherit;
`;

const Search = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 10px;
  border: 1px solid #cddcf0;
  border-radius: 9px;
  background: #fff;
  > svg { flex: none; }
  input { min-width: 0; min-height: 46px; width: 100%; border: 0; font: inherit; }
`;

const Members = styled.ul`
  display: grid;
  max-block-size: 320px;
  gap: 7px;
  overflow: auto;
  margin: 0;
  padding: 2px;
  list-style: none;
`;

const Option = styled.button`
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 54px;
  background: #fff;
  color: #17345d;
  border: 1px solid #dce6f3;
  border-radius: 10px;
  padding: 5px 9px;
  text-align: start;
  img { width: 38px; height: 38px; object-fit: contain; }
  .contact-info { display: grid; gap: 3px; overflow-wrap: anywhere; }
  strong { font-size: 15px; }
  small { color: #536b89; font-size: 12px; }
  .contact-check {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border: 1px solid #bdcfe6;
    border-radius: 50%;
    color: #fff;
  }
  &:hover { border-color: #8bb4e6; }
  &[aria-pressed="true"] { background: #e7f2ff; border-color: #8bb4e6; }
  &[aria-pressed="true"] .contact-check { background: #245bac; border-color: #245bac; }
`;

const Secondary = styled.button`
  min-height: 44px;
  padding: 6px 12px;
  color: #184b90;
  border: 1px solid #cddcf0;
  border-radius: 9px;
  background: #fff;
  font: inherit;
  font-weight: 700;
`;

const Primary = styled(Secondary)`
  min-height: 48px;
  background: #225aaf;
  color: #fff;
  border-color: #225aaf;
  &:hover:not(:disabled) { background: #1c4e9b; }
  &:disabled { background: #e5eef9; color: #596f8b; border-color: #e5eef9; }
`;

const Illustration = styled.img`
  justify-self: center;
  width: min(34%, 120px);
  height: auto;
`;
