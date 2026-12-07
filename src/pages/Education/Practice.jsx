import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { LuArrowRight, LuCalendarDays, LuCheck, LuCoins, LuScale, LuShieldCheck, LuWallet } from "react-icons/lu";
import EducationLayout from "./EducationLayout";
import { goalsPath } from "./educationApi";
import moliIllustration from "../../assets/img/common/smartMoli.svg";

const activities = [
  {
    title: "필요와 선택",
    Icon: LuWallet,
    goal: "꼭 필요한 돈을 먼저 남겨요.",
    cases: [
      {
        prompt: "주머니에 2,200원이 있어요. 집에 가려면 버스비 1,600원이 필요하고, 먹고 싶은 과자는 1,250원이에요. 어떻게 할까요?",
        options: [
          ["과자를 사고 나머지 돈으로 버스를 타요", "과자를 사면 950원이 남아요. 버스비에 650원이 부족해요."],
          ["버스비를 따로 두고 과자는 다음에 사요", "버스비를 남기면 집에 갈 수 있어요. 남는 600원은 다른 선택에 쓸 수 있어요."],
          ["둘 다 살 수 있으니 순서는 상관없어요", "과자와 버스비를 더하면 2,850원이에요. 가진 돈보다 650원 많아요."],
        ],
      },
      {
        prompt: "4,000원 중 내일 준비물로 2,400원을 써야 해요. 오늘 음료를 산다면 얼마까지 살 수 있을까요?",
        options: [
          ["2,400원", "2,400원은 내일 준비물을 위해 남겨 둘 금액이에요."],
          ["4,000원", "오늘 4,000원을 모두 쓰면 내일 준비물을 살 돈이 부족해요."],
          ["1,600원", "4,000원에서 준비물 값 2,400원을 빼면 오늘 쓸 수 있는 돈은 1,600원이에요."],
        ],
      },
    ],
  },
  {
    title: "거스름돈",
    Icon: LuCoins,
    goal: "낸 돈과 물건값의 차이를 확인해요.",
    cases: [
      {
        prompt: "빵 3,400원과 우유 2,950원을 사고 10,000원을 냈어요. 얼마를 돌려받아야 할까요?",
        options: [
          ["3,650원", "빵과 우유의 값은 6,350원이에요. 10,000원에서 빼면 3,650원이 남아요."],
          ["6,350원", "6,350원은 물건값의 합계예요. 돌려받을 돈은 낸 돈에서 물건값을 빼서 구해요."],
          ["3,350원", "두 가격을 더한 6,350원을 10,000원에서 한 번 더 빼 보세요. 3,650원이 나와요."],
        ],
      },
      {
        prompt: "도서관에서 복사비 850원을 내려고 1,000원을 냈어요. 거스름돈은 얼마일까요?",
        options: [
          ["50원", "1,000원에서 900원을 빼면 100원이 남아요. 실제 비용이 900원보다 50원 작아서 50원이 더 남아요."],
          ["150원", "1,000원에서 850원을 빼면 150원이에요."],
          ["850원", "850원은 낼 돈이에요. 낸 돈에서 그 금액을 빼면 거스름돈을 알 수 있어요."],
        ],
      },
    ],
  },
  {
    title: "단위 가격",
    Icon: LuScale,
    goal: "같은 양의 가격을 비교해요.",
    cases: [
      {
        prompt: "같은 과일이 250g에 3,000원, 400g에 4,400원이에요. 100g으로 나눠 보면 어느 쪽이 더 저렴할까요?",
        options: [
          ["250g 묶음", "250g 묶음의 전체 가격은 낮아요. 100g 가격으로 바꾸면 1,200원이에요."],
          ["400g 묶음", "400g은 100g당 1,100원이고 250g은 100g당 1,200원이에요. 같은 양이면 400g 묶음이 저렴해요."],
          ["두 묶음의 100g 가격은 같아요", "각 가격을 각각 4와 2.5로 나눠 보세요. 100g당 100원 차이가 있어요."],
        ],
      },
      {
        prompt: "똑같은 연필이 3자루에 2,100원, 5자루에 3,000원이에요. 한 자루 가격이 더 저렴한 쪽은 어느 묶음일까요?",
        options: [
          ["3자루 묶음", "2,100원을 3으로 나누면 한 자루에 700원이에요."],
          ["두 묶음이 같아요", "가격을 자루 수로 각각 나누면 700원과 600원이 나와요."],
          ["5자루 묶음", "3,000원을 5로 나누면 600원이에요. 3자루 묶음보다 한 자루에 100원 저렴해요."],
        ],
      },
    ],
  },
  {
    title: "구독",
    Icon: LuCalendarDays,
    goal: "자동으로 나가는 돈을 미리 계산해요.",
    cases: [
      {
        prompt: "그림 앱은 첫 달이 무료이고 두 번째 달부터 매달 4,500원이에요. 첫 달부터 4개월 동안 쓰면 총 얼마를 낼까요?",
        options: [
          ["4,500원", "4,500원은 한 달 요금이에요. 두 번째 달부터 네 번째 달까지 세 번 나가요."],
          ["13,500원", "무료인 첫 달을 빼면 3개월이에요. 4,500원씩 세 번 내서 13,500원이에요."],
          ["18,000원", "4개월에 매달 요금을 냈다면 18,000원이에요. 첫 달이 무료이므로 한 달 요금을 빼요."],
        ],
      },
      {
        prompt: "게임 앱 무료 체험이 금요일에 끝나고 토요일부터 요금이 나가요. 다음 달에는 쓸 계획이 없다면 언제 설정을 확인할까요?",
        options: [
          ["금요일이 지나기 전에 해지 조건을 확인해요", "다음 결제일과 해지에 필요한 시간을 미리 확인하면 예상하지 못한 요금을 피할 수 있어요."],
          ["토요일에 결제되면 그때 살펴봐요", "토요일에 이미 결제될 수 있어요. 환불 조건도 앱마다 다를 수 있어요."],
          ["앱만 지우면 구독 설정도 정리돼요", "앱을 지워도 구독은 이어질 수 있어요. 결제한 곳의 구독 설정에서 확인해요."],
        ],
      },
    ],
  },
  {
    title: "낯선 결제 요청",
    Icon: LuShieldCheck,
    goal: "긴급하다는 말에 멈춰서 확인해요.",
    cases: [
      {
        prompt: "친구 이름으로 ‘지금 바로 이 계좌로 8,000원만 보내 줘’라는 메시지가 왔어요. 처음에는 무엇을 할까요?",
        options: [
          ["급하다고 하니 빨리 보내요", "돈을 보내기 전에 실제 친구가 보낸 요청인지 먼저 확인할 시간이 필요해요."],
          ["그 메시지에 적힌 새 번호로만 연락해 봐요", "메시지와 새 번호가 같은 사람이 보낸 것일 수 있어요. 이미 알고 있던 연락처를 사용해요."],
          ["송금을 멈추고 아는 번호로 친구와 확인해요", "기존 연락처로 친구에게 확인하면 메시지가 진짜인지 살펴볼 수 있어요. 고민되면 믿을 만한 보호자에게 보여줘요."],
        ],
      },
      {
        prompt: "처음 보는 사이트가 ‘당첨 선물을 받으려면 결제 비밀번호를 적어 주세요’라고 해요. 어떻게 할까요?",
        options: [
          ["선물이 아까우니 결제 비밀번호를 입력해요", "비밀번호로 계좌나 결제가 이용될 수 있어요. 먼저 믿을 만한 어른에게 화면을 보여줘요."],
          ["입력을 멈추고 보호자에게 사이트를 보여줘요", "요청을 멈추면 비밀번호를 지킬 수 있어요. 아는 사람과 출처를 확인해요."],
          ["친구에게 먼저 링크를 보내요", "문제가 있는 링크라면 친구에게도 전달돼요. 보호자와 화면을 먼저 살펴보세요."],
        ],
      },
    ],
  },
];

