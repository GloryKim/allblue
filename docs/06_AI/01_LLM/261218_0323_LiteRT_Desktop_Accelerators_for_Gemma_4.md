# LiteRT 데스크톱 가속기: Gemma 4를 NVIDIA GPU, Apple Neural Engine, Intel NPU에서

### Google이 온디바이스 추론 런타임 LiteRT에 데스크톱 가속 백엔드 세 가지를 추가했다. NVIDIA는 TensorRT RTX, Apple은 Core AI를 통한 Neural Engine, Intel은 OpenVINO를 통한 NPU다. 같은 API 뒤에서 하드웨어만 바꾸는 구조이며, 빠른 것과 전기를 덜 쓰는 것은 항상 같지 않다.

이 글은 [Google 개발자 블로그](https://developers.googleblog.com/run-gemma-4-faster-on-desktop-with-new-litert-accelerators/)(2026-12-17, 시각 미표기)와 [LiteRT 문서](https://developers.google.com/edge/litert/next/nvidia), [LiteRT-LM 저장소](https://github.com/google-ai-edge/LiteRT-LM), 모델 카드를 바탕으로 정리했다. [GeekNews](https://news.hada.io/topic?id=39296)에는 12월 19일 소개됐다.

![Google 블로그의 데스크톱 가속기 발표 머리 이미지](https://storage.googleapis.com/gweb-developer-goog-blog-assets/images/Desktop_blog_banner_updated.original.jpg)

*출처: [Google Developers Blog](https://developers.googleblog.com/run-gemma-4-faster-on-desktop-with-new-litert-accelerators/).*

## 1. 날짜순 정리

| 날짜 | 일어난 일 |
| --- | --- |
| 2017-11-14 | [TensorFlow Lite 발표](https://developers.googleblog.com/announcing-tensorflow-lite/) |
| 2024-09-04 | [LiteRT로 이름 변경](https://developers.googleblog.com/tensorflow-lite-is-now-litert/) |
| 2025-04-15 (KST) | [LiteRT-LM 저장소 생성](https://github.com/google-ai-edge/LiteRT-LM) (Apache-2.0) |
| 2026-04-02 | [Gemma 4 공개](https://developers.googleblog.com/bring-state-of-the-art-agentic-skills-to-the-edge-with-gemma-4/) |
| 2026-06-03 | [Gemma 4 12B 개발자 안내](https://developers.googleblog.com/gemma-4-12b-the-developer-guide/) |
| 2026-12-17 | 데스크톱 가속기 블로그 |
| 2026-12-18 03:23 (KST) | [PyPI `litert-lm` 0.21.0](https://pypi.org/project/litert-lm/) |
| 2026-12-18 06:13 (KST) | [GitHub v0.21.0](https://github.com/google-ai-edge/LiteRT-LM/releases/tag/v0.21.0) |
| 2026-12-19 | GeekNews 소개 |

```mermaid
timeline
  title LiteRT에서 데스크톱 가속까지
  2017년 : TensorFlow Lite
  2024년 : LiteRT로 개명
  2025년 : LiteRT-LM 저장소
  2026년 4월 : Gemma 4
  2026년 12월 : 데스크톱 가속기 3종
```

## 2. 용어와 구조

| 용어 | 뜻 |
| --- | --- |
| **런타임** | 학습이 끝난 모델을 기기에서 실행하는 프로그램 |
| **GPU** | 병렬 계산이 빠른 그래픽 처리 장치. 전력도 많이 쓴다 |
| **NPU / Neural Engine** | 신경망 전용 저전력 가속기 |
| **프리필(prefill)** | 입력 전체를 읽는 단계 |
| **디코드(decode)** | 답을 한 토큰씩 만드는 단계 |

```mermaid
flowchart TB
  app["애플리케이션"] --> api["LiteRT / LiteRT-LM API"]
  api --> cpu["XNNPACK (CPU)"]
  api --> gpu["ML Drift (GPU)"]
  api --> nv["TensorRT RTX<br/>NVIDIA GPU, 새로 추가"]
  api --> ane["Core AI<br/>Apple Neural Engine, 새로 추가"]
  api --> npu["OpenVINO<br/>Intel NPU, 새로 추가"]
```

CPU와 GPU 실행은 기존에도 Windows·macOS·Linux에서 됐다. 새로운 것은 아래 세 줄이다. 주의할 이름이 있다. `--backend=npu`는 NVIDIA에서는 **GPU의 TensorRT 경로**를 뜻하고, `gpu`는 ML Drift를 뜻한다. [NVIDIA 문서](https://developers.google.com/edge/litert/next/nvidia)

## 3. NVIDIA: TensorRT RTX (26B-A4B)

- 첫 로드 때 사용자 GPU에 맞춰 엔진을 컴파일(JIT)하고 캐시한다.
- 가중치를 뺀 컴파일 결과와 CUDA 가상 메모리를 써서, 가중치 저장본 하나를 여러 컴파일 모델이 공유한다.
- 양자화 연산, MoE 라우팅, 어텐션에 LiteRT의 자체 CUDA 커널을 끼워 넣는다.
- 16GB 카드에서는 KV 캐시를 VRAM에 두고, 약 11.6GB인 전문가 가중치 중 넘치는 분은 호스트 메모리에서 스트리밍한다.

![RTX 5080에서 LiteRT와 llama.cpp의 프리필·디코드 속도를 문맥 2k부터 256k까지 비교한 막대그래프](https://storage.googleapis.com/gweb-developer-goog-blog-assets/images/Gemma_4_26B-A4B_Speed_on_NVIDIA_GeForce_RTX_508.original_JAOSkh5.jpg)

*RTX 5080 결과. 출처: Google Developers Blog.*

RTX 5080, 초당 토큰 (LiteRT / llama.cpp v1.1.1):

| 문맥 | 프리필 | 디코드 |
| --- | ---: | ---: |
| 2k | 11,920 / 5,139 | 236.3 / 190.6 |
| 16k | 10,323 / 7,153 | 214.9 / 157.3 |
| 32k | 8,988 / 5,730 | 192.1 / 137.2 |
| 64k | 7,157 / 4,269 | 159.8 / 108.2 |
| 128k | 3,591 / 2,834 | 81.6 / 81.0 |
| 256k | 1,822 / 1,689 | 44.3 / **51.7** |

문맥이 길어질수록 우위가 줄고, **256k 디코드는 llama.cpp가 더 빠르다.** RTX Spark에서도 같은 경향이다(256k 디코드 29.0 대 30.3).

![RTX Spark에서의 같은 비교 그래프](https://storage.googleapis.com/gweb-developer-goog-blog-assets/images/Gemma_4_26B-A4B_Speed_on_NVIDIA_RTX_Spark_updat.original.jpg)

*RTX Spark 결과. 출처: 같은 글.*

**조건:** Windows 11, FP16 KV 캐시, 워밍업 뒤 반복 평균, MTP 없음, Google 내부 측정. LiteRT는 블록 단위 INT4 QAT, llama.cpp는 Unsloth의 QAT Q4_K_XL을 써서 **가중치가 같지 않다.**

요구 사항: Linux x86_64 또는 Windows 11, RTX 30 이상, VRAM 16GB, Python 3.11+. 128k·256k에는 빈 시스템 메모리 20GiB 이상이 필요하다. 모델은 약 16.9GB이고 첫 로드는 1분쯤 걸린다.

```bash
pip install --upgrade litert-lm-nightly ai-edge-litert-sdk-nvidia-nightly
litert-lm import \
  --from-huggingface-repo=litert-community/gemma-4-26B-A4B-it-litert-lm \
  gemma-4-26B-A4B-it.litertlm gemma4-26b
litert-lm run gemma4-26b --backend=npu
```

## 4. Apple: Core AI와 Neural Engine (E2B)

첫 로드 때 칩과 OS에 맞게 모델을 특화해 캐시한다. 긴 입력의 프리필을 위해 어텐션을 작은 블록으로 나눠 계산한다(blocked attention).

16,000토큰 문서를 128토큰으로 요약 (M4 Pro, 48GB, macOS 27.2.1, INT4 QAT, MTP 없음):

| 지표 | GPU (Metal) | Neural Engine |
| --- | ---: | ---: |
| 첫 토큰까지 | 7.42초 | **3.10초** |
| 전체 | 9.06초 | **5.95초** |
| 프리필 (tok/s) | 2,158 | **5,153** |
| 디코드 (tok/s) | **77.8** | 45.0 |
| 요약 1회 에너지 | 300.3J | **22.6J** |

![Gemma 4 E2B의 GPU와 Neural Engine 비교 표](https://storage.googleapis.com/gweb-developer-goog-blog-assets/images/Gemma_4_E2B_on_Apple_Neural_Engine_updated.original.jpg)

*출처: Google Developers Blog.*

### 4.1 표에서 계산해 보기

아래는 원문에 없는, 이 글의 계산이다. 전체 시간은 대략 두 단계의 합이다.

$$
T \approx t_{first} + \frac{N_{out}}{v_{decode}}
$$

GPU는 디코드가 빠르므로 답이 길어지면 따라잡는다.

$$
7.42 + \frac{n}{77.8} = 3.10 + \frac{n}{45.0} \thickspace \Rightarrow\thickspace n \approx 461
$$

속도가 일정하다는 가정에서 **출력이 약 460토큰을 넘으면 GPU가 먼저 끝난다.** 반면 에너지는 요약 1회에 약 92.5% 적다($1-22.6/300.3$). 짧은 요약·분류를 자주 하는 배터리 기기라면 NPU, 긴 글 생성이라면 GPU가 유리할 수 있다.

출력 길이를 바꿔 가며 계산하면 선택 기준이 더 잘 보인다.

```python
GPU = {"first": 7.42, "decode": 77.8}
NPU = {"first": 3.10, "decode": 45.0}

def total(device, output, first=None):
    return (device["first"] if first is None else first) + output / device["decode"]

for output in (32, 128, 461, 1000, 2000):
    g, n = total(GPU, output), total(NPU, output)
    print(f"출력 {output:>5}토큰  GPU {g:5.1f}초  NPU {n:5.1f}초  먼저 끝남: "
          f"{'비슷' if abs(g - n) < 0.05 else 'GPU' if g < n else 'NPU'}")

# 배터리 50Wh를 요약에만 쓴다고 가정
for name, joule in (("GPU", 300.3), ("NPU", 22.6)):
    print(name, f"{50 * 3600 / joule:,.0f}회")
```

```text
출력    32토큰  GPU   7.8초  NPU   3.8초  먼저 끝남: NPU
출력   128토큰  GPU   9.1초  NPU   5.9초  먼저 끝남: NPU
출력   461토큰  GPU  13.3초  NPU  13.3초  먼저 끝남: 비슷
출력  1000토큰  GPU  20.3초  NPU  25.3초  먼저 끝남: GPU
출력  2000토큰  GPU  33.1초  NPU  47.5초  먼저 끝남: GPU
GPU 599회
NPU 7,965회
```

50Wh는 계산을 위해 정한 배터리 용량이고, 요약 에너지는 위 표의 값이다. 화면과 다른 부품의 전력은 뺐으므로 실제 횟수는 더 적다. 자동차에 비유하면 GPU는 빠르지만 연료를 많이 쓰는 차, NPU는 출발이 빠르고 연비가 좋지만 최고 속도가 낮은 차다.

같은 문서에 질문을 이어서 한다면 계산이 달라진다. 앞의 문서를 다시 읽지 않아도 되므로 첫 토큰 시간의 차이가 줄고, 디코드가 빠른 GPU가 유리해질 수 있다.

요구 사항: macOS 27+, Apple silicon, Python 3.11+. M4 첫 컴파일은 4K 모델 약 27초, 32K 모델 약 149초다. 비전 인코더는 GPU, 오디오는 CPU에서 돈다. [문서](https://developers.google.com/edge/litert/next/litert_lm_npu)

```bash
python -m pip install --upgrade --pre litert-lm-nightly ai-edge-litert-sdk-apple-coreai-nightly
litert-lm run ~/models/gemma-4-E2B-it_coreai_4k.litertlm \
  --backend=npu --vision-backend=gpu --audio-backend=cpu \
  --prompt="What is the capital of France?"
```

## 5. Intel: OpenVINO와 NPU (12B)

지원되는 연산은 OpenVINO에 맡기고 나머지는 CPU가 처리한다. 모델 파일 하나에 여러 문맥 길이를 담고, 실행 때 맞는 가장 작은 그래프를 고른다.

![Intel 내장 GPU 대비 NPU의 상대 디코드 속도와 토큰당 에너지 그래프](https://storage.googleapis.com/gweb-developer-goog-blog-assets/images/Gemma_4_12B_Decode_Speed__Energy_on_Intel_Core_.original.jpg)

*Core Ultra 9 386H. 출처: Google Developers Blog.*

- 내장 GPU(ML Drift WebGPU) 대비 디코드 약 1.3배, 토큰당 SoC 에너지 약 0.5배.
- 절대 속도는 프리필 332.5 tok/s, 디코드 11.8 tok/s (입력 32,640토큰, 출력 128토큰).
- 이 값으로 계산하면 첫 토큰까지 약 **98초**다($32640/332.5$). 상대 그래프만 보면 놓치기 쉽다.
- 비교 대상은 LiteRT 자체의 GPU 백엔드뿐이며 Google도 가능한 최고의 GPU 성능은 아니라고 적었다.

요구 사항: Windows 11 x64, Core Ultra Series 3 또는 2(Series 2는 E2B만), Python 3.11+. 12B(7.2GB)와 26B-A4B(12.3GB)는 Series 3, 텍스트 전용, 32K까지다.

```powershell
python -m pip install --upgrade --pre "litert-lm-nightly[intel]"
litert-lm run C:\models\gemma4-12B-it-Intel_PTL_NPU.litertlm --backend=npu --max-num-tokens=4096 --prompt="Hello"
```

## 6. 도입 전에 확인할 것

- **정식판 지원 여부:** 일부 문서는 nightly 빌드가 필요하고 v0.21.0은 "곧"이라고 적는데, v0.21.0은 이미 나왔지만 릴리스 노트에 세 백엔드 이름이 없다. 설치한 버전에서 직접 확인해야 한다.
- **"모델 하나로 어디서나"는 아니다:** 빠른 시작 안내는 `_coreai`, `_Intel_PTL` 같은 공급사별 파일을 쓴다.
- **메모리 안내 불일치:** 블로그·NVIDIA 문서는 16GB, [Antigravity 연동 문서](https://developers.google.com/edge/litert-lm/integrations/antigravity)는 24GB 이상을 권한다.
- **비교 범위:** Apple·Intel 결과는 llama.cpp나 MLX와 비교하지 않았다.
- nightly 빌드는 동작이 자주 바뀐다. 업무 환경에서는 버전을 고정한다.

Hacker News에서는 작은 Gemma 모델이 파인튜닝용으로 저평가됐다는 의견, 코딩에는 약하다는 의견, 휴대기기에서는 지속 GPU 디코드가 몇 분 만에 발열로 느려져 NPU 에너지가 더 중요하다는 의견이 나왔다. 모두 이용자 의견이다. [HN 토론](https://news.ycombinator.com/item?id=50952346)

## 검토 범위

2026년 12월 26일에 블로그, 문서, 릴리스, 그래프 원본을 확인했다. LiteRT를 설치하거나 실행하지 않았고, 4.1절의 Python 계산만 실행했다. 모든 벤치마크는 Google 내부 측정이며 독립 재현은 찾지 못했다. GeekNews 본문 전체와 댓글은 확인하지 못했다.

## 참고

- [Google · Run Gemma 4 faster on desktop with new LiteRT accelerators](https://developers.googleblog.com/run-gemma-4-faster-on-desktop-with-new-litert-accelerators/)
- [LiteRT · NVIDIA](https://developers.google.com/edge/litert/next/nvidia)
- [LiteRT-LM NPU](https://developers.google.com/edge/litert/next/litert_lm_npu)
- [google-ai-edge/LiteRT-LM](https://github.com/google-ai-edge/LiteRT-LM)
- [litert-community/gemma-4-26B-A4B-it-litert-lm](https://huggingface.co/litert-community/gemma-4-26B-A4B-it-litert-lm)
- [GeekNews 39296](https://news.hada.io/topic?id=39296)
