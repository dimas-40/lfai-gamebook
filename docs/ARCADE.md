# LFAI Gamebook · 바둑과 수업 실행 방법

[스토어](https://dimas-40.github.io/lfai-gamebook/) · [19줄 해설 대국](https://dimas-40.github.io/lfai-gamebook/lesson/pair.html?auto=1) · [3D 바둑과 기보 복기](https://dimas-40.github.io/lfai-gamebook/go.html)

## 무료 공개판

1. 첫 화면에서 **19줄 대국**을 누른다. 바둑판의 빈 교점을 누르고 아래에 표시된 좌표를 확인한 다음 착수한다. 백은 이용자 기기에서 다음 수를 계산한다.
2. **해설 기록**에서 흑과 백의 수를 읽는다. **무르기**를 누르면 다시 흑 차례로 돌아간다. 판을 보관하려면 화면을 떠나기 전에 **기보 저장**을 누른다.
3. [단수 연습](https://dimas-40.github.io/lfai-gamebook/lesson/#go)에서 돌을 살리는 수를 연습할 수 있다. [내 AI와 두기](https://dimas-40.github.io/lfai-gamebook/lesson/pair.html)는 판을 복사해 개인 에이전트에게 건네고 답을 받아 확인한다. 개인 구독과 계정은 선택 사항이다.
4. 보컬, 그림, 어학, 수학은 종목 탭에서 선택한다. 안내를 들으려면 **안내 듣기**를 누른다. 마이크를 쓰는 수업은 녹음 시 기기 권한이 필요하다.

## 기보 호환성

2027년 1월 1일 이후 새로 저장하는 파일은 `AP[parksy-go:2]` 표식을 쓴다. [SGF 좌표 규칙](https://www.red-bean.com/sgf/go.html)에 따라 D4를 `dp`로 보관한다. 예전 파일의 `AP[parksy-go:1]` 표식이 남아 있으면 기존 좌표로 불러온다. 원본을 보관한 채 3D 본편에서 읽고 새 이름으로 내보내면 다른 프로그램에서도 표준 좌표로 읽을 수 있다. 현재 지원 범위는 기본 착수와 패스 위주의 단일 진행 기보다.

## 개인 기기에서만 쓰는 선택 기능

공개판에서 바둑을 두는 데 아래 설치는 필요하지 않다. 별도 [링구아 실전 회화 실험](LINGUA-B2C.md)을 위해 개인 기기에 모델과 로컬 서버를 준비할 때만 사용한다.

Termux에 Python 3, curl, sha256sum, llama.cpp의 llama-server가 설치된 환경에서 저장소 루트를 기준으로 실행한다. [Qwen 공식 배포본](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF)의 4비트 모델 약 491MB를 최초 한 번 받고 해시를 확인한다. 보유한 호환 모델은 --model 옵션으로 선택한다.

```sh
sh tools/model.sh
python3 tools/ghost.py
```

기본 포트로 실행한 뒤 [로컬 홈](http://127.0.0.1:17861/)을 연다. 실전 회화 전용 포트와 음성 인식 설정은 [별도 안내](LINGUA-B2C.md)를 따른다.

디지털 배우는 공개판에서 같은 출처의 lfai-webgl 무대를 쓴다. 개인 실행판에서는 신뢰하는 무대의 필요한 공개 파일만 ~/.local/share/lfai-ghost/stage 아래에 두면 된다. 설치하지 않은 기기에서는 첫 화면 사진을 쓴다. 개인 모델과 배우 원본은 이 저장소에 포함하지 않는다.

## 기기 점검

이미 승인한 기기에서만 사용한다. 연결이 없으면 게임과 교육 기능은 브라우저에서 계속 동작한다.

```sh
adb devices
python3 tools/phone.py "$ANDROID_SERIAL" check
python3 tools/phone.py "$ANDROID_SERIAL" go
```

check는 모델명과 Vulkan 장치의 보고 버전만 조회한다. go는 19줄 해설 대국을 연다. vocal, home, train은 각각 보컬, 홈, 영어 게임북을 연다. 기기 자체에 개인 서버가 실행 중이면 --local을 추가한다. 브라우저에서 ADB 셸을 호출할 수 있는 API는 제공하지 않는다.
