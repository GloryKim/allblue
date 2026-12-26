# Qwen4-35B-A3B는 어떻게 100만 토큰을 읽나… 선형 상태와 희소 조회를 조합한 멀티모달 MoE

### Alibaba Qwen 팀이 텍스트·이미지·동영상을 받아 텍스트를 생성하는 Qwen4-35B-A3B의 후학습 가중치를 공개했다. 40개 층에서 선형 어텐션과 희소 어텐션을 교대로 쓰며 기본 문맥은 1,048,576토큰이다. 이름의 3B는 토큰별 활성 규모를 가리킨다. 배포 용량을 잡을 때는 전체 전문가 가중치와 n-gram 임베딩, 실행 중 캐시까지 계산해야 한다.

긴 작업에서 모델은 서로 다른 두 가지 부담을 진다. 수십만 토큰을 받아 앞에서 읽은 정보를 나중에 꺼내야 하고, 그 위에서 새 토큰을 하나씩 만들어야 한다. Qwen4-35B-A3B는 전자에 선형 상태와 희소 어텐션을, 후자에 전문가 선택과 다중 토큰 예측을 적용했다. GeekNews는 2026년 12월 4일 12시 40분 KST에 이 모델의 공개 소식을 전했다. 같은 날 Hugging Face는 가중치와 추론 엔진 지원을 정리했다. [GeekNews 원문](https://news.hada.io/topic?id=38350) · [Hugging Face 공개 안내](https://huggingface.co/blog/qwen4) · [Qwen 모델 카드](https://huggingface.co/Qwen/Qwen4-35B-A3B)

## 1. 35B·3B·57B가 가리키는 범위

| 표기 | 무엇을 센 값인가 | 운영에서 연결되는 지표 |
| --- | --- | --- |
| 35B | 본체 언어 모델의 약 350억 파라미터 | 전문가를 포함한 본체 가중치 크기 |
| A3B | 입력 토큰마다 활성화하는 약 30억 파라미터라는 모델 카드 표기 | 토큰 처리 시 쓰는 가중치 범위와 연산 규모 |
| 20B | 2번째 디코더 층의 n-gram 임베딩 테이블 약 200억 파라미터 | 큰 조회 테이블을 GPU·호스트 RAM 가운데 어디에 둘지 결정하는 비용 |
| 2B | 다중 토큰 예측 모듈 약 20억 파라미터 | 초안 생성 경로를 사용할 때 배포하는 가중치와 실행 비용 |
| 약 57B | 모델 카드의 구성 수치 `35B + 20B + 2B` | 전체 체크포인트를 볼 때의 규모. 바이트 수는 정밀도와 파일 구성에 따라 달라진다 |

전문가 혼합 모델(Mixture of Experts, MoE)에서는 층의 라우터가 현재 토큰의 벡터를 보고 처리할 전문가를 고른다. Qwen4는 각 MoE 층에서 라우팅 전문가 256개 가운데 8개를 고르고 공통 전문가 하나를 함께 실행한다. 라우팅 전문가만 놓고 보면 선택 비율은 $8/256=0.03125$(3.125%)다. 어텐션, 임베딩, 라우터와 공유 경로도 함께 계산되므로 이 비율을 35B 전체에 곱해 활성 파라미터 수를 구할 수 없다. Qwen 모델 카드는 3B, Hugging Face 기술 소개는 약 3.8B로 제시한다. 운영 계획에는 이 수치를 토큰당 활성 규모의 근사치로 쓰고, 가중치 바이트는 실제 파일이나 서빙 레시피에서 확인한다. [Qwen 모델 사양](https://huggingface.co/Qwen/Qwen4-35B-A3B#model-overview) · [Hugging Face 아키텍처 설명](https://huggingface.co/blog/qwen4#what-is-new-with-qwen4)

라우터의 역할을 단순화하면 아래와 같다. $h_t$는 토큰 $t$의 입력 벡터, $E_i$는 전문가, $w_{t,i}$는 선택한 전문가 출력의 비중이다. 공유 전문가의 출력에도 별도 가중치 $w_{t,s}$를 둔다.

$$
y_t = w_{t,s}E_s(h_t) + \sum_{i \in \operatorname{Top8}(g(h_t))} w_{t,i} E_i(h_t)
$$

한 요청에서 선택하지 않은 전문가도 다음 토큰이나 다른 요청에 필요할 수 있다. 여러 요청을 묶으면 한 번에 방문하는 전문가의 합집합이 커진다. 활성 파라미터로 토큰당 계산량을 가늠할 수 있지만, 한 장비에 둘 모델의 크기나 배치 처리량은 가중치 배치와 메모리 대역폭까지 봐야 결정된다. [Qwen 모델 사양](https://huggingface.co/Qwen/Qwen4-35B-A3B#model-overview) · [vLLM 배포 레시피](https://recipes.vllm.ai/Qwen/Qwen4-35B-A3B)

## 2. 선형 상태 30층과 원문을 되짚는 희소 어텐션 10층

디코더는 네 층 묶음을 열 번 반복한다. 처음 세 층의 Gated DeltaNet은 토큰을 읽을 때마다 고정 크기의 상태를 갱신한다. 네 번째 층의 Qwen Sparse Attention(QSA)은 이전 내용을 검색해 현재 토큰과 관련 있는 위치의 정보를 다시 읽는다. 설정 파일에서 `linear_attention`은 30회, `full_attention`은 10회 등장한다. `full_attention` 표기는 설정상의 레이어 유형이며, 이 모델에서 해당 층의 구체적인 조회 방식은 QSA다. [고정 리비전의 모델 설정](https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/c93e56b88723044caa5fb44d752795e41f7a0cc8/config.json) · [Qwen 모델 사양](https://huggingface.co/Qwen/Qwen4-35B-A3B#model-overview) · [Gated DeltaNet 논문](https://arxiv.org/abs/2412.06464)

```mermaid
flowchart LR
  text["텍스트 토큰"] --> merge["디코더 입력"]
  media["이미지·동영상"] --> vision["비전 인코더"] --> merge
  merge --> a["Gated DeltaNet → MoE"]
  subgraph stage["4개 층 묶음을 10회 반복"]
    a --> b["Gated DeltaNet → MoE"] --> c["Gated DeltaNet → MoE"]
    c --> q["Qwen Sparse Attention → MoE"]
  end
  history["이전 토큰의 인덱스와 K·V"] -. "관련 블록 조회" .-> q
  q --> out["다음 텍스트 토큰"]
```

QSA의 작은 인덱서는 과거 토큰을 네 개씩 묶어 각 그룹을 대표하는 키를 만든다. 현재 질문과 맞는 블록을 최대 512개 고르면, 정규 블록에서 실제 어텐션에 들어가는 토큰은 최대 $512\times4=2{,}048$개다. 마지막 미완성 블록에는 토큰이 최대 3개 더 들어갈 수 있다. 100만 토큰 보관함에서 특정 질문에 관련된 몇 천 토큰을 꺼내 보는 구조로 읽을 수 있다. 이 조회 예산에는 블록을 찾는 인덱서 비용과 선택된 토큰의 K·V를 읽는 비용이 따로 붙는다. [Hugging Face 아키텍처 설명](https://huggingface.co/blog/qwen4#what-is-new-with-qwen4) · [Qwen 모델 사양](https://huggingface.co/Qwen/Qwen4-35B-A3B#model-overview)

비전 인코더는 이미지를 패치로 쪼개 언어 디코더가 처리할 시각 토큰으로 바꾼다. 공개 설명의 예에서 16×16 픽셀 패치 네 개를 2×2로 묶고, 비디오는 샘플링한 프레임을 읽는다. 해상도나 샘플링 프레임 수가 커지면 같은 질문 문장에도 시각 입력이 차지하는 연산과 문맥 예산이 커진다. Qwen4는 이 입력들을 바탕으로 텍스트를 생성한다. [Hugging Face 비전 인코더 설명](https://huggingface.co/blog/qwen4#what-is-new-with-qwen4) · [Qwen 입력 크기 안내](https://huggingface.co/Qwen/Qwen4-35B-A3B#best-practices)

![텍스트와 비전 입력, Qwen Sparse Attention, 게이트가 있는 잔차 연결, 전문가 라우팅을 나타낸 Qwen4 아키텍처 그림](https://huggingface.co/buckets/huggingface-projects/qwen-release-assets/resolve/qwen4-arch.png)

그림에서 잔차 경로가 네 갈래다. 각 어텐션·MoE 블록 앞에서 학습한 게이트로 갈래를 섞어 계산에 넣고, 블록의 출력을 갈래마다 다른 비율로 더한다. 네 갈래는 토큰 내부 표현을 유지하는 경로이고, 256개 전문가는 별도의 MoE 연산 경로다. [Hugging Face 아키텍처 설명](https://huggingface.co/blog/qwen4#what-is-new-with-qwen4)

## 3. n-gram 테이블은 저장 비용을, MTP는 디코딩 비용을 바꾼다

**n-gram 임베딩**은 연속된 짧은 토큰 묶음에 대한 학습 표현을 조회한다. Hugging Face가 설명한 2번째 층의 테이블은 약 205억 파라미터이며, 토큰 하나를 처리할 때는 연속 두 토큰과 세 토큰에 대응하는 행을 각각 여덟 개씩 읽는다. 16개 행을 결합한 벡터가 해당 층의 토큰 표현에 들어간다. 큰 표를 보관하고 필요한 행만 읽는 방식이므로 테이블의 총용량, 행 조회 시간과 캐시 적중률을 따로 볼 수 있다. vLLM 레시피는 기본적으로 이 표를 호스트 RAM에 두며 FP8 20.5GB, BF16 41GB를 제시한다. [Hugging Face PLE 설명](https://huggingface.co/blog/qwen4#what-is-new-with-qwen4) · [vLLM 배포 레시피](https://recipes.vllm.ai/Qwen/Qwen4-35B-A3B)

**다중 토큰 예측(Multi-Token Prediction, MTP)**은 다음 몇 토큰의 초안을 내고, 서빙 엔진의 추측 디코딩 경로가 본체로 후보를 검증하는 데 활용된다. 후보를 여러 개 채택하면 한 번의 검증 단계에서 출력이 더 많이 전진한다. 채택률이 낮으면 초안을 준비한 계산만큼 이득이 줄어든다. 입력 읽기인 프리필과 출력 생성인 디코딩은 구간을 나눠 재야 어디에서 개선됐는지 확인할 수 있다. Qwen은 12월 7일 생성 속도를 위해 MTP 모듈을 갱신했다고 기록했다. 배포일이나 디코딩 수치를 비교할 때는 본체와 초안 모듈의 리비전을 함께 남길 근거다. [Qwen 모델 카드의 업데이트 기록](https://huggingface.co/Qwen/Qwen4-35B-A3B) · [vLLM 배포 레시피](https://recipes.vllm.ai/Qwen/Qwen4-35B-A3B)

## 4. 1,048,576토큰을 메모리와 응답 시간 예산으로 바꾸는 법

100만 토큰은 모델 설정의 네이티브 문맥 한도다. 실제 요청이 사용할 수 있는 길이는 서빙 엔진에 설정한 최대 문맥과 요청당 출력 예산의 영향을 받는다. 한 요청에 시스템 지시, 대화 기록, 이미지·동영상에서 변환한 토큰, 생성할 답이 함께 들어간다. 사용자 여러 명의 긴 요청이 동시에 들어오면 배치와 캐시 설정도 영향을 준다. [Qwen 모델 설정](https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/c93e56b88723044caa5fb44d752795e41f7a0cc8/config.json) · [Qwen 긴 출력·동영상 가이드](https://huggingface.co/Qwen/Qwen4-35B-A3B#best-practices) · [vLLM 배포 레시피](https://recipes.vllm.ai/Qwen/Qwen4-35B-A3B)

기준선을 하나 세울 수 있다. QSA의 10개 층에 대해, 단일 요청의 모든 토큰 K와 V를 BF16 그대로 보존한다고 가정한다. 길이 $L$, KV 헤드 수 $H_{KV}=2$, 헤드 차원 $d=256$, 원소당 $b=2$바이트를 넣으면 다음과 같다.

$$
M_{KV,\mathrm{ref}} = 2\thinspace N_{\mathrm{QSA}}\thinspace L\thinspace H_{KV}\thinspace d\thinspace b
$$

| 문맥 길이 $L$ | 동일한 BF16 기준에서 QSA 10층의 K·V 바이트 |
| --- | ---: |
| 4,096토큰 | 80 MiB |
| 131,072토큰 | 2.5 GiB |
| 1,048,576토큰 | 20 GiB |

이 식은 인덱스, 선형 상태, 메모리 페이지 및 양자화 메타데이터, 커널 작업 공간을 빼고 K·V 텐서만 대입한 기준값이다. 예를 들어 vLLM 레시피는 NVFP4 캐시와 호스트 오프로딩을 다룬다. 실사용 메모리를 계산할 때는 해당 장비와 서버 설정에서 포맷과 배치를 확인해야 한다. QSA의 2,048토큰은 현재 질의에서 읽을 대상으로 고른 양이다. 이를 $L$에 넣어 전체 보관 캐시를 구하면 나중에 다시 검색할 토큰의 저장 비용을 빠뜨린다. [Qwen 모델 사양](https://huggingface.co/Qwen/Qwen4-35B-A3B#model-overview) · [vLLM 배포 레시피](https://recipes.vllm.ai/Qwen/Qwen4-35B-A3B)

| 실제 서비스에서 나뉘는 질문 | 관찰할 수치 |
| --- | --- |
| 긴 문서를 넣을 수 있는가 | 토큰화한 입력 길이, 출력 예약을 포함한 서버 허용 길이, 한 요청의 최고 메모리 |
| 문서 앞뒤의 사실을 함께 찾아내는가 | 근거 위치를 바꾼 동일 과제의 정확도와 근거 일치율 |
| 쓰는 사람이 기다릴 만한가 | 입력 처리량, 첫 응답 토큰까지 걸린 시간, 생성 토큰 간 지연과 동시 요청의 꼬리 지연 |

1M 평가에 처음부터 대용량 파일만 넣으면 길이 효과와 문서 난이도를 함께 바꾸게 된다. 길이를 늘릴수록 정답과 근거의 위치를 따로 바꿔 측정하면, 서버가 요청을 받는 능력과 필요한 근거를 찾아내는 능력을 각각 관찰할 수 있다. 동시 요청 운영이라면 짧은 요청이 긴 입력의 프리필 뒤에서 얼마나 지연되는지도 분리해 잴 수 있다.

## 5. 채팅 템플릿은 글자가 같아도 토큰 ID가 다를 수 있다

채팅 API의 `role`, 콘텐츠 타입, 도구 호출과 결과는 언어 모델이 입력받는 정수 ID의 열로 변환된다. Qwen의 참조 토크나이저는 `tiktoken`과 원본 BPE 어휘를 사용한다. 예를 들어 사용자가 쓴 `<think>` 문자열은 일반 문자 조각으로 들어가고, 템플릿이 어시스턴트 추론을 시작하는 곳에 넣는 `<think>`는 예약 토큰으로 들어간다. 다시 읽을 때의 글자 모양은 같을 수 있다. [Qwen 토크나이저 문서](https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/c93e56b88723044caa5fb44d752795e41f7a0cc8/README-tokenizer.md)

```mermaid
flowchart TB
  a["사용자가 입력한 추론 표지 문자열"] --> b["일반 BPE 조각의 ID"]
  c["어시스턴트 역할의 추론 시작 위치"] --> d["템플릿이 넣는 제어 토큰 ID"]
  b --> e["모델 입력 토큰열"]
  d --> e
```

모델 저장소의 `tokenizer-compat/`는 Jinja를 쓰는 런타임을 위한 호환 경로다. 도구를 붙이는 제품에서는 참조 경로와 렌더링한 문자열을 비교한 뒤, 토큰 ID, 도구 인자의 자료형과 스트리밍 결과, 이미지가 섞인 도구 결과의 순서까지 확인해야 한다. 예를 들어 `"75001"`이 우편번호 문자열인지 정수인지는 스키마를 전달하는 파서가 결정한다. 모델 카드의 참조 구현을 이동할 때는 `trust_remote_code=True`가 모델 저장소 코드를 실행하도록 허용한다는 점과 불러올 리비전도 기록한다. [Qwen 토크나이저 호환성·도구 인자 문서](https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/c93e56b88723044caa5fb44d752795e41f7a0cc8/README-tokenizer.md#compatibility)

추론 강도도 인터페이스가 정한 값을 써야 한다. Qwen 공식 템플릿은 `off`, `low`, `high`, `xhigh`를 받고 기본값은 `high`다. 이번 LM Studio의 OpenAI 호환 경로에서는 최상위 필드의 `off`를 검증 단계에서 HTTP 400으로 거절했다. `none` 입력으로 보낸 세 요청은 완료됐고 서버의 추론 토큰 집계가 모두 0이었다. 요구하는 옵션 이름과 전달 위치는 모델과 API 양쪽에 달려 있다. [Qwen 추론 설정](https://huggingface.co/Qwen/Qwen4-35B-A3B#thinking-control) · [LM Studio Chat Completions 문서](https://lmstudio.ai/docs/developer/openai-compat/chat-completions)

## 6. 벤치마크 수치에는 출처와 실행 조건이 붙는다

공개 모델 카드는 여러 평가 결과를 한 그림으로 보여준다. 지식 업무, 저장소 수정, 터미널 조작, 도표 판독에 이르기까지 과제와 채점기가 다르다. 예를 들어 도표의 글씨를 읽는 점수는 전처리 해상도에 영향을 받고, 에이전트가 저장소에 패치를 제출하는 점수는 도구와 실행 시간 제한의 영향을 받는다. [Qwen 모델 카드의 평가 설명](https://huggingface.co/Qwen/Qwen4-35B-A3B#benchmark-results)

![Qwen 팀이 모델 카드에 공개한 Qwen4-35B-A3B 평가 비교 그림](https://qianwen-res.oss-cn-beijing.aliyuncs.com/qwen4-35ba3b/score.png)

| 평가 묶음 | 모델 카드가 밝힌 출처 또는 조건 | 이 값으로 비교하는 범위 |
| --- | --- | --- |
| Terminal-Bench 4.1, FrontierCode-AA 2.0 | Artificial Analysis | 각각 터미널 환경의 자동화 과제와 저장소 단위의 소프트웨어 작업 |
| AA-Briefcase v1.1, AutomationBench-AA | Artificial Analysis | 지식 업무와 여러 서비스가 개입하는 자동화 과제 |
| APEX-Agents v1.1 | Mercor 리더보드 | 도구가 주어진 전문 업무 시나리오 |
| Work360 | Qwen 팀 자체 평가 | 팀이 설계한 산업·전문 업무 과제 |
| ChartoGraphy | Qwen 점수 산출에 `min_pixels=4096×32×32` 사용 | 해당 전처리 조건에서의 도표 이해 |

12월 19일 확인한 Artificial Analysis에는 `xhigh`의 Intelligence Index v5.1이 24점으로 표시됐다. 같은 요약은 해당 평가의 과제당 평균 시간 47.1분과 평균 출력 토큰 279k를 함께 제시한다. 이 측정은 평가 도구와 추론 설정을 포함한 결과다. GeekNews 토론의 25점과 새 지표의 24점을 시간순으로 나란히 놓더라도, 지표 구성과 설정을 맞추기 전에는 모델 성능이 1점 떨어졌다고 판단할 근거가 없다. [Artificial Analysis의 Qwen4 평가](https://artificialanalysis.ai/models/qwen4-35b-a3b) · [GeekNews 토론](https://news.hada.io/topic?go=comments&id=38350)

단계가 여러 번 이어지는 작업의 총소요 시간에는 모델 응답, 도구 실행, 오류를 만난 뒤의 재시도가 전부 들어간다. `low`는 한 응답을 앞당길 수 있고, 부족한 검토로 실행을 다시 하면 완료까지 걸린 시간이 늘 수 있다. 모델을 비교할 때는 같은 환경에서 성공한 결과 수, 최종 산출물에 대한 독립 테스트, 성공 건당 전체 토큰을 함께 기록하면 이 차이가 드러난다. [Qwen 모델 카드의 추론 강도 안내](https://huggingface.co/Qwen/Qwen4-35B-A3B#thinking-control)

## 7. Apple M2 Ultra에서 한국어 텍스트와 이미지 추론을 실행했다

macOS 14 arm64의 Apple M2 Ultra에서 LM Studio의 `mlx-llm` 엔진으로 `qwen/qwen4-35b-a3b@4bit` 변형을 불러왔다. CLI가 보고한 파일 크기는 32,149,460,173바이트(약 29.94 GiB)이고, 이번 실행은 문맥 4,096토큰과 병렬 요청 1개로 설정했다. 서버와 Python 클라이언트는 같은 Mac에서 루프백으로 통신했다. [실행한 MLX 가중치](https://huggingface.co/lmstudio-community/Qwen4-35B-A3B-MLX-4bit)

| 입력 | 실제 모델 응답 | 서버 집계 입력 / 출력 | 요청 전체 시간 |
| --- | --- | ---: | ---: |
| 한국어 텍스트. 주스 48병을 6상자에 나누는 문제 | `8` | 51 / 2토큰 | 0.893초 |
| 도형 이미지 A. 왼쪽부터 이름을 묻는 질문 | `삼각형, 사각형, 원` | 69 / 10토큰 | 3.206초 |
| 도형 이미지 B. 같은 질문과 다른 배치 | `원, 삼각형, 사각형` | 69 / 10토큰 | 0.687초 |

세 요청 모두 HTTP 200과 기대한 결과를 반환했다. 두 이미지에서는 같은 문장으로 물었고 그림에 글자나 도형 이름을 넣지 않았다. 순서를 바꾸자 답의 순서도 바뀌었다. 표의 시간은 한 번씩 보낸 비스트리밍 요청의 전체 관측값으로, 모델 로드가 끝난 뒤 측정했다. 실행 검증 범위는 4,096토큰 설정에서의 짧은 텍스트·정지 이미지 입력이다.

## 8. 같은 가중치도 어느 런타임에서 읽느냐에 따라 달라진다

| 환경 | 확인할 지점 |
| --- | --- |
| Apple Silicon과 MLX | 통합 메모리에서 가중치·시각 인코더·캐시가 같은 여유 공간을 쓴다. MLX 변환본의 실제 용량과 앱이 선택한 양자화를 확인할 수 있다. |
| llama.cpp의 GGUF | ggml-org 저장소에서 양자화 파일, 시각 인코더용 `mmproj`, MTP 자산을 각각 확인할 수 있다. 필요한 파일 조합은 사용 기능과 엔진 버전에 따라 달라진다. |
| vLLM·SGLang·TokenSpeed | 서버 처리량과 동시성에 맞춰 캐시, 병렬화와 도구 파서를 함께 구성한다. vLLM 레시피의 GPU 상주 가중치 예시는 FP8 39.7GB, BF16 72.7GB이며, 기본 호스트 RAM의 n-gram 테이블과 런타임 여유분이 별도로 들어간다. |
| Qwen Cloud | 공개 모델의 서비스 이름은 `qwen4-35b-a3b`다. 제품이 쓰는 문맥 한도와 API의 입출력 타입, 도구 지원 범위는 서비스 모델 페이지에서 확인할 수 있다. |

Qwen4에서 얻을 수 있는 이점은 작업에 따라 달라진다. 긴 기록을 되찾는 작업이라면 희소 어텐션이 선택한 근거를, 반복 생성이라면 출력 속도와 반복 요청을, 이미지나 도구의 비중이 크다면 전처리와 응답 구조를 측정해야 한다. 배포 엔진을 바꿀 때 동일한 모델 이름 옆에 양자화, 토크나이저, 문맥 설정, MTP와 API 버전을 함께 남기면 성능 변화가 어느 단계에서 생겼는지 추적할 수 있다. [Qwen 서빙 안내](https://huggingface.co/Qwen/Qwen4-35B-A3B#serving-qwen4-35b-a3b) · [vLLM 배포 레시피](https://recipes.vllm.ai/Qwen/Qwen4-35B-A3B) · [ggml-org GGUF 모델 카드](https://huggingface.co/ggml-org/Qwen4-35B-A3B-GGUF) · [Qwen Cloud 모델 페이지](https://www.qwencloud.com/models/qwen4-35b-a3b)

## 참고

- [GeekNews 공개 기사와 토론](https://news.hada.io/topic?id=38350)
- [Qwen 공식 모델 카드, 샘플링과 API 예제](https://huggingface.co/Qwen/Qwen4-35B-A3B)
- [Hugging Face 공개 기술 소개와 아키텍처 그림](https://huggingface.co/blog/qwen4)
- [Qwen 고정 리비전의 레이어·문맥 설정](https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/c93e56b88723044caa5fb44d752795e41f7a0cc8/config.json)
- [Qwen 참조 토크나이저와 Jinja 호환 방식](https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/c93e56b88723044caa5fb44d752795e41f7a0cc8/README-tokenizer.md)
- [Artificial Analysis 독립 평가](https://artificialanalysis.ai/models/qwen4-35b-a3b)
- [vLLM 하드웨어·정밀도별 배포 레시피](https://recipes.vllm.ai/Qwen/Qwen4-35B-A3B)
