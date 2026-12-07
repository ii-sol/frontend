import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import styled from "styled-components";
import { LuCheck, LuPlus } from "react-icons/lu";
import { useDispatch, useSelector } from "react-redux";
import Header from "~/components/common/Header";
import ConfirmAction from "~/components/common/ConfirmAction";
import LogoutButton from "~/components/Auth/LogoutButton";
import { CommandIssue } from "../../components/common/CommandPanel";
import Profile from "../../components/MyPage/Profile";
import { fetchUserInfo, deleteParent } from "../../services/user";
import { fetchFamilyInfo, removeFamilyMember } from "../../store/reducers/Auth/user";
import defaultProfile from "~/assets/img/common/character/character_sol.svg";
import availableProfiles from "../../assets/data/profileImages";

const emptyFamily = [];

export default function MyPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const sn = useSelector((state) => state.user.userInfo?.sn);
  const family = useSelector((state) => state.user.userInfo.familyInfo) ?? emptyFamily;
  const familyStatus = useSelector((state) => state.user.loading);
  const [profile, setProfile] = useState(null);
  const [profileRevision, setProfileRevision] = useState(0);
  const [editingFamily, setEditingFamily] = useState(false);
  const [selected, setSelected] = useState(null);
  const [pending, setPending] = useState(false);
  const [confirmUnlink, setConfirmUnlink] = useState(false);
  const [familyIssue, setFamilyIssue] = useState("");
  const [familyNotice, setFamilyNotice] = useState("");
  const current = profile?.sn === sn && profile?.revision === profileRevision ? profile : null;

  useEffect(() => {
    if (!sn) return;
    let active = true;
    fetchUserInfo(sn).then((data) => {
      if (!data?.name) throw new Error("Invalid profile");
      if (active) setProfile({ sn, revision: profileRevision, data });
    }).catch(() => {
      if (active) setProfile({ sn, revision: profileRevision, error: true });
    });
    return () => { active = false; };
  }, [sn, profileRevision]);

  useEffect(() => {
    if (!sn) return;
    const request = dispatch(fetchFamilyInfo(sn));
    return () => request.abort();
  }, [dispatch, sn]);

  async function unlink() {
    if (pending || !family.some((member) => member.sn === selected)) return;
    setPending(true);
    setFamilyIssue("");
    try {
      await deleteParent(selected);
      dispatch(removeFamilyMember({ owner: sn, member: selected }));
      setSelected(null);
      setEditingFamily(false);
      setConfirmUnlink(false);
      setFamilyNotice("보호자 연결을 해제했어요.");
    } catch {
      setFamilyIssue("연결을 해제하지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Page>
      <Header onLeftClick={() => navigate("/")} title="마이페이지" right={<LogoutButton />} />
      {current?.data ? <Profile key={sn} userInfo={current.data} /> : (
        <Panel>
          {current?.error ? <>
            <CommandIssue role="alert">프로필을 가져오지 못했어요.</CommandIssue>
            <Action type="button" onClick={() => setProfileRevision((value) => value + 1)}>다시 조회</Action>
          </> : <div className="isol-skeleton" role="status" aria-label="프로필을 불러오는 중이에요" aria-busy="true">
            <div className="isol-skeleton-line" /><div className="isol-skeleton-line" />
          </div>}
        </Panel>
      )}
      <Panel aria-labelledby="my-family-title">
        <Heading>
          <h2 id="my-family-title">연결된 보호자</h2>
          {family.length > 0 && <Action type="button" disabled={pending} onClick={() => {
            setEditingFamily((value) => !value);
            setSelected(null);
            setFamilyIssue("");
            setFamilyNotice("");
          }}>{editingFamily ? "취소" : "연결 관리"}</Action>}
        </Heading>
        {familyStatus === "pending" ? <div className="isol-skeleton" role="status" aria-label="연결된 보호자를 확인 중이에요" aria-busy="true">
          <div className="isol-skeleton-line" /><div className="isol-skeleton-line" />
        </div> : familyStatus === "rejected" ? <div role="alert">
          <p>연결된 보호자를 불러오지 못했어요.</p>
          <Action type="button" onClick={() => dispatch(fetchFamilyInfo(sn))}>다시 조회</Action>
        </div> : family.length ? (
          <FamilyList>
            {family.map((member) => {
              const image = availableProfiles.find((item) => Number(item.id) === Number(member.profileId))?.src ?? defaultProfile;
              const display = <><img src={image} alt="" /><span>{member.name}</span></>;
              return (
                <li key={member.sn}>
                  {editingFamily
                    ? <button type="button" disabled={pending} aria-pressed={selected === member.sn}
                        onClick={() => setSelected(selected === member.sn ? null : member.sn)}>
                        {display}{selected === member.sn && <LuCheck aria-hidden="true" />}
                      </button>
                    : <div>{display}</div>}
                </li>
              );
            })}
          </FamilyList>
        ) : <p>연결된 보호자가 없어요.</p>}
        {familyIssue && !confirmUnlink && <CommandIssue role="alert">{familyIssue}</CommandIssue>}
        {familyNotice && <p role="status">{familyNotice}</p>}
        {editingFamily
          ? <Action type="button" disabled={selected === null || pending} onClick={() => { setFamilyIssue(""); setConfirmUnlink(true); }}>{pending ? "해제 중…" : "연결 해제"}</Action>
          : <Action type="button" onClick={() => navigate("/mypage/member")}><LuPlus aria-hidden="true" /> 보호자 추가</Action>}
        <ConfirmAction open={confirmUnlink} title="보호자 연결을 해제할까요?"
          description="연결을 해제하면 이 보호자에게 미션이나 용돈을 요청할 수 없어요."
          confirmLabel="연결 해제 확정" busy={pending} error={familyIssue}
          onCancel={() => setConfirmUnlink(false)} onConfirm={unlink} />
      </Panel>
    </Page>
  );
}

const Page = styled.main`
  display: grid;
  gap: 14px;
  width: min(100%, 560px);
  margin: 0 auto 24px;
  color: #16315c;
  header { margin-bottom: 0; }
`;

const Panel = styled.section`
  display: grid;
  gap: 12px;
  padding: clamp(13px, 3vw, 20px);
  background: #fff;
  border: 1px solid #dce6f3;
  border-radius: 16px;
`;

const Heading = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  h2 { font-size: 17px; font-weight: 750; }
`;

const FamilyList = styled.ul`
  display: grid;
  gap: 8px;

  :is(div, button) {
    display: flex;
    align-items: center;
    gap: 9px;
    width: 100%;
    min-height: 48px;
    padding: 7px 10px;
    border: 1px solid #dce6f3;
    border-radius: 9px;
    background: #f5f8fc;
    text-align: left;
  }
  img { flex: none; width: 34px; height: 34px; border-radius: 50%; object-fit: cover; }
  span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  button[aria-pressed="true"] { border-color: #1b5fc4; background: #edf5ff; color: #174985; }
`;

const Action = styled.button`
  justify-self: start;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 6px 11px;
  background: #fff;
  border: 1px solid #cddcf0;
  border-radius: 9px;
  color: #184b90;
  font-weight: 650;
  &:hover:not(:disabled) { background: #edf5ff; }
  &:disabled { color: #536782; background: #e8eef6; }
`;
