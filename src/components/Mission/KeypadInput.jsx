import { styled } from "styled-components";
import Keypad from "../common/Keypad";
import { formatMoneyInput, readMoneyInput } from "../../utils/moneyInput";
import SolImage from "~/assets/img/common/curiousSol.svg";

const maxDigits = 7;

export default function KeypadInput({ amount, onChange }) {
  const digits = amount ? String(amount) : "";

  function append(number) {
    const next = (digits + number).replace(/^0+(?=\d)/, "");
    if (next.length <= maxDigits) onChange(Number(next));
  }

  return (
    <>
      <AmountCard>
        <div>
          <label htmlFor="mission-reward">보상 금액</label>
          <div>
            <input
              id="mission-reward"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="0"
              value={formatMoneyInput(digits)}
              onChange={(event) => onChange(Number(readMoneyInput(event.currentTarget, maxDigits)))}
            />
            <span aria-hidden="true">원</span>
          </div>
        </div>
        <img src={SolImage} alt="" />
      </AmountCard>
      <RewardKeypad onNumberClick={append} onBackspace={() => onChange(Number(digits.slice(0, -1)))} />
    </>
  );
}

const AmountCard = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(52px, 18vw, 85px);
  align-items: end;
  gap: 10px;
  padding: clamp(14px, 4vw, 20px);
  border: 1px solid #d7e8f7;
  border-radius: 18px;
  background: linear-gradient(115deg, #ebf7ff, #f2effd);

  label { display: block; margin-bottom: 8px; color: #3d5270; font-size: 14px; font-weight: 700; }
  > div > div {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 0 10px;
    border: 1px solid #c5d9f2;
    border-radius: 12px;
    background: #fff;
  }
  input {
    min-width: 0;
    width: 100%;
    min-height: 48px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: #17345d;
    font: inherit;
    font-size: clamp(20px, 5.8vw, 30px);
    font-weight: 770;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }
  input::placeholder { color: #576e8c; }
  span { color: #446184; font-size: 15px; font-weight: 650; }
  img { display: block; width: 100%; height: auto; }
`;

const RewardKeypad = styled(Keypad)`
  gap: 8px;
  margin: 0;
  background: transparent;
  button {
    height: 48px;
    border: 1px solid #dbe7f6;
    border-radius: 12px;
    background: #fff;
    color: #244977;
    font-size: 19px;
    font-weight: 700;
  }
  button:last-child { background: #edf3fc; }
  button:hover { background: #e2efff; }
  button:active { background: #d1e4fd; }
`;
