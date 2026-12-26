# Basalt: VRAM에 안 들어가는 MoE 모델을 GPU 한 장으로 돌리는 추론 엔진

### Basalt는 NVIDIA Blackwell GPU에서 MoE와 dense 모델을 실행하는 오픈소스(C++, MIT) 엔진이다. 자주 쓰는 전문가만 VRAM에 두고 나머지는 시스템 RAM에서 가져오며, 어떤 전문가를 VRAM에 둘지 실행 중에 계속 바꾼다. 제작자 측정으로는 RTX 5090 한 장에서 비교 대상 6개 엔진보다 디코드 속도가 높았다.

이 글은 2026년 12월 26일 09:40 KST에 올라온 [GeekNews 토픽](https://news.hada.io/topic?id=39712)에서 출발해 [저장소](https://github.com/jesdga95/basalt)의 문서와 릴리스, [벤치마크 페이지](https://basaltllm.com/showcase/engine-comparison/)를 확인해 정리했다.

![Basalt Studio 웹 콘솔. 모델의 토큰 속도와 전문가별 사용량 히트맵이 보인다](https://basaltllm.com/img/dashboard.webp)

*웹 콘솔 화면. 출처: [basaltllm.com](https://basaltllm.com/). 화면의 수치는 아래 벤치마크와 모델·구성이 다르다.*

## 1. 날짜순 정리 (KST)

| 시각 | 일어난 일 |
| --- | --- |
| 2026-10-07 07:17 | [저장소](https://github.com/jesdga95/basalt) 생성. Strata의 코드에서 출발해 이후 거의 다시 작성 |
| 2026-10 | 7개 엔진 비교 벤치마크 (커밋 `5b0eaeb8`) |
| 2026-10-30 00:15 | 첫 태그 v0.1.0 (Qwen3.8-Flash-Next 지원) |
| 2026-11-02 04:07 | v0.2.0 |
| 2026-11-28 23:06 | v0.6.0 |
| 2026-12-06 10:29 | v0.7.0 |
| 2026-12-16 02:17 | v0.8.0 (모델 파일 분할 지원) |
| 2026-12-19 02:29 | v0.9.0 (Mistral 5 Nano) |
| 2026-12-20 01:37 | v0.10.0 (Muse Glimmer 1.5) |
| 2026-12-23 13:11 | [v0.11.0](https://github.com/jesdga95/basalt/releases) |
| 2026-12-26 09:40 | GeekNews 소개 |

```mermaid
timeline
  title Basalt 개발 흐름 (2026, KST)
  10월 : 저장소 생성 : 7개 엔진 비교 측정 : v0.1.0
  11월 : v0.2.0부터 v0.6.0
  12월 : v0.7.0부터 v0.11.0 : GeekNews 소개
```

저장소는 조회 시점에 별 10,064개였다. 시작한 사람은 Jesús Gulfo(@jesdga95)이며 기여자들과 함께 개발하는 취미 프로젝트라고 소개한다. [about](https://github.com/jesdga95/basalt/blob/main/docs/about.md)

## 2. 배경: 왜 메모리가 문제인가

**MoE(Mixture of Experts)** 모델은 층마다 여러 "전문가" 신경망을 두고, 토큰마다 그중 일부만 쓴다. 예를 들어 Qwen3.8-Flash-Next는 48개 층, 층당 전문가 512개 중 10개를 고른다. [정밀도 문서](https://github.com/jesdga95/basalt/blob/main/docs/precision/qwen38-flash-next.md)

계산량은 적지만 **저장해 둘 가중치는 전부** 필요하다. 형식 설명 그림의 NVFP4 팩은 합계 약 122GiB로, 32GB 그래픽카드에 한참 못 미친다.

![.basalt 파일의 구역별 크기. PLE, 라우팅 전문가, dense 가중치, drafter, 비전 구역이 표시돼 있다](https://raw.githubusercontent.com/jesdga95/basalt/main/docs/assets/basalt-format.png)

*`.basalt` 파일 구성. 출처: [저장소](https://github.com/jesdga95/basalt) (MIT).*

비유하면 VRAM은 책상, 시스템 RAM은 옆 책장이다. 자주 펴는 책을 책상에 두면 빨라진다. 관건은 **무엇이 자주 쓰이는지를 어떻게 아느냐**다.

## 3. 핵심 기법

### 3.1 적응형 전문가 배치

실행 중에 라우팅 횟수를 세어, VRAM 밖에서 많이 불리는 전문가를 적게 불리는 전문가와 맞바꾼다. 생성이 멈추지 않도록 교체는 3개 구간에 걸쳐 진행한다. [적응형 설정 문서](https://github.com/jesdga95/basalt/blob/main/docs/configuration/adaptive.md)

```mermaid
sequenceDiagram
  participant G as GPU 디코드
  participant V as VRAM 전문가
  participant R as 시스템 RAM
  G->>G: 라우팅 횟수 집계
  Note over V,R: 1구간 - 내보내기
  V->>R: 덜 쓰는 전문가 복사
  Note over V,R: 2구간 - 들여오기 (별도 스트림)
  R->>V: 많이 쓰는 전문가 복사
  Note over G,V: 3구간 - 새 배치 사용
  G->>V: 다음 토큰 계산
```

| 설정 | 서버 기본값 | 뜻 |
| --- | --- | --- |
| `adapt-every` | 1 (split 모드 4) | 교체 검토 주기 |
| `adapt-swaps` | 96 | 한 번에 바꾸는 최대 전문가 수 |
| `adapt-decay` | 0.85 (split 0.7) | 과거 사용 기록을 줄이는 비율 |

감쇠는 대략 다음처럼 이해할 수 있다(이해를 돕기 위한 이 글의 표현이며 구현 수식은 아니다).

$$
c_e^{(t)} = \lambda\thinspace c_e^{(t-1)} + n_e^{(t)}, \qquad \lambda = 0.85
$$

$c_e$는 전문가 $e$의 점수, $n_e$는 이번 구간의 호출 횟수다. 최근에 많이 불린 전문가가 높은 점수를 받는다. NVFP4 전문가 하나를 한 방향으로 옮기는 크기는 약 2.6MiB다. 이 기능은 Qwen3.8-Flash-Next와 Qwen4-35B-A3B에서 지원한다.

#### 주제가 바뀌면 무슨 일이 생기나

전문가 512개 중 128개만 VRAM에 둘 수 있다고 하자. 200번째 토큰에서 대화 주제가 바뀌어 자주 쓰는 전문가도 바뀌는 상황을 흉내 냈다. Basalt의 코드가 아니며, 숫자도 원리를 보기 위해 정했다.

```python
import random

EXPERTS, SLOTS, PICK, SWAPS = 512, 128, 10, 8

def simulate(decay, seed=7):
    rng = random.Random(seed)
    vram, score = set(range(SLOTS)), [0.0] * EXPERTS
    hits = {"주제 A": 0, "주제 B 직후": 0, "주제 B 후반": 0}
    for step in range(600):
        start = 0 if step < 200 else 256            # 200번째부터 쓰는 전문가가 바뀐다
        hot = range(start, start + 100)
        used = {rng.choice(hot) if rng.random() < 0.9 else rng.randrange(EXPERTS)
                for _ in range(PICK)}
        phase = "주제 A" if step < 200 else "주제 B 직후" if step < 250 else "주제 B 후반"
        hits[phase] += len(used & vram) / len(used)
        if decay is None:
            continue
        score = [s * decay for s in score]
        for e in used:
            score[e] += 1
        outside = sorted(used - vram, key=lambda e: -score[e])[:SWAPS]
        for new in outside:
            old = min(vram, key=lambda e: score[e])
            if score[new] > score[old]:
                vram.remove(old)
                vram.add(new)
    return {k: f"{v / n:.0%}" for (k, v), n in zip(hits.items(), (200, 50, 350))}

print("고정 배치  ", simulate(None))
print("감쇠 0.85  ", simulate(0.85))
print("감쇠 0.99  ", simulate(0.99))
```

```text
고정 배치   {'주제 A': '93%', '주제 B 직후': '3%', '주제 B 후반': '2%'}
감쇠 0.85   {'주제 A': '90%', '주제 B 직후': '72%', '주제 B 후반': '91%'}
감쇠 0.99   {'주제 A': '91%', '주제 B 직후': '31%', '주제 B 후반': '88%'}
```

고정 배치는 처음에 잘 맞다가 주제가 바뀌자 거의 맞지 않는다. 감쇠 0.85는 곧 따라잡고, 0.99는 옛 기록을 오래 기억해 적응이 늦다. 반대로 주제가 바뀌지 않는 동안에는 고정 배치가 조금 더 높았다. 우연히 한 번 불린 전문가를 들여오는 교체가 없기 때문이다.

책상 비유로 돌아가면, 책상을 너무 자주 정리하면 정리하느라 시간을 쓰고, 너무 드물게 정리하면 지난주에 보던 책이 자리를 차지한다. 이 모형은 옮기는 시간을 계산하지 않았으므로 적중률이 곧 속도는 아니다.

### 3.2 긴 입력과 추측 디코딩

- 긴 프롬프트는 조각으로 나눠 처리한다. 전문가가 모두 VRAM에 있으면 최대 16,384토큰, RAM에서 가져오면 65,536토큰 단위다. 스트리밍되는 전문가 계산의 0.6은 CPU가 맡는다.
- **추측 디코딩**은 작은 초안 모델(MTP drafter)이 다음 토큰 여러 개를 먼저 제안하고 본 모델이 검증하는 방식이다. 기본으로 켜져 있고 창 크기는 8이다. 형식이 정해진 출력에서 효과가 크고 자유 산문에서 작다. [모델 문서](https://github.com/jesdga95/basalt/blob/main/docs/models/qwen38-flash-next.md)

### 3.3 양자화

NVIDIA의 NVFP4 전문가 가중치를 비트 그대로 사용하며 가중치당 약 4.5비트다. dense 층은 기본 Q6_K다. KV 캐시는 fp16(기본), int8, nvfp4, k8v4, k8v5를 고를 수 있고 int8은 fp16의 절반을 쓴다.

같은 Q8_0 가중치를 BF16 기준과 비교한 제작자 측정은 다음과 같다. KLD는 낮을수록, top-1 일치율은 높을수록 원본에 가깝다.

| 엔진 | KLD | top-1 일치 |
| --- | ---: | ---: |
| llama.cpp | 0.0325 | 93.98% |
| Basalt | 0.0200 | 95.34% |

### 3.4 다중 GPU와 기타 기능

| 모드 | 용도 |
| --- | --- |
| `peer` | 보조 카드 활용 (Flash-Next는 최대 4장) |
| `split` | 층 분할, 최대 8장 |
| `tensor` | 2장 (Qwen4-35B-A3B, Mistral 5 Nano) |
| `pool` | 서버 전용 |

문법·JSON 스키마를 디코딩 중에 강제하는 구조화 출력을 지원한다. 동시 처리는 기본 1개, `--max-running`으로 최대 64까지지만 모델마다 지원이 다르다. API는 OpenAI와 Anthropic 형식을 제공한다.

## 4. 벤치마크

구성: RTX 5090 1장(400W), Ryzen 9 9950X, RAM 121GB, Qwen3.8-Flash-Next NVFP4, 온도 0, 사고 모드 끔, 서버를 새로 띄운 뒤 첫 요청. [방법과 전체 표](https://basaltllm.com/showcase/engine-comparison/)

$$
\text{디코드 속도} = \frac{N_{out}-1}{t_{last}-t_{first}}, \qquad \text{프리필 속도} = \frac{N_{prompt}}{TTFT}
$$

| 엔진 | 구조화 (tok/s) | 산문 (tok/s) | 프리필 200K (tok/s) | 첫 토큰 200K |
| --- | ---: | ---: | ---: | ---: |
| **Basalt** | **354** | **180** | **8,609** | **23.79초** |
| Infernix | 349 | 163 | 6,436 | 31.81초 |
| capy-flash | 292 | 152 | 5,458 | 37.52초 |
| Strata | 204 | 123 | 4,245 | 48.24초 |
| ninfer-ext | 140 | 95 | 4,588 | 44.63초 |
| ninfer | 54 | 45 | 2,248 | 91.07초 |
| llama.cpp | 39 | 39 | 1,257 | 162.86초 |

"200K"는 실제로 약 205K 토큰이다.

### 4.1 읽을 때 주의할 점

- **모든 항목 1위는 아니다.** 디코드는 7개 요청 모두 1위지만, 25K 프리필은 Infernix가 6,493 대 6,492로 앞섰고, 산문 첫 토큰 시간도 Infernix(0.16초 대 0.17초), 대화 첫 토큰 시간은 ninfer(0.19초 대 0.23초)가 빨랐다.
- **10월, 정식 버전 이전 커밋의 결과다.** 이후 버전은 양쪽 모두 반영되지 않았다.
- **조건이 같지 않다.** 엔진마다 drafter, dense·PLE 양자화, KV 형식이 다르고 ninfer는 측정자가 패치했다.
- 측정자가 곧 Basalt 제작 측이며, 독립 재현 결과는 찾지 못했다.

v0.11.0 변경 기록에는 Mistral 5 Nano(5090, 400W)에서 대화 270→377, 구조화 471→1,700, 산문 274→375 tok/s로 빨라졌다고 적혀 있다. [changelog](https://github.com/jesdga95/basalt/blob/main/docs/changelog/index.md)

![16개 슬롯 중 6개가 동시에 처리 중인 콘솔 화면](https://basaltllm.com/img/parallel.webp)

*동시 처리 화면. 출처: [basaltllm.com](https://basaltllm.com/).*

## 5. 설치와 실행

**요구 사항:** Blackwell GPU(sm_120)의 Linux x86-64(AVX2) 또는 Windows 10 1903+, 혹은 DGX Spark·RTX Spark(sm_121). 드라이버 R580 이상과 CUDA 13. 빌드에는 CMake 3.30+, Ninja, GCC 13+ 또는 Visual Studio 2022+가 필요하다. Linux 미리 빌드본은 glibc 2.38이 필요해 Ubuntu 22.04에서는 쓸 수 없다. [README](https://github.com/jesdga95/basalt)

```bash
git clone https://github.com/jesdga95/basalt
cd basalt
cmake --workflow --preset release
bin/basalt doctor
```

```bash
uv tool run --from huggingface-hub hf download jesdga/Qwen4-35B-A3B-Basalt \
  Qwen4-35B-A3B-NVFP4.basalt --local-dir models
```

`basalt_config.json`:

```json
{
  "version": 2,
  "models": [
    {
      "model": "models/Qwen4-35B-A3B-NVFP4.basalt",
      "alias": "qwen4",
      "gpu": 0,
      "kv": "int8",
      "max-context": 8192
    }
  ],
  "server": { "port": 8080 }
}
```

```bash
bin/basalt serve --config basalt_config.json
```

`http://127.0.0.1:8080/v1/chat/completions`로 요청해 확인한다. 외부에서 내려받은 모델 파일과 빌드 결과는 출처와 릴리스 버전을 확인하고 쓴다. 데스크톱 앱은 서명돼 있지 않아 실행 때 경고가 뜨며, macOS 앱은 **클라이언트 전용**이다(엔진은 Blackwell이 있는 Linux·Windows 기기에서 돈다). [Desktop](https://basaltllm.com/desktop/)

### 5.1 `.basalt` 파일

64KiB 헤더(`BASALTMF`), SHA-256이 붙은 이름 있는 구역 최대 511개, 2MiB 정렬을 쓰는 자체 형식이다. `tools/convert/convert.py --gguf … --out …`로 GGUF에서 변환할 수 있지만, 공식 조정 drafter가 없는 팩은 더 느리다. [형식 문서](https://github.com/jesdga95/basalt/blob/main/docs/model-file.md)

## 6. 한계

- 주 GPU는 Blackwell만 된다. Ada·Ampere는 특별한 빌드 옵션의 보조 카드로만 쓴다.
- 전문가 배치에 따라 반올림이 달라져 같은 설정에서도 출력이 달라질 수 있다. `--reproducible`도 비트 단위 동일성을 보장하지 않는다. [배치 문서](https://github.com/jesdga95/basalt/blob/main/docs/configuration/placement.md)
- 0.x 버전이라 옵션 이름이 바뀌거나 없어질 수 있다.
- 이용자 신고 이슈(이 글에서 재현하지 않음): [Mistral 5 도구 호출 JSON 깨짐](https://github.com/jesdga95/basalt/issues/3364), [Windows에서 Qwen4 전문가가 RAM으로 밀려 느려짐](https://github.com/jesdga95/basalt/issues/4175).
- RAM도 부족하면 SSD에 의존하게 되므로 GPU만 보고 장비를 정하면 안 된다.

## 7. 정리

Basalt의 아이디어는 "모든 가중치를 빠른 메모리에 둘 수 없다면, **지금 필요한 것**을 두자"는 것이다. 여기에 Blackwell 전용 커널, NVFP4, 추측 디코딩을 결합했다. 대가는 하드웨어가 Blackwell로 제한된다는 점과 출력의 완전한 재현성이 없다는 점이다. 도입 전에는 자신의 모델, 문맥 길이, 동시 요청 수로 직접 재 보는 것이 좋다.

## 검토 범위

2026년 12월 26일에 저장소 문서, 릴리스, 벤치마크 페이지를 확인했다. Basalt를 빌드하거나 실행하지 않았고 3.1절의 배치 모형만 Python으로 실행했다. 모든 속도·품질 수치는 제작자 측 값이다. GeekNews 댓글은 조회 시점에 없었고, Reddit과 Discord는 확인하지 않았다.

## 참고

- [GeekNews · Basalt](https://news.hada.io/topic?id=39712)
- [jesdga95/basalt](https://github.com/jesdga95/basalt)
- [basaltllm.com](https://basaltllm.com/)
- [엔진 비교 벤치마크](https://basaltllm.com/showcase/engine-comparison/)
- [변경 기록](https://github.com/jesdga95/basalt/blob/main/docs/changelog/index.md)
