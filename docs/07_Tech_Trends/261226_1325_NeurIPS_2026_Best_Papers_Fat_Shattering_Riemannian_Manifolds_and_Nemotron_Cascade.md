# NeurIPS 2026 최우수 논문 세 편… 팻 셔터링 차원, 리만·통계 다양체, Nemotron-Cascade가 각각 던진 질문

### NeurIPS 2026 본회의 트랙의 최우수 논문 네 편 가운데 세 편이 학습 이론, 표현 기하, LLM 후학습에 걸쳐 있다. Scale-Sensitive Shattering은 실수값 함수 클래스의 학습 가능 조건을 최적 스케일에서 닫았고, 메트릭 유사도 분석(MSA)은 신경망 표현을 리만·통계 다양체의 내재 기하로 비교하며, Nemotron-Cascade는 강화학습을 도메인별로 순서대로 돌려 14B 모델이 SFT 교사 모델을 코딩 벤치마크에서 앞서게 했다. 이 글은 공식 발표와 세 논문의 원문을 대조해 각 주장이 어디까지 증명·측정됐는지 정리한다.

NeurIPS 조직위는 2026년 12월 8일 최우수 논문 5편과 차점 논문 4편을 발표했다. 본회의 트랙에서는 후보 약 85편을 14편으로 줄이고, 지역 의장(area chair)의 변론과 프로그램 의장 토론을 거쳐 최우수 4편과 차점 2편을 골랐다. 시드니, 파리, 애틀랜타 세 개 회장에서 발표하며, 이 글이 다루는 세 편은 각각 시드니 2편과 파리 1편이다. 세 편 가운데 앞의 두 편은 정의와 정리가 중심이고, Nemotron-Cascade는 직관적인 아이디어를 실험으로 뒷받침한 논문이다. [NeurIPS 2026 Best Paper Awards 공식 블로그](https://blog.neurips.cc/2026/12/08/neurips-2026-best-paper-awards/)

| 날짜 | 일어난 일 |
| --- | --- |
| 2025-12-15 | Nemotron-Cascade arXiv 제출 |
| 2026-03-27 | Nemotron-Cascade v2 |
| 2026-03-30 | MSA 논문 arXiv 제출 |
| 2026-05-13 | Scale-Sensitive Shattering arXiv 제출 |
| 2026-09-29 | Scale-Sensitive Shattering v2 |
| 2026-11-07 | MSA 논문 v2 |
| 2026-12-08 | NeurIPS 최우수 논문 발표, MSA 구두 발표(시드니) |
| 2026-12-09 | Nemotron-Cascade 구두 발표(시드니) |
| 2026-12-10 | Scale-Sensitive Shattering 구두 발표(파리) |

## 1. 세 논문이 서 있는 자리

| 구분 | Scale-Sensitive Shattering | Geometry-Aware Similarity Metrics (MSA) | Nemotron-Cascade |
| --- | --- | --- | --- |
| 분야 | 통계적 학습 이론 | 표현 비교·해석 가능성 | LLM 후학습·강화학습 |
| 저자 | Shashaank Aiyer, Yishay Mansour, Shay Moran, Han Shao, Tom Waknine (알파벳순) | N. Alex Cayco-Gajic, Arthur Pellegrino | Boxin Wang, Wei Ping, Bryan Catanzaro 등 12명 |
| 공식 발표 | 파리 구두 발표, 12월 10일 | 시드니 Orals 1B 해석 가능성 세션, 12월 8일 | 시드니 Orals 2A 학습·스케일링 세션, 12월 9일 |
| arXiv | 2605.13684 (2026-05-13 제출, v2 2026-09-29) | 2603.28764 (2026-03-30 제출, v2 2026-11-07) | 2512.13607 (2025-12-15 제출, v2 2026-03-27) |
| 던지는 질문 | 실수값 함수를 어느 정밀도(스케일)까지 학습·평가할 수 있는가 | 두 네트워크가 같은 계산을 하는지 어떤 거리로 비교해야 하는가 | 이질적인 여러 도메인을 RL로 가르칠 때 한꺼번에 섞어야 하는가, 순서대로 해야 하는가 |
| 성격 | 정리와 증명 | 정의, 정리, 합성·실험 | 레시피와 벤치마크 |

같은 트랙의 나머지 최우수 논문은 카메라 트랩·음향 센서 조사에서 전문가 검수 대상을 고르는 점유 모델링 연구다. 언론 기사마다 수상작 목록이 엇갈리므로 이 글은 공식 블로그의 목록만 따른다. [NeurIPS 2026 Best Paper Awards 공식 블로그](https://blog.neurips.cc/2026/12/08/neurips-2026-best-paper-awards/)

## 2. 출발점: LLM 학습 3단계와 RL 단계의 역할

Nemotron-Cascade를 이해하려면 LLM이 어떤 순서로 학습되는지부터 알아야 한다.

| 단계 | 배우는 것 | 보상·신호 |
| --- | --- | --- |
| 사전학습(Pretrain) | 세상에 존재하는 글의 단어 나열 패턴을 배운다. 사실로는 틀린 문장이어도 세상에 있으면 나올 확률이 높아진다. | 다음 토큰 예측, 옳고 그름의 구분 없음 |
| SFT | 정답이나 모범 답안만 보여 주며 말투, 답의 형식, 풀이 흐름을 가르친다. | 정답 예시 모방 |
| RL | 논리 능력과 지시 따르기를 배운다. 맞으면 양의 보상, 틀리거나 지시를 어기면 음의 보상(패널티)을 준다. | 보상 |

Nemotron-Cascade가 주목한 곳은 세 번째 RL 단계다. 흔한 방식은 일반 대화, 지시 따르기, 수학, 코딩처럼 성격이 다른 과제를 한 배치에 섞어(joint) 돌리는 것이다. 특정 과제에 치우치면 다른 쪽 성능이 떨어질 수 있어, 섞는 것이 자연스러운 선택으로 여겨진다. Nemotron-Cascade는 반대로 과목별로 나누어 차례로 학습한다.

시험공부에 비유하면 매일 전 과목을 조금씩 보는 대신 국어, 수학, 코딩을 한 과목씩 끝내는 방식이다. 바로 떠오르는 반론은 "나중 과목을 배우다 앞 과목을 잊지 않는가"이다. 3장은 이 방식의 구성과 반론에 대한 논문의 답을, 4장은 결과 수치를 다룬다.

## 3. Nemotron-Cascade: 도메인을 순서대로 학습하는 RL

### 3.1 왜 섞지 않는가: 이질성 비용

논문이 지목하는 문제는 편향이 아니라 **인프라와 커리큘럼의 이질성**이다. 수학은 규칙 기반 검증이 빠르고, 코드와 소프트웨어 패치는 실행 기반 검증이 느리며, 정렬(alignment)과 글쓰기는 보상 모델 점수를 쓴다. 도메인마다 응답 길이와 검증 지연이 크게 달라 RL 인프라가 복잡해지고 학습이 느려지며, 최대 응답 길이 같은 커리큘럼과 하이퍼파라미터를 하나로 정하기 어렵다. 앞선 AceReason-Nemotron 연구에서 수학 RL 후 코드 RL을 순서대로 돌렸더니 수학 검증이 코드 검증보다 자릿수 단위로 빨라 모델을 즉시 갱신할 수 있었고, 수학 RL이 코드 성능도 올렸으며 이어진 코드 RL이 수학을 해치지 않았다. Cascade RL은 이 구도를 정렬, 지시 따르기, 수학, 코딩, 소프트웨어 엔지니어링까지 넓힌 것이다. [Nemotron-Cascade 논문 서론](https://arxiv.org/abs/2512.13607)

### 3.2 파이프라인

기반 모델은 Qwen3-8B-Base와 Qwen3-14B-Base이고, 공개 재현을 위해 일부러 공개 가중치에서 출발했다. SFT 뒤에 다섯 개의 RL 단계를 일반적인 도메인에서 전문적인 도메인으로 이어 붙인다.

```mermaid
flowchart LR
  base["Qwen3 Base 8B·14B"] --> sft["SFT 2단계<br/>16K → 32K 토큰"]
  sft --> rlhf["RLHF<br/>72B 보상 모델"]
  rlhf --> ifrl["IF-RL<br/>지시 따르기"]
  ifrl --> math["Math RL<br/>24K→32K→40K"]
  math --> code["Code RL<br/>44K~48K"]
  code --> swe["SWE RL<br/>코드 수정"]
```

| 단계 | 데이터 | 보상 | 설정에서 눈에 띄는 점 |
| --- | --- | --- | --- |
| SFT | 수학, 코드, 과학, 도구 사용, SWE와 일반 대화·글쓰기·안전·지시 따르기 | 정답 예시 모방 | 1단계 최대 16K, 2단계 32K 토큰. 일반 도메인은 같은 프롬프트에 사고·비사고 응답을 짝으로 구성 |
| RLHF | 보상 모델 선호 데이터의 프롬프트 부분집합. 수학·경쟁 프로그래밍 프롬프트는 제외 | 72B 스칼라 보상 모델 점수 | 최대 응답 12K, 배치 128, 프롬프트당 8개 생성, 학습률 2e-6, 약 800스텝 |
| IF-RL | 합성 지시 제약 프롬프트 56K를 40K로 정제, LMSYS 기반 60K 추가, IF-RLVR 데이터 | 규칙 검증 + 보상 모델의 결합 | 두 단계로 난이도를 높임. 통합 모델은 비사고 모드에서만 수행 |
| Math RL | AceReason-Math 49K를 14K로 거름 | 정답이면 1, 아니면 0 | 응답 길이 24K → 32K → 40K 확장, 언어 혼용은 -1 |
| Code RL | 단위 테스트 있는 문제 9.8K | 모든 테스트 통과 시 1, 아니면 0 | 응답 44K~48K, 샘플링 온도 1.0, 비동기 검증 |
| SWE RL | 코드 수정 데이터 | 실행 없이 판단하는 검증기 | 대규모 RL을 위한 실행 비용 절감 |

세 가지 설계가 순서의 효과를 설명한다. 첫째, RLHF를 맨 앞에 둔다. RLHF는 장황함과 반복을 줄여 같은 토큰 예산에서 추론 효율을 높이고, 뒤 단계 RL을 안정시킨다. 그래서 이후 수학 RL은 RLHF 체크포인트에서 시작하면 SFT 체크포인트에서 시작하는 것보다 훨씬 적은 스텝으로 도달한다. 둘째, IF-RL을 RLHF와 수학 사이에 끼운다. IF-RL이 엔트로피와 추론 길이를 줄여 추론 벤치마크를 일시적으로 해칠 수 있지만, 이후 고온 샘플링의 수학·코드 RL이 엔트로피를 정상 수준으로 되돌린다. 셋째, 각 도메인이 자기 하이퍼파라미터를 갖는다. 수학 RL은 24K 압축 → 32K 안정화 → 40K 확장의 3단계 길이 커리큘럼을 쓰고, 코드 RL은 온도에 민감해 0.6, 0.8, 1.0을 비교한 결과 높을수록 정확도가 좋았지만 엔트로피 폭주 위험이 컸다. 이런 도메인별 조정이 한 번에 섞으면 불가능하다는 것이 논문의 핵심 주장이다. [Nemotron-Cascade 논문 4~5장](https://arxiv.org/abs/2512.13607)

RL 알고리즘은 모든 단계에서 같다. GRPO를 엄격한 온폴리시로 돌리고, KL 항을 제거하며 토큰 단위 손실을 쓴다. 그룹 $G$개의 응답 보상 $r_i$로 이점을 정규화하므로 사실상 그룹 정규화 보상의 REINFORCE가 된다.

$$
\hat{A}_{i,t} = \frac{r_i - \operatorname{mean}(\lbrace r_j\rbrace _{j=1}^{G})}{\operatorname{std}(\lbrace r_j\rbrace _{j=1}^{G})}
$$

IF-RL의 사고 모델용 보상은 규칙 검증 $R_{IF}\in\lbrace 0,1\rbrace$과 보상 모델 점수를 합친다. 규칙 검증만 쓰면 "300단어 이내로 요약"이라는 지시를 어설프게 지켜도 만점이 나와 RLHF에서 얻은 정렬 품질이 떨어졌기 때문이다.

$$
r_i =
\begin{cases}
R_{IF}(o_i) + \operatorname{sigmoid}\big(\hat{R}_{RM}(o_i)\big) & R_{IF}(o_i)=1 \cr
0 & \text{otherwise}
\end{cases}
$$

### 3.3 "앞에서 배운 것을 잊지 않나"에 대한 논문의 답

새 과제를 배우며 이전 능력을 잃는 현상을 파국적 망각이라고 한다. 논문은 4.1.1절에서 RL이 SFT와 구조적으로 다른 이유를 네 가지로 든다.

1. RL의 학습 분포는 정책이 직접 만든다. 새 목표가 생겨도 정책은 계속 탐색하므로 보상이 높은 옛 행동이 계속 샘플링된다. SFT에서는 이전 도메인 샘플이 다시 보이지 않으면 사라진다.
2. RL은 입력별 정답 토큰이 아니라 기대 누적 보상을 최적화한다. 보상에 여전히 의미 있는 옛 지식은 남기 쉽다.
3. RLHF와 RLVR의 보상 구조는 수학, 코드, 추론, 지시 따르기에서 크게 겹친다. 장황함과 환각을 줄이는 일은 모든 도메인에 이롭다. 다만 간결함과 단계별 상세 풀이처럼 보상이 정면으로 충돌하면 망각이 생길 수 있다고 논문 스스로 인정한다.
4. 도메인 간 프롬프트 겹침을 줄인다. RLHF 단계에서 수학·경쟁 프로그래밍 프롬프트를 아예 뺀 것이 그 예다. 초기 실험에서 수학 프롬프트를 남기자 AIME25가 2% 떨어졌다.

이 논거는 설명이지, 섞는 방식과 순서 방식을 같은 조건에서 맞붙인 실험은 아니다. 논문 본문에서 같은 데이터와 예산으로 joint RL과 Cascade RL을 직접 비교한 절은 찾지 못했다. 근거로 제시된 것은 단계별 성능 곡선, 단계별 표(SFT, RLHF, IF-RL, Math, Code, SWE), 영역별 분석이다. 따라서 순서 학습이 혼합 학습보다 낫다는 인과적 결론은 이 자료만으로 내리기 어렵다. [Nemotron-Cascade 논문 4.1.1절](https://arxiv.org/abs/2512.13607)

## 4. 결과를 어떻게 읽을 것인가

### 4.1 14B-Thinking 대 SFT 교사 DeepSeek-R1-0528

논문의 표 1(pass@1, 평균 낸 값)에서 Nemotron-Cascade-14B-Thinking과 교사 모델 DeepSeek-R1-0528(671B)을 비교한 값이다. 교사는 SFT 데이터 중 코드 응답을 만든 모델이다.

| 벤치마크 | Cascade-14B-Thinking | R1-0528 671B | 앞선 쪽 |
| --- | --- | --- | --- |
| MMLU | 85.1 | 89.9 | R1 |
| MMLU-Pro | 77.0 | 85.0 | R1 |
| GPQA-Diamond | 69.6 | 81.0 | R1 |
| ArenaHard | 89.5 | 95.1 | R1 |
| IFEval (strict prompt) | 81.9 | 84.1 | R1 |
| IFBench | 41.7 | 38.0 | 14B |
| AIME 2024 | 89.7 | 91.4 | R1 |
| AIME 2025 | 83.3 | 87.5 | R1 |
| LiveCodeBench v5 | 77.5 | 74.8 | 14B |
| LiveCodeBench v6 | 74.6 | 73.3 | 14B |
| LCB Pro 25Q2 (Easy) | 68.9 | 63.9 | 14B |
| LCB Pro 25Q2 (Med) | 10.5 | 7.0 | 14B |
| SWE-bench Verified (Agentless) | 43.1 | 57.6 | R1 |
| BFCL V3 | 67.5 | 67.9 | R1 |

표 기준으로 14개 중 5개에서 14B가 앞서고 9개에서 뒤진다. 앞선 항목은 지시 따르기 하나와 코딩 계열 네 개다. 공식 발표문이 "교사 모델을 LiveCodeBench 세 평가에서 넘어섰다"고 쓴 것은 이 표의 코딩 항목과 맞고, "대형 모델을 이겼다"는 식의 일반화는 표가 지지하지 않는다. Cascade RL의 효과는 같은 모델의 SFT 대비 상승폭에서 더 분명하다. 14B에서 ArenaHard는 12.6, IFEval은 12.1, LCB v5는 11.4, LCB v6은 11.5 올랐다. 8B 통합 모델은 LCB v5 74.3, v6 71.1로 671B 교사의 74.8, 73.3에 근접한다. [Nemotron-Cascade 논문 표 1](https://arxiv.org/abs/2512.13607) · [NeurIPS 공식 발표문](https://blog.neurips.cc/2026/12/08/neurips-2026-best-paper-awards/)

### 4.2 단계별로 무엇이 올랐나

8B 통합 모델의 LiveCodeBench v6 분석에서 RLHF는 추론 토큰 수를 크게 줄이면서 모든 난이도의 정확도를 올렸다. IF-RL은 토큰 사용을 20% 더 줄이는 대신 정확도가 0.5% 내려갔다. 쉬운 문제는 초반에 99% 넘게 포화되어, 이후 개선은 중간·어려운 문제에서 나왔다. 수학 RL은 토큰 사용을 늘려 중간 난이도를 올렸고, 토픽별로는 수학, 그래프, 기하에 주로 효과가 있었으며 문자열과 자료구조에는 제한적이었다. 코드 RL은 거의 모든 토픽에서 가장 큰 상승을 만들었다. 이 경향은 앞 단계가 뒤 단계의 토대가 되고, 단계마다 기여 영역이 다르다는 점을 보여 준다. [Nemotron-Cascade 논문 5.3절](https://arxiv.org/abs/2512.13607)

### 4.3 IOI 2025 은메달

14B-Thinking은 128K 토큰 사고 예산으로 피드백 기반 테스트 시점 스케일링을 적용해 IOI 2025에서 343.37점, 은메달 수준을 기록했다. 문제당 공식 제출은 50번 이하이고, 서브태스크마다 라운드당 후보 20개를 생성해 최대 50라운드(최대 1,000회 생성)를 돌렸다. 샘플 테스트를 통과하지 못하거나 코드가 없는 후보는 버리고, Tail-10 선택 휴리스틱으로 하나를 골라 공식 채점기에 냈다. 직전 실패 제출 최대 5개와 판정 결과를 다음 프롬프트에 붙였고, 한 서브태스크를 푼 해답은 다른 서브태스크의 힌트로 넘겼다. 구성 알고리즘이 필요한 2번 문제 Triples에서는 90.37점으로 OpenAI 내부 IOI 금메달 모델의 75.29점, DeepSeek-V3.2-Speciale의 82점보다 높았다고 논문은 보고한다. 이 점수는 모델 단독이 아니라 판정 피드백을 쓰는 반복 추론 파이프라인의 결과라는 점을 함께 읽어야 한다. [Nemotron-Cascade 논문 5.1절](https://arxiv.org/abs/2512.13607)

## 5. Scale-Sensitive Shattering: 학습 가능성의 정확한 스케일

### 5.1 팻 셔터링 차원이 무엇인가

이진 분류의 학습 이론은 VC 차원이 유한할 때 그리고 그때만 균등 수렴과 불가지론적 학습이 가능하다는 PAC 학습의 기본 정리로 요약된다. 실수값 함수 클래스 $\mathcal{F}\subset[-R,R]^{\mathcal{X}}$에서는 VC 차원 자리에 **팻 셔터링 차원**(fat-shattering dimension)이 온다. $\operatorname{fat}_\gamma(\mathcal{F})$는 점 $x_1,\dots,x_d$와 문턱값 $r_1,\dots,r_d$가 있어, 모든 부호 패턴 $b\in\lbrace \pm1\rbrace ^d$에 대해 다음을 만족하는 함수 $f\in\mathcal{F}$가 존재하는 가장 큰 $d$다.

$$
f(x_i) \ge r_i + \tfrac{\gamma}{2} \thickspace \thickspace (b_i=+1), \qquad f(x_i) \le r_i - \tfrac{\gamma}{2} \thickspace \thickspace (b_i=-1)
$$

문턱 주변에 $\gamma/2$의 여유(여백)를 두고 깨뜨려야(shatter) 하므로 스케일 $\gamma$가 달라지면 차원도 달라진다. 값이 $\lbrace 0,1\rbrace$이고 $\gamma<1$이면 팻 셔터링 차원은 VC 차원과 같아져 이진 설정을 특수한 경우로 품는다. [Scale-Sensitive Shattering 논문 1장](https://arxiv.org/abs/2605.13684)

#### 작은 예로 확인하기

기울기가 −1과 1 사이인 직선 $f(x)=ax$만 모은 클래스를 생각하자. 입력 범위는 $[-1,1]$이다. 다음 코드는 문턱값을 격자에서 찾아 점들을 깨뜨릴 수 있는지 직접 확인한다. 격자 탐색이므로 증명이 아니라 정의를 눈으로 보는 용도다.

```python
from itertools import product

def shatters(F, xs, gamma, grid):
    """문턱값 r을 격자에서 찾아 xs를 gamma로 깨뜨리는지 확인"""
    for r in product(grid, repeat=len(xs)):
        if all(any(all((f(x) >= t + gamma / 2) if b else (f(x) <= t - gamma / 2)
                       for x, t, b in zip(xs, r, bits)) for f in F)
               for bits in product([0, 1], repeat=len(xs))):
            return True
    return False

# 기울기가 -1~1인 직선 f(x) = a*x, 입력은 [-1, 1]
F = [lambda x, a=k / 20: a * x for k in range(-20, 21)]
grid = [k / 20 for k in range(-20, 21)]
for gamma in (0.5, 1.0, 2.0, 2.2):
    one = shatters(F, [1.0], gamma, grid)
    two = any(shatters(F, [p, q], gamma, grid) for p, q in [(1.0, 0.5), (1.0, -1.0), (0.5, -0.5)])
    print(gamma, "점 1개:", one, "점 2개:", two)
```

```text
0.5 점 1개: True 점 2개: False
1.0 점 1개: True 점 2개: False
2.0 점 1개: True 점 2개: False
2.2 점 1개: False 점 2개: False
```

$x=1$에서 함수값은 −1부터 1까지이므로 위아래로 벌릴 수 있는 폭은 최대 2다. 그래서 $\gamma\le 2$에서는 점 하나를 깨뜨리고 $\gamma=2.2$에서는 하나도 깨뜨리지 못한다. 점 두 개는 매개변수가 $a$ 하나뿐이라 네 가지 부호 패턴을 모두 만들 수 없다. 같은 함수 모임이라도 **요구하는 정밀도에 따라 차원이 1에서 0으로 바뀐다.**

### 5.2 정리 1: 스케일의 손실을 없앤다

모든 유계 클래스와 $\gamma>0$에 대해 다음 세 조건은 동치다.

1. $\mathcal{F}$는 $\gamma/2$ 스케일에서 불가지론적으로 학습 가능하다.
2. $\mathcal{F}$는 스케일 $\gamma$에서 균등 수렴한다.
3. 모든 $\gamma'>\gamma$에 대해 $\operatorname{fat}_{\gamma'}(\mathcal{F})<\infty$.

이전에는 Bartlett와 Long(1998)이 (1)⇒(3)과 (2)⇒(3)을 보였지만, 유한 차원에서 균등 수렴을 얻는 방향은 스케일을 두 배로 키워야 했다. Long(2001)이 학습 가능성의 스케일 간극을 메웠지만 표본 복잡도가 $\tilde{O}(d/\varepsilon^3)$이었다. 이 논문은 새 함의 (3)⇒(2)를 보여 균등 수렴을 최적 스케일에서 얻고, ERM으로 학습 가능성도 따라오게 해 표본 복잡도를 $d=\operatorname{fat}_\gamma(\mathcal{F})$에 대해 $\tilde{O}(d/\varepsilon^2)$로 낮췄다. 로그 인자를 없애는 문제는 열려 있다. [Scale-Sensitive Shattering 논문 정리 1](https://arxiv.org/abs/2605.13684)

기술적 열쇠는 경험적 $\ell_\infty$ 피복수(covering number)를 패킹수를 거치지 않고 직접 묶는 것이다. 패킹을 거치면 스케일을 잃는다. 이 방식으로 얻은 정리 2는 메트릭 엔트로피 $H(\mathcal{F},\gamma,n)=\log N(\mathcal{F},\gamma,n)$의 성장을 스케일 구간별로 가른다. $\gamma^\star=\inf\lbrace \gamma>0:\operatorname{fat}_\gamma(\mathcal{F})<\infty\rbrace$라 할 때:

| 스케일 $\gamma$ | 엔트로피 성장 | 비고 |
| --- | --- | --- |
| $(0,\ \gamma^\star/2)$ | $\Theta(n)$ | 모든 클래스에서 선형 |
| $(\gamma^\star/2,\ 2\gamma^\star]$ | $O(\log^2 n)$ | $(\gamma^\star/2,\gamma^\star)$ 구간에서는 $\Omega(\log^{2-o(1)} n)$인 클래스가 있어 사실상 타이트 |
| $(2\gamma^\star,\ R)$ | $O(\log n)$ | 하한 $\Omega(\log n)$인 클래스 존재 |

이는 Alon 외(1997)의 "$\log^2 n$을 $\log n$으로 줄일 수 있는가"와 Rudelson·Vershynin(2006)의 "$\log^{1+\varepsilon} n$의 지수를 1까지 내릴 수 있는가"라는 오랜 질문에 스케일에 따라 답한다. $2\gamma^\star$ 위에서는 가능하고 $\gamma^\star$ 아래에서는 불가능하다. 중간 구간 $(\gamma^\star,2\gamma^\star]$의 정확한 거동은 열린 문제로 남는다. [Scale-Sensitive Shattering 논문 정리 2](https://arxiv.org/abs/2605.13684)

### 5.3 정리 3: 생성 모델 평가가 둘로 갈린다

저자들은 이 결과를 생성 모델 평가에 쓴다. 적분 확률 거리(IPM) $d_{\mathcal{F}}(q,q^\star)=\sup_{f\in\mathcal{F}}|\mathbb{E}_q f-\mathbb{E}_{q^\star}f|$는 전체 변동 거리(총변동), Wasserstein-1을 포함한다. 질문은 정답 분포 $q^\star$의 표본만으로 두 모델 $q_1,q_2$ 중 더 나은 쪽을 고를 수 있는가(평가 가능성)와, 거리값 자체를 추정할 수 있는가(추정 가능성)다. 결론은 다음과 같다.

> 모든 유계 IPM은 (1) 추정 가능하여 강하게 평가 가능하거나, (2) 곱셈 상수 $c<3$에서는 약하게도 평가할 수 없지만 $c=3$에서는 항상 약하게 평가 가능하다.

세부 판별은 명제 1이 준다. 모든 $\gamma>0$에서 $\operatorname{fat}_\gamma(\mathcal{F})<\infty$이면 추정 가능하고, 어떤 $\gamma\in(0,1/2)$에서 $\operatorname{fat}_\gamma(\mathcal{F})=\infty$이면 최적 스케일 $c=3$으로 약하게 평가 가능하다. 이 이분법은 이전 ICML 2026 연구가 $\lbrace 0,1\rbrace$ 값 검사 함수에서 보인 결과를 실수값으로 확장한 것이다. 논문은 스케일 손실 2배를 1배로 줄이는 양적 개선이 없으면 논증이 무너져 의미 있는 보장이 나오지 않는다고 강조한다. 유한 도메인 크기 $N$에서는 모든 유계 IPM이 $O(N/\varepsilon^2)$ 표본으로 추정 가능해서, 이분법은 무한 도메인에서 의미가 있다. 이 밖에 쌍대 클래스와 $\ell_\infty$-1-립시츠 집계에 대해 균등 수렴이 보존된다는 닫힘 성질도 보인다. [Scale-Sensitive Shattering 논문 1.1~1.2절](https://arxiv.org/abs/2605.13684)

## 6. 메트릭 유사도 분석(MSA): 표현을 다양체의 내재 기하로 비교한다

### 6.1 외재 기하와 내재 기하

CKA, RSA, Procrustes, CCA 같은 기존 유사도 측정은 은닉층 상태 공간에서 활성의 점 구름을 비교한다. 저자들은 이것이 외재(extrinsic) 기하라고 지적한다. 같은 2차원 입력 다양체가 은닉층에 평면으로 놓이든 롤케이크(Swiss roll)처럼 말려 놓이든 다양체 안의 거리와 각도는 같은데 Procrustes나 CKA는 큰 차이를 보고한다. 반대로 외재적으로 거의 같지만 내재 기하가 다른 임베딩도 있고, 두 차이는 임의로 커질 수 있다. 다양체 가설을 따르면 계산은 저차원 입력 다양체가 층을 지나며 어떻게 휘고 늘어나는지로 이해되므로, 비교 대상은 외재 임베딩보다 내재 기하여야 한다는 것이다. [MSA 논문 1장](https://arxiv.org/abs/2603.28764)

### 6.2 정의: 당김 메트릭과 스펙트럼 비

입력 다양체 $\mathcal{M}$이 $\psi$로 입력 공간에, 네트워크 $\varphi$가 은닉층에 사상된다고 하자. 당김(pullback) 메트릭은 은닉층의 유클리드 내적을 입력 다양체의 접공간으로 끌어와 정의한다. 국소 좌표에서 야코비안 $J(p)$에 대해 다음 행렬로 표현되며, 은닉층 사상이 몰입(immersion)이면 양의 정부호 대칭(SPD) 행렬이다.

$$
G(p) = J(p)^{\top} J(p)
$$

두 네트워크의 $G_{\varphi_1}(p)$, $G_{\varphi_2}(p)$를 비교하려면 SPD 행렬 사이의 거리가 필요하다. 저자들은 일반화 고유값 $G\mathbf{v}_i=\lambda_i G'\mathbf{v}_i$($\lambda_1\ge\dots\ge\lambda_m$)로 **스펙트럼 비**(spectral ratio) 거리를 정의한다.

$$
d_{SR}(G,G') = 1 - \frac{\lambda_m}{\lambda_1}\in[0,1]
$$

$G'=I$이면 가장 덜 늘어나는 방향과 가장 많이 늘어나는 방향의 비율을 잰다. 이는 힐베르트 사영 메트릭의 유계 단조 재매개화이며 분리성, 대칭성, 삼각부등식을 만족하는 유사 거리(pseudodistance)다. MSA는 이를 입력 다양체 위에서 부피 형식으로 평균 낸 값이다.

$$
d_{MSA}(\varphi_1,\varphi_2) = \frac{1}{\operatorname{Vol}_g(\mathcal{M})}\int_{\mathcal{M}} d_{SR}\big(G_{\varphi_1}(p),\thinspace G_{\varphi_2}(p)\big)\thinspace d\mathrm{vol}_g(p)
$$

적분은 큐베이처나 몬테카를로로 근사하므로 이미지처럼 다양체가 명시되지 않아도 쓸 수 있다. 증명된 성질은 상태 공간 회전 불변(명제 2.5)과 국소 좌표 전환 불변(명제 2.6)이며, 스케일 불변과 유계성도 갖는다. 논문의 표 1에서 Procrustes, CKA, RSA는 내재 기하 항목에서 모두 × 표시이고, 유계성은 Procrustes에서 ×다. 또한 비선형 CKA·RSA 변형이 당김 메트릭으로 표현됨을 보여 방법 간 수학적 관계를 세운다. [MSA 논문 2장](https://arxiv.org/abs/2603.28764)

#### 작은 예로 확인하기

평면을 원기둥처럼 말면 겉모습은 달라지지만 표면 위의 거리는 그대로다. 한 방향으로만 늘이면 표면 위의 거리 비율이 바뀐다. 야코비안을 손으로 적어 $d_{SR}$의 평균을 구해 보면 이 차이가 숫자로 나온다. 평평한 입력 격자에서 평균 낸 2차원 전용 축소판이며 저자들의 구현은 아니다.

```python
import math

def pullback(J):                      # G = J^T J  (2차원 입력)
    return [[sum(r[i] * r[j] for r in J) for j in range(2)] for i in range(2)]

def d_sr(G, H):                       # 1 - (최소 / 최대 일반화 고유값)
    det = H[0][0] * H[1][1] - H[0][1] * H[1][0]
    inv = [[H[1][1] / det, -H[0][1] / det], [-H[1][0] / det, H[0][0] / det]]
    M = [[sum(inv[i][k] * G[k][j] for k in range(2)) for j in range(2)] for i in range(2)]
    tr, dt = M[0][0] + M[1][1], M[0][0] * M[1][1] - M[0][1] * M[1][0]
    s = math.sqrt(max(tr * tr - 4 * dt, 0.0))
    return 1 - (tr - s) / (tr + s)

flat = lambda u, v: [[1, 0], [0, 1], [0, 0]]                       # 평면
roll = lambda u, v: [[-math.sin(u), 0], [math.cos(u), 0], [0, 1]]  # 원기둥으로 말기
wide = lambda u, v: [[3, 0], [0, 1], [0, 0]]                       # 한 방향만 3배
big  = lambda u, v: [[3, 0], [0, 3], [0, 0]]                       # 모든 방향 3배

def msa(f, g, n=20):                  # 입력 격자 위의 평균
    pts = [(3 * i / n, 3 * j / n) for i in range(n) for j in range(n)]
    return sum(d_sr(pullback(f(*p)), pullback(g(*p))) for p in pts) / len(pts)

for name, f in [("말기", roll), ("한 방향 3배", wide), ("전체 3배", big)]:
    print(name, round(msa(flat, f), 3))
```

```text
말기 0.0
한 방향 3배 0.889
전체 3배 0.0
```

말아 놓은 표현은 원래 평면과 거리 0이다. 한 방향만 3배 늘이면 고유값이 9배 벌어져 $1-1/9\approx0.889$가 된다. 모든 방향을 똑같이 키우면 다시 0이다. 이것이 본문에서 말한 **스케일 불변**이며, 전체 크기 차이가 중요한 문제에서는 MSA만으로 부족하다는 뜻이기도 하다.

### 6.3 세 가지 적용

| 적용 | 설정 | 관찰 |
| --- | --- | --- |
| 풍부한(rich)·게으른(lazy) 학습 | 2차원 입력 $[-1,1]^2$을 클래스로 매핑하는 은닉층 하나짜리 네트워크. 초기 가중치 분산을 작게(rich) 또는 크게(lazy) 설정 | PCA로는 두 체제의 임베딩이 비슷해 보이고 Procrustes는 거의 완벽한 유사도를 보고했지만, MSA는 같은 체제 내 시드 간 변동보다 낮은 값을 냈다. rich 네트워크는 클래스 경계 근처에서 표현을 크게 왜곡했고 lazy 네트워크는 시드별 초기화에 머물렀다. 과제·체제·시드를 단계적으로 바꾼 계층 구조도 MSA만 순서대로 포착 |
| 동역학계(RNN 대 SSM) | 두 각도 $\theta_1,\theta_2\in\mathbb{S}^1$(입력 다양체는 토러스 $\mathbb{T}^2$)를 지연 후 재현하는 작업 기억 과제. 시간을 좌표로 넣은 3차원 입력-시간 다양체 | RNN만 지연 구간 내내 기하 유사도를 유지했다. RSA는 학습된 RNN 대비 학습 전 SSM과 학습된 SSM에 같은 유사도를 주었고, DSA는 학습 전 RNN이 학습된 SSM과 가장 비슷하다고 보고했지만 MSA는 구조와 학습 단계에 따라 유사도가 변했다 |
| 통계 다양체(확산 모델) | StableDiffusionXL의 프롬프트 임베딩 네 개를 쌍선형 보간해 만든 2차원 다양체. 각 점이 생성 이미지 분포 | Fisher-Rao 메트릭을 당김 메트릭 자리에 넣어 확산 시간에 따른 정보 기하 변화와 안내(guidance) 수준별 유사도를 계산. 안내 수준에 따라 통계 다양체가 체계적으로 달라져 하이퍼파라미터 조정에 쓸 수 있음을 시사 |

통계 다양체는 모수 $\boldsymbol{\pi}$가 확률밀도족 $p_{\boldsymbol{\pi}}(\mathbf{x})$를 매개하는 다양체이고, 로그 가능도의 당김이 Fisher 정보 행렬을 준다.

$$
\mathcal{I}(\boldsymbol{\pi}) = \mathbb{E}_{\mathbf{x}\sim p_{\boldsymbol{\pi}}}\big[\nabla_{\boldsymbol{\pi}}\log p_{\boldsymbol{\pi}}(\mathbf{x})\otimes\nabla_{\boldsymbol{\pi}}\log p_{\boldsymbol{\pi}}(\mathbf{x})\big]
$$

이 행렬이 Fisher-Rao 리만 메트릭의 국소 좌표 표현이므로, MSA를 두 통계 모델의 Fisher 메트릭에 적용하면 정보 기하를 직접 비교할 수 있다. 부록은 MSA와 크라메르-라오 하한, 추정량의 점근 상대 효율의 연결도 다룬다. [MSA 논문 3장](https://arxiv.org/abs/2603.28764)

### 6.4 저자들이 적은 한계

MSA는 네트워크 함수 $\varphi$를 알아야 한다. 신경과학처럼 활성 기록만 있는 데이터에서는 먼저 모수 모델로 맞춰야 하고, 이때 조밀한 표본이 필요하다. RSA·CKA는 성긴 표본에서도 잘 동작한다. 또한 입력 다양체가 잘 규정되어야 하므로 고차원이고 미지인 비전 모델에서는 저차원 슬라이스(예시 보간)나 좌표 추정에 기대야 한다. 논문의 첫 두 실험이 은닉층 하나짜리 네트워크와 소형 RNN·SSM이라는 점도 감안해야 한다. [MSA 논문 4장](https://arxiv.org/abs/2603.28764)

## 7. 세 논문을 함께 읽으면

세 논문은 서로 직접 인용하지 않는다. 다음은 이 글의 해석이다. 세 편 모두 무엇을 같다고 보고 얼마나 정밀하게 측정할지를 다시 정했다.

| 논문 | 다시 정한 것 | 이전의 기본값 | 바뀐 뒤 |
| --- | --- | --- | --- |
| Scale-Sensitive Shattering | 학습·균등 수렴·차원 사이의 스케일 대응 | 스케일을 두 배 잃는 보장 | $\gamma$, $\gamma/2$에서 정확히 맞물림 |
| MSA | 두 표현이 같은 계산인지 판단하는 기준 | 은닉 공간에서의 외재 거리 | 입력 다양체 위의 내재 메트릭 |
| Nemotron-Cascade | RL에서 서로 다른 능력을 합치는 방식 | 모든 도메인을 한 배치에 혼합 | 일반에서 전문으로 순서대로 |

공통점은 "복잡도와 평가를 한 숫자로 뭉뚱그리지 않는다"는 태도다. 팻 셔터링은 정밀도 스케일마다 다른 차원을 보고, MSA는 지점마다 다른 국소 메트릭을 보고, Cascade RL은 도메인마다 다른 보상 지연과 길이를 따로 다룬다. 차이도 분명하다. 앞 두 편은 정의와 증명으로 닫히고, Nemotron-Cascade는 레시피와 측정으로 주장한다. 그래서 직관적인 접근일수록 반론을 실험으로 막아야 하며, 세 번째 논문의 표와 단계별 분석이 그 역할을 한다.

## 8. 한계와 확인할 점

- **수상 보도의 일관성.** 일부 매체는 수상작 수와 목록을 다르게 적었다. 이 글은 공식 블로그의 5편·4편 구분과 본회의 트랙 목록만 사용했다.
- **"큰 교사를 이겼다"의 범위.** 14B가 앞선 항목은 14개 중 5개이고, 앞선 항목은 지시 따르기와 코딩에 몰린다. 지식 추론, 수학, SWE, 도구 호출에서는 교사가 앞선다.
- **joint 대 cascade의 직접 비교 부재.** 논문 본문에서 같은 예산의 혼합 RL과 직접 비교한 실험은 확인하지 못했다. 순서의 이점은 단계별 곡선과 설명으로 뒷받침된다.
- **IOI 점수의 조건.** 128K 사고 예산, 최대 1,000회 생성, 판정 피드백을 쓰는 반복 파이프라인이 전제이며, 단일 응답 성능과 다르다.
- **이론 논문의 열린 문제.** 최적 스케일에서 로그 인자 제거, $(\gamma^\star,2\gamma^\star]$ 구간의 정확한 엔트로피, 유한 도메인에서의 양적 평가 복잡도가 남아 있다.
- **MSA의 적용 조건.** 네트워크 함수와 입력 다양체를 알아야 해서 고차원 비전·언어 모델에 그대로 확장하기는 어렵다.

## 검토 범위

NeurIPS 공식 최우수 논문 발표문과 세 논문의 arXiv 초록 및 HTML 본문(Nemotron-Cascade v2, MSA v2, Scale-Sensitive Shattering v2)을 읽었다. 본문의 Python 예제 두 개는 표준 라이브러리만으로 실행해 출력을 확인했다. 증명의 정오, 수치 재현, 모델 가중치 실행은 이번 범위 밖이며, 표의 수치는 논문 표 1과 본문 값을 그대로 옮겼다.

## 참고

- [NeurIPS 2026 Best Paper Awards (공식 블로그, 2026-12-08)](https://blog.neurips.cc/2026/12/08/neurips-2026-best-paper-awards/)
- [임커밋 「누구나 이해 가능한 발상」 (YouTube)](https://youtu.be/kPCCnhwuXV8)
- [Nemotron-Cascade: Scaling Cascaded Reinforcement Learning for General-Purpose Reasoning Models (arXiv 2512.13607)](https://arxiv.org/abs/2512.13607)
- [Nemotron-Cascade 모델·학습 데이터 컬렉션 (Hugging Face)](https://huggingface.co/collections/nvidia/nemotron-cascade)
- [Geometry-Aware Similarity Metrics for Neural Representations on Riemannian and Statistical Manifolds (arXiv 2603.28764)](https://arxiv.org/abs/2603.28764)
- [Scale-Sensitive Shattering: Learnability and Evaluability at Optimal Scale (arXiv 2605.13684)](https://arxiv.org/abs/2605.13684)