export default function Practice() {
  const [activity, setActivity] = useState(0);
  const [level, setLevel] = useState(0);
  const [answer, setAnswer] = useState(null);
  const questionHeading = useRef(null);
  const optionButtons = useRef([]);
  const switchFocus = useRef(false);
  const selected = activities[activity];
  const question = selected.cases[level];

  useEffect(() => {
    if (switchFocus.current) questionHeading.current?.focus();
    switchFocus.current = false;
  }, [activity, level]);

  function chooseActivity(index) {
    switchFocus.current = index !== activity || level !== 0;
    setActivity(index);
    setLevel(0);
    setAnswer(null);
  }

  return (
    <EducationLayout title="생활 금융 연습" description="생활에서 만나는 돈 문제를 풀고, 선택의 결과를 확인해 봐요." illustration={moliIllustration}>
      <div className="education-practice-layout">
        <section className="education-practice-topics" aria-labelledby="practice-topics">
          <h2 id="practice-topics">연습 주제</h2>
          <div role="group" aria-labelledby="practice-topics" className="education-practice-nav">
            {activities.map(({ title, Icon }, index) => (
              <button type="button" className="education-button" key={title} aria-pressed={index === activity}
                onClick={() => chooseActivity(index)}>
                <Icon aria-hidden="true" />{title}
              </button>
            ))}
          </div>
        </section>
        <div className="education-practice-workspace">
          <section className="education-panel education-practice-problem" aria-labelledby="practice-question">
            <div className="education-practice-heading">
              <div>
                <h2>{selected.title}</h2>
                <p className="education-muted">{selected.goal}</p>
              </div>
              <span className="education-practice-progress" aria-label={`${selected.cases.length}개 상황 중 ${level + 1}번째`}>
                {level + 1} / {selected.cases.length}
              </span>
            </div>
            <h3 id="practice-question" ref={questionHeading} tabIndex={-1}>{question.prompt}</h3>
            <div role="group" aria-label="어떻게 할까요?" className="education-practice-options">
              {question.options.map(([label], index) => (
                <button type="button" className="education-button" key={label} aria-pressed={answer === index}
                  ref={(node) => { optionButtons.current[index] = node; }}
                  onClick={() => setAnswer(index)}>
                  <span className="education-practice-mark" aria-hidden="true">{answer === index && <LuCheck />}</span>
                  {label}
                </button>
              ))}
            </div>
            {answer !== null && (
              <>
                <div role="status" className="education-feedback education-notice">
                  <p>같이 확인해요</p>
                  <p>{question.options[answer][1]}</p>
                </div>
                <div className="education-actions education-practice-actions">
                  <button type="button" className="education-button" onClick={() => {
                    optionButtons.current[answer]?.focus();
                    setAnswer(null);
                  }}>다시 고르기</button>
                  <button type="button" className="education-button education-primary" onClick={() => {
                    switchFocus.current = true;
                    setLevel((value) => (value + 1) % selected.cases.length);
                    setAnswer(null);
                  }}>{level === 0 ? "비슷한 상황 풀어 보기" : "첫 상황으로 돌아가기"}<LuArrowRight aria-hidden="true" /></button>
                </div>
              </>
            )}
          </section>
          <div className="education-practice-goals">
            <Link className="education-button" to={goalsPath}><LuCoins aria-hidden="true" />내 저축 목표 보기<LuArrowRight aria-hidden="true" /></Link>
          </div>
        </div>
      </div>
    </EducationLayout>
  );
}
