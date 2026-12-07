import React from "react";
import { useSelector } from "react-redux";
import EmptyState from "~/components/common/EmptyState";
import MissionHistoryEntries from "./MissionHistoryEntries";
import { useOwnedRead } from "../../services/useOwnedRead";

export default function MissionHistoryListItem() {
  const { year, month, status } = useSelector((state) => state.history);
  const params = new URLSearchParams({ year, month });
  if (status === 1 || status === 2) params.set("status", String(status + 3));
  const { current, refresh } = useOwnedRead("/missions/history?" + params, "미션 내역을 불러오지 못했어요.");
  const data = current?.value;
  const error = current?.error;
  if (error) return (
    <div role="alert">
      <p>미션 내역을 불러오지 못했어요.</p>
      <button type="button" className="isol-back-link" onClick={refresh}>다시 조회</button>
    </div>
  );
  if (!data) return (
    <div className="isol-skeleton" role="status" aria-label="미션 내역을 확인 중이에요" aria-busy="true">
      <div className="isol-skeleton-line" style={{ "--isol-line-height": "65px" }} />
    </div>
  );
  if (!data.length) return <EmptyState>선택한 달에 해당하는 미션이 없어요.</EmptyState>;
  return <MissionHistoryEntries rows={data} />;
}
