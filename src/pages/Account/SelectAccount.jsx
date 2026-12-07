import React, { useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { CommandButton, CommandForm, CommandIssue, CommandPanel } from "../../components/common/CommandPanel";
import { baseInstance } from "../../services/api";
import { commandError, unwrapResponse } from "../../services/command";

export default function SelectAccount() {
  const navigate = useNavigate();
  const childId = useSelector((state) => state.user.userInfo?.sn);
  const previous = useLocation().state?.recipient;
  const [account, setAccount] = useState(previous?.childId === childId ? previous?.receiverAccountNum ?? "" : "");
  const [pending, setPending] = useState(false);
  const [issue, setIssue] = useState("");
  const lock = useRef(false);

  async function verify(event) {
    event.preventDefault();
    if (lock.current || !childId) return;
    const receiverAccountNum = account.replace(/-/g, "");
    if (!/^\d{13}$/.test(receiverAccountNum)) {
      setIssue("계좌번호 13자리를 입력해 주세요.");
      return;
    }
    lock.current = true;
    setPending(true);
    setIssue("");
    try {
      const { receiverName, maskedAccountNum } = unwrapResponse(await baseInstance.post("/v2/transfer-recipient-lookups", { receiverAccountNum }));
      navigate("/account/money", { state: { recipient: { childId, receiverAccountNum, receiverName, maskedAccountNum } } });
    } catch (error) {
      setIssue(commandError(error, "받는 계좌를 확인하지 못했어요."));
    } finally {
      setPending(false);
      lock.current = false;
    }
  }

  return (
    <CommandPanel backTo="/" pending={pending} title="누구에게 보낼까요?">
      <CommandForm onSubmit={verify}>
        <label htmlFor="transfer-account">받는 계좌번호</label>
        <input id="transfer-account" inputMode="numeric" placeholder="000-0000-0000-00" value={account}
          disabled={pending} maxLength={16} onChange={(event) => {
            setAccount(event.target.value.replace(/[^0-9-]/g, ""));
            setIssue("");
          }} />
        {issue && <CommandIssue role="alert">{issue}</CommandIssue>}
        {pending && <p role="status">받는 계좌를 확인하고 있어요.</p>}
        <CommandButton disabled={!childId || pending}>받는 계좌 확인</CommandButton>
      </CommandForm>
    </CommandPanel>
  );
}
