# Muse Glimmer 1.5는 30B 모델로 어떻게 100만 토큰을 다루나

### Meta의 Muse Glimmer 1.5는 텍스트·이미지·동영상을 받고 텍스트를 생성하는 로컬 추론용 모델이다. 52개 층 중 13개만 전체 문맥의 KV 캐시를 유지한다. 큰 모델의 작업 능력을 증류하고 가중치와 캐시를 따로 양자화한 결과, 하나의 GPU로 긴 문맥을 처리할 수 있는 범위가 넓어졌다. 공개 점수에서 크게 오른 코딩 능력과 화면·사실 판단에 남은 제약을 함께 살펴봤다.

![파란 선이 중앙의 사각형을 향해 모이는 Muse Glimmer 1.5 공식 발표 이미지](https://research.meta.ai/articles/muse-glimmer-1-5/social/muse-glimmer-1-5-social-v2.webp)

Meta는 2026년 12월 18일(UTC) Muse Glimmer 1.5를 발표하고 Apache 2.0 가중치와 별도 로컬 추론 엔진 `muse-inference`를 공개했다. 모델 소개 페이지에는 분 단위 게시 시각이 없어 파일명의 `261219_0616`은 Meta의 공식 출시 게시물 시각인 **12월 19일 06시 16분 KST**를 썼다. Hugging Face의 GGUF 릴리스 커밋은 같은 날 06시 07분 KST로 기록돼 있다. [공식 모델 페이지](https://dev.meta.ai/models/muse-glimmer) · [Meta 연구 발표](https://research.meta.ai/blog/muse-glimmer-1-5) · [공식 출시 게시물](https://x.com/AIatMeta/status/2134035004175028414) · [GGUF 릴리스 커밋](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B-GGUF/commit/bbc8a6ab0a85539b4c45ec3712d09414fd3b1726)

| 시각 (KST) | 일어난 일 |
| --- | --- |
| 2026-12-19 06:07 | Hugging Face에 GGUF 릴리스 커밋 |
| 2026-12-19 06:16 | Meta의 공식 출시 게시물 |

### 먼저 알아둘 말

| 용어 | 쉬운 설명 |
| --- | --- |
| 증류 | 경험 많은 선생님의 풀이를 보고 작은 모델이 배우는 과정 |
| 지역 어텐션 | 최근 몇 쪽만 펼쳐 놓고 읽는 방식. 책이 길어져도 펼친 쪽 수는 같다 |
| 전체 어텐션 | 처음부터 끝까지 모두 찾아볼 수 있는 방식. 책이 길수록 자리를 많이 차지한다 |
| KV 캐시 | 이미 읽은 내용을 다시 계산하지 않도록 적어 둔 메모 |
| 시각 프로젝터 | 그림에서 뽑은 정보를 언어 모델이 읽을 수 있는 형태로 바꾸는 부품 |

## 1. 1.0에서 바뀐 부분과 유지한 부분

| 항목 | Muse Glimmer 1.0 | Muse Glimmer 1.5 |
| --- | --- | --- |
| 증류 교사 모델 | Muse Spark | Muse Wonder |
| 텍스트 디코더 | 30B급 밀집형, 52개 층 | 같은 설계, 새 가중치 |
| 입력과 출력 | 텍스트·이미지 → 텍스트 | 텍스트·이미지·동영상 → 텍스트 |
| 문맥 길이 | 기본 128K, 더 긴 문맥 지원 | 최대 1,048,576토큰 |
| 에이전트 메시지 | 1.0 전용 템플릿과 추론 강도 | Muse Spark Open 형식, `low`부터 `xhigh`, 진행 메시지와 병렬 도구 호출 |
| 추측 디코딩 | DFlash | 체크포인트별 DFlash-2 |

증류는 큰 교사 모델의 출력 패턴을 더 작은 모델이 학습하는 과정이다. 이번 버전은 디코더의 층 수를 늘리지 않고 교사와 가중치, 시각 입력부, 메시지 형식을 바꿨다. 가중치 카드의 약 29.6B는 시각 인코더를 포함한 전체 크기다. 밀집형 디코더는 토큰마다 층의 공통 변환을 실행하므로, 크기가 비슷한 MoE 모델과 비교할 때는 전체 가중치 크기, 토큰당 활성 연산량, 쓰는 런타임을 함께 봐야 한다. [버전별 개발자 문서](https://dev.meta.ai/docs/muse-glimmer) · [공식 모델 카드](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B)

## 2. 긴 문맥의 비용을 줄이는 두 가지 구조

어텐션은 현재 토큰이 이전 토큰 중 어디를 참고할지 계산하는 연산이다. 모델은 이전 토큰의 키와 값인 K와 V를 저장해 다음 토큰을 만들 때 재사용한다. Glimmer는 **지역·지역·지역·전체를 13번** 반복한다. 지역 층 39개는 최근 2,048토큰을 보고, 전체 층 13개는 앞선 문맥을 모두 본다. GQA(Grouped Query Attention)는 32개 질의 헤드가 두 개의 KV 헤드를 공유하게 한다. 지역 창은 캐시에 보관할 **토큰 수**를 줄이고 GQA는 토큰 하나에 보관할 **벡터 수**를 줄인다. [고정 리비전의 아키텍처 설정](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B/blob/4bc2b4050e6e7ea0d989131dbe55d7eb5b1a72aa/config.json)

```mermaid
flowchart LR
    T["텍스트 토큰"] --> X["입력 표현 결합"]
    I["이미지·동영상 프레임"] --> V["시각 인코더와 프로젝터"] --> X
    X --> A["지역 어텐션 3층 · 최근 2,048토큰"]
    A --> B["전체 어텐션 1층 · 이전 문맥 전부"]
    B -->|"13개 블록"| Y["다음 텍스트 토큰"]
```

1.5의 ViT-G/14 시각 인코더는 50개 층을 쓰며 약 18억 개의 파라미터를 포함한다. 이미지는 패치 단위로 읽고 최대 4,096개의 시각 토큰을 언어 디코더로 보낸다. 동영상에서도 시각 입력을 받을 수 있지만, 프레임을 읽는 조건과 토큰 수에 따라 부하가 달라진다. 가령 Meta의 Video-MME v2 평가는 음성 트랙 없이 타임스탬프 자막과 초당 2프레임으로 구성했다. 그 결과는 같은 조건의 영상 이해 성능으로 읽을 수 있다. [모델 카드의 시각 인코더 항목](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B) · [평가 방법 보고서 6쪽](https://research.meta.ai/static/muse-glimmer-1-5-evaluation-methodology#page=6)

### 2.1 KV 캐시의 크기를 직접 계산하면

요청 하나에서 입력과 생성 토큰을 합쳐 $L$개가 차 있다고 하자. KV 헤드 수를 $H_{\mathrm{kv}}=2$, 헤드당 크기를 $d=128$, 지역 창을 $W=2{,}048$로 놓는다. $B_g$와 $B_l$은 각각 전체 층과 지역 층에서 원소 하나를 저장하는 바이트 수다. K와 V 두 배열의 데이터 크기를 합치면 다음처럼 근사할 수 있다.

$$
M_{\mathrm{KV}}(L)\simeq 2 H_{\mathrm{kv}}d\left[ 13 L B_g +39\min(L,W)B_l\right]
$$

| 문맥 토큰 | 전체·지역 층을 16비트로 저장 | 전체 층만 4비트로 저장하는 이상적 근사 |
| ---: | ---: | ---: |
| 32,768 | 0.48 GiB | 0.18 GiB |
| 131,072 | 1.70 GiB | 0.48 GiB |
| 524,288 | 6.58 GiB | 1.70 GiB |
| 1,048,576 | 13.08 GiB | 3.33 GiB |

16비트는 $B=2$, 이상적인 4비트는 $B=0.5$다. 런타임에서 예약하는 슬롯, 정렬 패딩, 양자화 그룹의 스케일과 영점은 표의 계산과 별도로 공간을 쓴다. 같은 100만 토큰 한도에서도 요청을 몇 개 동시에 처리하는지, 시각 입력이 얼마나 들어오는지, 캐시를 어떻게 할당하는지에 따라 필요한 메모리가 달라진다. [모델의 캐시 구조와 배포 지침](https://dev.meta.ai/docs/muse-glimmer/deploy)

## 3. 4비트 가중치와 4비트 KV 캐시는 각각 선택한다

가중치는 다운로드한 모델 파일 안의 수이고, KV 캐시는 요청을 처리하면서 생기는 데이터다. Meta는 모델을 BF16으로 제공하고, 양자화 오차를 학습 과정에 반영한 QAD 체크포인트 두 종류를 별도로 배포한다. INT4는 비대칭 정수 가중치를 쓰고 지원 런타임에서 선형층의 활성값을 토큰별 INT8로 바꾼다. NVFP4는 Blackwell 계열의 부동소수점 4비트 연산을 활용할 수 있고 FFN의 활성값도 양자화한다. 두 경로에서 긴 문맥을 위한 캐시 절감은 전체 어텐션 층에 집중하고 지역 캐시는 16비트로 남긴다. [모델 카드의 양자화 표](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B) · [체크포인트별 시작 가이드](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B/blob/main/GETTING_STARTED.md)

| 공개 체크포인트 | 적합한 실행 경로 | 배포할 때 확인할 항목 |
| --- | --- | --- |
| BF16 | BF16 지원 GPU에서 기준 품질 확인, 연구·미세조정 | 공식 가이드의 가중치 약 59.6 GB에 KV와 실행 버퍼를 더한다 |
| INT4 GGUF | `llama.cpp`에서 텍스트 모델과 시각 프로젝터를 선택해 실행 | GPU로 옮길 층, 문맥 한도, 비전 지원 리비전과 캐시 타입을 확인한다 |
| Packed INT4 | 자체 변환기나 커널 개발 | 학습된 양자화 그룹과 스케일을 보존한다. 일반 GGUF 런타임에는 배포용 GGUF를 쓴다 |
| NVFP4 | 지원 세대 NVIDIA GPU와 NVFP4 커널을 갖춘 런타임 | 모델·활성값·캐시의 하드웨어 가속 범위를 각각 확인한다 |
| ExecuTorch 내보내기 | `muse-inference`에서 플랫폼별 패키지로 실행 | 텍스트 전용과 시각 입력 지원 변형을 따로 선택한다 |

Meta 추정에서 가중치와 100만 토큰 KV 캐시의 합은 INT4 22.1 GiB, NVFP4 21.8 GiB다. 실행 중 계산·활성 버퍼는 추가로 약 2.5~3.5 GiB를 쓴다. INT4에 이를 더하면 24.6~25.6 GiB이므로, 24 GiB GPU에서는 512K 문맥을 두거나 시각 인코더를 CPU로 옮겨 1M 문맥을 쓰는 구성이 발표에 제시됐다. 이는 모델과 커널을 맞춘 배포 조건의 수치다. 모델이 들어가는지부터 확인할 때는 운영체제 예약분, 다른 프로세스, 초안 모델 메모리까지 함께 잡는다. [Meta 발표의 양자화 수치와 각주](https://research.meta.ai/blog/muse-glimmer-1-5)

### 3.1 같은 INT4라도 파일과 계산 방식이 달라진다

공개 GGUF 체크포인트에서 텍스트 모델은 약 15.69 GB, 시각 프로젝터는 1.66 GB, 선택형 DFlash-2 모델은 1.88 GB다. 이 파일 크기로 실제 GPU 점유를 바로 읽을 수는 없다. 예를 들어 packed INT4 가중치는 256개 단위로 학습한 값이고 GGUF 배포판은 원래 스케일과 오프셋을 하위 블록에 복제해 4비트 값을 보존한다. 같은 GGUF를 사용하더라도 실행 엔진이 활성값 양자화를 지원하는지에 따라 W4A16 또는 W4A8 경로의 비용이 달라진다. [공식 GGUF 파일 목록](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B-GGUF/tree/916bf4e6737f6e99751310a7d4c569f21da516aa) · [INT4 변환 사양](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B/blob/main/GETTING_STARTED.md#building-custom-formats-from-the-canonical-int4-scheme)

### 3.2 DFlash-2가 바꾸는 비용은 생성 쪽에 있다

일반 디코딩은 한 토큰씩 생성한다. 추측 디코딩에서는 더 작은 DFlash-2가 다음 토큰 묶음을 제안하고 기준 모델이 한 번에 확인한다. 제안이 잘 맞을수록 기준 모델의 순차 실행을 줄일 수 있다. 추천한 토큰이 덜 맞거나 이미 배치를 크게 묶어 처리하고 있으면 초안 계산과 추가 메모리가 이득을 줄인다. 공개 설정은 사용 중인 체크포인트와 같은 버전의 초안 모델을 고르도록 한다. 프롬프트를 읽는 프리필, 첫 토큰까지 시간, 최종 답변까지 걸린 시간은 각각 따로 측정해야 한다. [DFlash-2 설정과 적용 범위](https://dev.meta.ai/docs/muse-glimmer/spec-decode) · [Meta 모델 카드의 초안 모델 표](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B)

#### 짐작을 섞어도 결과가 달라지지 않는 이유

작은 모델의 짐작을 쓰면 답의 질이 떨어질 것 같지만, 큰 모델이 가장 높은 확률의 토큰만 고르는 방식(greedy)에서는 그렇지 않다. 큰 모델이 모든 짐작을 검사하고, 처음 틀린 곳부터 자기 답으로 바꾸기 때문이다. 다음은 정해진 규칙으로 숫자를 만드는 함수를 모델 대신 쓴 모형이다.

```python
def target(tokens):
    """정답을 정하는 큰 모델 역할. 앞 두 토큰으로 다음 토큰이 정해진다"""
    return (tokens[-1] * 3 + tokens[-2] + 1) % 11

def draft(tokens):
    """작은 모델 역할. 가끔 틀린다"""
    guess = target(tokens)
    return (guess + 1) % 11 if len(tokens) % 5 == 0 else guess

def plain(tokens, n):
    tokens = list(tokens)
    for _ in range(n):
        tokens.append(target(tokens))
    return tokens, n

def speculative(tokens, n, width):
    tokens, goal, rounds = list(tokens), len(tokens) + n, 0
    while len(tokens) < goal:
        trial = list(tokens)
        for _ in range(width):
            trial.append(draft(trial))
        rounds += 1                               # 큰 모델이 묶음을 한 번 검사
        for i in range(len(tokens), len(trial)):
            answer = target(trial[:i])
            tokens.append(answer)
            if answer != trial[i]:                # 처음 틀린 곳에서 멈춘다
                break
        else:
            tokens.append(target(tokens))         # 모두 맞으면 하나 더 얻는다
    return tokens[:goal], rounds

base, steps = plain([1, 2], 200)
for width in (1, 3, 7):
    out, rounds = speculative([1, 2], 200, width)
    print(f"초안 {width}개: 결과 동일 {out == base}, 큰 모델 실행 {steps} → {rounds}회")
```

```text
초안 1개: 결과 동일 True, 큰 모델 실행 200 → 120회
초안 3개: 결과 동일 True, 큰 모델 실행 200 → 80회
초안 7개: 결과 동일 True, 큰 모델 실행 200 → 41회
```

결과는 같고 큰 모델을 부르는 횟수만 줄었다. 다만 한 번 부를 때 검사하는 토큰이 늘어나므로 횟수가 5분의 1이 됐다고 5배 빨라지는 것은 아니다. 이 모형의 초안은 다섯 번에 한 번꼴로만 틀리며, 실제 채택률은 글의 종류에 따라 다르다. 실제 GPU 계산에서는 묶음 크기에 따른 반올림 차이로 결과가 갈릴 수도 있다.

## 4. 코딩 점수의 상승과 시각·지식 평가의 편차

| Meta 공개 평가 | Glimmer 1.5 `xhigh` | Glimmer 1.0 `high` | Qwen4-35B-A3B `xhigh` | 읽어야 할 차이 |
| --- | ---: | ---: | ---: | --- |
| DeepSWE v1.1 | 74.1 | 4.4 | 63.0 | 저장소 변경을 기능 검증과 회귀 테스트로 채점 |
| Terminal-Bench 4.1-AA | 34.9 | 0.5 | 21.2 | 터미널에서 도구를 써서 정해진 작업을 완료 |
| OSWorld v2.1 | 32.1 | 1.9 | 17.2 | 데스크톱 작업의 모든 검사 조건을 통과한 비율 |
| Chartography, 도구 없이 / Python 포함 | 29.8 / 78.0 | 13.0 / 13.5 | 20.5 / 67.7 | 같은 모델에 도구를 연결했을 때의 평가 조건 차이 |
| AA-Omniscience v1.1 | -5.9 | -32.0 | 2.0 | 틀린 답에 불이익을 주는 지식 평가 |

DeepSWE v1.1에는 91개 저장소의 과제 113개가 들어 있고 기능 테스트로 제출 변경을 확인한다. Meta는 1.5에 `xhigh`, 1.0에 `high`를 적용했다. 표의 차이에는 가중치와 추론 예산이 함께 반영된다. Chartography에서 Python이 있을 때 1.5의 통과율은 48.2%p 높았고, ScreenSpot Pro에서는 Inkling 2 Mini가 도구 없이 76.5 대 72.6, Python 포함 87.7 대 83.9로 앞섰다. 화면에서 위치를 짚는 능력, 도구를 써서 수치를 계산하는 능력, 앱에서 일련의 단계를 끝내는 능력을 각각 확인할 이유다. [공식 벤치마크 표](https://dev.meta.ai/models/muse-glimmer) · [Meta 평가 방법 보고서 4~5쪽](https://research.meta.ai/static/muse-glimmer-1-5-evaluation-methodology#page=4)

Artificial Analysis가 공개한 v5.1 종합 지수에서 Glimmer 1.5는 31, Qwen4-35B-A3B는 24였다. Meta 발표에 인용된 34는 v5.0.2 결과다. Artificial Analysis의 v5.1 분석에서는 1.5의 지식 평가 정답률이 약 21%로 이전 모델의 약 28%보다 낮았다. 모르는 질문에 답을 보류하는 비율이 5%에서 51%로 늘면서 잘못된 답을 내는 비율은 낮아졌다. 종합 점수와 답변 보류 정책, 정답률을 따로 보면 코딩 점수의 상승을 일반 지식의 향상으로 해석하기 어렵다. [Artificial Analysis 독립 분석](https://artificialanalysis.ai/articles/meta-muse-glimmer-1-5) · [Meta 발표의 v5.0.2 그래프](https://research.meta.ai/blog/muse-glimmer-1-5)

## 5. 로컬 에이전트의 결과는 실행기와 도구에도 달려 있다

가중치는 다음 텍스트 토큰을 생성한다. 파일을 읽고 앱을 조작하는 동작은 실행 프로그램이 등록하고 권한을 맡은 도구가 수행한다. 1.5의 채팅 템플릿은 추론 수준, 진행 메시지, 호출할 함수와 인수, 도구에서 돌아온 값을 구별한다. 애플리케이션은 각 도구 입력을 스키마에 맞춰 검증하고, 다시 열 세션이라면 필요한 상태를 파일이나 데이터베이스에 보관한다. 세션 재시작 뒤 복구되는 범위는 저장하는 상태와 실행 프로그램의 복구 정책에 달려 있다. [1.5 프롬프트 및 메시지 형식](https://dev.meta.ai/docs/muse-glimmer/prompting) · [공식 모델 페이지](https://dev.meta.ai/models/muse-glimmer)

```mermaid
sequenceDiagram
    participant U as 사용자
    participant A as 에이전트 실행기
    participant M as 로컬 모델
    participant T as 허용된 도구
    U->>A: 읽기 전용 작업 요청
    A->>M: 작업과 도구 스키마 전달
    M-->>A: 구조화된 함수 이름과 인수
    A->>A: 입력과 접근 권한 검증
    A->>T: 검증된 요청 실행
    T-->>A: 관찰 결과 반환
    A->>M: 도구 결과 전달
    M-->>A: 답변 또는 다음 호출 제안
    A-->>U: 결과 표시
```

예를 들어 합성 거래명세에서 합계를 확인하는 도구라면 모델이 반환한 행 번호를 먼저 범위 검사하고, 실제 합계는 앱에서 계산할 수 있다. 로컬 추론은 문서 자체를 모델 제공자에 보낼 필요를 줄인다. 네트워크에 연결된 검색 도구와 커넥터는 실행기가 정한 데이터 경로를 사용한다. 모델과 도구를 각각 검증하려면 이미지·텍스트 입력, JSON 인수, 오류 처리, 재시작 후 복구를 나눠 시험한다. [Muse Inference의 로컬 서빙 범위](https://github.com/meta-models/muse-inference)

## 6. 메시지 변환, 시각 프로젝터, 전체 모델을 로컬에서 실행했다

공식 BF16 배포 리비전의 `config.json`, `chat_template.jinja`, `tokenizer.json`을 읽었다. 토크나이저 파일은 Hugging Face의 공개 체크섬과 대조했다. 템플릿은 합성 거래명세 문장과 미디어 자리표시자, 두 건의 도구 응답을 입력으로 실행했고, 공식 토크나이저로 결과 토큰을 확인했다. [고정 리비전 구성과 토크나이저](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B/tree/4bc2b4050e6e7ea0d989131dbe55d7eb5b1a72aa)

| 검사 | 직접 확인한 결과 |
| --- | --- |
| 추론 수준 네 가지 | `low`, `medium`, `high`, `xhigh`가 각각 8, 32, 256, 512로 직렬화됐다. 입력 샘플은 모두 153토큰이었다 |
| 이미지·동영상 입력 | 합성 메시지에서 이미지 자리표시자 200092와 동영상 자리표시자 200091이 입력 순서대로 한 번씩 나왔다 |
| 도구 응답 연결 | 응답 메시지 두 건에서 호출 ID를 원래 함수 이름에 연결했고 지정한 JSON이 각각 도구 출력으로 들어갔다 |
| KV 메모리 계산 | 공개 설정에서 39개 지역 층과 13개 전체 층을 확인했다. 단일 요청의 1M 토큰에서 16비트 약 13.08 GiB, 전체 층만 4비트로 계산한 경우 약 3.33 GiB가 나왔다 |

실행한 계산을 아래처럼 줄일 수 있다. 4비트 행에서 지역 층은 계속 16비트로 계산한다.

```python
def estimate_kv_gib(context_tokens, global_bytes):
    global_tokens = 13 * context_tokens
    local_tokens = 39 * min(context_tokens, 2048)
    kv_values_per_token = 2 * 2 * 128  # K·V, KV 헤드, 헤드 차원
    total_bytes = kv_values_per_token * (global_tokens * global_bytes + local_tokens * 2)
    return total_bytes / 2**30

for bits, bytes_per_value in [(16, 2), (4, 0.5)]:
    print(f"global {bits}-bit: {estimate_kv_gib(1_048_576, bytes_per_value):.2f} GiB")
```

### 6.1 색 배치를 바꿔 실제 시각 임베딩을 비교했다

공식 `mmproj-Muse-Glimmer-1.5-30B-INT4.gguf`를 끝까지 내려받아 SHA-256을 검증했다. 언어 모델 GGUF에서 토크나이저와 구성에 필요한 메타데이터만 가져와 어휘 전용 컨테이너를 만들었다. **언어 모델의 텐서가 0개**인 상태에서 `libmtmd`가 어휘로 이미지 구간 표식을 붙이고, 50층 시각 인코더와 프로젝터를 CPU에서 계산했다. [고정 리비전의 공식 프로젝터](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B-GGUF/blob/916bf4e6737f6e99751310a7d4c569f21da516aa/mmproj-Muse-Glimmer-1.5-30B-INT4.gguf) · [llama.cpp의 프로젝터 구조](https://github.com/ggml-org/llama.cpp/blob/b13515/tools/mtmd/README.md)

| 합성 입력 | 직접 확인한 출력 |
| --- | --- |
| A, 112×112픽셀, 왼쪽 주황·오른쪽 파랑 | 6,656차원 임베딩 16개, 모두 유한한 값 |
| A를 같은 방식으로 한 번 더 실행 | 처음 A와 비교했을 때 최대 절대 차이 0 |
| B, A의 좌우 색을 교환 | A와 같은 출력 크기. 두 배열을 펴서 구한 코사인 유사도 0.50942 |

두 이미지는 색의 면적이 같고 좌우 배치만 다르다. 이 실험은 같은 입력에서 시각 특징이 재현되고 배치 변경에 따라 특징이 달라지는지 확인했다. 결과는 임베딩의 수치 비교까지이며, 색의 이름을 텍스트로 답하는 과정에는 언어 모델이 필요하다.

### 6.2 전체 모델로 한국어와 이미지 응답을 생성했다

텍스트 GGUF 15.69 GB와 시각 프로젝터의 공식 SHA-256을 각각 대조하고, `llama.cpp`의 로컬 서버에서 한 요청씩 실행했다. 문맥 한도는 4,096토큰, 추론 수준은 `low`, 이미지 한도는 512토큰으로 설정했다. 한국어 입력은 1,250원 물건을 2개와 3개 산 명세의 합계를 물었다. 이미지는 동일한 672×336 규격에 주황색과 파란색을 좌우로 배치했고 두 번째에서 위치만 바꿨다. [사용한 공식 GGUF 리비전](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B-GGUF/tree/916bf4e6737f6e99751310a7d4c569f21da516aa)

| 합성 입력 | 모델이 반환한 JSON | 생성 토큰 | 사전 기대값과 비교 |
| --- | --- | ---: | --- |
| 한국어 합계 요청 | `{"total":6250}` | 117 | 일치 |
| 합성 이미지 A의 왼쪽 색 | `{"left":"orange"}` | 53 | 일치 |
| 합성 이미지 B의 왼쪽 색 | `{"left":"blue"}` | 64 | 일치 |

세 응답 모두 정상 종료했다. 생성 토큰 수는 서버의 사용량 필드에서 기록했다. 프로젝터 시험은 임베딩의 재현성을 확인했고, 전체 모델 시험은 이 세 입력에서 추론부터 최종 JSON까지의 경로를 확인했다.

공식 가중치를 준비한 다음 클라이언트로 호출하려면 아래처럼 서버를 시작한다. [공식 로컬 서빙 지침](https://dev.meta.ai/docs/muse-glimmer/deploy)

```sh
printf '%s  %s\n' \
  'ded20b3bb3e98b9872a53e6e4c59b4b2e4c77d793c9559ac5c534d415addeb91' \
  'weights/Muse-Glimmer-1.5-30B-INT4-Q4_K.gguf' | shasum -a 256 -c -
llama-server -m weights/Muse-Glimmer-1.5-30B-INT4-Q4_K.gguf \
  --mmproj weights/mmproj-Muse-Glimmer-1.5-30B-INT4.gguf \
  --jinja -c 4096 --host localhost --reasoning-effort low --image-max-tokens 512
```

## 7. 도입할 때 맞춰야 하는 조건

1. **산출물을 먼저 정한다.** 코드 변경, 사진 읽기, 파일 도구 호출, 동영상 질의 중 필요한 입력과 출력 형식을 정하고 실제 예제를 모은다.
2. **문맥은 필요한 만큼부터 시작한다.** 예를 들어 32K에서 프리필 시간, 생성 속도, 메모리를 읽고 128K·512K에서 필요한 경우에만 올린다. 길이가 같아도 이미지와 프레임 수, 동시에 들어오는 요청이 다르면 부하가 달라진다.
3. **실행기의 지원 여부를 따로 확인한다.** GGUF의 텍스트 실행, 이미지·동영상 프로젝터, 전체·지역 캐시 혼합, DFlash-2는 각각 지원 조건이 있다. llama.cpp에서 1.5용 비전 변경은 업스트림에 병합됐고, 혼합 KV 캐시의 별도 타입 설정은 검토 중인 변경으로 공개됐다. 배포 때는 사용하는 빌드가 필요한 변경을 포함하는지 확인한다. [배포 경로별 지원표](https://dev.meta.ai/docs/muse-glimmer/deploy) · [llama.cpp 비전 변경](https://github.com/ggml-org/llama.cpp/pull/35153) · [혼합 KV 캐시 변경 내역](https://github.com/ggml-org/llama.cpp/pull/35154)
4. **비교 조건을 기록한다.** 같은 샘플, 추론 예산, 도구 권한으로 BF16·INT4 또는 초안 모델 적용 여부를 비교한다. 성공률과 최종 결과의 정확성, 첫 토큰 시간과 작업당 전체 시간을 함께 기록한다.

Glimmer 1.5의 설계에서 실용적인 조합은 30B급 디코더, 길이가 제한된 지역 캐시, 교체 가능한 실행기다. 같은 가중치라도 적용한 양자화와 도구가 달라지면 비용과 동작이 달라진다. 긴 문맥이나 더 빠른 생성의 가치는 제품에서 필요한 입력을 넣고, 실제 도구와 검증기를 연결했을 때 드러난다.

## 참고 링크

- [Meta · Muse Glimmer 1.5 모델과 벤치마크](https://dev.meta.ai/models/muse-glimmer)
- [Meta Research · 1.5 발표, 처리량 그래프와 메모리 가정](https://research.meta.ai/blog/muse-glimmer-1-5)
- [Meta Research · Muse Glimmer 1.5 평가 방법 보고서](https://research.meta.ai/static/muse-glimmer-1-5-evaluation-methodology)
- [Meta · 모델 카드, 양자화 방식과 가중치](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B)
- [Meta · Muse Glimmer 1.0 기술 보고서](https://ai.meta.com/research/publications/muse-glimmer-30b-an-on-device-agentic-model/)
- [Meta · 프롬프트·서빙·추측 디코딩 개발자 문서](https://dev.meta.ai/docs/muse-glimmer)
- [Meta · muse-inference 소스와 지원 환경](https://github.com/meta-models/muse-inference)
- [Artificial Analysis · 1.5 독립 분석](https://artificialanalysis.ai/articles/meta-muse-glimmer-1-5)
