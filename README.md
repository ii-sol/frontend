<p align="center">
  <img src="./src/assets/img/Mission/missionMain.svg" width="126" alt="미션을 안내하는 iSOL 캐릭터 솔">
</p>
<h1 align="center">iSOL 자녀 웹</h1>
<p align="center">이번 용돈으로 무엇을 할지, 솔과 함께 생각해 봐요.</p>
<p align="center">
  <a href="https://sinhan-isol.site/child/"><strong>자녀 데모 열기</strong></a> ·
  <a href="https://github.com/ii-sol/frontend-B">보호자 웹</a> ·
  <a href="https://github.com/ii-sol/isol-backend">백엔드</a> ·
  <a href="https://github.com/ii-sol/isol-backend/tree/develop/isol/ops/e2e">검증 가이드</a>
</p>

## 오늘의 돈을 스스로 관리하는 법

초등학생부터 중학생까지, 가족과 함께 금융을 연습하는 iSOL의 자녀 화면입니다. 하고 싶은 미션으로 용돈을 벌거나 부모님에게 필요한 돈을 요청하고, 돈 캘린더와 저축 목표에서 선택의 결과를 돌아볼 수 있어요.

| 화면 | 할 수 있는 일 |
| --- | --- |
| 홈 · 나의 계좌 | 쓸 수 있는 돈을 확인하고, 연결된 가족에게 송금하거나 입출금 내역 열기 |
| 용돈 · 미션 | 정기 용돈 지급일 확인, 새 요청 보내기, 보호자가 맡긴 미션 수락, 완료 확인 요청과 보상 상태 조회 |
| 돈 캘린더 · 저축 목표 | 사용한 돈 기록, 용돈·대출·상환 날짜 확인, 저축 계획 세우기와 보호자에게 목표 공유하기 |
| 생활 금융 연습 | 거스름돈, 단위 가격, 꼭 필요한 지출, 구독과 낯선 결제 요청을 가상 문제로 풀기 |
| 대출 | 보호자를 골라 신청하고, 지급 결과와 상환 일정, 상환 영수증 확인 |
| 모의투자 | 국내·미국 주식과 ETF 탐색, 일봉·분봉·거래량 읽기, KRW↔USD 모의 환전, 가상 매수·매도 |

## 화면에서 해결한 문제

- **가족에게 돈 보내기**는 이름과 가운데를 가린 계좌번호를 보여 줍니다. 확인 화면까지 고른 상대를 유지하고, 같은 요청으로 송금 결과를 다시 조회할 수 있습니다. [계좌 화면과 로직](src/pages/Account)
- **받은 미션과 보낸 미션**을 분리해 누가 응답할 차례인지 확인할 수 있습니다. 완료를 요청한 뒤에는 승인 여부와 보상 지급 상태를 보고, 지급이 확인되면 입출금 내역에서 확인할 수 있습니다. [미션 화면과 로직](src/pages/Mission)
- **호가 선택**은 매수 상한 또는 매도 하한을 주문에 담습니다. 시가총액순으로 종목을 살펴보고, 미국 개장 전·시간외 시세의 기준가와 시각을 확인할 수 있습니다. 거래와 환전은 교육용 모의계좌에 기록됩니다. [시장 탐색과 주문 화면](src/pages/Investment)

## 로컬에서 실행하기

React, Vite, React Router, Redux Toolkit과 Styled Components를 사용합니다. 차트는 Lightweight Charts로 그립니다. 두 역할을 함께 사용하려면 백엔드 가이드의 통합 환경을 먼저 준비합니다. [백엔드 실행 가이드](https://github.com/ii-sol/isol-backend#로컬에서-실행하기)

```sh
npm ci
VITE_API_BASE_URL=http://localhost:41810/api/child VITE_OTHER_APP_URL=http://localhost:5174 \
  npm run dev -- --port 5173 --strictPort
```

`http://localhost:5173`에서 자녀 웹을 엽니다. 자녀 API를 직접 띄운 경우 기본 API 주소는 `http://localhost:8080/api`입니다. 통합 배포는 `/child/` 아래에 배치합니다.

```sh
npm run lint
VITE_API_BASE_URL=/api/child VITE_OTHER_APP_URL=/parent/ npm run build -- --base=/child/
```

라우터에서 페이지 제목과 주소를 관리하고, 서비스 코드에서 로그인 상태와 API 호출을 관리합니다. 화면과 업무 흐름은 Chromium·WebKit에서 모바일, 태블릿, 데스크톱 크기로 검증합니다. [라우터](src/router/main-router.jsx) · [서비스 코드](src/services) · [화면·업무 검증 가이드](https://github.com/ii-sol/isol-backend/tree/develop/isol/ops/e2e)

## 만든 사람들

신한투자증권 프로디지털 아카데미 3기 1조 · 김현수, 김미래, 박예린, 박지민, 양은수, 정우성. [원 프로젝트 역할 분담](https://github.com/ii-sol/isol-backend#원-프로젝트-팀)
