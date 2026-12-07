import React, { useEffect, useState } from "react";
import tw from "twin.macro";
import styled from "styled-components";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { setLoanDetails } from "../../../store/action";
import NextButton from "../../../components/Loan/NextButton";
import Header from "../../../components/common/Header";
import { MdArrowBackIos } from "react-icons/md";
import * as S from "../../../styles/GlobalStyles";
import Member from "../../../components/common/Member";
import CharacterImage1 from "~/assets/img/common/character/character_sol.svg";
import { baseInstance } from "../../../services/api";
import { unwrapResponse } from "../../../services/command";

const FromWho = () => {
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [loanLimit, setLoanLimit] = useState(null);
  const [limitFailed, setLimitFailed] = useState(false);
  const [limitRevision, setLimitRevision] = useState(0);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleSelect = (who) => {
    setSelected(who);
    setError("");
  };

  const childInfo = useSelector((state) => state.user.userInfo?.sn);
  const familyInfo = useSelector((state) => state.user.userInfo?.familyInfo);

  useEffect(() => {
    if (!childInfo) return;
    const controller = new AbortController();
    setLoanLimit(null);
    setLimitFailed(false);

    const fetchLoanLimit = async () => {
      try {
        const response = await baseInstance.get("/users/child-manage", { signal: controller.signal });
        const { loanLimit: limit } = unwrapResponse(response);
        if (!Number.isSafeInteger(limit) || limit < 0) throw new Error("Invalid loan limit");
        if (!controller.signal.aborted) setLoanLimit(limit);
      } catch (error) {
        if (!controller.signal.aborted) setLimitFailed(true);
      }
    };

    fetchLoanLimit();
    return () => controller.abort();
  }, [childInfo, limitRevision]);

  const handleNext = () => {
    if (familyInfo?.some((member) => member.sn === selected) && loanLimit > 0) {
      dispatch(setLoanDetails({ childId: childInfo, parentId: selected, loanLimit, amount: null,
        period: null, title: null, message: null }));
      navigate("/loan/money");
    } else {
      if (loanLimit > 0) setError("대출을 신청할 보호자를 선택해 주세요.");
    }
  };

  return (
    <>
      <Header
        left={<MdArrowBackIos />}
        title={"돈 빌리기"}
        onLeftClick={() => {
          navigate("/loan/main");
        }}
      />
      <S.StepWrapper>
        <S.Question>누구에게 돈을 빌릴까요?</S.Question>
        <MemberContainer>
          {!familyInfo?.length ? (
            <p>대출 신청을 보낼 보호자를 먼저 연결해 주세요.</p>
          ) : (
            familyInfo.map((member) => (
              <Member
                key={member.sn}
                img={CharacterImage1}
                name={member.name}
                role="부모"
                selected={member.sn === selected}
                onClick={() => handleSelect(member.sn)}
              />
            ))
          )}
        </MemberContainer>
        {error && <div role="alert" tw="text-red-500 text-sm text-center mt-2">{error}</div>}
        {limitFailed && <p role="alert">대출 한도를 불러오지 못했어요. <button type="button" onClick={() => setLimitRevision((value) => value + 1)}>다시 조회</button></p>}
        {childInfo && loanLimit === null && !limitFailed && <p role="status">대출 한도를 확인하고 있어요.</p>}
        {loanLimit === 0 && <p>현재 신청 가능한 대출 한도가 없어요.</p>}
        <footer tw="fixed bottom-2 left-0 right-0 w-full p-4">
          <NextButton disabled={!childInfo || !(loanLimit > 0) || !familyInfo?.length} onClick={handleNext} />
        </footer>
      </S.StepWrapper>
    </>
  );
};

export default FromWho;

const MemberContainer = styled.div`
  ${tw`
    flex
    flex-col
    gap-3
  `}
`;
