# oMLX는 맥에서 여러 LLM 요청을 어떻게 묶고, 이전 문맥을 SSD에서 복원할까

### 코드 에이전트가 같은 프로젝트 설명과 도구 목록을 매번 전송하면 로컬 모델은 긴 입력을 반복해서 처리한다. Apple Silicon용 서빙 엔진 oMLX는 공통 토큰 접두부의 KV 상태를 블록으로 저장하고, 여러 요청에서 다음 토큰 생성을 함께 진행한다. 첫 토큰까지 걸리는 시간과 전체 출력 처리량은 서로 다른 지표다. 둘을 구분하면 SSD 복원의 이득과 동시 요청의 비용을 제대로 읽을 수 있다.

IDE에서 에이전트 두 개를 켜고 한쪽에는 테스트 실패 원인을, 다른 쪽에는 리팩터링 범위를 물어보자. 질문은 다르지만 앞에는 같은 프로젝트 규칙, 파일 내용, 도구 설명이 들어갈 수 있다. 그 앞부분이 수천 토큰이라면 사용자가 쓴 짧은 질문보다 공통 설명을 매번 읽는 일이 첫 응답을 더 많이 좌우한다. oMLX가 최적화하는 단위는 이 **공통 입력의 계산 상태**와 **서버에 동시에 들어온 요청**이다.

