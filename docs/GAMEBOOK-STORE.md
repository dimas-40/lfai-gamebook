# LFAI GAMEBOOK STORE 발간 원칙

**DTSLIB 파피루스에서 집필한 한 권을, 독자가 직접 선택하고 연습하는 한 편의 앱으로 출판한다.**

2027년 1월 1일 · 창간 기록 1판 · DTSLIB × LFAI

[게임북 스토어](https://dimas-40.github.io/lfai-gamebook/) · [원작 서가 28권](https://dimas-40.github.io/lfai-gamebook/store/) · [파피루스](https://dtslib.com/) · [권별 데이터](../store/books.js)

## 1. 출판사가 쌓아 온 시간을 다시 쓰는 법

한 가게를 열기까지의 시행착오를 소설로 쓰면 인물과 사건이 남는다. 잡지에서 그 가게의 하루를 다루면 현장의 순서와 판단이 남는다. 게임북은 독자에게 그 판단을 맡긴다. 독자가 다음 페이지를 바꿀 수 있는 지점이 한 편의 시작이다.

예를 들어 [03권 《빵 굽는 시간》](https://dtslib.com/repos/hoyadang.com.html)을 읽은 독자가 [빵집의 첫 판](https://dimas-40.github.io/lfai-gamebook/store/#v03)을 연다. 아침 9시까지 빵을 내놓으려면 45분이 걸린다. 8시 15분에 시작하면 첫 손님에게 막 식힌 빵을 건넨다. 8시 30분에 시작하면 다른 빵으로 첫 진열을 준비해야 한다. 이 시간과 선택은 수업을 위해 지어낸 설정이다.

이 사업에서 오래 쌓이는 것은 **원작과 판본, 그리고 한 작품을 여러 번 다르게 경험하게 만드는 제작 능력**이다. 창간 때 제안한 ‘이익잉여금을 자본금으로 옮기는 것처럼’이라는 표현은 그 관계를 설명하는 비유다. 축적한 집필 경험을 다음 제품의 제작 기반으로 다시 투입한다는 뜻이다. 이 문서는 회계 처리나 자산 평가를 다루지 않는다.

## 2. 원작 한 권과 앱 한 편의 관계

| 주체 | 맡는 일 | 남기는 기록 |
|---|---|---|
| DTSLIB 파피루스 | 이야기, 자료, 초고와 시행착오를 누적 집필한다 | 원작 권호와 독자가 열 수 있는 출처 |
| GAMEBOOK STUDIO | 원작에서 독자가 개입할 장면을 골라 선택, 행동, 결과를 쓴다 | 각색 대본, 사용한 원본의 범위, 검토 이력 |
| GAMEBOOK ENGINE | 선택, 음성, 그림, 대국, 수학 등 공통 실행 기능을 제공한다 | 기능별 검증과 호환성 |
| LFAI GAMEBOOK STORE | 작품에서 플레이로, 플레이에서 원작으로 이어 준다 | 고유 주소, 판 번호, 현재 제공 범위 |
| MY LIBRARY | 읽던 곳과 학습 기록을 다음 방문으로 이어 준다 | 기기와 판본별 기록 |

위 표는 제품의 역할 분담이다. 현재 스튜디오는 제작용 스크립트, 엔진은 과목별 공통 코드로 존재한다. 서가에는 브라우저별 마지막 선택과 읽은 권 수가 남는다. 별도 제작 앱, 결제, 계정 간 동기화는 아직 없다.

### 초판에서 지키는 약속

1. **원작을 보존한다.** 공개 소개와 권호를 연결한다. 비공개 저장소의 본문이나 내부 편집 자료는 옮기지 않는다. 원작의 실존 인물, 대화, 사진, 목소리를 새 판에 실을 때는 사용 범위를 확인한다.
2. **권마다 독립적으로 진입한다.** 서가 주소 뒤에 `#v03`처럼 고정된 권 번호를 붙인다. 누구나 해당 권을 바로 열 수 있다. 한 권의 이야기와 판 번호를 다른 권과 별개로 고친다.
3. **선택에는 결과가 따른다.** 두 답 가운데 어느 쪽을 택해도 그에 따른 변화를 보여 준다. 계산에는 검산을, 창작에는 관점의 차이를 보여 준다.
4. **발행한 판을 추적한다.** 원작의 권호와 게임북의 판 번호를 구분한다. 기존 판과 같은 의미의 수정은 기록을 유지한다. 선택지의 순서나 의미가 달라지면 해당 권만 새 판으로 올린다. 이전 판은 Git 이력에, 이전 선택은 종전의 브라우저 키에 남긴다.
5. **새 작품은 검토한 뒤 추가한다.** 서가의 다음 권호를 부여하고 원작 주소, 각색 범위, 두 선택과 결과, 판 번호를 등록한다. 한 작품에서 여러 수업이 나오면 공통 원작을 표시한다. 계정에 새 저장소가 생겨도 자동으로 발행하지 않는다.

## 3. 창간 시점의 발행 범위

파피루스가 공개한 [서가 목록](https://dtslib.com/assets/press/catalog.js)을 기준으로 28권의 번호·제목·상세 주소를 대조했다. 각 권은 현재 한 장면과 두 갈래 결과로 구성된 짧은 게임북이다. 하나의 웹사이트와 배포 절차를 공유한다. 원작별 설치 파일 28개를 따로 배포하는 구조는 향후 선택 사항이다.

기존 다섯 분야는 반복 연습을 위한 별도 수업이다. [바둑](https://dimas-40.github.io/lfai-gamebook/lesson/pair.html?auto=1)은 한 수, [보컬](https://dimas-40.github.io/lfai-gamebook/vocal/)은 한 음, [그림](https://dimas-40.github.io/lfai-gamebook/sketch/)은 한 획, [링구아](https://dimas-40.github.io/lfai-gamebook/lingua/)는 한마디, [수학](https://dimas-40.github.io/lfai-gamebook/lesson/#math)은 한 줄의 풀이를 주고받는다. 기기 연동은 [링구아와 삼성 웹툰 제작 기록](LINGUA-B2C.md)을 따른다. 원작 서가의 선택 결과는 미리 집필한 문장으로 제공한다.

### 다음 판을 고르는 기준

- **03권**에 굽는 양과 주문 수를 바꾸는 실험을 넣어 상황별 계획을 비교한다.
- **09권**에서 손글씨 한 획을 그려 보고 작은 화면에서 뭉친 부분을 찾아본다.
- **10권**에서 독자가 손님에게 식감을 영어로 설명하고, 다른 말로 바꿔 다시 시도한다.
- **12권**에서 독자가 풀이 한 줄을 고쳐 원래 식에 대입한다.

실제 독자와 첫 선택까지 걸린 시간, 반대 선택을 해 본 이유, 원작을 다시 읽었는지, 다음 날에도 다른 상황에 적용할 수 있는지를 확인한다. 현재 서가는 사용자의 답을 외부로 수집하지 않는다.

## 4. 초판 원작 대조표

왼쪽은 파피루스의 공개 소개로, 오른쪽은 이 판의 선택 장면으로 이동한다.

| 권 | 원작 | 게임북 |
|---|---|---|
| 01 | [말로 지은 출판사](https://dtslib.com/repos/dtslib-papyrus.html) | [첫 문장 고르기](https://dimas-40.github.io/lfai-gamebook/store/#v01) |
| 02 | [탱고의 첫걸음](https://dtslib.com/repos/espiritu-tango.html) | [두 사람의 한 걸음](https://dimas-40.github.io/lfai-gamebook/store/#v02) |
| 03 | [빵 굽는 시간](https://dtslib.com/repos/hoyadang.com.html) | [빵집의 첫 판](https://dimas-40.github.io/lfai-gamebook/store/#v03) |
| 04 | [손안의 작업실](https://dtslib.com/repos/termux-bridge.html) | [작은 화면의 우선순위](https://dimas-40.github.io/lfai-gamebook/store/#v04) |
| 05 | [식당에서 카메라를 켜면](https://dtslib.com/repos/parksy-webzine.html) | [점심 영업의 첫 컷](https://dimas-40.github.io/lfai-gamebook/store/#v05) |
| 06 | [소리의 밑그림](https://dtslib.com/repos/parksy-audio.html) | [여운을 편집하는 법](https://dimas-40.github.io/lfai-gamebook/store/#v06) |
| 07 | [일이 수업이 되는 순간](https://dtslib.com/repos/eae-univ.html) | [경험담을 문제로](https://dimas-40.github.io/lfai-gamebook/store/#v07) |
| 08 | [대화의 뒷장](https://dtslib.com/repos/parksy-logs.html) | [다시 쓰는 질문](https://dimas-40.github.io/lfai-gamebook/store/#v08) |
| 09 | [손글씨와 한 컷](https://dtslib.com/repos/parksy-image.html) | [획 하나로 남기기](https://dimas-40.github.io/lfai-gamebook/store/#v09) |
| 10 | [도넛이 건너간 바다](https://dtslib.com/repos/papafly.html) | [도넛 한입의 번역](https://dimas-40.github.io/lfai-gamebook/store/#v10) |
| 11 | [칠판 위의 설계도](https://dtslib.com/repos/OrbitPrompt.html) | [칠판을 여는 순서](https://dimas-40.github.io/lfai-gamebook/store/#v11) |
| 12 | [한 문제를 푸는 법](https://dtslib.com/repos/koosy.html) | [풀이에서 멈춘 줄](https://dimas-40.github.io/lfai-gamebook/store/#v12) |
| 13 | [나만의 방송국](https://dtslib.com/repos/parksy.kr.html) | [저녁 방송 편성](https://dimas-40.github.io/lfai-gamebook/store/#v13) |
| 14 | [배우의 눈과 연출의 눈](https://dtslib.com/repos/gohsy.html) | [두 번째 테이크](https://dimas-40.github.io/lfai-gamebook/store/#v14) |
| 15 | [두 번째 전화기](https://dtslib.com/repos/phoneparis.html) | [다음 사람의 첫 기록](https://dimas-40.github.io/lfai-gamebook/store/#v15) |
| 16 | [함께 늙는 공간](https://dtslib.com/repos/alexandria-sanctuary.html) | [산책길의 갈림길](https://dimas-40.github.io/lfai-gamebook/store/#v16) |
| 17 | [경제를 읽는 층계](https://dtslib.com/repos/dtslib.kr.html) | [숫자와 해석](https://dimas-40.github.io/lfai-gamebook/store/#v17) |
| 18 | [그림을 배우는 사람들](https://dtslib.com/repos/artrew.html) | [그림 수업의 기준](https://dimas-40.github.io/lfai-gamebook/store/#v18) |
| 19 | [옷 한 벌의 여정](https://dtslib.com/repos/gohsy-fashion.html) | [한 벌을 알아보는 법](https://dimas-40.github.io/lfai-gamebook/store/#v19) |
| 20 | [다시 세우는 작업실](https://dtslib.com/repos/dtslib-localpc.html) | [작업실 복구 연습](https://dimas-40.github.io/lfai-gamebook/store/#v20) |
| 21 | [가게가 자리 잡는 법](https://dtslib.com/repos/buddies.kr.html) | [두 동선이 만나는 자리](https://dimas-40.github.io/lfai-gamebook/store/#v21) |
| 22 | [하나의 원고 여러 목소리](https://dtslib.com/repos/dtslib-branch.html) | [한 문장 두 목소리](https://dimas-40.github.io/lfai-gamebook/store/#v22) |
| 23 | [녹음실의 불이 켜지면](https://dtslib.com/repos/gohsy-production.html) | [목소리의 빈자리](https://dimas-40.github.io/lfai-gamebook/store/#v23) |
| 24 | [교실 밖의 방송](https://dtslib.com/repos/eae.kr.html) | [화면 밖의 학습자](https://dimas-40.github.io/lfai-gamebook/store/#v24) |
| 25 | [한 사람이 회사가 될 때](https://dtslib.com/repos/buckleychang.com.html) | [첫 의뢰를 기록하다](https://dimas-40.github.io/lfai-gamebook/store/#v25) |
| 26 | [작은 앱의 생애](https://dtslib.com/repos/dtslib-apk-lab.html) | [첫 사용자의 10초](https://dimas-40.github.io/lfai-gamebook/store/#v26) |
| 27 | [땅을 읽는 사람들](https://dtslib.com/repos/namoneygoal.html) | [현장 메모의 경계](https://dimas-40.github.io/lfai-gamebook/store/#v27) |
| 28 | [브라우저 안의 도구들](https://dtslib.com/repos/dtslib-cloud-appstore.html) | [작은 도구의 첫 화면](https://dimas-40.github.io/lfai-gamebook/store/#v28) |

## 5. 개발 기록

저장소는 `dimas-40/go`에서 `lfai-ghost`, `lfai-game`을 거쳐 `dimas-40/lfai-gamebook`으로 이어진다. [직전 수업판](https://github.com/dimas-40/lfai-gamebook/commit/f741344)을 보존한다. 게임북 초판에는 스토어 명칭, 원작 연결, 분류별 서가, 권별 진도와 재방문 기능이 들어갔다.

권을 추가하거나 개정할 때 [권별 데이터](../store/books.js)와 위 대조표를 함께 갱신한다. `npm test`에서 권호 중복, 장면 누락과 원작 링크 일치를 확인한다. 사이트 전체를 배포한 뒤 해당 권의 직접 주소, 새로고침, 다른 권의 기존 선택, 원작 링크를 재확인한다.

## 6. 첫 번째 연계 작품 《런던행 막차》

[서가 02권](https://dimas-40.github.io/lfai-gamebook/store/#v02)의 책이 역 안 카페에 놓인다는 설정으로 [링구아 영어 게임북 01](https://dimas-40.github.io/lfai-gamebook/lingua/train/)을 발행했다. 탱고 수업의 한 장면을 보존하고, 같은 소재로 다섯 장의 영어 대화를 따로 썼다. 결말에서 독자는 다시 서가로 돌아갈 수 있다. [대본, 게임 규칙과 재현 방법](LINGUA-LAST-TRAIN.md)을 기록했다.
