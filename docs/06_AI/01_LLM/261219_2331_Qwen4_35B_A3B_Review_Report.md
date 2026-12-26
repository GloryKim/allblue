# Qwen 4.0 보고서

2026년 12월 19일 · 검토 대상 `Qwen4-35B-A3B`

**Qwen4-35B-A3B는 텍스트·이미지·동영상을 입력받고 텍스트를 생성하는 공개 가중치 모델이다.** 토큰마다 언어 모델 가중치의 일부를 활성화하고, 선형 어텐션과 희소 어텐션을 조합해 최대 1,048,576토큰을 지원한다. 기존 Mac 실험에서는 MLX 4비트로 OpenCode 도구 호출과 여러 단계의 구현을 끝까지 수행했다. 독립 검증에서는 생성 코드의 CSV 경계 사례 두 건이 실패했다. [GeekNews 원문](https://news.hada.io/topic?id=38350) · [Qwen 모델 카드](https://huggingface.co/Qwen/Qwen4-35B-A3B)

| 날짜 (KST) | 일어난 일 |
| --- | --- |
| 2026-11-16 | 관리형 모델 `Qwen4-Max` 발표 |
| 2026-12-03 11:45 | Hugging Face에 `Qwen4-35B-A3B` 저장소 생성 |
| 2026-12-04 | 가중치 공개. 12시 40분 GeekNews 등록 |
| 2026-12-07 | MTP 모듈 갱신. 주 모델 가중치는 그대로 |
| 2026-12-13 | 이 보고서가 인용한 Mac 도구 호출 실험 |
| 2026-12-19 | Artificial Analysis v5.1 점수 확인 |

## 공개 범위와 모델 구조

Qwen 팀은 12월 4일 Hugging Face와 ModelScope에 후학습 가중치를 Apache 2.0으로 공개했다. Qwen4 계열의 플래그십인 `Qwen4-Max`는 11월 16일 발표된 관리형 모델이다. 이 보고서에서 다루는 로컬 실행과 벤치마크는 `Qwen4-35B-A3B` 기준이다. [Qwen4 공식 저장소](https://github.com/QwenLM/Qwen4) · [Hugging Face 릴리스 안내](https://huggingface.co/blog/qwen4) · [Alibaba Qwen4-Max 발표](https://data.alibabagroup.com/ecms-files/1532295521/cecc5998-4c9c-4267-9e18-dafbfe2aa10f/%5BPress%20Release%5D%20Alibaba%20Unveils%20Qwen4-Max.pdf)

| 항목 | 공개 사양 |
| --- | --- |
| 모델 유형 | 비전 인코더를 갖춘 전문가 혼합 모델(MoE) |
| 언어 모델 파라미터 | 350억 개 중 토큰당 약 30억 개 활성화. n-gram 임베딩 200억 개와 다중 토큰 예측(MTP) 모듈 20억 개는 별도 |
| 전문가 라우팅 | 층마다 라우팅 전문가 256개 중 8개와 공유 전문가 1개 사용 |
| 어텐션 | 40개 층에서 Gated DeltaNet 선형 어텐션과 Qwen Sparse Attention을 3 대 1로 배치 |
| 기본 지원 문맥 | 1,048,576토큰. 실제 서빙 한도는 런타임 설정과 캐시 여유에 따라 달라짐 |
| 추론 강도 | `off`, `low`, `high`, `xhigh`. 기본값은 `high` |

```mermaid
flowchart LR
  in["텍스트·이미지·동영상"] --> vis["비전 인코더"]
  vis --> dec
  subgraph dec["디코더 40층 · 4층 묶음 10회"]
    direction TB
    l1["Gated DeltaNet 선형 어텐션 3층"] --> l2["Qwen Sparse Attention 1층"]
    l2 --> moe["MoE<br/>라우팅 전문가 256개 중 8개 + 공유 전문가 1개"]
  end
  dec --> out["텍스트 출력<br/>기본 문맥 1,048,576토큰"]
  mtp["MTP 모듈 약 20억<br/>후속 토큰 초안"] -.-> out
  ng["n-gram 임베딩 약 200억"] -.-> dec
```

활성 파라미터 수는 토큰 처리에 참여하는 가중치 규모를 보여준다. 호스팅에 필요한 메모리에는 전문가 가중치, n-gram 테이블, 문맥 캐시가 함께 영향을 준다. MTP는 여러 후속 토큰을 미리 제안해 생성 속도를 높이는 모듈이다. Qwen은 12월 7일 MTP 모듈을 갱신했고 주 모델 가중치는 그대로 유지했다고 밝혔다. [모델 카드 사양](https://huggingface.co/Qwen/Qwen4-35B-A3B#model-overview) · [vLLM 배포 문서](https://recipes.vllm.ai/Qwen/Qwen4-35B-A3B)

### 용어를 쉽게 풀면

| 용어 | 쉬운 설명 |
| --- | --- |
| 전문가 혼합(MoE) | 직원 256명 가운데 질문마다 8명만 불러 일을 시킨다. 일은 8명이 해도 사무실 자리는 256명분이 필요하다 |
| 선형 어텐션 | 읽은 내용을 크기가 정해진 메모장에 계속 고쳐 적는다. 글이 길어져도 메모장은 커지지 않는다 |
| 희소 어텐션 | 원문을 보관해 두고 필요한 쪽만 찾아 다시 읽는다. 보관 공간은 글 길이만큼 늘어난다 |
| n-gram 임베딩 | 자주 붙어 나오는 토큰 묶음의 뜻을 적어 둔 큰 사전이다. 필요한 줄만 읽는다 |
| MTP | 다음 몇 단어를 미리 짐작해 두고 본체가 맞는지 확인한다 |

40개 층 가운데 글 길이에 따라 저장 공간이 늘어나는 층은 희소 어텐션 10개뿐이다. 문맥 길이별 메모리 계산은 [Qwen4의 100만 토큰 문맥을 다룬 글](261204_1240_Qwen4_35B_A3B_Million_Token_Context.md)의 4장에 정리돼 있다.

## 성능과 벤치마크

Qwen이 강조한 개선 영역은 여러 단계에 걸친 지식 업무와 도구 사용, 프런트엔드·3D·게임처럼 결과물을 직접 확인할 수 있는 코딩이다. 모델 카드의 Work360은 Qwen 자체 평가다. 터미널·코딩·자동화 평가는 Artificial Analysis, APEX-Agents는 Mercor 결과를 인용한다. [Qwen 모델 카드 평가 설명](https://huggingface.co/Qwen/Qwen4-35B-A3B#benchmark-results)

| 외부 평가 | 결과 |
| --- | --- |
| Artificial Analysis Intelligence Index v5.1 | `xhigh` 24점, 추론 끔 14점 |
| Terminal-Bench 4.1 | `xhigh` 21.2% |
| FrontierCode-AA 2.0 | `xhigh` 16.1% |
| AutomationBench-AA | `xhigh` 49.1% |
| MMMU-Pro | `xhigh` 76% |

GeekNews에 인용된 종합 점수 25점은 이전 지표인 v5.0.2의 결과다. 표는 12월 19일 확인한 v5.1과 해당 페이지의 개별 평가를 사용했다. 종합 점수는 지표 버전과 추론 설정을 맞춰 비교해야 한다. 여러 단계 작업에서는 `low`로 각 응답이 빨라져도 재시도가 늘면 작업 전체가 길어질 수 있으므로 완료 시간과 성공률도 함께 보는 편이 적절하다. [GeekNews 원문](https://news.hada.io/topic?id=38350) · [Artificial Analysis 평가](https://artificialanalysis.ai/models/qwen4-35b-a3b) · [Qwen 추론 강도 안내](https://huggingface.co/Qwen/Qwen4-35B-A3B#thinking-control)

## 배포와 도구 호출

| 환경 | 실행 경로와 확인 사항 |
| --- | --- |
| Apple Silicon | LM Studio·MLX로 기존 4비트 체크포인트를 사용할 수 있다. llama.cpp나 Ollama에서는 GGUF를 사용한다. ggml-org의 GGUF는 비전용 `mmproj`와 MTP용 별도 파일을 제공한다. |
| GPU 서버 | Transformers, vLLM, SGLang, TokenSpeed를 지원한다. vLLM 안내에서 GPU 상주 가중치는 FP8 39.7GB, BF16 72.7GB이며, 기본 호스트 RAM 배치의 n-gram 테이블은 각각 20.5GB와 41GB다. 문맥 캐시와 런타임 여유분은 별도로 잡는다. |
| 관리형 API | QwenCloud의 모델 ID는 `qwen4-35b-a3b`다. 현재 모델 페이지에 함수 호출과 구조화 출력이 표시돼 있다. |

Qwen이 권장하는 참조 토크나이저는 제어 토큰과 일반 텍스트를 토큰 ID로 구분한다. 호환용 Jinja 템플릿은 같은 문자열을 만들더라도 다른 토큰 ID를 만들 수 있다. 로컬 런타임을 비교할 때는 일반 응답과 스트리밍 양쪽에서 구조화된 `tool_calls`가 반환되는지, 실행 결과를 모델에 넘겼을 때 후속 답변에 반영되는지 확인할 필요가 있다. [Qwen 토크나이저 문서](https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/README-tokenizer.md) · [Hugging Face 실행 안내](https://huggingface.co/blog/qwen4) · [GGUF 모델 카드](https://huggingface.co/ggml-org/Qwen4-35B-A3B-GGUF) · [vLLM 배포 문서](https://recipes.vllm.ai/Qwen/Qwen4-35B-A3B) · [QwenCloud 모델 페이지](https://www.qwencloud.com/models/qwen4-35b-a3b)

### 도구 호출이 제대로 왔는지 검사하는 코드

도구 호출은 모델이 "이 함수를 이 인자로 실행해 달라"고 보내는 구조화된 요청이다. 스트리밍에서는 이름과 인자가 여러 조각으로 나뉘어 오므로 합친 뒤 검사해야 한다. 다음 코드는 OpenAI 호환 형식의 조각을 합치고 흔한 실패를 구분한다. 서버 없이 만든 예시 데이터로 실행했다.

```python
import json

def merge(chunks):
    """스트리밍 조각을 하나의 tool_calls 목록으로 합친다"""
    calls = {}
    for delta in chunks:
        for part in delta.get("tool_calls") or []:
            call = calls.setdefault(part["index"], {"name": "", "arguments": ""})
            fn = part.get("function", {})
            call["name"] += fn.get("name") or ""
            call["arguments"] += fn.get("arguments") or ""
    return [calls[i] for i in sorted(calls)]

def check(calls, content, tools):
    if not calls:
        return "실패: 구조화된 호출 없음" + (" (본문에 태그 노출)" if "<tool_call>" in (content or "") else "")
    for c in calls:
        if c["name"] not in tools:
            return f"실패: 없는 도구 {c['name']!r}"
        try:
            args = json.loads(c["arguments"])
        except json.JSONDecodeError:
            return "실패: 인자가 JSON이 아님"
        missing = tools[c["name"]] - args.keys()
        if missing:
            return f"실패: 필수 인자 누락 {sorted(missing)}"
    return "통과"

tools = {"read_file": {"path"}}
good = [{"tool_calls": [{"index": 0, "function": {"name": "read_file", "arguments": ""}}]},
        {"tool_calls": [{"index": 0, "function": {"arguments": '{"path": '}}]},
        {"tool_calls": [{"index": 0, "function": {"arguments": '"a.csv"}'}}]}]
print("정상 스트림:", check(merge(good), "", tools))
print("중간에 끊김:", check(merge(good[:2]), "", tools))
print("본문 노출:  ", check([], '<tool_call>{"name": "read_file"}</tool_call>', tools))
```

```text
정상 스트림: 통과
중간에 끊김: 실패: 인자가 JSON이 아님
본문 노출:   실패: 구조화된 호출 없음 (본문에 태그 노출)
```

세 번째 경우는 화면에 호출처럼 보이는 글자가 있어도 프로그램은 실행할 수 없는 상태다. 채팅 템플릿이나 도구 파서가 맞지 않을 때 확인할 항목이다.

## 기존 Mac 실험에서 확인한 범위

- **가중치 용량.** Mac Studio M2 Ultra는 통합 메모리 192GB다. 로컬 MLX 가중치 파일 합계는 4비트 29.93GiB, 8비트 55.77GiB였다. 실행 중 메모리와 문맥 캐시는 별도다. 해당 기록에서 Qwen4 GGUF는 미완료 다운로드 상태였다.
- **도구 호출.** 12월 13일 LM Studio 0.4.31 Build 1과 MLX 4비트에서 일반 응답 3/3, 스트리밍 3/3이 구조화된 도구 호출을 반환했다. OpenCode `/goal`의 CSV 구현 과제는 약 4분 59초에 도구 호출 13건을 완료하고 기본 테스트 8개를 통과했다. 추가 검증에서는 잘못 닫힌 따옴표 처리와 오류 행 번호가 기대와 달랐다. [LM Studio 변경 기록](https://lmstudio.ai/changelog/lmstudio/lmstudio-v0.4.31)
- **긴 문맥.** 같은 실험에서 런타임에 설정된 한도는 1,048,576토큰이었고, 실제 단일 요청에서 가장 긴 입력은 15,507토큰이었다. 실측값은 해당 코딩 과제에서 관측된 범위다.

기존 Mac에서 Qwen4를 비교할 때는 실험한 **MLX 4비트와 LM Studio 조합**을 기준으로 삼을 수 있다. 한국어 응답의 언어 일관성, 구조화된 도구 호출, 긴 입력의 첫 응답 지연과 최종 작업 성공률을 보면 이 환경의 실제 사용성을 판단할 수 있다. 이 보고서의 로컬 수치는 기존 실험 기록을 인용했다.

### 기본 테스트를 통과한 코드가 놓친 것

실험에서 어긋난 항목 하나가 잘못 닫힌 따옴표였다. CSV는 쉼표로 나누면 끝나는 형식처럼 보이지만, 따옴표 안에는 쉼표와 줄바꿈이 들어갈 수 있다. Python 표준 라이브러리의 엄격 모드로 세 경우를 확인하면 다음과 같다. 실험에서 모델이 만든 코드가 아니라 비교 기준을 보여 주는 예제다.

```python
import csv, io

def parse(text):
    try:
        return list(csv.reader(io.StringIO(text, newline=""), strict=True))
    except csv.Error as e:
        return f"오류: {e}"

print(parse('id,memo\n1,"a, b"\n'))        # 따옴표 안의 쉼표
print(parse('id,memo\n1,"줄\n바꿈"\n2,ok\n'))  # 따옴표 안의 줄바꿈
print(parse('id,memo\n1,"닫히지 않음\n'))     # 잘못 닫힌 따옴표
```

```text
[['id', 'memo'], ['1', 'a, b']]
[['id', 'memo'], ['1', '줄\n바꿈'], ['2', 'ok']]
오류: unexpected end of data
```

두 번째 입력은 파일로는 네 줄이지만 데이터로는 머리글과 두 행이다. 그래서 오류를 알릴 때 "파일의 몇 번째 줄"과 "몇 번째 데이터 행" 중 무엇을 뜻하는지 정해야 한다. **모델이 스스로 만든 테스트만 통과했는지, 사람이 따로 준비한 경계 사례도 통과했는지**를 나누어 기록하는 편이 좋다.

## 검토 범위

공개 문서와 기존 실험 기록을 정리했다. 이번에 새로 실행한 것은 본문의 Python 예제 두 개이며, 모델을 다시 불러오거나 벤치마크를 재현하지는 않았다.

## 참고

- [GeekNews 원문](https://news.hada.io/topic?id=38350)
- [Qwen4-35B-A3B 모델 카드](https://huggingface.co/Qwen/Qwen4-35B-A3B)
- [Hugging Face의 Qwen4 소개](https://huggingface.co/blog/qwen4)
- [Qwen4 공식 저장소](https://github.com/QwenLM/Qwen4)
- [vLLM 배포 문서](https://recipes.vllm.ai/Qwen/Qwen4-35B-A3B)
- [Artificial Analysis 평가](https://artificialanalysis.ai/models/qwen4-35b-a3b)
- [Python `csv` 모듈 문서](https://docs.python.org/3/library/csv.html)