GitHub API의 저장소 생성 시각은 2026년 2월 13일 23:13:27 한국 시각이다. 소스 검토는 기본 브랜치의 `ac72c2f`와 0.8.7 릴리스에 맞췄다. 로컬 확인에는 Apple M2 Ultra와 작은 공개 MLX 모델 하나를 사용했다. [저장소 메타데이터](https://api.github.com/repos/jundot/omlx) · [검토 리비전](https://github.com/jundot/omlx/commit/ac72c2f80a8d4d4888c8d7765382e117b39c8361) · [0.8.7 릴리스](https://github.com/jundot/omlx/releases/tag/v0.8.7)

## 1. 로컬 모델을 한 대에서 계속 운영한다는 것

| 구성 | 역할 | 사용자에게 보이는 효과 |
| --- | --- | --- |
| Apple MLX | Apple Silicon의 CPU와 GPU가 통합 메모리를 공유하는 배열 연산 런타임 | 모델과 KV 상태의 비용이 같은 물리 메모리 예산에 들어간다 |
| oMLX API | FastAPI에서 OpenAI 및 Anthropic 호환 경로 제공 | 기존 SDK와 클라이언트가 로컬 주소로 요청을 보낼 수 있다 |
| 엔진 풀 | 모델 디렉터리를 탐색하고 타입별 엔진의 로드·언로드·고정을 관리 | 용도에 따라 텍스트·비전·임베딩·리랭킹 모델을 같은 서비스에서 선택한다 |
| 요청 스케줄러 | 대기열, 프리필, 살아 있는 생성 요청과 `BatchGenerator`를 연결 | 길이가 서로 다른 요청이 같은 모델을 시간과 배치 단위로 나눠 쓴다 |
| 캐시 계층 | 입력 접두부의 KV를 블록 단위로 찾아 RAM이나 SSD에서 복원 | 같은 프로젝트나 대화를 반복해서 읽는 비용을 줄일 수 있다 |
| 운영 화면 | SwiftUI 메뉴 막대 앱과 별도의 웹 관리자 화면 | 서버 시작·중지, 모델 관리, 채팅, 사용량 확인이 가능하다 |

`omlx/`가 서빙 핵심이다. 메뉴 막대 앱은 서버를 자식 프로세스로 띄우고 관리자 API를 사용한다. `apps/omlx-web/` 패키지는 그 관리자 API를 쓰는 웹 화면을 제공한다. API만 구성하는 서버와 메뉴 막대 앱을 배포하는 환경은 이 층에서 갈린다. 가중치 파일의 라이선스와 요구 메모리는 선택한 모델에서 별도로 확인한다. [프로젝트 레이아웃](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/AGENTS.md#layout) · [MLX 통합 메모리 문서](https://ml-explore.github.io/mlx/build/html/usage/unified_memory.html) · [oMLX 소스](https://github.com/jundot/omlx/tree/ac72c2f80a8d4d4888c8d7765382e117b39c8361)

![oMLX 공식 관리자 화면의 활성 모델, 요청 수와 캐시 지표](https://raw.githubusercontent.com/jundot/omlx/ac72c2f80a8d4d4888c8d7765382e117b39c8361/docs/images/omlx_dashboard.png)

```mermaid
flowchart LR
  Client["IDE · SDK · 브라우저"] --> API["FastAPI<br/>채팅·임베딩 등"]
  Menu["SwiftUI 메뉴 막대"] --> Admin["관리자 API"]
  Web["웹 관리 화면"] --> Admin
  API --> Pool["EnginePool<br/>모델 탐색·로드·메모리 관리"]
  Admin --> Pool
  Pool --> Text["텍스트 모델 엔진"]
  Pool --> Other["비전·임베딩·리랭킹 엔진"]
  Text --> Schedule["Scheduler<br/>대기열·프리필·디코드"]
  Schedule --> Batch["mlx-lm BatchGenerator"]
  Batch --> MLX["MLX · Apple Silicon"]
  Schedule --> Prefix["공통 접두부 조회"]
  Prefix --> RAM["선택형 RAM 캐시"]
  Prefix --> SSD["SSD safetensors 블록"]
```

## 2. 프리필과 디코드를 나누면 병목이 보인다

문장을 토큰으로 바꾼 뒤, 모델은 프롬프트를 훑는 **프리필(prefill)** 에서 어텐션 층별 Key와 Value를 만든다. 이 상태를 KV 캐시라고 부른다. 이어지는 **디코드(decode)** 에서는 직전까지의 Key와 Value를 조회하며 다음 토큰을 고른다. 선택한 토큰도 문맥에 편입되므로, 응답이 길어질수록 디코드 층이 접근해야 할 상태가 늘어난다. 한 요청의 프리필은 많은 입력 위치를 한꺼번에 계산할 수 있고, 생성 출력에는 이전 출력에 대한 순서 의존성이 있다. [MLX의 KV 캐시 구현 안내](https://ml-explore.github.io/mlx/build/html/examples/llama-inference.html) · [Orca 논문](https://www.usenix.org/conference/osdi22/presentation/yu)

표준 KV를 유지하는 GQA 계열에서 한 요청의 미압축 KV 메모리는 다음과 같이 근사할 수 있다. Key와 Value의 헤드 크기와 자료형이 동일하다고 가정한다.

$$
M_{\mathrm{KV}}(T) \approx 2 L_{\mathrm{attn}} H_{\mathrm{KV}} D_{\mathrm{head}} T b.
$$

| 기호 | 뜻 | 계산 예 |
| --- | --- | ---: |
| $L_{\mathrm{attn}}$ | KV를 유지하는 어텐션 층 수 | 32 |
| $H_{\mathrm{KV}}$ | 층당 Key·Value 헤드 수 | 8 |
| $D_{\mathrm{head}}$ | 헤드당 원소 수 | 128 |
| $T$ | 저장한 문맥 토큰 수 | 16,384 |
| $b$ | 원소당 바이트 수 | FP16 2 |

예시에서는 토큰당 128 KiB, 16,384토큰당 **2 GiB**다. 256토큰 블록의 순수 KV 텐서는 약 32 MiB다. 모델 가중치, 텐서 정렬과 메타데이터, 프리필 작업 공간, 임시 버퍼와 RAM 캐시가 여기에 더해진다. 문맥 길이와 동시 접속 수를 늘릴수록 메모리 요구량을 모델 파일의 크기만으로 추정하기 어려워진다. oMLX에서도 블록 크기는 256이라는 설정 초깃값에서 출발하며 캐시 종류와 프리필 정렬에 따라 달라진다. [스케줄러의 캐시 크기 및 정렬](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/scheduler.py#L2140) · [SSD 쓰기 대기열의 용량 추정](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/cache/paged_ssd_cache.py#L53)

GDN처럼 누적 상태를 쓰는 층, 슬라이딩 윈도 어텐션, 모델별 압축 캐시는 각자의 상태 표현이 있다. 같은 4비트라도 모델 가중치의 양자화와 실행 중 KV 상태의 양자화는 서로 독립적인 설정이다. oMLX의 Affine4와 Affine8은 KV에 적용하는 옵션이다. 압축 경로를 비교할 때는 메모리와 속도 외에 해당 모델의 출력 정확도와 지원하는 하드웨어 경로도 함께 본다. [Affine4 구현 설명](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/docs/affine4.md) · [Affine8 구현 설명](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/docs/affine8.md)

## 3. 연속 배치가 긴 요청 사이에 새 요청을 넣는 방식

세 요청 A·B·C가 차례로 들어오고 B의 답이 일찍 끝난다고 하자. 고정 배치는 함께 시작한 A와 B의 완료 시점까지 현재 배치를 유지한다. 연속 배치는 B가 끝난 반복에서 해당 행을 빼고, 입장 조건을 만족한 C를 넣을 수 있다. GPU가 같은 가중치를 여러 요청의 다음 토큰 계산에 쓰게 되면 전체 생성 처리량을 높일 수 있다. 메모리 요구량과 요청별 토큰 간 지연도 함께 달라진다. [Orca의 반복 단위 스케줄링](https://www.usenix.org/conference/osdi22/presentation/yu) · [oMLX의 배치 생성기 연결](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/scheduler.py#L4079)

```mermaid
sequenceDiagram
  participant Q as 대기열
  participant S as Scheduler
  participant B as BatchGenerator
  Q->>S: A와 B 도착
  S->>S: 프리필 및 메모리 입장 확인
  S->>B: A와 B의 생성 행 추가
  B-->>S: A·B의 출력 토큰, B 종료
  Q->>S: C 도착
  S->>S: C의 접두부 확인과 프리필
  S->>B: B 제거, C 추가
  B-->>S: A·C의 출력 토큰
```

oMLX의 일반 텍스트 엔진은 `mlx-lm`의 `BatchGenerator`를 쓰고, 스케줄러가 그 위에서 요청 수, 모델별 캐시, 프리필 분할과 메모리 입장을 맡는다. 기본 서빙의 `--max-concurrent-requests`는 8이다. 값이 커지면 더 많은 요청이 배치를 공유하는 대신 활성 KV 상태가 늘어난다. 긴 입력을 작은 프리필 조각으로 실행하고 중간에 진행 중인 디코드에 실행 시간을 돌려주면, 짧은 응답이 긴 프롬프트 하나에 밀리는 현상을 줄이는 데 도움이 된다. 모델별 프리필 방식, 도구 호출과 멀티모달 입력에는 예외 경로가 있으므로 같은 상한을 모든 모델의 처리량 보장으로 해석하기는 어렵다. [서빙 CLI](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/cli.py#L1363) · [프리필과 디코드 스케줄링](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/scheduler.py#L16688)

0.8.7의 공통 접두부 공유에는 요청 간 시간 관계가 하나 더 들어간다. 디스크에 아직 없는 공통 프리필을 먼저 온 요청이 계산하고 있다면, 뒤의 요청은 서로 공유할 수 있는 경계의 계산이 완료되기를 기다릴 수 있다. 스케줄러가 살아 있는 요청의 KV를 발행하면 대기 중인 요청이 이어서 사용한다. 관련 없는 요청에는 별도로 입장 기회를 준다. 두 번째 요청 전에 첫 요청이 완전히 종료되어 있으면 일반 접두부 캐시를 사용하고, 공통부가 현재 캐시의 최소 경계에 못 미치면 이 최적화의 승산이 줄어든다. PR에 기록된 8,192토큰 블록 사례가 이 조건을 보여준다. [동시 접두부 재사용 변경과 실험](https://github.com/jundot/omlx/pull/6465) · [실행 중 접두부 조회와 발행](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/scheduler.py#L11569)

## 4. 블록, 접두부, 저장 위치는 각각 무엇을 결정하나

**페이징**은 토큰 범위를 어떻게 묶어 관리하는지를 정한다. `PagedCacheManager`가 접두부에 대응하는 블록 ID와 참조 횟수를 관리하고, 요청은 자신의 블록 테이블을 가진다. 같은 상태를 참조하거나 변경이 필요한 경우 새 참조를 분리하는 copy-on-write 가정은 이 구조의 재사용과 수명 관리를 설명한다. oMLX는 vLLM의 블록 설계에서 영감을 얻었으며 GPU에서 어텐션을 실행하는 경로는 MLX와 모델별 구현이 맡는다. [PagedAttention 논문](https://arxiv.org/abs/2309.06180) · [oMLX 블록 테이블과 참조 관리](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/cache/paged_cache.py#L1290)

**접두부 캐싱**은 요청 B가 요청 A의 어디까지를 이어받을 수 있는지를 정한다. 같은 모델에서 입력 A가 `[프로젝트 규칙][파일 설명][테스트 질문]`이고 B가 `[프로젝트 규칙][파일 설명][빌드 질문]`이면 앞쪽의 공통 토큰을 먼저 찾는다. 블록의 캐시 키에는 이전 블록과 현재 토큰이 이어져 들어가므로, 앞쪽 파일 설명이 바뀌면 뒤쪽이 같아도 그 상태는 다시 계산해야 할 수 있다. 채팅 템플릿과 도구 스키마가 토큰화 결과에 영향을 주고, 비전 입력에서는 이미지와 같은 추가 입력도 캐시 키의 범위에 반영한다. [블록 키 구현](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/cache/paged_cache.py#L40) · [스케줄러의 캐시 준비](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/scheduler.py#L11831)

**RAM과 SSD**는 발견한 상태를 어디에서 가져오는지를 정한다. `BlockAwarePrefixCache`는 읽을 수 있는 후보 블록을 선별해 필요한 층 상태를 복원한다. 실행 중인 요청의 KV는 추론 엔진에 남아 있고, 핫 캐시는 후속 요청에 재사용할 블록 사본을 메모리에 보관하는 계층이다. SSD는 `safetensors` 블록과 메타데이터를 유지한다. 서버가 다시 올라올 때 기존 파일의 호환성을 확인해 인덱스를 만들고, 용량을 초과하면 오래 사용되지 않은 항목을 회수한다. 보관된 블록도 모델의 캐시 레이아웃이나 지원 경계가 달라지면 복원 대상에서 빠질 수 있다. [접두부 조회와 저장](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/cache/prefix_cache.py#L814) · [SSD 매니저](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/cache/paged_ssd_cache.py#L1850)

![oMLX 공식 자료의 RAM 핫 캐시와 SSD 콜드 캐시 구성](https://raw.githubusercontent.com/jundot/omlx/ac72c2f80a8d4d4888c8d7765382e117b39c8361/docs/images/omlx_hot_cold_cache.png)

| 설정 | 재사용 경로 | 운영 비용 |
| --- | --- | --- |
| SSD 캐시, 핫 용량 0 | 저장한 블록을 SSD 캐시 계층에서 복원 | 활성 KV 외 별도 핫 캐시 메모리가 적게 들고, 읽기 및 역직렬화가 요청 경로에 들어간다 |
| 핫 캐시와 write-back | 반복해서 접근하는 상태는 RAM에서 읽고, 내보내는 블록을 SSD에 기록 | 메모리가 빠른 대신 디스크 기록 시점과 종료 처리가 중요해진다 |
| 핫 캐시와 write-through | RAM에 복사하고 SSD 저장도 바로 대기열에 넣음 | 잦은 재시작에도 저장된 데이터가 남을 수 있으며 쓰기량이 늘어난다 |
| 핫 캐시 전용 | 서버 실행 중 RAM에서만 재사용 | SSD 사용량이 줄어들고 프로세스 종료와 함께 재사용 상태가 사라진다 |

SSD 복원이 유리하려면 대략 `블록 읽기 + KV 재구성`의 시간보다 건너뛴 프리필 시간이 길어야 한다. 긴 접두부와 느린 프리필에는 저장소 I/O를 감수할 여지가 크다. 짧은 질문이나 큰 상태의 빠른 프리필에는 읽는 비용이 상대적으로 크게 보일 수 있다. 같은 SSD 캐시 계층도 OS 파일 캐시에 남아 있는 경우와 저장 장치에서 읽는 경우의 지연이 다르다. 소스의 `auto` SSD 용량은 여유 공간과 관리 중 캐시 파일 크기를 합친 값의 절반을 기준으로 삼는다. 한 Mac에 자료가 함께 쌓이면 고정 상한을 써서 캐시의 최대 점유량을 정할 수 있다. [캐시 CLI 설정과 용량 산정](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/README.md#cli-configuration) · [SSD 캐시 설정](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/settings.py#L405)

## 5. 4.14배의 처리량과 첫 토큰 3.58초는 다른 결과다

| 지표 | 단위와 분모 | 읽는 법 |
| --- | --- | --- |
| TTFT | 요청 전송에서 의미 있는 첫 토큰까지 시간 | 대기열, 모델 적재, 캐시 복원, 프리필의 영향을 받는다 |
| PP | 프리필 입력 토큰 / 프리필 시간 | 길이가 비슷한 입력끼리 비교하고, 캐시 적용 전후에는 실제 계산 토큰 수를 함께 기록한다 |
| TG | 생성 토큰 / 생성 구간 시간 | 단일 스트림의 계속 읽는 속도와 여러 요청의 합계를 각각 본다 |
| 요청 지연 | 요청 전송에서 최종 응답까지 시간 | 응답 길이와 생성 제한이 같아야 덜 왜곡된다 |
| 토큰 기준 캐시 적중률 | 재사용 입력 토큰 / 전체 입력 토큰 | 요청의 일부만 복원한 경우에 얼마나 다시 계산했는지 보여준다 |

서버가 동시에 처리한 요청 묶음의 전체 처리량을 비교하려면

$$
X_{\mathrm{total}}=\frac{\sum_i N_{\mathrm{output},i}}{t_{\mathrm{last\thinspace end}}-t_{\mathrm{first\thinspace start}}}
$$

처럼 전체 경과 시간을 쓰는 계산과, 모든 요청이 프리필을 끝낸 뒤의 **동시 디코드 창**만 사용하는 계산을 구별해야 한다. oMLX 소스의 배치 벤치마크는 후자의 창에서 출력한 토큰만 세는 TG 경로를 갖는다. 먼저 시작한 요청이 이미 끝났다면 그 경우가 완전한 병렬 생성을 표방하지 않도록 경고한다. 지표 이름과 함께 창의 경계를 적어야 외부 API와 비교할 때 의미가 유지된다. [단일 요청 및 배치 지표 계산](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/admin/benchmark.py#L1452)

| 공개 측정 | 조건 | 보고된 값 |
| --- | --- | --- |
| Qwen3-Coder-Next 8비트 생성 처리량 | M3 Ultra 512 GB, 입력 1,024토큰·출력 128토큰, 캐시 재사용 없이 동시성 1과 8 | 58.7 → 243.3 tok/s, 4.14배 |
| 공유 접두부가 있는 2번째 요청의 TTFT | M5 Max, Qwen4-35B-A3B oQ4e·MTP, 빈 캐시에서 3개 동시 요청, 두 번 측정 평균 | 6.40 → 3.58초 |
| 같은 조건의 3번째 요청의 TTFT | 위와 동일, 대기 순서상 3번째 | 9.14 → 4.24초 |
| 공유 접두부가 있는 2·3번째 요청의 TTFT | M2 Max, 동일 모델·워크로드의 동시 요청 | 46.7 → 27.5초, 54.6 → 30.7초 |

첫 행은 합산 생성량 개선이고, 나머지는 같은 긴 입력을 공유하는 개별 요청의 첫 응답에 해당한다. 마지막 세 행은 빈 캐시에서 살아 있는 요청의 상태를 공유한 사례다. p95나 p99를 추정하려면 더 많은 반복과 실제 입력 분포가 필요하다. [공식 처리량 벤치마크](https://omlx.ai/#performance) · [공통 접두부 PR의 측정 조건](https://github.com/jundot/omlx/pull/6465) · [커뮤니티 성능 비교표](https://omlx.ai/benchmarks/performance)

![oMLX가 공개한 커뮤니티 성능 비교 화면의 모델·하드웨어·프롬프트 길이 조건](https://raw.githubusercontent.com/jundot/omlx/ac72c2f80a8d4d4888c8d7765382e117b39c8361/docs/images/omlx.ai_perf_explorer.png)

## 6. 단일 Mac에서 운영할 때 확인할 조건

공식 앱은 Apple Silicon과 macOS 15 이상을 대상으로 하고 소스 문서는 Python 3.11–3.13을 요구한다. 커스텀 Metal 커널은 전체 Xcode와 Metal 도구 체인에 더해 oMLX가 고정한 MLX ABI와 맞아야 한다. 동일한 모델 이름에서도 가중치 포맷과 커널 유무에 따라 가능한 경로가 달라진다. 패키징된 앱은 OS 하한에 맞는 릴리스 자산을 선택한다. 0.8.7에는 macOS 15용과 macOS 26·27용의 구분이 있다. [설치 조건](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/README.md#install) · [커널 ABI와 Python 핀](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/pyproject.toml#L37) · [릴리스 다운로드](https://github.com/jundot/omlx/releases/tag/v0.8.7)

같은 Mac에 여러 모델을 두면 엔진 풀이 요청을 받은 모델을 적재한다. 자주 쓰는 모델을 고정하더라도 남은 메모리가 큰 모델의 작업 공간이나 활성 KV를 감당해야 한다. 유휴 모델을 사용 시각과 TTL로 언로드하는 선택, 서비스 전체 메모리 한도, 대기열의 최대 동시성을 함께 조절하는 이유다. 장시간 코딩 세션이라면 긴 시스템 프롬프트 및 도구 정의를 얼마나 안정적으로 재사용할 수 있는지, 클라이언트가 문맥을 언제 요약하거나 잘라 내는지도 모델의 명목상 최대 컨텍스트만큼 중요하다. [엔진 풀과 유휴 모델 회수](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/engine_pool.py#L3385) · [모델별 설정과 통합 문서](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/README.md#features)

기본 루프백 주소는 개인용 클라이언트에서 쓰기 쉬운 출발점이다. 관리 화면, 모델과 도구 연동이 열리는 주소를 LAN으로 변경하면 해당 주소까지 도달하는 호출의 신뢰 경계도 함께 바뀐다. 문서의 기본 구성은 비루프백 주소에서 메인 API 키를 요구한다. 캐시 폴더에는 입력에서 파생된 모델 상태가 남으므로 그 폴더는 모델 로그 및 서비스 상태와 함께 접근 권한과 보관 기간을 정할 운영 데이터다. [서버 주소와 인증 설정](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/README.md#cli-configuration)

## 7. 직접 실행해 확인한 서버 재시작과 KV 복원

Apple M2 Ultra 192 GB에서 CPython 3.11.15와 MLX 0.32.5의 Metal GPU로 0.8.7 소스 CLI를 실행했다. 실행 호스트가 macOS 14이어서 14.0 태그가 붙은 Python MLX 휠과 빌드 없이 설치 가능한 OpenCV 4.13.0.92 휠을 사용했다. 이 결과는 해당 소스의 루프백 API와 작은 텍스트 모델에서 얻었다. 공식 앱의 설치 하한은 macOS 15다. 실험에서는 가중치 278,064,920바이트의 Qwen2.5-0.5B 4비트와 합성 데이터만 사용했다. [MLX 배포 파일](https://pypi.org/project/mlx/0.32.5/#files) · [OpenCV 호환 휠](https://pypi.org/project/opencv-python/4.13.0.92/#files) · [모델 고정 리비전](https://huggingface.co/mlx-community/Qwen2.5-0.5B-Instruct-4bit/tree/a5339a4131f135d0fdc6a5c8b5bbed2753bbe0f3)

새 캐시, 같은 프로세스에 같은 요청 재전송, 서버 프로세스를 종료한 뒤 다시 기동해 같은 요청 전송 순으로 진행했다. RAM 핫 캐시 예산은 0으로 설정했다. API는 세 번 모두 HTTP 200을 반환했고 모델 출력은 `READY`였다. 각각 3,337토큰을 보냈는데, 첫 요청 뒤에는 256토큰 13블록에 해당하는 **3,328토큰**이 다음 두 요청의 API 응답에 `usage.prompt_tokens_details.cached_tokens`로 잡혔다. 13개 `safetensors` 블록의 합계는 40,974,464바이트였다.

| 서버 상태 | 입력 | 재사용 입력 | 전체 요청 시간 | 답변 |
| --- | ---: | ---: | ---: | --- |
| 처음 시작한 서버, 빈 캐시 | 3,337 | 0 | 1,916.6 ms | `READY` |
| 같은 서버에 다시 요청 | 3,337 | 3,328 | 356.0 ms | `READY` |
| 종료 후 새 서버, 같은 캐시 디렉터리 | 3,337 | 3,328 | 1,601.0 ms | `READY` |

시간은 첫 토큰과 별도로 HTTP 요청 시작부터 전체 JSON 응답 수신까지의 경과다. 초기 두 프로세스의 첫 요청에는 모델 로드 비용도 포함된다. 각 조건을 한 번씩 측정했고 OS 파일 캐시는 자연 상태였다. 따라서 3,328토큰이라는 복원량을 확인하는 실험으로 읽는다. `GET /health`, `GET /v1/models`와 Anthropic 호환 `POST /v1/messages`도 HTTP 200을 확인했다. 업스트림의 페이징 및 SSD 캐시 테스트 두 파일은 283개가 통과했다. pytest 설정 플러그인 누락 경고 두 건과 Pydantic 사용 중단 경고 한 건이 함께 기록됐다. 스위프트 앱, 커스텀 커널, 대형 모델 또는 동시 처리량은 이 실험의 측정 범위 밖에 있다. [페이징 캐시 테스트](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/tests/test_paged_cache.py) · [SSD 캐시 테스트](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/tests/test_paged_ssd_cache.py)

문서에는 모든 모델과 캐시 방식이 한데 보이지만, 실험에서는 **제품 전체의 속도**보다 확인하고 싶은 경로 하나를 정의하는 편이 해석하기 쉽다. 같은 프롬프트의 요청별 캐시 적중 토큰 수는 복원이 이루어졌는지를 알려 준다. 요청 간격과 개수를 바꾼 별도의 벤치마크에서는 p50·p95 TTFT, 요청별 출력 속도, 전체 출력 처리량, 최대 메모리를 함께 기록해야 자신의 사용 패턴에 적합한 배치 크기를 판단할 수 있다.

## 8. 설치된 Inkling 2 Mini로 반복한 실험

같은 oMLX 리비전에서 LM Studio에 있던 Inkling 2 Mini MLX 4비트 체크포인트를 VLM 경로로 실행했다. 새 캐시에서 시작하는 절차를 두 번 반복했다. 두 경우 모두 RAM 핫 캐시 0바이트 상태에서 서버를 재시작한 뒤, 같은 입력 2,151토큰 중 **2,150토큰**을 디스크 계층에서 복원했다. 끝의 질문을 바꾸면 공통 블록 2,048토큰을 재사용했고, 입력 첫 줄의 판본 이름을 바꾸면 적중은 0이었다. 모델에 맞춰 2,048토큰으로 조정된 블록 크기와 정확히 일치한 요청의 마지막 토큰 처리를 함께 확인할 수 있다. [Inkling 후속 기사](261125_0152_Inkling_2_Mini_Local_Inference_and_KV_Cache.md)

같은 문장에 서로 순서를 바꾼 합성 이미지를 보냈을 때도 왼쪽 색에 대한 응답이 `RED`에서 `BLUE`로 바뀌었다. 이 수치는 위의 Qwen2.5 실험과 모델·입력·캐시 블록 크기가 다른 별도 검증이다.

## 참고 자료

- 기본 브랜치의 검토 리비전, 설치 및 기능 개요, 0.8.7의 모델과 스케줄러 변경. [소스 트리](https://github.com/jundot/omlx/tree/ac72c2f80a8d4d4888c8d7765382e117b39c8361) · [README](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/README.md) · [릴리스 노트](https://github.com/jundot/omlx/releases/tag/v0.8.7)
- Apple Silicon용 MLX의 설치 조건과 공유 메모리 모델. [MLX 설치 문서](https://ml-explore.github.io/mlx/build/html/install.html) · [Unified Memory 문서](https://ml-explore.github.io/mlx/build/html/usage/unified_memory.html)
- 배치 스케줄링 및 페이징의 선행 연구. [Orca, OSDI 2022](https://www.usenix.org/conference/osdi22/presentation/yu) · [PagedAttention, SOSP 2023](https://arxiv.org/abs/2309.06180)
- 동시 요청의 프리필 공유 구현, 성능 측정 조건. [PR #6465](https://github.com/jundot/omlx/pull/6465) · [공식 벤치마크](https://omlx.ai/benchmarks/performance)
