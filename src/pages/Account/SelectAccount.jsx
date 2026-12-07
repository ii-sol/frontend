import React, { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { CommandButton, CommandForm, CommandIssue, CommandPanel } from "../../components/common/CommandPanel";
import { baseInstance } from "../../services/api";
import { commandError, unwrapResponse } from "../../services/command";
import { readFamilyTransferRecipients } from "../../services/familyTransfers";
import { FamilyTransferRecipients, ManualTransferRecipient } from "./TransferRecipientPicker";

export default function SelectAccount() {
  const navigate = useNavigate();
  const childId = useSelector((state) => state.user.userInfo?.sn);
  const previous = useLocation().state?.recipient;
  const [account, setAccount] = useState(previous?.childId === childId ? previous?.receiverAccountNum ?? "" : "");
  const [pending, setPending] = useState(false);
  const [issue, setIssue] = useState("");
  const [familySnapshot, setFamilySnapshot] = useState(null);
  const [familyRevision, setFamilyRevision] = useState(0);
  const [manualChoice, setManualChoice] = useState(() => account ? true : null);
  const request = useRef(null);

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (!childId) return;
    const controller = new AbortController();
    setFamilySnapshot({ owner: childId, status: "loading", data: [] });
    readFamilyTransferRecipients(1, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setFamilySnapshot({ owner: childId, status: "ready", data });
      },
      () => {
        if (!controller.signal.aborted) setFamilySnapshot({ owner: childId, status: "error", data: [] });
      },
    );
    return () => controller.abort();
  }, [childId, familyRevision]);

  const family = familySnapshot && familySnapshot.owner === childId ? familySnapshot : { status: "loading", data: [] };
  const manualOpen = manualChoice ?? (family.status === "error" || (family.status === "ready" && !family.data.length));

  function chooseFamily({ recipientId, receiverName, maskedAccountNum }) {
    if (request.current || !childId) return;
    const recipient = { childId, familyRecipientId: recipientId, receiverName, maskedAccountNum };
    navigate("/account/money", { state: { recipient } });
  }

  async function verify(event) {
    event.preventDefault();
    if (request.current || !childId) return;
    const receiverAccountNum = account.replace(/-/g, "");
    if (!/^\d{13}$/.test(receiverAccountNum)) {
      setIssue("계좌번호 13자리를 입력해 주세요.");
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setIssue("");
    try {
      const { receiverName, maskedAccountNum } = unwrapResponse(await baseInstance.post("/v2/transfer-recipient-lookups",
        { receiverAccountNum }, { signal: controller.signal }));
      if (!controller.signal.aborted) {
        navigate("/account/money", { state: { recipient: { childId, receiverAccountNum, receiverName, maskedAccountNum } } });
      }
    } catch (error) {
      if (!controller.signal.aborted) setIssue(commandError(error, "받는 계좌를 확인하지 못했어요."));
    } finally {
      if (!controller.signal.aborted) {
        setPending(false);
        request.current = null;
      }
    }
  }

  return (
    <CommandPanel backTo="/" pending={pending} title="누구에게 보낼까요?">
      <FamilyTransferRecipients family={{ ...family, refresh: () => setFamilyRevision((value) => value + 1) }}
        disabled={!childId || pending} onSelect={chooseFamily} />
      <ManualTransferRecipient open={manualOpen} disabled={pending} onToggle={() => setManualChoice(!manualOpen)}>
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
      </ManualTransferRecipient>
    </CommandPanel>
  );
}
