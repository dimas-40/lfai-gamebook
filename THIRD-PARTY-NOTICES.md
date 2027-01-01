# Third-Party Notices

## three.js (r186) — MIT

- 경로: `vendor/three/`
- 저장소: https://github.com/mrdoob/three.js
- 라이선스: MIT (전문 `vendor/three/LICENSE`)
- 사용 범위: `build/three.webgpu.js`, `build/three.tsl.js`, `examples/jsm/controls/OrbitControls.js`, `examples/jsm/tsl/display/BloomNode.js` 및 그 의존 모듈, LFAI 공용 로고용 GLTFLoader, BufferGeometryUtils, SkeletonUtils

## Pronunciada 2.1.0 · 영어 따라 읽기

- [상류 프로젝트](https://github.com/moglearn/pronunciada)와 [라이선스 검토](https://github.com/moglearn/pronunciada/blob/main/docs/LICENSING.md). 브라우저용 모듈과 WASM은 npm 배포물의 원본이다. [Apache 2.0](vendor/pronunciada/LICENSE)과 [출처 및 고지 전문](vendor/pronunciada/NOTICE)을 함께 제공한다.
- [영어 번들과 ONNX 파일 출처](https://huggingface.co/kimitonatsu/pronunciada/tree/37aefb8aa670ea5172652c590095a875c5b8b19c/browser/models-2). 파일을 변경하지 않고 제공한다. Ciada와 파생 음향 모델에는 상류 고지의 조건이 적용된다. Zhu et al., [ZIPA](https://github.com/lingjzhu/zipa), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). 상류에서 음성 인식용 레이어를 선별하고 양자화했다.
- 영어 발음 사전은 Carnegie Mellon University의 [CMUdict](vendor/pronunciada/cmudict-license.txt)에서 파생됐다. [사전별 고지](vendor/pronunciada/lex-license.txt)를 유지했다. 게임의 20개 예시 문장에 대한 정렬 기준은 영어 도구로 생성했다.
- [ONNX Runtime](vendor/pronunciada/onnxruntime-license.txt) © Microsoft Corporation, MIT. [kaldi-native-fbank](https://github.com/csukuangfj/kaldi-native-fbank), Apache 2.0. KISS FFT [저작권](vendor/pronunciada/kissfft-copyright.txt) 및 [BSD 3-Clause](vendor/pronunciada/kissfft-license.txt). [Eigen 원본 헤더](https://gitlab.com/libeigen/eigen)와 [MPL 2.0](https://www.mozilla.org/en-US/MPL/2.0/)은 상류 고지를 참조한다.
- 개인판의 [Qwen2.5](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF)와 [whisper.cpp](https://github.com/ggml-org/whisper.cpp)는 별도 설치하며 이 저장소에 해당 가중치를 포함하지 않는다.

직접 작성한 코드에는 루트 `LICENSE`(MIT)를 적용한다. 위 외부 자료의 개별 조건을 유지한다.

## 링구아 01 《런던행 막차》 영어 합성 음성

[영어 대사 원고](lingua/train/script.js)를 Kokoro 0.9.4와 [Kokoro-82M 해당 판](https://huggingface.co/hexgrad/Kokoro-82M/tree/f3ff3571791e39611d31c381e3a41a3af07b4987)으로 읽어 [영어 음성 파일 21개](lingua/train/train-voice/)를 제작했다. 역 안내와 역무원, 무용수, 막차 안내에는 bm_george, 나머지 16개에는 af_heart를 사용했다. 속도 설정은 0.91이며 배포본은 24 kHz 모노 MP3다.
