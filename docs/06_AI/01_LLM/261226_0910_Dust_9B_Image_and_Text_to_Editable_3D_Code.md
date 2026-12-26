# Dust 9B: 사진이나 설명을 "고칠 수 있는 3D 코드"로 바꾸는 모델

### Sandflow의 Dust 9B는 사진 1~4장이나 글 설명을 받아 3D 메시가 아니라 **Python 프로그램**을 출력한다. 프로그램을 실행하면 물체가 만들어지고, 숫자 하나를 바꾸면 서랍 폭이나 구멍 간격이 달라진 새 버전이 나온다. 가중치는 공개됐지만 비상업(CC BY-NC 4.0) 조건이다.

이 글은 2026년 12월 26일 09:10 KST에 게시된 [GeekNews 토픽](https://news.hada.io/topic?id=39709)의 주제를 [모델 카드](https://huggingface.co/Sandflow/dust-research-v1-9b), [논문](https://arxiv.org/abs/2612.20963), [보도자료](https://sandflow.ai/press/dust-9b/), [Sand3D 저장소](https://github.com/Sandflow-ai/sand3d)로 확인해 정리했다.

![입력 사진의 소화전이 프로그램을 거쳐 3D 모델이 되는 과정과, 식물·탈것·CAD 부품 등 생성 예시 모음](https://huggingface.co/Sandflow/dust-research-v1-9b/resolve/main/assets/banner.webp)

*입력 → 프로그램 → 결과물. 출처: [Sandflow 모델 카드](https://huggingface.co/Sandflow/dust-research-v1-9b). 입력란에는 생성 이미지라고 표시돼 있다.*

## 1. 날짜순 정리 (KST)

| 시각 | 일어난 일 |
| --- | --- |
| 2026-11-03 17:23 | [`sand3d` 저장소](https://github.com/Sandflow-ai/sand3d) 생성 |
| 2026-11-05 | [10만 개 3D 코드 데이터셋 발표](https://sandflow.ai/press/3d-as-code-dataset/) |
| 2026-11-24 | [Sand3D 1.7.0과 유기물 에셋 1만 개](https://sandflow.ai/press/sand3d-organic/) |
| 2026-12-14 01:54 | [논문 v1](https://arxiv.org/abs/2612.20963) |
| 2026-12-15 | [Dust 2B·4B·9B 발표](https://sandflow.ai/press/dust-9b/) (보도자료에는 시각 없음) |
| 2026-12-19 01:45 | [Sand3D 1.8.0](https://github.com/Sandflow-ai/sand3d/releases) |
| 2026-12-26 09:10 | GeekNews 소개 |

```mermaid
timeline
  title Sand3D에서 Dust까지 (2026)
  11월 : sand3d 저장소 : 10만 개 데이터셋 : Sand3D 1.7
  12월 중순 : 논문 : Dust 2B 4B 9B 발표 : Sand3D 1.8
  12월 26일 : GeekNews 소개
```

Sandflow는 프랑스 리옹에 있으며 이전 이름은 Chat3D다.

## 2. 왜 "코드"인가

3D 생성 AI는 흔히 **메시**(삼각형 덩어리)를 만든다. 보기에는 좋아도 "다리 길이만 3cm 늘려"가 어렵다. 코드로 만들면 다르다.

| 비교 | 메시 출력 | 코드 출력 |
| --- | --- | --- |
| 수정 | 정점을 직접 편집 | 매개변수 숫자 변경 |
| 부품 | 한 덩어리인 경우가 많음 | 부품이 함수로 나뉨 |
| 치수 | 비율만 맞는 경우가 많음 | mm 단위 지정 |
| 움직임 | 별도 리깅 | 경첩·슬라이더 선언 |
| 약점 | 편집성 | 코드 실행 위험, 생물 표현 |

요리에 비유하면 메시는 **완성된 음식 사진**, 코드는 **조리법**이다. 조리법이 있으면 간을 바꿔 다시 만들 수 있다.

### 2.1 설치 없이 원리만 확인하기

코드가 곧 모양이라는 말은 순수 Python으로도 확인할 수 있다. 다음은 판 하나를 삼각형으로 만들고 부피를 계산하는 예제다. Sand3D의 코드가 아니다.

```python
def plate(w=80, d=40, t=6):
    """직육면체를 삼각형 12개로 만든다 (단위 mm)"""
    v = [(x, y, z) for z in (0, t) for y in (0, d) for x in (0, w)]
    quads = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4),
             (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    return v, [tri for a, b, c, e in quads for tri in ((a, b, c), (a, c, e))]

def volume(vertices, triangles):
    total = 0
    for i, j, k in triangles:
        (a, b, c), (d, e, f), (g, h, m) = vertices[i], vertices[j], vertices[k]
        total += a * (e * m - f * h) - b * (d * m - f * g) + c * (d * h - e * g)
    return total / 6

def closed(triangles):
    """모든 모서리가 서로 반대 방향으로 한 번씩 쓰였는가"""
    edges = [(t[i], t[(i + 1) % 3]) for t in triangles for i in range(3)]
    return len(set(edges)) == len(edges) and all((b, a) in edges for a, b in edges)

for size in ({}, {"w": 120}, {"t": 10}):
    v, tri = plate(**size)
    print(size or "기본", f"정점 {len(v)} 삼각형 {len(tri)} 닫힘 {closed(tri)} 부피 {volume(v, tri):,.0f} mm³")
```

```text
기본 정점 8 삼각형 12 닫힘 True 부피 19,200 mm³
{'w': 120} 정점 8 삼각형 12 닫힘 True 부피 28,800 mm³
{'t': 10} 정점 8 삼각형 12 닫힘 True 부피 32,000 mm³
```

폭을 80에서 120으로 바꾸자 부피도 정확히 1.5배가 됐다. "닫힘"은 표면에 구멍이 없다는 검사로, 3D 프린터용 파일에서 중요하다. 메시 파일만 받았다면 정점 8개 가운데 어느 것을 옮겨야 하는지부터 찾아야 한다. 이처럼 코드로 된 결과물은 **치수와 부피를 자동으로 검사하기도 쉽다.**

```mermaid
flowchart LR
  A["사진 1~4장 또는 설명"] --> B["Dust"]
  H["JSON 헤더<br/>form, joints, 치수"] --> B
  B --> C["Sand3D Python 프로그램"]
  C --> D["격리 환경에서 실행"]
  D --> E["GLB, URDF, USD, IFC, OBJ, STL"]
  C -.->|"숫자 수정"| D
```

## 3. Sand3D 언어

Blender의 Python 모듈 `bpy` 위에 정해진 동사(윤곽, 입체, 편집, 배치, 조립)를 얹은 언어다. 부품은 이름 붙은 면이나 좌표계를 기준으로 놓는다. 잘못된 호출은 어느 연산인지 알려 주는 오류를 내거나, 지나치게 큰 반지름처럼 경고와 함께 보정한다.

```python
import sand3d as s3d

def bracket(w=80, d=40, t=6, hole_d=6.6, pitch=50):
    plate = s3d.extrude("plate", s3d.rect(w, d, r=4), t)
    s3d.hole(plate, hole_d, on=s3d.grid(2, 1, pitch, 0))
    s3d.fillet(plate, 1, edges="top")
    return plate

s3d.export(bracket(), "bracket.glb")
```

판을 돌출하고, 구멍 두 개를 50mm 간격으로 뚫고, 위쪽 모서리를 둥글린다. `bracket(w=120, pitch=90)`처럼 부르면 새 치수의 부품이 된다.

![세탁기를 캐비닛, 드럼, 문, 서랍, 다이얼로 나눈 부품 트리와 관절 범위](https://raw.githubusercontent.com/Sandflow-ai/sand3d/main/docs/readme/washer.png)

*부품 트리와 관절. 출처: [Sand3D 저장소](https://github.com/Sandflow-ai/sand3d).*

같은 CAD 부품(10,353개)을 표현하는 토큰 중앙값은 Sand3D 347, CadQuery 456(1.26배), bpy 982(2.79배)였다. 짧은 표현은 모델이 만들어야 할 글자가 적다는 뜻이다.

## 4. 어떻게 학습했나

Qwen3.5-9B를 바탕으로 추가 학습했고 구조는 같다. 학습 코퍼스는 프로그램 116,151개이며, 각 프로그램은 강력한 LLM 에이전트가 작성해 **실행하고 결과를 보고 고친** 것이다.

1. **지도 학습(SFT):** 예제 2,678,400개, 비전 인코더 고정.
2. **강화 학습(RL):** GRPO 변형으로 57,338개 프롬프트. 실패한 프로그램은 같은 묶음에서 성공한 것 중 가장 낮은 보상보다 0.2 낮게 처리.

보상의 뼈대는 "바보 같은 기준선(상자·원통)보다 얼마나 나은가"다.

$$
\nu(x;x_0)=\frac{x-x_0}{1-x_0}, \qquad
b=w_d\max(\nu(D;D_0),-1)+(1-w_d)\max(\nu(F;F_0),0)
$$

$$
r=\Phi_y(s)-\omega, \qquad s=\min(b,\ \kappa b)
$$

$D$는 DINOv2 외형 유사도, $F$는 표면 F1, $D_0, F_0$는 단순 상자·원통의 점수다. $\kappa$는 크기가 틀리면 0까지 줄어드는 계수, $\Phi$는 공중에 뜬 부품을 깎는 함수, $\omega$는 실행 경고 벌점이다. 글 입력은 $b$ 대신 판정 모델의 "예" 확률을 쓴다. 논문은 $w_d$ 값 등 일부 설정을 밝히지 않았고 보상 항목별 제거 실험도 없다.

기준선을 빼는 이유는 숫자를 넣어 보면 알 수 있다.

```python
def nu(x, x0):
    return (x - x0) / (1 - x0)

def base(D, D0, F, F0, w):
    return w * max(nu(D, D0), -1) + (1 - w) * max(nu(F, F0), 0)

w = 0.5   # 논문이 밝히지 않아 임의로 정한 값
print("상자와 똑같은 결과:", round(base(0.60, 0.60, 0.30, 0.30, w), 3))
print("절반쯤 개선:      ", round(base(0.80, 0.60, 0.65, 0.30, w), 3))
print("완벽한 결과:      ", round(base(1.00, 0.60, 1.00, 0.30, w), 3))
print("쉬운 물체, 같은 점수:", round(base(0.80, 0.75, 0.65, 0.60, w), 3))
```

```text
상자와 똑같은 결과: 0.0
절반쯤 개선:       0.5
완벽한 결과:       1.0
쉬운 물체, 같은 점수: 0.163
```

상자 하나로도 비슷해 보이는 물체라면 같은 점수를 받아도 보상이 작다. 쉬운 문제에서 상자만 내놓고 점수를 얻는 요령을 막는 장치다. 여기서는 $b$만 계산했으며 입력 점수와 $w_d=0.5$는 임의로 정했다.

RL의 효과는 실행 성공률에서 가장 뚜렷했다(9B, 3DCodeBench): 기반 모델 0.024 → SFT 0.700 → RL 0.995.

## 5. 성능

아래는 정렬·정규화 후의 표면 F-점수(rigid F1)다. 절대 크기 정확도가 아니며 **모두 Sandflow가 실행하거나 다시 채점한 값**이다.

| 모델 | 3DCodeBench (210) | CADBench (1,500) | Sand3D-Bench (600) |
| --- | ---: | ---: | ---: |
| GPT-6.2 Sol | 0.537 | 0.959 | 0.717 |
| Claude Opus 5.5 | 0.485 | 0.777 | 0.625 |
| **Dust 9B** | 0.475 | 0.712 | 0.666 |
| Dust 4B | 0.467 | 0.694 | 0.663 |
| Dust 2B | 0.452 | 0.686 | 0.627 |
| Kimi K3.1 Pro | 0.438 | 0.509 | 0.581 |

"대형 모델과 비슷하다"는 말은 **범위를 좁혀** 읽어야 한다.

- 3DCodeBench 형상에서는 비슷하지만 CADBench는 Opus 5.5가 앞서고 GPT-6.2 Sol이 모두에서 가장 높다.
- Sand3D-Bench는 학습 파이프라인이 만든 분포 안의 시험이다.
- 비교 대상은 낮은 추론 설정으로 돌렸다.
- 9B가 항상 최고는 아니다. CADBench IoU는 4B 0.540, 9B 0.507이다.
- 독립 재현 결과는 찾지 못했다.

2B로 한 통제 실험에서 CAD 부품의 빌드 성공률은 Sand3D 94.0%, bpy 95.0%, CadQuery 70.2%였다. 함께 성공한 부품의 IoU 이득은 +0.034~0.039로 작았다. 계획을 먼저 쓰는 코드 스타일은 빌드율 55.4%, 나중에 쓰면 48.5%였다.

## 6. 써 보기

GPU 메모리는 모델 카드 기준 9B 40GB(2B·4B 24GB)다. [ComfyUI 노드](https://github.com/Sandflow-ai/comfyui-dust)의 int8 양자화본은 12GB 이상(RTX 30 이후)에서 돌며, 시스템 RAM 32GB가 필요하고 macOS는 시험되지 않았다.

프롬프트는 고정된 시스템 문장 `You are a Sandflow 3D model.` 다음에 한 줄 JSON 헤더, 빈 줄, 입력 순서다.

```json
{"task":"generate","lang":"sand3d","version":"1.x.x","form":"parts","joints":false}
```

| 키 | 뜻 |
| --- | --- |
| `form` | `parts`: 부품별 함수 / `flat`: CAD 특징 트리처럼 하나의 입체 |
| `joints` | 경첩·슬라이더 선언 여부 |
| `bbox`, `largest_dimension` | 크기 지정(mm, z가 위). 둘 중 하나만 |

이미지는 흰 배경에 합성하고 가로×세로 512² 이하, 변은 32의 배수로 맞춘다. 탐욕 디코딩(`temperature=0`), `max_tokens=15000`이 권장 값이다.

```bash
pip install bpy==5.2.5 "sand3d @ git+https://github.com/Sandflow-ai/sand3d@v1.7.0"
```

Python 3.13을 쓴다. 최신은 1.8.0이지만 카드가 **1.7 고정**을 안내한다.

> **주의: 모델이 쓴 코드를 그대로 `exec`하지 않는다.** 결과물은 임의의 Python이 될 수 있다. 파일·네트워크·프로세스 접근을 막은 컨테이너나 샌드박스에서 실행한다. ComfyUI 노드는 리눅스에서 bubblewrap 샌드박스를 쓰지만 Blender 자체의 결함까지 막아 주지는 않는다고 밝힌다.

## 7. 한계와 라이선스

- 동물·생물·사람은 대상이 아니다.
- 실행 결과를 보고 고치는 추론 루프가 없어, 일부 부품이 잘못된 위치에 붙는다.
- 큰 조립품과 복잡한 배경 사진에서 실패가 늘고, 몇 %의 프로그램은 실행되지 않는다.
- 색과 재질은 있지만 이미지 텍스처는 없다.
- 제조에 쓰려면 치수와 강도를 반드시 검증한다.

**라이선스:** 가중치는 **CC BY-NC 4.0**, Sand3D와 ComfyUI 코드는 Apache-2.0, 기반 Qwen은 Apache-2.0이다. 저자는 상업용 게임 에셋 제작은 이 라이선스만으로는 허용되지 않으며, 인디 개발자에게는 요청 시 서면 허가를 주겠다고 답했다. [HF 토론](https://huggingface.co/Sandflow/dust-research-v1-9b/discussions/2) 회사 업무에 쓰기 전에 법무 검토가 필요하다.

## 8. 어디에 맞나

| 잘 맞는 곳 | 맞지 않는 곳 |
| --- | --- |
| 가구·기계·소품의 초안과 변형 | 캐릭터, 생물 |
| 로봇 시뮬레이션용 관절 물체 | 사진 수준의 표면 질감 |
| CAD 형상의 빠른 시안 | 검증 없는 제조 도면 |
| 연구·학습 | 허가 없는 상업 서비스 |

Hugging Face 토론에서는 확산 모델 기반 3D 생성기가 더 낫고 라이선스도 자유롭다는 의견과, 모듈형·각진 물체에는 코드 생성이 편하다는 반론이 있었다(이용자 의견).

## 검토 범위

2026년 12월 26일에 모델 카드, 논문 본문 7장까지와 부록 일부, 보도자료, 저장소를 확인했다. 모델을 내려받거나 생성 코드를 실행하지 않았고 Sand3D 예시도 실행하지 않았다. 2.1절과 4장의 순수 Python 예제 두 개만 실행해 출력을 확인했다. GeekNews 본문과 댓글은 자동 접근이 차단돼 공식 피드의 제목·게시 시각·앞부분만 확인했다.

## 참고

- [GeekNews · Dust 9B](https://news.hada.io/topic?id=39709)
- [Sandflow/dust-research-v1-9b](https://huggingface.co/Sandflow/dust-research-v1-9b)
- [arXiv 2612.20963](https://arxiv.org/abs/2612.20963)
- [Sandflow 보도자료](https://sandflow.ai/press/dust-9b/)
- [Sandflow-ai/sand3d](https://github.com/Sandflow-ai/sand3d)
- [Sandflow-ai/comfyui-dust](https://github.com/Sandflow-ai/comfyui-dust)
- [Sandflow-ai/sandflow-evals](https://github.com/Sandflow-ai/sandflow-evals)
