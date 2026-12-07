import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import styled from "styled-components";
import { setPrice, setInitialState } from "../../../store/reducers/Mission/mission";
import Header from "~/components/common/Header";
import ConfirmAction from "~/components/common/ConfirmAction";
import KeypadInput from "../../../components/Mission/KeypadInput";

export default function CreateMissionPrice() {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const amount = Number(useSelector((state) => state.mission.price));
  const canContinue = Number.isSafeInteger(amount) && amount > 0;

  function discardDraft() {
    dispatch(setInitialState());
    navigate("/mission");
  }

  function next(event) {
    event.preventDefault();
    if (canContinue) navigate("/mission/member");
  }

  return (
    <Page>
      <Header
        onLeftClick={() => navigate("/mission/create")}
        title="미션 보상"
        right="취소"
        onRightClick={() => setConfirmCancel(true)}
      />
      <Form onSubmit={next} aria-label="미션 보상 입력">
        <h2>미션을 마치면 얼마를 받을까요?</h2>
        <KeypadInput amount={amount} onChange={(value) => dispatch(setPrice(value))} />
        <button type="submit" className="mission-reward-continue" disabled={!canContinue}>다음</button>
      </Form>
      <ConfirmAction open={confirmCancel} title="미션 작성을 취소할까요?"
        description="입력한 내용은 사라져요." cancelLabel="계속 작성" confirmLabel="작성 취소"
        onCancel={() => setConfirmCancel(false)} onConfirm={discardDraft} />
    </Page>
  );
}

const Page = styled.main`
  width: min(100%, 460px);
  margin: 0 auto 24px;
`;

const Form = styled.form`
  display: grid;
  gap: 15px;
  padding: clamp(14px, 4vw, 22px);
  border: 1px solid #dfebf7;
  border-radius: 22px;
  background: #f8fbff;
  box-shadow: 0 10px 26px #2449790a;

  h2 { margin: 0; color: #18365d; font-size: clamp(17px, 4.8vw, 21px); line-height: 1.4; }
  .mission-reward-continue {
    min-height: 46px;
    border-radius: 12px;
    background: #245bac;
    color: #fff;
    font: inherit;
    font-weight: 740;
  }
  .mission-reward-continue:hover:not(:disabled) { background: #1a488f; }
  .mission-reward-continue:disabled { background: #e7eef9; color: #546c8e; }
`;
