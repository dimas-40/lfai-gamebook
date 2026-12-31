# 링구아 · 갤럭시 웹툰 한 편으로 영어 다섯 마디를 연습하는 방법

2027년 1월 1일 · LFAI Game 제품 기록

[실전 대화 열기](https://dimas-40.github.io/lfai-gamebook/lingua/live.html#cafe) · [따라 읽기](https://dimas-40.github.io/lfai-gamebook/lingua/#speaking/cafe) · [전체 수업 설계](LEARNING.md)

## 소비자가 해 보는 첫 장면

카페 직원이 무엇을 마실지 묻는다. 학습자는 아이스 라테를 주문한다. 주문을 알아들으면 컵 크기를 묻고, 잘 안 들리면 같은 장면을 한 번 더 연습한다. 주문을 마치면 다섯 번의 문답이 말풍선으로 펼쳐진다. 한 줄을 누르면 영어 예시가 들린다. 어려웠던 문장은 ‘내일 다시’로 남긴다.

같은 대본으로 수업과 발행 초안을 만든다. 티스토리에서 다섯 컷을 읽은 독자가 마지막 링크를 누르면 그 장면에 들어와 직접 대답한다. 제작자는 갤럭시와 기존 자동화 도구를 사용한다. 독자는 브라우저만으로 시작한다. 이 유입 경로는 초안까지 제작했고 실제 블로그 전환율은 측정 전이다.

## 비슷한 접근을 조사한 결과

| 조사 대상 | 관찰 내용 | 제품에 반영한 결정 |
|---|---|---|
| [IMMERSE](https://support.immerse.com/en/ai-conversation-partners-learner-help-center)와 [Duolingo](https://blog.duolingo.com/ai-and-video-call/) | 장소에 맞는 가상 상대와 단계가 있는 말하기 연습이 이미 상용화됐다. | 카페, 기차역, 호텔, 회의실에서 매번 달성할 목표를 하나씩 제시한다. |
| [LangTeacher](https://github.com/janosdios/langteacher)와 [Babblr](https://github.com/pkuppens/babblr) | 기기에서 음성 인식과 언어 모델을 결합하거나 실행 방식을 선택할 수 있다. | 개인용 휴대폰에서 Whisper와 Qwen을 시험한다. 공개판은 별도 계정 없이 입력할 수 있다. |
| [말하기 피드백에 관한 학습자 토론](https://www.reddit.com/r/languagelearning/comments/1q4zpt9/)과 [음성 교정 경험](https://www.reddit.com/r/languagelearning/comments/1sxgkfg/) | 교정이 부족하거나, 이미 맞게 한 말을 잘못 지적하는 데 불편을 느낀다는 사례가 있다. | 자유 응답은 의도만 확인한다. 발음 점수는 사용자가 예시를 따라 읽고 선택했을 때 제시한다. |
| [ReCALL의 발음 학습 메타분석](https://www.cambridge.org/core/journals/recall/article/effectiveness-of-automatic-speech-recognition-in-eslefl-pronunciation-a-metaanalysis/A915444CF252B61D14961D2FE733822D) | 구체적인 교정이 있는 연구에서 단순 전사나 정오 응답보다 평균 효과가 컸다. | 근거가 충분하면 단어 하나와 발음 기호를 표시하고 불충분하면 재녹음을 안내한다. |
| [제2언어 간격 학습 메타분석](https://onlinelibrary.wiley.com/doi/abs/10.1111/lang.12479) | 연습을 여러 시점에 나누는 방식에 학습 효과가 있다. | 기기 현지 날짜가 바뀌면 선택한 대화를 우선 복습한다. 하루 간격의 적합성은 별도 검증한다. |

이 자료는 학습 방식의 근거다. 한국 시장의 구매 의사, 발음 점수의 정확도와 경쟁 우위는 실제 이용자와 검증해야 한다.

## 기존 삼성 웹툰 자동화의 재사용

기존 제작기 `tablet_webtoon_mcp.py` 18,265행에서 MCP 도구 128개를 확인했다. 기기 상태를 확인하고 작업을 예약한 다음, 콘티별로 삼성 그리기 도우미를 조작하고 결과 파일을 회수한다. 어둡거나 비어 있거나 중복된 컷을 검수한다. 이어서 조립, 발행 전 검토, Pages와 티스토리 발행, 백업, 발행 결과 확인까지 이어지는 경로가 있다. `webtoon_scheduler.py`의 중복 방지와 재시작 처리도 검토했다. 기기 조작이 로컬이어도 삼성의 생성 기능은 기기와 서비스 조건에 따라 통신할 수 있다.

| 기존 단계 | 링구아 구현 | 중단·재개 기준 |
|---|---|---|
| 기기 확인 | [ADB 실행기](../tools/lingua_device.py)가 승인된 대상의 현재 사용자, 브라우저와 갤러리 설치를 확인한다. 개인판은 대상 기기의 수업 서버 응답도 검사한다. | 기기 미연결 시 화면을 열지 않는다. 공개 웹페이지에서 ADB 명령을 받지 않는다. |
| 콘티 설계 | [수업 대본](../lingua/scenes.js)과 [제작용 대사](../lingua/dialogue.json)의 일치를 검사한다. 장면별로 다섯 컷의 구도, 사물, 질문과 답을 만든다. | 같은 초안은 같은 폴더를 쓴다. 편집 흔적이 있으면 보존하고 중단한다. |
| 제작과 검수 | [스튜디오 연결기](../tools/lingua_studio.py)가 등록된 태블릿과 검토한 원본 버전, 작업 점유를 확인한다. 별도 실행 시 기존 `webtoon_generate`와 `webtoon_qa`를 호출한다. | 이미 받은 컷은 건너뛴다. 재검수 탈락분만 따로 보관하고 다음 실행에서 보충한다. |
| 수업 재개 | [진행 상태](../lingua/rounds.js)에 현재 순서, 다음 복습일과 완료 횟수를 저장한다. | 같은 브라우저와 사이트 주소에서 이어진다. 복습 때문에 기존 진도가 바뀌지 않는다. |
| 배포 | `conti.json`과 `tistory.html`에 예시 대사와 해당 장면 주소를 넣는다. 실기기 검수를 통과하면 로컬 그림 미리보기를 조립한다. | 기존 일괄 실행기는 기본값으로 발행할 수 있으므로 호출하지 않는다. 그림의 게시용 주소 변환과 티스토리 발행은 별도 단계다. |

## 운영 및 검증

- 공개 [실전 대화](../lingua/live.html)는 영어 입력과 장면별 규칙을 쓴다. [기기 내 음성 인식](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/processLocally)을 확인한 브라우저만 내장 음성 입력을 사용한다. 키보드 받아쓰기는 사용자의 키보드 설정을 따른다.
- 개인판은 휴대폰 로컬 서버에서 [Whisper](https://github.com/ggml-org/whisper.cpp)로 최대 15초의 영어를 읽고 Qwen2.5 0.5B와 규칙으로 다음 행동을 정한다. 모델은 전달 성공, 재확인, 다른 요청 중 하나만 제안한다. 대답에 따라 질문이 이어진다. 대본 외 자유 대화나 개인 구독 계정 자동 호출은 지원하지 않는다.
- [예시 따라 읽기 채점](../lingua/voice-check.js)은 [Pronunciada](https://github.com/moglearn/pronunciada)로 20개 예시 문장을 비교한다. 첫 채점 시 약 58 MB의 모델과 실행 파일을 브라우저에서 받는다. 소음, 발음 차이, 녹음 상태에 따라 값이 달라진다. [외부 구성 요소의 출처](../THIRD-PARTY-NOTICES.md)를 참고한다.
- 녹음과 입력 원문을 진도나 발행 자료로 저장하지 않는다. 공개판은 학습자 음성을 자체 서버로 보내지 않는다. 개인판의 음성 인식 요청은 같은 기기의 루프백 주소에만 보낸다.
- S25에서 합성 예시 20개를 기기 음성 인식과 의도 판정에 입력해 20개가 목표에 일치했다. 실제 화자, 억양과 소음 조건에서의 정확도는 미측정이다. 네 장면 초안의 반복 생성과 모의 컷 복구를 검사했다. 태블릿 실물 생성과 티스토리 발행은 미실시다.

## 실행 방법

개인판은 Python 3, llama-server, curl, CMake, Ninja와 C++ 빌드 환경을 사용한다. 별도 모델을 받기 전에 해당 배포 조건을 확인한다. [기본 환경](ARCADE.md)을 준비하고 프로젝트 루트에서 실행한다.

```sh
sh tools/model.sh
sh tools/speech.sh
python3 -B tools/ghost.py --port 17862
```

같은 기기에서 `http://127.0.0.1:17862/lingua/live.html#cafe`를 연다. 실제 기기 주소와 제작기 설정은 로컬에만 둔다. 공개 수업에는 아래 작업이 필요 없다.

```sh
python3 -B tools/lingua_device.py draft cafe
python3 -B tools/lingua_device.py status cafe --serial "$LINGUA_ADB_SERIAL" --local
python3 -B tools/phone.py "$LINGUA_ADB_SERIAL" lingua --scene cafe --local
```

[로컬 MCP](../tools/lingua_mcp.py)는 Python MCP SDK가 설치된 워크스테이션에서 stdio로 실행한다. `lingua_status`는 상태 조회, `lingua_open`은 선택한 수업 열기, `lingua_episode`는 예시 초안 작성이다. `LINGUA_ADB_SERIAL`은 작업자가 등록한 장치 한 대에 고정한다. 장면은 `cafe`, `rail`, `hotel`, `office`만 지원한다. 초안은 사용자 홈의 `lfai-lingua-drafts`에 남긴다.

제작기는 별도다. 기존 스튜디오 경로 `LINGUA_WEBTOON_SCRIPT`, 전용 태블릿 `LINGUA_TABLET_SERIAL`, 검토한 스크립트의 SHA-256 `LINGUA_STUDIO_SHA256`을 지정한다. `python3 -B tools/lingua_studio.py cafe`로 대상을 대조한다. 실제 작업은 태블릿이 준비됐을 때만 `--render`를 붙인다. MCP 웹 도구는 이 동작을 자동 실행하지 않는다. 회귀 시험은 `npm test`와 `python3 -B tests/lingua-device.py`로 실행한다.

## 첫 사업 실험

카페 한 편으로 시작한다. 같은 소재로 만든 읽기 전용 글과 직접 답하는 수업을 비교한다. 첫 대답까지 걸린 시간, 다섯 번의 대화 완료율, 다음 날 재도전율, 7일 뒤 예시 없이 같은 요청에 성공하는 비율을 관찰한다. 원어민 검토자가 이해한 대답을 시스템이 거절한 건도 따로 센다. 현재 공개판에는 행동 추적기를 넣지 않았다.

우선 검증할 가설은 짧은 콘텐츠를 보고 바로 말해 본 사람이 다음 날 같은 장소에서 한 번 더 말하고 싶어 하는지다. 이 결과로 다음 장면 제작과 유료 과정 실험을 결정한다. 보컬의 한 음, 그림의 한 획, 바둑의 한 수도 같은 방식으로 작게 시도할 수 있다.
