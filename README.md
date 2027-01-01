# LFAI Gamebook Store

**[개발일지 전체 목차](docs/dev-logs/README.md)** · **[바둑 우선과 무료 공개 · 2027년 1월 1일](docs/dev-logs/2027-01-01-go.md)** · **[Tab S9 실기기 시험과 화면 수정](docs/dev-logs/2027-01-01-tab-s9.md)** · [런던행 막차 32경로 시각표](docs/dev-logs/2027-01-01/routes.md)

[스토어 홈](https://dimas-40.github.io/lfai-gamebook/) · [파피루스 원작 서가](https://dimas-40.github.io/lfai-gamebook/store/) · **[게임북 출판 원칙과 28권 전환 기록](docs/GAMEBOOK-STORE.md)**

## [19줄 해설 바둑 · 흑돌부터 두기](https://dimas-40.github.io/lfai-gamebook/lesson/pair.html?auto=1)

휴대전화에서 무료로 대국하고 매 수 해설을 읽는다. 기본 상대는 기기에서 계산한다. [단수 연습](https://dimas-40.github.io/lfai-gamebook/lesson/#go) · [내 AI와 두기](https://dimas-40.github.io/lfai-gamebook/lesson/pair.html) · [3D 대국과 기보 복기](https://dimas-40.github.io/lfai-gamebook/go.html) · [실행과 기보 호환성](docs/ARCADE.md)

휴대전화로 한 권을 열고 직접 선택해 본다. 파피루스의 공개 원작 28권을 바탕으로 권마다 두 가지 선택과 그 결과를 썼다. 각 권은 고유 주소와 판 번호를 가진다. 기존 수업과 AI 대국도 같은 곳에서 실행한다.

## [링구아 01 《런던행 막차》](https://dimas-40.github.io/lfai-gamebook/lingua/train/)

막차가 떠나기까지 12분. 카페에서 누군가 놓고 간 《탱고의 첫걸음》을 발견했다. 영어 다섯 마디로 세 가지 결말을 찾아보고, 어려웠던 대사를 내 목소리로 다시 연습한다. [제작 기록과 검사 방법](docs/LINGUA-LAST-TRAIN.md)

## 내 AI와 배우는 게임

[전체 수업](https://dimas-40.github.io/lfai-gamebook/#library) · [링구아 여섯 과목](https://dimas-40.github.io/lfai-gamebook/lingua/) · [발음](https://dimas-40.github.io/lfai-gamebook/lingua/phonics.html) · [영어 철자 연습](https://dimas-40.github.io/lfai-gamebook/lingoa/spelling.html) · [수업 추가 기준](docs/LEARNING.md)

[실전 대화](https://dimas-40.github.io/lfai-gamebook/lingua/live.html#cafe) · [링구아 B2C 조사와 삼성 웹툰 MCP 연결](docs/LINGUA-B2C.md)

[플랫폼 구상](docs/GHOST-PLATFORM.md) · [실행 방법](docs/ARCADE.md) · [보컬](https://dimas-40.github.io/lfai-gamebook/vocal/) · [그림](https://dimas-40.github.io/lfai-gamebook/sketch/)


- **내 에이전트**에서 본인의 Codex나 Claude에 판을 직접 건네고 받은 한 수를 적용한다. 계정과 비밀번호를 받지 않는다. 프로그램에서 구독 세션을 자동 호출하지 않는다.
- **바로 두는 AI**는 기기의 경량 엔진이 응수한다. 개인 수업의 설명은 과목별 규칙, 미리 작성한 문장과 합성 음성을 사용한다.
- 홈과 종목별 화면은 MXCM과 같은 디지털 배우를 불러온다. 안내 듣기를 누르면 박태정 작가의 목소리로 합성한 대사와 입 모양이 함께 재생된다. 개발용 로컬 서버에서 같은 출처에 `/lfai-webgl/stage/`가 없는 경우 배우의 첫 화면으로 대체한다. 수업과 대국은 계속 사용할 수 있다.
- [제품 구상 · 자료 검토 · 구현 범위](docs/LFAI-GHOST.md)

## PARKSY GO · 기존 바둑 본편

온톨로지 그래프로 바둑판을 펴고 WebGPU 또는 WebGL2로 그린다. 기존 소스의 진입점은 `go.html`이다.

## 지금 동작하는 것 (실측)

- 19×19 온톨로지 격자: **361 노드 · 684 인접 링크**. 9×9·13×13은 같은 격자의 중앙 창을 사용.
- 규칙 엔진: 착수·따냄·자충수·단순 패·초패(해시 이력)·패스·두 번 패스 종국·기권·무르기.
- 계가: 중국식(면적)·일본식(집+따냄), 덤 설정.
- SGF 가져오기/내보내기.
- AI: 시드 고정 플레이아웃 + 정적 평가. 난이도 easy/normal/strong/max(시간 예산 450/1200/2600 ms).
- GPU 영향도 맵: 원시 WGSL 컴퓨트 1회 디스패치, CPU 식과 같은 가중치. WebGPU 장치가 없으면 CPU 폴백.
- AI는 Web Worker에서 실행되어 UI를 멈추지 않음.

## 검증 상태

- 대국 규칙, 경기 물리, 작전 입력, 음정, 그림, 안내 음원 등 자동 테스트는 `npm test`로 실행한다. 기기 선택과 컷 복구는 `python3 -B tests/lingua-device.py`로 점검한다.
- 헤드리스 Chrome(WebGPU/SwiftShader)에서는 Dawn readback이 `Instance dropped`로 실패하는 환경 버그를 실측. **headed Chrome(Xvfb)에서는 WebGPU 컴퓨트·영향도·착수·AI가 정상**, 콘솔 오류 0.
- WebGL2 폴백(`?gl=1`)은 영향도용 WebGPU 컴퓨트를 별도 장치로 연다.
- 실기기(S25 Ultra Adreno 830) 브라우저 실측은 아직 하지 않았습니다.

## 개발 계획

- [AI 바둑 엔진 개발 계획서](docs/DEVELOPMENT-PLAN_Claude.md)

## 실행

```bash
python3 -m http.server 8899
# http://127.0.0.1:8899/
```

GitHub Pages는 `.github/workflows/pages.yml`이 `main` 푸시마다 배포합니다.

## 정직한 표기

- 브라우저의 WebGPU가 하위 그래픽 API를 선택한다. 플랫폼 기반 백엔드 표기는 추정치이며 네이티브 Vulkan 로더를 직접 호출하지 않는다.
- AI는 KataGo가 아닙니다. 현재는 플레이아웃 기반의 약한 엔진이며, KataGo 연동은 별도 계획입니다.
- 영향도는 시각화용 근사치이며 형세 판정의 정본이 아닙니다.

## 라이선스

- 이 저장소 코드: MIT (`LICENSE`)
- three.js r186: MIT (`vendor/three/LICENSE`) — `THIRD-PARTY-NOTICES.md` 참고
