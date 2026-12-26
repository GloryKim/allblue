# Strata는 어떻게 GPU·RAM·SSD에 일을 나눠 대형 모델을 로컬에서 돌리나

### Strata는 Windows·Linux·macOS용 앱과 터미널을 제공하는 로컬 추론 스택이다. Qwen3.8-Flash-Next에서 자주 쓰는 전문가를 GPU에 두고, 나머지 전문가의 계산이나 읽기를 CPU·RAM·SSD로 넘긴다. 같은 모델도 가중치의 배치, 문맥 길이, 보조 모델 선택에 따라 체감 속도가 크게 달라진다.

2026년 9월 25일 01:40:20 KST에 GitHub 저장소가 만들어졌다. 이 글은 `main`의 `eb6613fa60b2cf8ce565bd240950988ff67baf22`를 복제해 읽었다. 체크아웃에서 안내하는 버전은 앱·터미널 `0.2.34`, 엔진·제어 계층 `0.1.84`다. 장치와 모델에 따라 엔진 패키지는 별도 이름과 버전을 가진다. [저장소 생성 시각](https://api.github.com/repos/Niko1221/Strata) · [분석한 소스](https://github.com/Niko1221/Strata/tree/eb6613fa60b2cf8ce565bd240950988ff67baf22) · [0.2.34 릴리스](https://github.com/Niko1221/Strata/releases/tag/v0.2.34)

### 먼저 알아둘 말

| 용어 | 쉬운 설명 |
| --- | --- |
| VRAM | 그래픽카드 안의 메모리. 빠르지만 작다. 요리사의 도마에 해당한다 |
| RAM | 컴퓨터의 주 메모리. 도마보다 넓은 작업대다 |
| SSD | 저장장치. 넓지만 오가는 데 오래 걸리는 창고다 |
| 전문가 캐시 | 자주 쓰는 재료를 도마 가까이에 두는 일 |
| 프리필 / 디코드 | 입력을 읽는 단계 / 답을 한 토큰씩 쓰는 단계 |

## 1. 화면, 설치 프로그램, 모델 실행기는 각자 다른 일을 한다

데스크톱 앱은 Tauri 셸과 Node 호스트로 구성된다. 사용자가 모델을 고르면 설치에 필요한 엔진과 파일을 준비하고, 대화와 코드 작업 화면을 제공한다. 터미널의 `strata launch`도 제어 계층을 거쳐 모델과 장치에 맞는 실행 설정을 만든다. Python 서버는 그 설정으로 네이티브 엔진 프로세스를 띄우고 표준 입출력으로 통신한다. 브라우저 대화 화면과 OpenAI·Anthropic 호환 HTTP API는 이 서버에서 나온다. [구성 요소 안내](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/AGENTS.md) · [서버 구현](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/terminal/serve/server.py)

```mermaid
flowchart LR
    U["사용자"] --> D["Tauri 데스크톱 앱"]
    U --> T["strata 터미널"]
    D --> C["제어 계층에서 엔진과 모델 준비"]
    T --> C
    C --> S["Python HTTP 서버"]
    B["브라우저 채팅과 API 클라이언트"] --> S
    S <-->|"표준 입출력"| E["네이티브 추론 엔진"]
    E --> G["CUDA · HIP · SYCL · Metal"]
```

Mac DMG에는 Metal 엔진이 들어 있다. Windows와 Linux의 데스크톱 설치 파일은 첫 실행 때 그래픽 카드에 맞는 엔진을 가져오는 방식이다. 터미널 배포판에서 `strata launch`는 엔진과 모델 설치도 맡는다. 소스 체크아웃의 `setup.sh`는 빌드 도구와 모델 준비까지 관여하므로, 소스에서 바꾼 C++를 검증할 때와 이미 빌드된 배포판을 쓸 때 실행 경로가 달라진다. [설치 안내](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/INSTALL.md) · [소스 빌드](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/SOURCE_INSTALL.md)

![채팅, 파일 목록과 라이브 미리보기를 보여 주는 Strata 공식 데스크톱 화면](https://raw.githubusercontent.com/Niko1221/Strata/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/media/app-chat.png)

공식 화면의 실행 모델은 Gyro 계열이다. 화면은 인터페이스를 소개하는 자료이며 성능은 아래의 조건이 명시된 기록으로 확인할 수 있다. [공식 미디어 자료](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/MEDIA_KIT.md)

## 2. 토큰마다 필요한 전문가를 찾아 빠른 메모리에 남긴다

전문가 혼합 모델(MoE)에서 전문가는 한 층 안의 작은 신경망이다. 라우터는 토큰을 보고 그 층의 전문가 중 일부를 고른다. Qwen3.8-Flash-Next는 48개 층마다 라우팅 전문가 512개를 두고, 층별로 그중 10개를 활성화한다. 따라서 모델은 24,576개의 층·전문가 조합을 저장하면서 한 토큰의 한 층에서는 그 층 전문가의 약 1.95%를 쓴다. 어텐션, 공유 전문가 등 공통 계산도 추가된다. [모델 카드](https://huggingface.co/Qwen/Qwen3.8-Flash-Next) · [엔진의 배치 설명](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/HOW_IT_WORKS.md#who-does-what)

개별 GPU를 쓰는 Flash-Next의 CUDA·HIP 경로에서는 어텐션과 DeltaNet 믹서, 라우터, 공유 전문가, 출력부가 보통 GPU에 있다. 남은 VRAM은 자주 호출되는 라우팅 전문가의 캐시로 쓴다. 디코드에서 캐시에 없는 전문가 가중치가 RAM에 있으면 CPU가 그 자리에서 계산한다. 캐시에 든 전문가의 GPU 계산과 CPU 계산을 겹치고, 두 경로의 출력을 합친다. 메모리가 부족한 구성은 일부 전문가를 SSD에서도 읽는다. [전문가 캐시 구현](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/engine/src/core/expert_cache.cpp) · [메모리 모드](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/DETAILS.md#memory-modes)

```mermaid
flowchart TD
    X["층에 들어온 토큰 상태"] --> C["GPU에서 공통 경로 계산"]
    X --> R["라우터가 전문가 10개 선택"]
    R --> H{"선택한 가중치가 VRAM에 있는가"}
    H -->|"있음"| G["GPU에서 전문가 계산"]
    H -->|"없음"| P["CPU 풀에서 RAM의 전문가 계산"]
    S["SSD에 둔 전문가 가중치"] -.->|"저메모리 구성에서 읽기"| P
    N["SSD의 n-gram 테이블"] -.->|"필요한 행 조회"| C
    C --> M["층 출력에 합산"]
    G --> M
    P --> M
```

SSD의 역할도 두 가지다. Flash-Next의 약 28.8 GB n-gram 테이블은 전체를 올리지 않고 토큰에 필요한 행을 읽을 수 있다. RAM보다 큰 전문가 가중치를 SSD에 두는 모드는 필요한 전문가의 여러 행렬을 읽어야 하므로 저장장치 비용이 훨씬 커질 수 있다. 모델의 다운로드 용량, 프로세스가 붙잡는 RAM, 토큰 한 개를 만들 때 읽는 바이트를 각각 봐야 하는 이유다. [SSD 파일 계층과 읽기 지표](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/DETAILS.md#linux-file-tier) · [모델 파일 구성](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/MODELS.md)

### 적중률 몇 %가 왜 중요한가

전문가를 SSD에서 읽는 구성에서는 캐시에 없는 비율이 곧 읽기 양이 된다. 층 수를 $N$, 층마다 고르는 전문가를 $k$, 전문가 하나의 크기를 $s$, 적중률을 $h$라 하면 토큰 하나에 읽는 양은 다음과 같다.

$$
B = N k (1-h) s
$$

```python
LAYERS, PICK, EXPERTS = 48, 10, 48 * 512
FILE_GB = 37.6                       # Q2_0의 GPU 매핑 파일 전체 크기
expert_mb = FILE_GB * 1000 / EXPERTS # 공통 가중치까지 나눈 값이라 실제보다 크다

for hit in (0.80, 0.90, 0.95, 0.99):
    read_mb = LAYERS * PICK * (1 - hit) * expert_mb
    print(f"적중률 {hit:.0%}: 토큰당 {read_mb:5.1f} MB, "
          f"3 GB/s SSD {read_mb / 3:5.1f} ms, 7 GB/s SSD {read_mb / 7:5.1f} ms")
```

```text
적중률 80%: 토큰당 146.9 MB, 3 GB/s SSD  49.0 ms, 7 GB/s SSD  21.0 ms
적중률 90%: 토큰당  73.4 MB, 3 GB/s SSD  24.5 ms, 7 GB/s SSD  10.5 ms
적중률 95%: 토큰당  36.7 MB, 3 GB/s SSD  12.2 ms, 7 GB/s SSD   5.2 ms
적중률 99%: 토큰당   7.3 MB, 3 GB/s SSD   2.4 ms, 7 GB/s SSD   1.0 ms
```

이 글의 계산이며 측정값이 아니다. 37.6 GB에는 전문가가 아닌 가중치도 들어 있어 실제보다 크게 잡힌 상한에 가깝다. 미리 읽기나 여러 요청을 합치는 효과도 뺐다. 그래도 방향은 분명하다. 적중률이 90%에서 95%로 오르면 읽기 양은 5%가 아니라 **절반**으로 줄어든다. SSD를 바꾸는 일보다 메모리를 조금 더 확보하는 일이 더 효과적일 수 있다.

## 3. Apple Silicon은 통합 메모리 안에서 확보 가능한 공간을 계산한다

Apple Silicon에서 GPU와 CPU는 같은 물리 메모리를 공유한다. Strata의 Metal Flash-Next 엔진은 메모리가 충분하면 모델 파일을 매핑해 상주시킨다. 부족하면 인기 전문가를 GPU가 쓸 수 있는 영역에 두고, 빠진 전문가를 SSD에서 읽으며 다음 층의 후보를 미리 가져온다. 별도의 전문가 파일을 만들면 한 전문가의 세 행렬이 연속으로 놓여 읽기 요청을 합칠 수 있다. 이 복사본은 실행에 들이는 메모리를 아껴도 디스크 사용량은 늘릴 수 있다. [Mac 메모리와 스트리밍 안내](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/MAC.md#a-mac-whose-memory-cannot-hold-the-pack-32-to-64-gb) · [Metal 스트리밍 구현](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/engine/metal/src/engine/stream.cpp)

현재 소스에서 상주 가능성을 고르는 기본 조건은 다음과 같다. `W`는 Metal이 권장하는 작업 집합 한도, `M`은 물리 메모리, `R`은 운영체제에 남길 공간이다. 메모리가 64 GB 이상이면 상주 모드의 `R`에는 30% 하한을 적용한다. 가중치 외 여유 예산 `H`에는 프롬프트 버퍼, KV 캐시, 초안 처리 공간 등이 들어간다. Flash-Next의 스트리밍 여부를 고르는 경로는 `H = 12 GiB`를 사용한다. [Metal 예산의 실제 식](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/engine/metal/src/engine/arena_budget.h) · [상주·스트리밍 판단 코드](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/engine/metal/src/engine/stream.cpp)

$$
M_{\mathrm{weights}}+H\leq\min(W,\thinspace M-R).
$$

SSD에서 읽은 전문가를 보관할 스트리밍 영역은 일반 메모리 할당이다. 압력이 커지면 이런 페이지는 압축·스왑 비용을 일으킬 수 있다. 큰 Mac의 스트리밍 경로는 물리 메모리의 40%를 기본 유보량으로 적용하고, 파일 캐시 하한과 Metal 작업 집합도 본다. 작은 Mac에서는 초기 예산 계산과 실제 채우는 시점의 여유량 확인을 따로 한다. CPU로 실행한 `arena_budget_test`의 M5 Max 고정 입력은 프로세스 사용량 15.1 GB를 가정한다. 이 입력에서 전문가 영역을 약 66.84 GB로 줄이는 예산 계산을 재현했다. [스트리밍 예산 정의와 테스트](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/engine/metal/tests/arena_budget_test.cpp)

## 4. 같은 이름의 팩도 리비전과 필요한 보조 파일을 확인한다

메인 README의 Qwen4-35B-A3B 표는 Compact 11.49 GB, Balanced 22.64 GB, Ultra 28.08 GB를 적는다. 분석 시점의 신규 설치 코드에서 Compact와 Balanced는 v3 파일로 바뀌었다. 크기는 각각 15.26 GB와 24.87 GB다. 11.49 GB와 22.64 GB는 인식 가능한 이전 v2 설치 파일의 크기다. Ultra는 28.08 GB다. PLE 테이블은 본체와 별도의 파일이며 Q4가 11.52 GB, Q8이 21.76 GB다. Mac에서 `.strata` 팩을 쓰면 밀집 가중치를 GGUF로 변환하고, 라우팅 전문가는 원래 `.strata`에서 읽는다. Compact와 Balanced의 변환 GGUF는 디스크에 약 3.6 GB를 더 사용한다. [README의 표](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/README.md#models) · [현재 설치 바이트 상수와 변환 예산](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/terminal/strata_control/qwen4_fit.py)

| 모델·경로 | 파일과 배치에서 볼 점 |
| --- | --- |
| Qwen3.8-Flash-Next Q2_0 | 공식 Mac 안내의 GPU 매핑 파일은 약 37.6 GB, 별도 n-gram 테이블은 28.8 GB다. 작은 Mac은 전문가를 SSD에서 읽을 수 있다. |
| Qwen4-35B-A3B Compact v3 | 본체 15.26 GB와 PLE Q4 11.52 GB의 합은 약 26.8 GB다. 비전·MTP·Loop 선택에 따라 파일이 추가된다. |
| Qwen4-35B-A3B Balanced v3·Ultra | 본체만 24.87 GB·28.08 GB다. NVIDIA·AMD에서는 VRAM에 남지 않는 전문가를 RAM에 배치할 수 있으며, Mac의 Metal 경로는 변환과 통합 메모리 정책을 쓴다. |
| Inkling-2-Mini SQ-10 | `.strata` 가중치는 10.47 GB다. Flash-Next와 다른 `strata-inkling` 엔진이 처리하며 Metal 구현도 별도 디렉터리에 있다. |

공개 목록에 잡히는 하드웨어와 실제로 검증된 모델·기능 조합은 범위가 다르다. 예를 들어 Flash-Next의 Intel Arc Linux 경로는 SYCL이고, Windows 패키지의 같은 모델은 지원 표에서 미검증으로 표시된다. Qwen3.6-35B-A3B는 Mac 엔진에서 지원되지 않지만, Qwen4-35B-A3B는 전용 문서에 Metal 변환 경로가 명시돼 있다. 배포 파일을 고를 때 칩과 OS, 모델, 양자화 형식, 비전·초안 지원을 함께 확인할 수 있다. [모델별 가용성 표](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/CAPABILITIES.md) · [Qwen4의 백엔드별 경로](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/QWEN4_35B.md#0-one-engine-release-0232-amd-release-0234) · [Inkling Metal 빌드](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/engine/src/inkling2/metal/CMakeLists.txt)

## 5. 긴 문맥과 동시 요청은 KV 캐시 예산을 바꾼다

KV 캐시는 이미 읽은 토큰의 어텐션 키와 값을 보관한다. Qwen4의 FP16 경로에서 10개의 어텐션 층, 2개의 KV 헤드, 헤드 크기 256을 쓰면 토큰당 `20,480 B`가 필요하다. 길이 `L`인 요청 `S`개가 각자 이 캐시를 가득 채웠을 때의 단순 예산은 아래와 같다. 32,768토큰과 요청 1개라면 0.625 GiB, 같은 길이 8개라면 5 GiB다. GDN의 순환 상태, 희소 어텐션 인덱스, 프롬프트 작업 버퍼와 분할 예약 오버헤드는 별도로 더한다. 실제로 채워진 문맥만큼 페이지를 늘리는 구성에서는 설정된 최대치와 현재 할당량도 달라진다. [엔진의 정확한 KV 바이트와 상태 크기](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/terminal/strata_control/qwen4_fit.py) · [Qwen4 병렬 요청 측정](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/QWEN4_35B.md#several-requests-at-once-on-the-main-route-batch-n-nvidia)

$$
M_{\mathrm{KV}}=S\thinspace L\thinspace \bigl(2_{K,V}\times10_{\mathrm{layers}}\times2_{\mathrm{heads}}\times256\times2_{\mathrm{bytes}}\bigr).
$$

메모리에 맞추는 수단으로 KV 형식 다운시프트나 오래된 KV 데이터의 호스트·파일 계층 배치가 있다. 양자화는 값의 저장 형식을 줄이는 방식이라 품질 비교가 필요하고, 스트리밍은 더 느린 계층에서 데이터를 꺼내는 비용이 생긴다. 또한 대화 접두부 캐시는 이전에 계산한 문맥의 상태를 복구해 새 부분만 읽게 한다. 같은 32K 설정에서도 처음 읽은 32K와 그중 30K를 재사용한 후속 요청의 첫 토큰 지연은 의미가 다르다. [KV 캐시 옵션](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/DETAILS.md#kv-cache) · [대화 캐시](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/DETAILS.md#conversation-cache)

## 6. 빠른 프리필과 빠른 디코드는 다른 성능이다

프리필은 입력 토큰을 읽어 문맥을 만드는 단계다. 수천 토큰을 한꺼번에 처리하면 같은 전문가의 행렬을 여러 토큰이 나눠 쓸 수 있다. Flash-Next PC 경로는 현재 층의 계산과 다음 층 전문가의 PCIe 복사를 겹칠 수 있다. 반면 디코드는 직전에 확정한 토큰을 받아 다시 계산한다. MTP나 DFlash2가 여러 토큰을 제안하면 본 모델이 후보의 앞부분부터 확인한다. 문서에 기록된 greedy 비교처럼, 첫 불일치에서 타깃 모델이 고른 토큰으로 계속하면 후보 생성기가 사전 계산을 해도 이 경로의 토큰은 일치할 수 있다. [프리필·MTP·접두부 재사용](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/HOW_IT_WORKS.md) · [DFlash2의 GPU 경로](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/QWEN4_35B.md#13-dflash2-through-the-server-opt-in-nvidia-drafting-config-chosen-packs-and-the-qwen4-tap)

한 검증 단계에서 받아들인 후보 수의 평균을 $\mathbb{E}[A]$로 두고 보정 토큰 한 개를 더 확정하는 단순 모델을 생각해 보자. 예측과 검증에 더 많은 시간과 메모리를 쓰더라도 한 번에 확정하는 토큰이 충분히 많으면 토큰당 비용이 줄어든다. 후보 수락률이 낮거나 초안 가중치가 전문가 캐시 공간을 차지하는 구성에서는 이득이 작아진다. 실제 속도에는 샘플링, CPU 스케줄링, 상태 복구가 추가로 관여한다. [초안 경로와 실측 조건](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/DETAILS.md#draft-layer)

$$
T_{\mathrm{per\ token}}\thickspace \approx\thickspace
\frac{T_{\mathrm{draft}}+T_{\mathrm{verify}}+T_{\mathrm{sync}}}{1+\mathbb{E}[A]}.
$$

예를 들어 초안에 4 ms, 검증에 20 ms, 동기화에 1 ms가 들고 평균 1.5개가 채택되면 토큰당 $25/2.5=10$ ms다. 하나도 채택되지 않으면 25 ms가 되어, 초안 없이 20 ms에 한 토큰을 만드는 것보다 느리다. 이 숫자는 식을 읽기 위한 가정이다.

| 원 프로젝트가 보고한 측정 | 프리필 | 디코드 |
| --- | ---: | ---: |
| RTX 5070 12 GB, Ryzen 5 7600, RAM 64 GB, Windows, Q2_0, 엔진 0.1.26, 약 4K 코드 입력, MTP 사용 | 1,299 tok/s | 93.0 tok/s |
| M5 Max 128 GB, macOS 27.2, Q2_0, MTP 기본 설정, 입력과 디코드의 시험 프롬프트는 서로 다름 | 4K 바늘 찾기 약 1,430 tok/s | 짧은 질문 119.5, 이야기 108.2 tok/s |
| M4 Mac mini 32 GB, Q2_0, SSD 스트리밍, MTP 미사용, 5회 교차 중앙값 | 4K 입력 93.6 tok/s | 짧은 질문 14.1, 이야기 13.5 tok/s |

RTX 기록은 길이마다 코드 에이전트 입력 1개와 출력 256토큰을 썼다. M5 Max의 디코드는 greedy로 200토큰을 썼고 엔진 버전은 문서에 기록되지 않았다. M4는 전문가 영역이 11.5~14.7 GB였다. 세 행은 각 조건의 실행 가능 범위를 보여 준다. 일대일 비교에는 같은 입력·출력 수, 초안 모드, 메모리 상태와 반복 횟수를 갖춘 대조군이 필요하다. [RTX 5070 기록](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/DETAILS.md#speed-measured) · [Mac 원 측정과 제약](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/MAC.md#measured-m5-max-128-gb) · [벤치마크 절차](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/BENCHMARK_PROTOCOL.md)

![Gyro-S의 엔진·하드웨어 상태를 표시하는 Strata 공식 터미널 모니터](https://raw.githubusercontent.com/Niko1221/Strata/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/media/terminal-monitor.png)

## 7. Apple M2 Ultra에서 확인한 실행 경로

M2 Ultra, 통합 메모리 192 GB, macOS 14, macOS SDK 14.5 환경에서 소스를 실행했다. 설치 계획은 가중치 없이 실행했고, 앱 대신 소스에 포함된 HTTP 서버를 테스트 엔진으로 띄워 브라우저와 연결했다.

| 실행한 항목 | 관찰 결과 |
| --- | --- |
| `strata launch --plan` | 문맥 4,096, 비전 비활성 상태에서 Qwen4 Compact는 26.8 GB, Inkling SQ-10은 10.5 GB 다운로드를 계획했다. 엔진 파일은 추가로 필요하다고 표시했다. |
| 엔진 C++ CPU 테스트 | 대화 상태 저장·복원, GGUF 텐서 크기, 매핑 페이지, 프리필 정책 등에서 선택한 CTest 17건이 통과했다. |
| Metal 경로의 호스트 테스트 | 전문가 영역 예산, MoE 타일과 연산 배치 크기, 프롬프트 경로의 가중치 형식 선택 테스트 3개가 CPU에서 통과했다. |
| Metal 컴파일과 공식 바이너리 | SDK 14.5에서 `MTLResidencySet`, `MTLGPUFamilyMetal4` 선언이 없어 빌드가 멈췄다. 공식 Metal 바이너리도 macOS 15.0을 최소로 선언하며, 이 호스트에서 `--version`이 Metal 심볼을 찾지 못해 종료됐다. |
| 서버와 브라우저 | 내장 mock 엔진으로 `GET /v1/models`와 `POST /v1/chat/completions`가 응답했고, 웹 채팅이 SSE로 전달된 고정 문장을 표시했다. |

CPU 전체 빌드에서는 `dp4a_rdna1_host_test`가 ARM64 Apple Clang에 없는 인라인 어셈블리 제약 `+v`로 멈춰, 실행할 수 있는 대상들을 지정해 다시 빌드했다. Metal의 SDK 요구는 별개다. Flash-Next가 쓰는 빠른 Metal Performance Primitives 프리필은 문서상 macOS 26에서 활성화된다. `@available` 분기는 런타임에서 구형 OS의 경로를 고르며, 분기에서 언급하는 API의 선언은 컴파일 시점의 SDK에 있어야 한다. 이 검증은 Metal 엔진이 시작되기 전에 멈췄으므로, 가중치 로드와 생성 속도는 확인할 수 없었다. [CPU 빌드의 관련 헤더](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/engine/include/strata/hip_compat/dp4a_rdna1.hpp) · [Apple의 Residency Set 설명](https://developer.apple.com/documentation/Metal/simplifying-gpu-resource-management-with-residency-sets) · [Mac 버전별 경로](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/MAC.md#what-you-need)

### Inkling 2 Mini 전용 Metal 패키지 후속 확인

범용 엔진에 이어 `strata-inkling` 0.1.83의 macOS 패키지도 확인했다. 공식 체크섬과 코드 서명은 검사에 통과했다. 바이너리의 최소 배포 대상은 macOS 15.0이었고, 현재 macOS 14에서는 Metal의 `MTLResidencySetDescriptor`를 찾지 못해 시작이 멈췄다. 이미 설치돼 있던 Inkling 2 Mini MLX 변환본은 oMLX에서 실제 텍스트와 이미지 응답을 얻었다. 이 경로에 사용한 가중치 형식과 접두부 복원 결과는 후속 기사에 기록했다. [Inkling 후속 기사](261125_0152_Inkling_2_Mini_Local_Inference_and_KV_Cache.md)

## 8. 실제 도입에서 모델을 띄우기 전에 확인할 것

배포판 터미널에서 `launch --plan`은 선택한 모델의 파일, 문맥, 접속 방식, 예상 디스크 사용량을 먼저 보여 준다. 아래는 같은 분석 시점의 설정을 명시하는 명령이다. 계획의 모델 크기, 다운로드 크기, 설치 뒤 디스크 점유는 서로 다른 값이다. 특히 이 리비전의 Qwen4 계획은 JSON 설정에 `mtp: off`가 있어도 고정 요약 문구에 MTP가 켜졌다고 표시했다. 계획을 자동화에 연결할 때는 구조화된 `settings`와 실행 설정을 확인할 수 있다. [요약 문구를 정하는 코드](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/terminal/strata_cli/launch/runner.py) · [터미널 사용법](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/TERMINAL_LAUNCH.md)

```sh
strata launch --plan --family qwen4-35b-a3b --model Compact \
  --context 4096 --vision off --drafting off --mtp off --access local --output json
```

모델이 떠 있는 로컬 서버에서는 목록을 불러온 뒤 실제 응답에 나온 `id`로 Chat Completions를 요청한다. 인증을 켠 설치는 실제로 설정한 키를 요청 헤더에 넣는다. 앱에서 원격 검색, 도구 호출, 외부 모델 제공자나 서버 공유 기능을 켜는 동작은 로컬 모델 추론과 다른 경로를 거친다. 네이티브 실행기와 앱의 코드는 MIT이며 가중치와 서드파티 구성 요소의 라이선스는 각 배포처에서 확인한다. [클라이언트 API](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/DETAILS.md#using-it) · [네트워크·파일 접근 범위](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/SAFETY.md) · [MIT 라이선스](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/LICENSE)

```sh
curl -fsS http://127.0.0.1:8080/v1/models
curl -fsS http://127.0.0.1:8080/v1/chat/completions \
  -H 'Content-Type: application/json' \
  -d '{"model":"YOUR_MODEL_ID","messages":[{"role":"user","content":"로컬 추론의 장점을 두 문장으로 설명해 줘."}],"max_tokens":96}'
```

실제 장비를 평가할 때는 같은 모델·양자화로 콜드 시작 한 번과 준비된 상태의 반복 요청을 측정한다. 문맥 길이와 동시 요청 수를 따로 바꾸면서 첫 토큰 시간, 프리필·디코드 처리량, RAM·VRAM, SSD 읽기와 스왑을 기록하면 병목이 어디로 옮겨가는지 알 수 있다. [공식 벤치마크 절차](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/BENCHMARK_PROTOCOL.md) · [커뮤니티 측정과 원시 자료](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/COMMUNITY_BENCHMARKS.md)

---

**원문 및 참고 자료**

- [Strata GitHub 저장소와 릴리스](https://github.com/Niko1221/Strata) · [0.2.34 배포 자료](https://github.com/Niko1221/Strata/releases/tag/v0.2.34)
- [Strata 설계 설명과 기술 논문](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/HOW_IT_WORKS.md) · [Strata-Paper.pdf](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/paper/Strata-Paper.pdf)
- [Mac Metal 안내](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/MAC.md) · [AMD HIP 안내](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/AMD_HIP.md) · [Intel Arc 안내](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/INTEL_ARC.md)
- [Qwen4 Strata 모델 팩](https://huggingface.co/strata-engine/Qwen4-35B-A3B-Strata) · [Inkling 2 Mini Strata 모델 팩](https://huggingface.co/strata-engine/Inkling-2-Mini-Strata)
