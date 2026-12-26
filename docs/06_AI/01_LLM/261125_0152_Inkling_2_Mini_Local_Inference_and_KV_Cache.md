# 설치된 Inkling 2 Mini로 확인한 로컬 추론, 서버를 다시 켜도 문맥이 돌아온다

### LM Studio에 있던 Inkling 2 Mini MLX 4비트 가중치를 Apple M2 Ultra의 oMLX에서 열었다. 같은 2,151토큰을 새 서버에 다시 보내자 2,150토큰을 복원했다. 질문 끝의 행 번호를 바꾸면 2,048토큰을 재사용했고, 입력 앞의 판본 이름을 바꾸면 적중이 사라졌다. 이미지의 왼쪽 색을 묻는 실험에서도 도형을 뒤집자 답이 함께 바뀌었다.

로컬 모델을 설치한 뒤 가장 먼저 확인할 것은 어떤 실행기가 그 파일을 읽고, 요청 사이에 어떤 상태가 남는지다. 여기서는 `lmstudio-community/Inkling-2-Mini-MLX-4bit`를 다운로드하지 않고 기존 디렉터리를 참조했다. 2026년 12월 19일 한국 시각에 같은 실험을 새 캐시에서 두 번 실행했다. 실험의 원본은 Thinking Machines Lab이 11월 20일 공개한 Inkling 2 Mini이며, 이름표에 쓴 날짜는 **실제로 사용한 MLX 변환본 저장소의 생성 시각**인 2026년 11월 25일 01:52:44 KST다. [공식 공개 글](https://thinkingmachines.ai/news/inkling-2-mini/) · [MLX 배포 메타데이터](https://huggingface.co/api/models/lmstudio-community/Inkling-2-Mini-MLX-4bit) · [검토한 MLX 변환본 리비전](https://huggingface.co/lmstudio-community/Inkling-2-Mini-MLX-4bit/tree/af9152e595415dd13dce300f88fcadbc845fb659)

| 날짜 (KST) | 일어난 일 |
| --- | --- |
| 2026-11-20 | Thinking Machines Lab이 Inkling 2 Mini 공개 |
| 2026-11-25 01:52 | 실험에 쓴 MLX 4비트 변환본 저장소 생성 |
| 2026-12-19 | 이 글의 캐시와 이미지 실험 |

### 먼저 알아둘 말

| 용어 | 쉬운 설명 |
| --- | --- |
| 토큰 | 모델이 글을 읽는 단위. 한 단어가 여러 토큰으로 나뉠 수 있다 |
| KV 캐시 | 모델이 앞부분을 읽으며 적어 둔 메모. 같은 앞부분이 다시 오면 처음부터 읽지 않아도 된다 |
| 접두부 | 두 입력이 처음부터 똑같이 이어지는 구간 |
| TTFT | 요청을 보낸 뒤 첫 토큰이 나올 때까지 걸리는 시간 |
| 4비트 양자화 | 가중치를 더 적은 비트로 적어 파일과 메모리를 줄이는 방법 |

책을 읽다가 책갈피를 꽂아 두는 일과 비슷하다. 책의 마지막 쪽만 바뀌었다면 책갈피부터 읽으면 된다. 첫 쪽이 바뀌었다면 그 뒤의 내용을 다르게 이해해야 하므로 처음부터 다시 읽어야 한다.

## 1. 토큰 하나가 같은 중간 층을 세 번 지난다

Inkling 2 Mini는 텍스트와 이미지를 받아 텍스트를 출력하는 모델이다. 이미지 입력은 비전 인코더를 거쳐 텍스트 토큰과 같은 디코더가 처리할 표현으로 바뀐다. 디코더에는 서로 다른 가중치를 가진 층이 24개 있다. 처음 6개와 마지막 6개는 한 번씩, 중간 12개는 동일한 가중치로 세 번 적용한다. 두 번째와 세 번째 중간 통과에는 앞쪽 6개 층의 출력과 이전 통과의 메시지가 함께 전달된다. [Thinking Machines Lab 모델 카드](https://thinkingmachines.ai/model-card/inkling-2-mini/) · [공식 루프 설계](https://thinkingmachines.ai/news/inkling-2-mini/#looping-design)

```mermaid
flowchart LR
    T["텍스트 토큰"] --> A["처음 6개 층"]
    I["이미지"] --> V["비전 인코더"]
    V --> A
    A --> B["중간 12개 층 · 첫 통과"]
    B --> C["같은 중간 층 · 두 번째"]
    C --> D["같은 중간 층 · 세 번째"]
    A -. "시작 상태" .-> C
    A -. "시작 상태" .-> D
    D --> E["마지막 6개 층"]
    E --> O["다음 텍스트 토큰"]
```

$$
L_{\mathrm{stored}}=6+12+6=24,\qquad
L_{\mathrm{applied}}=6+3\times12+6=48.
$$

가중치 저장량, 토큰마다 적용하는 층 수, 실제 출력 토큰 수를 구분하면 모델의 이름 뒤에 붙은 숫자를 읽기 쉽다. 공식 모델 카드에서 전체 파라미터는 264억 개다. 각 층의 라우터는 128개 전문가 중 8개를 고른다. 한 번의 통과를 기준으로 토큰당 활성 파라미터는 약 34억 개이고, 중간 층을 두 번 더 적용하면 활성화 횟수를 반영한 수치는 약 54억 개다. 이 구조에서는 모델 파일 크기만으로 토큰당 지연을 예측하기 어렵다. 선택된 전문가의 메모리 접근, 루프 간 상태 전달, 캐시 유형과 장치의 실제 커널이 함께 영향을 준다. 공식 최대 문맥은 100만 토큰이며, 이번 실험에서 요청 하나의 최대 입력은 2,151토큰이었다. [모델 구조와 문맥 한도](https://thinkingmachines.ai/model-card/inkling-2-mini/)

## 2. 설치된 4비트 변환본을 식별했다

로컬 `config.json`과 가중치 인덱스는 Hugging Face의 `af9152e595415dd13dce300f88fcadbc845fb659`에 있는 파일과 바이트 단위로 일치했다. 인덱스가 가리키는 네 `safetensors` 파일의 크기도 해당 리비전 메타데이터와 모두 일치했다. 가중치 샤드의 합은 **17,265,873,720바이트(16.08 GiB)** 다. 설정과 인덱스의 동일성 및 샤드 크기를 대조해 로컬 설치 상태를 확인했다. [검토한 변환본의 설정](https://huggingface.co/lmstudio-community/Inkling-2-Mini-MLX-4bit/blob/af9152e595415dd13dce300f88fcadbc845fb659/config.json) · [고정 리비전 파일 메타데이터](https://huggingface.co/api/models/lmstudio-community/Inkling-2-Mini-MLX-4bit/revision/af9152e595415dd13dce300f88fcadbc845fb659?blobs=true)

| 실제 모델 설정 | 항목 수 | 의미 |
| --- | ---: | --- |
| `nvfp4` 4비트 | 60 | 설정에 따로 명시된 앞 20개 층의 전문가 투영 항목 |
| `mxfp8` 8비트 | 12 | 끝 4개 층의 전문가 투영 항목 |
| `affine` 4비트 | 178 | 임베딩, 일부 어텐션 투영 등 다른 모듈에 지정한 4비트 방식 |

표의 숫자는 `quantization`에 들어 있는 **모듈별 설정 항목 수**다. 4비트라는 배포 이름에는 이 혼합 구성이 담겨 있다. 같은 컴퓨터의 8비트 변환본은 해당 affine 항목에 8비트를 쓰고, 위 두 전문가 형식의 설정은 유지한다. 6비트 가중치는 부분 다운로드 상태였다. 이번 실험은 네 샤드가 모두 있고 앞선 LM Studio 실험에서도 사용한 4비트 체크포인트를 택했다. [4비트 설정](https://huggingface.co/lmstudio-community/Inkling-2-Mini-MLX-4bit/blob/af9152e595415dd13dce300f88fcadbc845fb659/config.json) · [8비트 설정](https://huggingface.co/lmstudio-community/Inkling-2-Mini-MLX-8bit/blob/691e536a811e90eb39d79d8b133016020e886cdd/config.json) · [공식 저비트 학습 설명](https://thinkingmachines.ai/news/inkling-2-mini/#nvfp4-and-low-bit-quantization)

실행 환경은 **Apple M2 Ultra, 통합 메모리 192 GB, macOS 14 arm64**, oMLX 0.8.7 소스 커밋 `ac72c2f`, MLX 0.32.5, mlx-vlm 0.8.1이다. oMLX는 설정의 `inkling2_loop`를 확인해 전용 VLM 로더에 넘겼다. 앞선 소형 Qwen 실험의 프로세스 상한 8 GB에서는 모델 적재가 HTTP 507로 거부됐다. 이번에는 임시 서버의 상한을 48 GB로 설정했고 RAM 핫 캐시를 0으로 뒀다. 이 상한은 실험 설정이다. 최소 필요 메모리나 실측 피크는 다른 시험으로 구해야 한다. [oMLX 모델 감지](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/model_discovery.py#L79-L88) · [Inkling 로더 선택](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/engine/vlm.py#L2313-L2321)

## 3. 앞부분과 끝부분을 바꿔 캐시의 경계를 확인했다

합성 장부에는 140개 행이 있다. 첫 요청은 42번 행의 값을 물으며 정답은 `34`다. 같은 문자열을 실행 중인 서버에 한 번 더 보낸 뒤 그 서버를 종료했다. 새 프로세스는 동일한 캐시 디렉터리만 이어받았다. 새 프로세스에서 원래 질문을 다시 확인한 뒤, 장부는 그대로 두고 마지막 질문에서 43번 행을 물었다. 마지막 대조에서는 질문을 원래대로 돌리고 장부 첫 줄의 판본 이름을 `CERULEAN`에서 `AMBER`로 바꿨다. 요청마다 온도는 0이었고 모델과 가중치는 같았다.

| 요청 조건 | 재사용 / 입력 | 서버 보고 TTFT 두 회 | HTTP 전체 응답 두 회 | 응답 |
| --- | ---: | ---: | ---: | --- |
| 빈 캐시 | 0 / 2,151 | 2.48~2.59초 | 7.15~7.29초 | `34` |
| 같은 서버에 재전송 | 2,150 / 2,151 | 0.22~0.30초 | 1.21~1.29초 | `34` |
| 서버를 재시작해 재전송 | 2,150 / 2,151 | 0.64~0.72초 | 5.32~5.65초 | `34` |
| 끝의 질문을 43번으로 변경 | 2,048 / 2,151 | 0.35~0.38초 | 1.35~1.44초 | `41` |
| 첫 줄의 판본 이름 변경 | 0 / 2,150 | 2.36~2.55초 | 3.38~3.55초 | `34` |

**TTFT**는 서버가 첫 생성 토큰까지 보고한 시간이다. 표의 HTTP 시간은 클라이언트가 요청을 시작해 전체 JSON을 받을 때까지 잰 값이다. 새 프로세스의 첫 응답에는 모델을 메모리에 적재하는 시간 3.27~3.51초가 들어 있다. 운영체제 파일 캐시는 자연 상태였고, 캐시 경로마다 두 번을 기록했다. 수치는 요청 조건에서 관찰한 범위이며 장비별 처리량이나 사용자가 화면에서 첫 글자를 보는 시간은 별도의 지표다. [oMLX 시간 필드 구현](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/server.py#L2388-L2412)

```mermaid
flowchart LR
    L["합성 장부 140줄"] --> P["처음 계산한 문맥"]
    P --> S["디스크 캐시 · 새 프로세스에서 다시 읽음"]
    S --> A["동일 요청 · 2,150 토큰"]
    S --> B["마지막 질문 변경 · 2,048 토큰"]
    S --> C["첫 줄 변경 · 0 토큰"]
```

두 실행에서 oMLX는 해당 모델의 캐시 층에 맞춰 블록 크기를 **256에서 2,048토큰**으로 조정했다. 끝의 질문만 바꾼 요청은 완성된 공통 블록 하나를 이어 썼다. 정확히 같은 요청에서 블록 끝을 넘은 상태까지 복원해 **2,150토큰**이 잡혔다. 스케줄러는 첫 디코드의 로짓을 얻기 위해 마지막 프롬프트 토큰을 입력으로 주는 경로를 갖고 있다. 입력 앞을 수정하면 그 뒤의 토큰 값이 같더라도 이전 토큰을 본 상태가 달라져 캐시 키도 연쇄적으로 달라진다. [모델별 블록 크기 결정](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/scheduler.py#L2278-L2328) · [정확히 같은 접두부의 경계 저장](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/cache/prefix_cache.py#L1825-L1844) · [정확히 일치할 때 마지막 토큰의 처리](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/scheduler.py#L11965-L11991)

$$
\text{동일 입력의 복원 비율}
= \frac{2150}{2151}\times 100\% \simeq 99.95\%,
\qquad
\text{질문 수정 시 비율}
= \frac{2048}{2151}\times 100\% \simeq 95.21\%.
$$

앞을 바꾸면 전부 무효가 되는 이유는 블록의 키를 만드는 방법에 있다. 다음은 앞 블록의 키를 다음 블록의 키에 섞는 방식을 줄여 만든 모형이다. oMLX의 코드는 아니며, 블록 크기도 읽기 쉽게 4로 줄였다.

```python
import hashlib

BLOCK = 4   # 설명용 크기. 실험의 oMLX는 2,048토큰

def block_keys(tokens):
    """앞 블록의 키를 다음 블록의 키에 섞는다"""
    keys, parent = [], b""
    for i in range(0, len(tokens) - len(tokens) % BLOCK, BLOCK):
        parent = hashlib.sha256(parent + repr(tokens[i:i + BLOCK]).encode()).digest()
        keys.append(parent)
    return keys

def reused(cache, tokens):
    n = 0
    for key in block_keys(tokens):
        if key not in cache:
            break
        n += BLOCK
    return n

base = ["판본A"] + [f"행{i}" for i in range(1, 12)] + ["질문", "42"]
cache = set(block_keys(base))

print("끝의 질문만 변경:", reused(cache, base[:-1] + ["43"]), "/", len(base))
print("첫 줄만 변경:    ", reused(cache, ["판본B"] + base[1:]), "/", len(base))
```

```text
끝의 질문만 변경: 12 / 14
첫 줄만 변경:     0 / 14
```

실험의 `2,048 / 2,151`과 `0 / 2,150`이 같은 모양이다. 뒤의 11개 행이 글자까지 같아도 첫 블록의 키가 달라지면 이어지는 키가 모두 달라진다. 동일한 입력에서 2,150토큰까지 복원된 것은 앞에서 설명한 별도의 경계 저장 덕분이며 이 모형에는 넣지 않았다.

각 실행에서 첫 프로세스를 종료했을 때 `safetensors` 파일 4개와 **414,745,440바이트(395.5 MiB)** 가 남아 있었다. 그 파일을 읽은 새 프로세스에서 동일한 적중 수를 확인했다. 이 값은 해당 시점에 캐시 디렉터리에서 센 총량이다. 모델의 보편적인 토큰당 KV 크기나 저장 장치에서 실제 읽은 바이트 수로 환산하기에는 캐시 형식과 운영체제 파일 캐시의 영향이 더해진다.

## 4. 이미지 순서를 바꾸면 답도 바뀌었다

두 그림은 가로 384, 세로 192픽셀의 합성 입력이다. 질문은 왼쪽 도형을 채운 색이 빨간색인지 파란색인지를 묻는다. 첫 이미지에는 빨간 삼각형을 왼쪽에, 두 번째 이미지에는 파란 사각형을 왼쪽에 뒀다. 요청의 문장과 샘플링 설정을 유지하고 이미지만 바꿨다. 두 실행 모두 실제 응답은 차례로 `RED`, `BLUE`였다.

이 실험은 정확한 문자열이나 색을 기대값으로 판정했다. 시각 모델의 OCR, 복잡한 장면, 장문 추론 성능을 평가하려면 다른 입력 세트가 필요하다. 또 `reasoning_effort`에 `none`을 보냈을 때도 장부 요청의 API 응답에는 reasoning 토큰이 54개로 집계됐다. 이 옵션을 쓴 실행에서 관찰한 출력 비용이다. 공급자가 정한 내부 층 반복 횟수와 API에 집계된 reasoning 토큰 수는 각각 다른 양이다. [Inkling 2 Mini 추론 설정 안내](https://huggingface.co/thinkingmachines/Inkling-2-Mini) · [oMLX의 Inkling 설정 전달](https://github.com/jundot/omlx/blob/ac72c2f80a8d4d4888c8d7765382e117b39c8361/omlx/engine/vlm.py#L350-L365)

## 5. Strata의 전용 Metal 실행 파일도 따로 확인했다

Strata는 같은 모델 계열을 `strata-inkling`으로 실행한다. 공식 배포 경로에는 네이티브 `.strata` 팩과 지원하는 GGUF가 있고, 공식 Hugging Face 체크포인트의 safetensors를 읽는 전용 코드도 있다. 로컬 MLX 변환본은 `switch_mlp` 등 MLX 모듈 키로 변환돼 있다. 확장자가 같으면 모든 엔진이 같은 텐서 배치를 이해한다는 가정을 피해야 한다. [Strata 모델 형식 안내](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/docs/MODELS.md#inkling-2-mini) · [Strata의 공식 safetensors 변환 코드](https://github.com/Niko1221/Strata/blob/eb6613fa60b2cf8ce565bd240950988ff67baf22/engine/src/inkling2/ink_safetensors_loader.h#L439-L461) · [MLX 가중치 인덱스](https://huggingface.co/lmstudio-community/Inkling-2-Mini-MLX-4bit/blob/af9152e595415dd13dce300f88fcadbc845fb659/model.safetensors.index.json)

앞서 확인한 범용 `strata` 바이너리에 이어, 0.2.34 릴리스 노트가 가리키는 **Inkling 전용 0.1.83 패키지**의 체크섬, 코드 서명과 시작 동작을 확인했다. 바이너리의 최소 배포 대상은 macOS 15.0이었다. macOS 14에서 `--version`을 호출했을 때 시스템 로더가 `MTLResidencySetDescriptor`를 찾지 못해 종료했다. 이 환경에서 완료된 캐시·텍스트·이미지 결과는 oMLX 소스 서버에서 얻었다. [Strata 0.2.34 릴리스의 엔진 버전](https://github.com/Niko1221/Strata/releases/tag/v0.2.34) · [앞선 Strata 기사](260925_0140_Strata_Memory_Tiers_for_Local_LLM_Inference.md)

## 6. 지연 구간을 나눠 읽기

긴 시스템 규칙이나 문서가 대화마다 반복되는 경우, 동일 토큰의 접두부와 캐시 파일이 살아 있는지를 먼저 확인할 수 있다. 이번 장부에서는 뒤쪽 질문을 바꾸어도 2,048토큰을 이어 썼고, 첫 줄의 판본 이름을 바꾸면 재사용이 사라졌다. 모델 파일의 적재 여부, 캐시 적중 토큰, 서버 첫 토큰 시간과 HTTP 완료 시간을 함께 남기면 지연이 발생한 단계를 구분할 수 있다.

이 결과를 프롬프트 작성에 옮기면 다음과 같다.

| 넣을 내용 | 권할 위치 | 이유 |
| --- | --- | --- |
| 고정된 규칙과 긴 문서 | 맨 앞 | 여러 요청이 같은 접두부를 공유한다 |
| 오늘 날짜, 요청 번호, 사용자 이름 | 뒤쪽 | 앞에 두면 요청마다 캐시가 처음부터 달라진다 |
| 이번 질문 | 맨 끝 | 바뀌어도 앞의 완성된 블록을 다시 쓸 수 있다 |

## 검토 범위

실험은 Mac 한 대에서 캐시 경로마다 두 번 실행했다. 합성 장부 하나와 이미지 두 장을 썼으므로 모델의 전반적인 정확도나 다른 장비의 속도를 대표하지 않는다. 접두부 키를 설명하는 Python 모형은 따로 실행해 출력을 확인했다.

## 참고

- [Thinking Machines Lab의 Inkling 2 Mini 공개 글](https://thinkingmachines.ai/news/inkling-2-mini/)
- [Inkling 2 Mini 모델 카드](https://thinkingmachines.ai/model-card/inkling-2-mini/)
- [MLX 4비트 변환본](https://huggingface.co/lmstudio-community/Inkling-2-Mini-MLX-4bit)
- [oMLX 저장소](https://github.com/jundot/omlx)
- [oMLX의 계층형 캐시를 다룬 글](260213_2313_oMLX_Continuous_Batching_and_Tiered_KV_Cache.md)
