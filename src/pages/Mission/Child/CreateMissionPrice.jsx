import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import {
  setPrice,
  setInitialState,
} from "../../../store/reducers/Mission/mission";
import tw from "twin.macro";
import * as S from "../../../styles/GlobalStyles";

import Header from "~/components/common/Header";
import ConfirmAction from "~/components/common/ConfirmAction";
import KeypadInput from "../../../components/Mission/KeypadInput";

const CreateMissionPrice = () => {
  const [displayedNumber, setDisplayedNumber] = useState("0");

  const navigate = useNavigate();
  const [confirmCancel, setConfirmCancel] = useState(false);

  const requestData = useSelector((state) => state.mission);
  const dispatch = useDispatch();

  const handleLeftClick = () => {
    navigate("/mission/create");
  };

  const handleRightClick = () => {
    setConfirmCancel(true);
  };

  const discardDraft = () => {
    dispatch(setInitialState());
    navigate("/mission");
  };

  const handleNext = () => {
    if (!canContinue) return;
    dispatch(setPrice(amount));
    navigate("/mission/member");
  };

  const amount = Number(displayedNumber);
  const canContinue = Number.isSafeInteger(amount) && amount > 0;

  return (
    <S.Container>
      <Header
        left={"<"}
        onLeftClick={handleLeftClick}
        title={"미션"}
        right={"취소"}
        onRightClick={handleRightClick}
      />
      <S.FormWrapper>
        <S.StepWrapper>
          <S.Question>미션하면 얼마를 받을까요?</S.Question>
          <KeypadInput
            displayedNumber={displayedNumber}
            setDisplayedNumber={setDisplayedNumber}
            initialPrice={requestData.price}
          />
        </S.StepWrapper>

        <S.ButtonWrapper>
          <S.BottomBtn type="button" onClick={handleNext} disabled={!canContinue}>다음</S.BottomBtn>
        </S.ButtonWrapper>
      </S.FormWrapper>
      <ConfirmAction open={confirmCancel} title="미션 작성을 취소할까요?"
        description="입력한 내용은 사라져요." cancelLabel="계속 작성" confirmLabel="작성 취소"
        onCancel={() => setConfirmCancel(false)} onConfirm={discardDraft} />
    </S.Container>
  );
};

export default CreateMissionPrice;
