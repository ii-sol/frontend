import React from "react";
import CalendarField from "../common/CalendarField";
import { todayInSeoul } from "../../pages/Activity/calendarDate";
import { NO_MISSION_DEADLINE } from "./missionDeadlineUtils";

const noDeadline = { value: NO_MISSION_DEADLINE, label: "완료일 없이 요청하기" };

export default function MissionDeadline({ value, onChange, disabled = false }) {
  return (
    <CalendarField label="미션 완료일" title="미션 완료일 선택" placeholder="완료일 선택"
      value={value} min={todayInSeoul()} emptyOption={noDeadline} onChange={onChange}
      disabled={disabled} manualEntry={false} />
  );
}
