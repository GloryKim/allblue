# chonk.cpp는 어떻게 RTX 3090 한 장에서 Mistral 5 Nano 95B를 돌렸나

### Mistral 5 Nano의 Q8_0-MXFP4 가중치는 49.72 GiB다. chonk.cpp는 라우팅 전문가의 가중치를 시스템 RAM에 두고 그중 자주 쓰는 부분을 GPU에 캐시한다. 필요한 복사를 연산과 겹치고, 다음 토큰을 미리 제안한 뒤 본 모델이 확인하도록 해 RTX 3090에서 4K 입력의 디코드 속도를 100 tok/s 이상으로 끌어올렸다. 프롬프트 길이, 캐시 상태, 비교에 쓰는 llama.cpp 설정에 따라 개선 폭은 달라진다.

Mistral이 공개한 Nano 프리뷰는 전체 952억 파라미터 중 토큰마다 67억 파라미터를 활성화하는 멀티모달 모델이다. 모델 카드는 텍스트·이미지 입력, 텍스트 출력, 100만 토큰 문맥을 명시한다. chonk.cpp가 풀려는 문제는 소비자용 GPU에서 이 모델의 가중치와 추론 작업 공간을 어떻게 배치할지다. 공개된 RTX 3090 장문 비교는 최대 32K 설정까지 측정했다. [Mistral 발표](https://mistral.ai/news/mistral-5/) · [Nano 모델 카드](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview) · [RTX 3090 대조 실험](https://github.com/V3sr/chonk.cpp/blob/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/docs/receipts/rtx3090_v2_release_matrix_receipt.json)

저장소 생성 시각은 2026년 12월 18일 19:16:36 KST, GitHub 활동 기록의 초기 `main` 브랜치 생성은 같은 날 19:22:37 KST다. 원문의 메모리 설명과 107.92 tok/s 실험은 초기 README에 있고, 후속 README와 측정 기록은 다양한 산문에서 108.2 tok/s를 보고한다. 아래 비교에는 두 실험의 조건을 함께 적었다. [저장소 메타데이터](https://api.github.com/repos/V3sr/chonk.cpp) · [초기 브랜치 활동](https://api.github.com/repos/V3sr/chonk.cpp/activity?per_page=100) · [초기 README](https://github.com/V3sr/chonk.cpp/blob/ca3791c8ed6a1dcf0ba02465feb3cd3e13e04a64/README.md#how-the-model-fits) · [분석 기준 README](https://github.com/V3sr/chonk.cpp/blob/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/README.md)

| 시각 (KST) | 일어난 일 |
| --- | --- |
| 2026-12-18 19:16 | chonk.cpp 저장소 생성 |
| 2026-12-18 19:22 | 초기 `main` 브랜치 생성 |
| 2026-12-19 | 이 글의 소스 검토와 CPU 테스트 |

### 먼저 알아둘 말

| 용어 | 쉬운 설명 |
| --- | --- |
| 95B / 6.7B | 책 전체 분량과 한 번에 펼치는 분량의 차이. 펼치는 쪽은 적어도 책은 모두 갖고 있어야 한다 |
| PCIe | 시스템 메모리와 그래픽카드를 잇는 통로 |
| 프리페치 | 필요할 것을 미리 옮겨 두는 일 |
| 드래프트 | 다음 단어를 미리 짐작하는 작은 모델 |
| tok/s | 1초에 처리하는 토큰 수 |

## 1. 95B 모델의 계산량과 저장 공간은 따로 계산한다

전문가 혼합 모델(MoE)은 각 토큰을 처리할 때 라우터가 여러 전문가 중 일부를 선택한다. 각 전문가는 층 안의 피드포워드 계산 블록이다. 선택된 전문가의 출력은 라우팅 가중치에 따라 합쳐지고, 공유 전문가와 같은 공통 경로도 실행된다. 토큰마다 활성 파라미터가 전체의 약 7%여도 입력에 따라 호출되는 전문가가 달라지므로 추론 시스템에는 모든 가중치를 읽어 올 경로가 필요하다. [Nano 모델 카드](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview) · [llama.cpp 모델 지원 변경](https://github.com/ggml-org/llama.cpp/pull/35028)

| 항목 | 공개 구성 | 배치에서 의미하는 것 |
|---|---:|---|
| 타깃 모델 파일 | 49.72 GiB | Q8_0으로 저장한 본체와 MXFP4 전문가를 담은 GGUF |
| MTP-2 드래프트 파일 | 약 1.80 GiB | 본 모델이 검사할 후속 토큰 후보를 만드는 별도 GGUF |
| 호스트에 두는 전문가 가중치 | 약 44.6 GiB | 초기 README의 3090 Q8_0 구성 기준. 타깃 파일의 약 90% |
| RTX 3090 VRAM | 제품 표기 24 GB | GPU에 둘 가중치, 전문가 슬롯, KV 캐시, 작업 버퍼가 이 공간을 나눠 쓴다 |
| 초기 대조군 호스트 RAM | 64 GB | Windows 11과 Linux 공개 실험에 쓰인 별도 시스템 메모리 |

타깃과 드래프트 가중치만 합쳐도 약 51.51 GiB의 디스크 공간을 쓴다. 초기 구성의 전문가 가중치는 페이지가 밀려나지 않는 고정 호스트 메모리에 놓여 GPU가 PCIe를 통해 읽는다. GPU에도 인기 전문가의 사본을 두므로 전체 시스템에서 메모리를 몇 바이트 쓰는지 계산할 때에는 캐시 사본을 포함해야 한다. 라우터의 선택 빈도가 고르게 퍼지거나 긴 문맥에 KV 캐시를 많이 잡으면 같은 카드에서 가중치 캐시 여유가 줄어든다. [공개 GGUF 파일](https://huggingface.co/V3sr/NemoChonk-Nano-95B-A7B-chonk-GGUF/tree/649a2530021bdb01180685b5c223af1cac309688) · [메모리 배치 원문](https://github.com/V3sr/chonk.cpp/blob/ca3791c8ed6a1dcf0ba02465feb3cd3e13e04a64/README.md#how-the-model-fits) · [Linux 실행 조건](https://github.com/V3sr/chonk.cpp/blob/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/docs/LINUX.md)

설정에 따라 VRAM을 다음과 같은 항목으로 나눠 생각할 수 있다. `사용 가능`은 드라이버와 화면 출력, 다른 프로세스가 이미 예약한 공간을 제외한 예산이다.

$$
V_{\mathrm{weights}} + V_{\mathrm{expert\ cache}} + V_{\mathrm{KV}}
+ V_{\mathrm{recurrent\ state}} + V_{\mathrm{draft}} + V_{\mathrm{workspace}}
\thickspace \leq\thickspace V_{\mathrm{available}}.
$$

## 2. 캐시를 맞히는 것과 복사 대기 시간을 숨기는 것

라우터가 선택한 전문가의 가중치가 GPU 캐시에 이미 있으면 해당 슬롯을 읽는다. 빠진 전문가가 있으면 고정 호스트 RAM에서 복사한다. NemoChonk의 그래프에서는 이 선택을 믹서와 공유 피드포워드 네트워크가 끝나기 전에 알 수 있다. 먼저 전문가 목록을 구해 별도 CUDA 스트림에 복사를 예약하면 다른 스트림의 GPU 연산과 동시에 진행할 수 있다. 전문가 계산은 자신이 읽을 슬롯의 복사가 끝났을 때 시작한다. [겹쳐 실행하는 그래프 순서](https://github.com/V3sr/chonk.cpp/blob/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/release_bundle/upstream_prs/04_llamacpp_nemochonk_shortcut_moe_overlap/PR_BODY.md)

```mermaid
flowchart LR
    TOKEN["층 입력"] --> ROUTER["라우터가 전문가 선택"]
    TOKEN --> MIX["GPU의 믹서와 공유 FFN"]
    ROUTER --> LOOKUP{"GPU에 가중치가 있는가"}
    LOOKUP -->|있음| READY["전문가 슬롯 준비"]
    LOOKUP -->|없음| COPY["고정 RAM에서 PCIe 비동기 복사"]
    COPY --> READY
    READY --> EXP["선택된 전문가 계산"]
    MIX --> EXP
    EXP --> OUTPUT["다음 층으로 전달"]
```

복사와 다른 연산이 완전히 겹치는 단순 모델에서는 두 시간의 합 대신 큰 쪽에 가깝게 걸린다. 실제로 GPU가 소비하려는 시각까지 복사가 얼마나 남았는지가 중요하다. 초기 v1 측정에서는 적중률이 같은 85.24%에서 프리페치를 켜고 디코드를 62.95에서 69.64 tok/s로 높였다. 장문 입력에서는 한 마이크로배치에 쓰는 전문가의 합집합이 커지므로, v1.1은 프리필 중 필요한 전문가 가중치를 선별해서 전송하는 경로도 넣었다. [초기 프리페치 비교](https://github.com/V3sr/chonk.cpp/blob/ca3791c8ed6a1dcf0ba02465feb3cd3e13e04a64/docs/receipts/rtx3090_abc_mtp_receipt.json) · [v1.1 패치](https://github.com/V3sr/chonk.cpp/blob/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/release_bundle/chonk-v1.1.patch)

### 겹치기의 이득과 총 대기 시간 계산하기

첫 번째 계산은 복사를 다른 연산과 겹쳤을 때의 층 시간이고, 두 번째는 5장의 32K 비교표에 출력 길이를 넣은 총시간이다. 층 시간의 숫자는 설명을 위해 정했고, 처리 속도는 공개 기록의 값이다.

```python
def layer_time(compute, expert, copy, overlap):
    """층 하나의 시간(ms). compute는 복사와 겹칠 수 있는 연산"""
    before = max(compute, copy) if overlap else compute + copy
    return before + expert

for copy in (0.02, 0.10, 0.30):
    a = layer_time(0.12, 0.06, copy, False)
    b = layer_time(0.12, 0.06, copy, True)
    print(f"복사 {copy:.2f} ms: 차례로 {a:.2f}  겹치기 {b:.2f}  {a / b:.2f}배")

rates = {"기본 llama.cpp": (852.2, 35.1), "chonk v1": (412.5, 67.6), "chonk v1.1": (1625.4, 79.3)}
for output in (128, 2048):
    print(f"\n입력 32,512 + 출력 {output:,}")
    for name, (prefill, decode) in rates.items():
        p, d = 32512 / prefill, output / decode
        print(f"  {name:<14} 읽기 {p:5.1f}초 + 쓰기 {d:5.1f}초 = {p + d:5.1f}초")
```

```text
복사 0.02 ms: 차례로 0.20  겹치기 0.18  1.11배
복사 0.10 ms: 차례로 0.28  겹치기 0.18  1.56배
복사 0.30 ms: 차례로 0.48  겹치기 0.36  1.33배

입력 32,512 + 출력 128
  기본 llama.cpp   읽기  38.2초 + 쓰기   3.6초 =  41.8초
  chonk v1       읽기  78.8초 + 쓰기   1.9초 =  80.7초
  chonk v1.1     읽기  20.0초 + 쓰기   1.6초 =  21.6초

입력 32,512 + 출력 2,048
  기본 llama.cpp   읽기  38.2초 + 쓰기  58.3초 =  96.5초
  chonk v1       읽기  78.8초 + 쓰기  30.3초 = 109.1초
  chonk v1.1     읽기  20.0초 + 쓰기  25.8초 =  45.8초
```

복사가 다른 연산보다 짧으면 완전히 숨길 수 있고, 길면 남는 만큼 기다린다. 그래서 이득은 복사 시간이 커질수록 계속 늘지 않는다.

두 번째 결과에서는 v1의 약점이 보인다. 디코드가 기본 엔진보다 두 배 가까이 빨랐지만 입력을 읽는 속도가 느려, 긴 입력에서는 **전체 시간이 오히려 더 길다.** 문서를 넣고 짧게 답을 받는 일이라면 디코드보다 프리필 속도를 먼저 봐야 한다. 출력이 길어져도 속도가 일정하다는 가정이 들어 있다.

## 3. MTP-2가 더 많은 토큰을 확정하려면 상태를 되돌릴 수 있어야 한다

생성에서는 앞에서 확정한 토큰이 다음 토큰의 입력이 된다. MTP-2는 드래프트가 후속 토큰을 최대 두 개 제안하고 타깃 모델이 후보를 묶어 검사하는 실행 경로다. 후보가 앞부분부터 일치하면 여러 토큰을 한 번에 확정할 수 있다. 중간부터 불일치하면 확정된 지점의 상태를 사용해 타깃 결과에서 생성이 이어진다. 후보 수락률이 낮은 입력에서는 드래프트 계산과 되돌리기 비용이 커진다. 후속 저장소가 공개한 157.8 tok/s 코드 실험에서는 MTP-2 단독 실행과 출력 토큰 52에서 갈라져 별도의 실험값으로 기록됐다. [드래프트 실행 조건과 제안 채택 분석](https://github.com/V3sr/chonk.cpp/blob/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/docs/V2_ROAD_TO_200TPS_SPEC.md) · [실험별 출력 검증](https://github.com/V3sr/chonk.cpp/blob/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/README.md#single-gpu-benchmarks)

NemoChonk의 순환 믹서는 토큰을 읽을 때마다 누적 상태를 갱신한다. Gated Delta Product의 기존 그래프는 값 차원 64개를 128개로 패딩해 정사각형 상태를 썼다. chonk.cpp의 GDP3 연산은 헤드마다 `128 × 64` 직사각형 상태를 다루고, 후보 검증 뒤 복원에 쓸 최근 상태도 함께 남긴다. 개발자 문서의 F32 상태 예에서 믹서 32개와 헤드 24개를 가정하면 시퀀스당 기본 상태는 48 MiB에서 24 MiB가 된다. 이 계산은 상태 한 벌에 대한 것으로, 추가 복원 슬롯과 KV 캐시는 별도로 합산한다. [직사각형 GDP3 연산](https://github.com/V3sr/chonk.cpp/blob/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/release_bundle/upstream_prs/05_llamacpp_gdp3_native_op/PR_BODY.md) · [복원 상태 보존 변경](https://github.com/V3sr/chonk.cpp/blob/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/release_bundle/upstream_prs/06_llamacpp_gdp3_compact_rollback/PR_BODY.md)

$$
32 \times 24 \times 128 \times 64 \times 4\thickspace \mathrm{bytes}
= 24\thickspace \mathrm{MiB}.
$$

## 4. 107.92와 108.2 tok/s가 각자 측정한 것

프리필은 입력 토큰을 처리해 문맥 상태를 만드는 단계이고, 디코드는 새 토큰을 생성하는 단계다. 사용자가 첫 토큰을 보기까지는 큐 대기, 모델 로드 여부, 프리필, 첫 출력 처리 시간이 관여한다. 디코드 속도와 프리필 속도만으로 산술 추정이 필요하면 아래처럼 두 단계의 시간을 더할 수 있다. 서버·클라이언트 오버헤드와 첫 토큰 지연을 포함한 응답 시간은 별도로 재야 한다.

$$
T_{\mathrm{compute}}\approx
\frac{N_{\mathrm{input}}}{R_{\mathrm{prefill}}}
+\frac{N_{\mathrm{output}}}{R_{\mathrm{decode}}}.
$$

| 공개 실험 | RTX 3090 결과 | 측정 조건 |
|---|---:|---|
| 초기 Windows v1 | 107.92 tok/s 디코드 | 반복 문장 4,096 입력과 128 출력, 3회 중앙값, 프리필 제외 |
| 후속 Linux v1.1 | 108.2 tok/s 디코드, 1,661 tok/s 프리필 | 다양한 4K 산문, 16K 문맥 설정, Q8_0-MXFP4와 MTP-2, 별도 클라우드 호스트 |
| 후속 Linux v1.1의 반복 문장 | 121.2 tok/s 디코드 | 같은 3090 계열 비교표의 다른 4K 입력 |
| Linux v1.1, 64 GB 호스트 | 101.90 tok/s와 102.99 tok/s 디코드 | 각각 4,355와 14,675 입력, 128 출력, 중앙값, 프롬프트 캐시 미사용 |
| 초기 Windows의 Q6_K 구성 | 1,605.17 tok/s 프리필 | 실행 중 서버에 혼합 산문 4,096토큰 첫 요청을 보냈을 때의 2.55초 |

초기와 후속 헤드라인은 서로 다른 입력, 호스트와 엔진 버전에서 얻은 결과다. Linux GPU별 표를 구성한 호스트 RAM 범위는 252~1,008 GiB였고, 64 GB 호스트 결과는 Linux 실행 문서에 있다. 속도를 예측할 때는 사용하려는 입력 분포, 문맥 길이, 샘플링 방식과 가장 가까운 기록을 고르는 편이 정확하다. [Windows v1 기록](https://github.com/V3sr/chonk.cpp/blob/ca3791c8ed6a1dcf0ba02465feb3cd3e13e04a64/README.md#v1-benchmarks) · [Linux 3090 측정 로그](https://github.com/V3sr/chonk.cpp/blob/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/docs/receipts/vast_rtx3090_24gb_v1_1_receipt.json) · [64 GB 호스트 실행 로그](https://github.com/V3sr/chonk.cpp/blob/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/docs/LINUX.md#measured-on-linux)

![다양한 4K 입력과 짧은 코드에 대한 chonk.cpp의 GPU별 공개 측정](https://raw.githubusercontent.com/V3sr/chonk.cpp/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/docs/visuals_v2/card1_v2_multigpu_scaling.png)

## 5. 같은 장비로 비교하면 기준선 설계가 결과를 바꾼다

다음 표는 RTX 3090 한 장과 Windows 11에서 같은 Q8_0-MXFP4 가중치로 세 실행 경로를 비교한 기록이다. 각각 프롬프트 캐시를 끄고 128토큰을 생성한 3회 중앙값이다. 숫자 쌍은 프리필과 디코드 순서이며 단위는 tok/s다. [동일 호스트 대조 기록](https://github.com/V3sr/chonk.cpp/blob/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/docs/receipts/rtx3090_v2_release_matrix_receipt.json)

| 문맥 용량 / 실제 입력 | 기본 llama.cpp | chonk v1 | chonk v1.1 | v1 대비 v1.1 프리필 |
|---|---:|---:|---:|---:|
| 4K / 3,806 | 764.3 / 37.2 | 424.4 / 90.2 | 1,532.8 / 91.3 | 3.61배 |
| 16K / 16,128 | 864.9 / 34.8 | 392.1 / 72.4 | 1,638.5 / 79.4 | 4.18배 |
| 32K / 32,512 | 852.2 / 35.1 | 412.5 / 67.6 | 1,625.4 / 79.3 | 3.94배 |

v1은 세 길이에서 기본 엔진의 디코드 속도를 앞섰지만 프리필은 느렸다. v1.1에서 가장 큰 개선은 이 프리필 구간에서 나왔다. 32K에서 v1.1의 디코드 개선은 v1 대비 약 17.3%다. 같은 행의 속도를 입력 32,512개와 출력 128개에 적용하면 v1.1은 프리필 약 20.0초와 디코드 약 1.6초를 쓴다. 이 계산으로 생성 토큰 속도만 봤을 때 놓치기 쉬운 장문 대기 비용을 확인할 수 있다. [비교표 원문](https://github.com/V3sr/chonk.cpp/blob/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/README.md#controlled-same-host-speedups)

Qwen4-35B-A3B를 RTX A4000 16 GB에서 Q4_K_M으로 실행한 별도 비교에서는 기본 llama.cpp의 CPU 전문가 오프로딩이 웜 디코드 30.1 tok/s, 같은 기본 엔진에서 `--moe-cache-fit`을 켠 구성은 125.4 tok/s였다. chonk.cpp의 프리페치를 끈 구성은 131.9 tok/s였다. 시작점을 전자로 잡으면 4.38배, 후자로 잡으면 약 5.2% 개선이다. 후속 패치의 두 직접 대조군에서는 일반화 프리페치의 유무에 따른 차이가 각각 대응 기준선 대비 1.4~2.0%였으며, 각 구성에서 여섯 프롬프트의 토큰이 일치했다. NemoChonk 외 모델에서 프리페치는 별도 실험 옵션이다. [A4000 A/B 데이터](https://github.com/V3sr/chonk.cpp/blob/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/docs/receipts/vast_qwen4_35b_a3b_a4000_ab_receipt.json) · [후속 토큰 대조](https://github.com/V3sr/chonk.cpp/blob/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/docs/receipts/qwen4_35b_a3b_a4000_parity_v2_receipt.json)

![3090 프리필·디코드 대조와 A4000의 비교 설정](https://raw.githubusercontent.com/V3sr/chonk.cpp/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/docs/visuals_v2/card2_v2_multimodel_and_arch.png)

운영 용량을 볼 때는 한 요청의 속도와 서버 전체 처리량을 함께 확인한다. 96 GB RTX PRO 6000 Max-Q에 모델을 상주시킨 실험의 637.4 tok/s는 동시 요청 여덟 건의 합산 처리량이다. 같은 측정에서 사용자당 평균은 79.7 tok/s였다. 3090에서 8개 요청의 합산 속도는 Linux v1.1 실험에서 130.6 tok/s였다. 드래프트를 끈 별도 Windows 실험에서는 209.1 tok/s였다. 출력과 엔진 조건을 운영 환경에 맞춘 뒤 사용자별 응답 시간을 계측할 수 있다. [동시 제공 결과](https://github.com/V3sr/chonk.cpp/blob/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/README.md#concurrent-8-user-serving)

## 6. 출력 품질은 세 종류의 검증으로 읽는다

| 검증 | 공개 결과 | 결과가 다루는 범위 |
|---|---|---|
| 양자화 충실도 | WikiText-2 32개 청크 × 512토큰에서 BF16-MXFP4 대비 평균 KL 발산은 Q8_0-MXFP4 0.00211, Q6_K-MXFP4 0.00475 | 같은 문맥에서의 다음 토큰 확률분포 변화 |
| 실행 경로 일치 | 일부 v1.1 선별 프리필과 타깃 argmax 비교에서 각각 4/4 토큰 해시 일치 | 저장된 입력과 설정에서의 결정적 출력 일치 |
| 문제 수행 점수 | 96 GB GPU 환경의 GPQA Diamond 163/198, LiveCodeBench v6 156/175 | 해당 추론 예산과 평가 절차에서의 문제 풀이 |

첫 번째 실험의 퍼플렉서티는 기준 5.736, Q8_0 5.746, Q6_K 5.751이었다. 장문 표의 50% 깊이 문자열 검색은 12/12였지만 12개 구성 중 11개는 토큰 해시가 남아 있지 않았다. GPQA에서 자연스럽게 종료한 176개만 고르면 성공률은 92.6%이며, 실행 제한에 걸린 사례까지 포함한 분모에서는 82.3%다. 세 종류의 수치를 함께 봐야 처리량 개선이 현재 운영 입력의 출력 형식과 품질에도 적용되는지 판단할 수 있다. [KL 발산과 퍼플렉서티 기록](https://github.com/V3sr/chonk.cpp/blob/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/docs/receipts/rtx3090_v2_dual_kld_receipt.json) · [장문 출력 검사 범위](https://github.com/V3sr/chonk.cpp/blob/ca3791c8ed6a1dcf0ba02465feb3cd3e13e04a64/README.md#output-checks) · [태스크 평가 기록](https://github.com/V3sr/chonk.cpp/blob/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/README.md#quality-and-fidelity)

## 7. 소스와 실제 실행으로 확인한 범위

2026년 12월 19일 Apple M2 Ultra, 통합 메모리 192 GB의 macOS 환경에서 소스와 실행 결과를 확인했다. 확인 대상은 최신 chonk.cpp `9a7d417`과 초기 README를 담은 `ca3791c`다.

| 확인 방법 | 결과 |
|---|---|
| chonk.cpp Linux 빌드와 런처의 `--dry-run` | RTX 3090용 CUDA 아키텍처 `86`, 세 패치 적용 순서, 24 GB용 16K·단일 슬롯 설정과 MTP 후보 2개를 출력했다. |
| 세 패치를 적용한 llama.cpp의 CPU 연산 테스트 | `test-backend-ops test -o GATED_DELTA_PRODUCT -b CPU -j 1`에서 35/35 통과했다. F32·BF16 입력, 정사각형·직사각형 상태, 여러 복원 슬롯과 4,096토큰 합성 케이스를 포함한다. |
| macOS 런처·빌드 스크립트 테스트 | 선택한 75개 중 68개가 통과했다. GPU 아키텍처 자동 감지 6개는 Linux 스크립트의 GNU `paste` 호출이 macOS BSD `paste`와 달라 실패했다. prebuilt 설치 테스트 하나는 Linux x86-64 요구 조건에서 종료됐다. |
| Apple Silicon의 추론 요청 | LM Studio의 MLX 엔진으로 Inkling 2 Mini 4비트 체크포인트를 불러왔다. 로컬 `/api/v1/chat`에서 HTTP 200과 한국어 답변을 받았다. |

Inkling 데모는 문맥 4,096토큰, 병렬 요청 1개, `temperature: 1.0`, 출력 상한 1,536토큰으로 실행했다. 추론 끄기 설정으로 보낸 첫 시도는 빈 답변을 반환해 모델의 기본 추론 설정을 적용했다. 정상 요청 한 건에서 입력 61토큰과 출력 381토큰을 썼고, 출력 중 291토큰은 추론에 사용했다. LM Studio가 집계한 생성 속도는 21.48 tok/s, 첫 생성 토큰까지 걸린 시간은 0.695초였다. 클라이언트에서 전체 응답을 받기까지 18.45초가 걸렸다. 이 수치는 macOS의 MLX 실행에서 얻었다. 3090용 PCIe 전송, VRAM 캐시, CUDA 프리페치의 성능은 위 공개 기록으로 검토했다. [Inkling 2 Mini 4비트 체크포인트](https://huggingface.co/lmstudio-community/Inkling-2-Mini-MLX-4bit) · [LM Studio 응답 계측 필드](https://lmstudio.ai/docs/developer/rest/chat)

## 8. CUDA 호스트에서 이어서 측정하는 방법

Linux RTX 3090에서는 CUDA 툴킷과 드라이버를 준비하고 소스 빌드의 기본 v1.1 경로를 실행한다. 최신 세 패치를 모두 적용하는 빌드는 `--v1.2`, 명령 구성만 확인할 때는 `--dry-run`을 붙인다. 아래 가중치 경로에는 각각 타깃과 드래프트 GGUF를 놓는다. GGUF의 가중치 라이선스는 chonk.cpp 소스의 MIT 라이선스와 별도로 모델 카드에서 확인할 수 있다. [Linux 소스 빌드](https://github.com/V3sr/chonk.cpp/blob/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d/docs/LINUX.md) · [GGUF 파일](https://huggingface.co/V3sr/NemoChonk-Nano-95B-A7B-chonk-GGUF) · [모델 라이선스](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview/blob/main/LICENSE.md)

```bash
cd chonk.cpp
bash scripts/build_linux_cuda.sh --cuda-archs 86
bash scripts/run_chonk.sh \
  --model ./models/NemoChonk-Nano-95B-A7B-Preview-Q8_0-MXFP4.gguf \
  --draft ./models/mtp-NemoChonk-Nano-Q3Kout-Q2Kexp.gguf \
  --model-family nemochonk --vram-tier 24GB --n-parallel 1
```

비교할 때는 같은 가중치와 입력에서 기본 `llama.cpp`의 오프로딩 설정, 기본 엔진의 `--moe-cache-fit` 설정, chonk.cpp를 각각 실행한다. 이후 드래프트와 프리페치의 유무를 따로 바꾸면 차이를 어느 경로에서 얻었는지 볼 수 있다. 짧은 코드, 다양한 장문, 동시 요청의 사례별로 첫 토큰 지연, 프리필, 디코드, 최대 RAM·VRAM, 출력 검증 결과를 남긴다. 최고 처리량과 함께 전체 응답 시간과 성공률을 기록하면 실제 요청에서의 효과가 드러난다.

---

**원문 및 참고 자료**

- [chonk.cpp 초기 메모리 배치 설명과 벤치마크](https://github.com/V3sr/chonk.cpp/blob/ca3791c8ed6a1dcf0ba02465feb3cd3e13e04a64/README.md#how-the-model-fits)
- [chonk.cpp 분석 기준 소스와 측정 파일 목록](https://github.com/V3sr/chonk.cpp/tree/9a7d4179e508c9cfa51ef73948b53cfb392d0a4d)
- [Mistral 5 Nano 및 Flash 공개 발표](https://mistral.ai/news/mistral-5/)
- [Nano 프리뷰 모델 카드](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview)
- [llama.cpp에 병합된 Nano와 Flash 지원](https://github.com/ggml-org/llama.cpp/pull/35028)
- [공개 토론과 작성자의 벤치마크 추가 설명](https://news.ycombinator.com/item?id=50956530)
