import React from "react";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { CommandPanel, CommandRows, CommandLink } from "../../../components/common/CommandPanel";
import { won } from "../../../services/command";

export default function Complete() {
  const receipt = useLocation().state?.loanReceipt;
  const childId = useSelector((state) => state.user.userInfo?.sn);
  const hasReceipt = childId && receipt?.childId === childId;

  return (
    <CommandPanel title={hasReceipt ? "대출 신청 접수" : "대출 신청 내역"}>
      {hasReceipt ? (
        <>
          <p>보호자가 신청을 확인할 차례예요.</p>
          <CommandRows>
            <div><dt>요청한 보호자</dt><dd>{receipt.parentName}</dd></div>
            <div><dt>신청 금액</dt><dd>{won(receipt.amount)}</dd></div>
            <div><dt>신청 기간</dt><dd>{receipt.period}개월</dd></div>
          </CommandRows>
        </>
      ) : <p>신청 진행 상태를 대출 화면에서 확인할 수 있어요.</p>}
      <CommandLink to="/loan/main">신청 목록 확인</CommandLink>
    </CommandPanel>
  );
}
