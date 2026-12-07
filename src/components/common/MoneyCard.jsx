import { Link } from "react-router-dom";
import styled, { css } from "styled-components";

export const MoneyCard = styled.section`
  display: grid;
  min-width: 0;
  gap: 12px;
  padding: clamp(14px, 3vw, 22px);
  border: 1px solid #d8e8f5;
  border-radius: 19px;
  background: #fcfeff;
  color: #173b61;
  box-shadow: 0 3px 12px #234b770e;
  h2, > p { margin: 0; }
`;

export const MoneyStatus = styled.span`
  display: inline-flex;
  align-items: center;
  width: fit-content;
  max-width: 100%;
  padding: 4px 9px;
  border-radius: 999px;
  background: #eef2f9;
  color: #485b75;
  font-size: .75rem;
  font-weight: 700;
  line-height: 1.35;
  &[data-tone="blue"] { background: #e3f1ff; color: #235180; }
  &[data-tone="green"] { background: #e3f5ec; color: #235e4c; }
  &[data-tone="amber"] { background: #fff1d8; color: #75511b; }
  &[data-tone="rose"] { background: #fce8ed; color: #8c3248; }
`;

const moneyAction = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 44px;
  padding: 8px 12px;
  border: 1px solid #d4e6f6;
  border-radius: 12px;
  background: #eaf5ff;
  color: #215687;
  font-size: .875rem;
  font-weight: 700;
  text-align: center;
  text-decoration: none;
  svg { flex: none; width: 17px; height: 17px; }
  &:hover:not(:disabled) { border-color: #a9c7e1; background: #e0effd; }
  &:disabled { opacity: .6; }
`;

export const MoneyLink = styled(Link)`${moneyAction}`;
export const MoneyButton = styled.button`${moneyAction}`;

export const MoneyFacts = styled.dl`
  display: grid;
  margin: 0;
  > div {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 4px 12px;
    padding: 9px 0;
    font-size: .875rem;
  }
  > div + div { border-top: 1px solid #e5eef6; }
  dt { color: #496681; }
  dd { margin: 0; font-weight: 650; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
`;

export const MoneyTotal = styled.div`
  display: grid;
  gap: 4px;
  color: #496681;
  font-size: .875rem;
  font-weight: 670;
  strong {
    color: #153f71;
    font-size: clamp(29px, 7vw, 40px);
    font-variant-numeric: tabular-nums;
    letter-spacing: -.04em;
    line-height: 1.15;
    overflow-wrap: anywhere;
  }
`;
