# Google GNM: 숫자 몇백 개로 움직이는 3D 사람, 머리에서 전신까지

### Google이 공개한 GNM(Generative aNthropometric Model, "genome"으로 읽는다)은 숫자 벡터를 넣으면 3D 인체 메시가 나오는 모델이다. 정교한 머리 모델, 사진·영상에서 그 숫자를 추정하는 예측 모델, 전신 모델 미리보기까지 Apache-2.0 저장소에 올라왔다.

이 글은 2026년 12월 26일 10:30 KST에 올라온 [GeekNews 토픽](https://news.hada.io/topic?id=39716)에서 출발해 [프로젝트 사이트](https://google.github.io/GNM/), [GitHub 저장소](https://github.com/google/GNM), [기술 보고서](https://arxiv.org/abs/2607.23687), 모델 카드를 확인해 정리했다.

![한 대의 카메라 영상에서 729개 랜드마크를 찾고, 초기값을 회귀한 뒤 시간축 피팅으로 3D 머리를 얻는 과정](https://google.github.io/GNM/assets/media/cards/gnm-prediction.png)

*GNM Prediction 소개 그림. 출처: [GNM 프로젝트 사이트](https://google.github.io/GNM/).*

## 1. 날짜순 정리 (KST)

| 시각 | 일어난 일 | 근거 |
| --- | --- | --- |
| 2026-03-23 23:54 | GitHub 저장소 생성 (공개 시각과는 다를 수 있다) | [저장소 API](https://api.github.com/repos/google/GNM) |
| 2026-06-01 19:29 | 기록에 남은 가장 이른 커밋 | [저장소](https://github.com/google/GNM) |
| 2026-07-26 23:34 | 머리 모델 기술 보고서 v1 arXiv 제출 | [arXiv](https://arxiv.org/abs/2607.23687) |
| 2026-09-11 18:15 | 보고서 v3 | 같은 곳 |
| 2026-12-18 02:29 | GNM Head Prediction 공개 커밋 | [저장소](https://github.com/google/GNM) |
| 2026-12-22 05:41 | Hacker News 등록 | [HN](https://news.ycombinator.com/item?id=50997015) |
| 2026-12-22 07:02~07:21 | 전신 모델 미리보기 추가·배포 | [저장소](https://github.com/google/GNM), [BODY](https://google.github.io/GNM/body/) |
| 2026-12-26 10:30 | GeekNews 소개 | [GeekNews](https://news.hada.io/topic?id=39716) |

```mermaid
timeline
  title GNM 공개 흐름 (2026, KST)
  3월 : GitHub 저장소 생성
  7월 : 머리 모델 기술 보고서 v1
  9월 : 보고서 v3
  12월 18일 : 사진과 영상에서 추정하는 Prediction 공개
  12월 22일 : 전신 모델 미리보기
  12월 26일 : GeekNews 소개
```

## 2. 먼저 개념: 파라메트릭 3D 모델이란

3D 캐릭터의 점 수만 개를 사람이 하나씩 옮기는 대신, **"누구인가", "어떤 표정인가", "어떤 자세인가"를 나타내는 슬라이더 값**으로 전체를 만드는 방식이다. 슬라이더를 바꾸면 점들이 함께 움직인다.

이 계열은 1999년 Blanz와 Vetter의 3D Morphable Model에서 시작해 Basel Face Model(2009), FLAME(2017) 등으로 이어졌다. [기술 보고서 2장](https://arxiv.org/html/2607.23687v3)

이미지·영상 생성 AI와 다른 점은 결과물이 **픽셀이 아니라 편집할 수 있는 3D 메시**라는 것이다. 카메라를 돌려도 같은 사람이고, 표정만 바꿀 수 있다. 대신 GNM은 모양만 만들며 머리카락, 옷, 피부색 텍스처는 포함하지 않는다.

## 3. GNM Head

| 항목 | 값 |
| --- | --- |
| 정점 | 17,821개 (피부, 안구, 위아래 치아와 잇몸, 혀) |
| 관절 | 4개 (목, 머리, 양쪽 눈) |
| 신원(identity) 계수 | 253 = 머리·피부 170 + 치아 80 + 안구 3 |
| 표정(expression) 계수 | 383 = 왼눈 100 + 오른눈 100 + 얼굴 아래 150 + 혀 32 + 동공 1 |
| 일반적인 계수 범위 | −3 ~ +3 |

턱에는 **별도 관절이 없다.** 턱 움직임은 표정 기저 안에 들어 있다. [README](https://github.com/google/GNM/blob/main/gnm/shape/README_HEAD.md)

### 3.1 수식으로 보면

중립 평균 얼굴 $T$에 신원 기저 $I_i$와 표정 기저 $E_j$를 가중합한다.

$$
V_B = T + \sum_{i=1}^{|\beta|}\beta_i I_i + \sum_{j=1}^{|\phi|}\phi_j E_j
$$

관절 위치는 신원에 따라 움직인다.

$$
J_B = J + \sum_{i=1}^{|\beta|}\beta_i Q_i
$$

마지막으로 선형 블렌드 스키닝(LBS)으로 자세를 입힌다. 각 정점은 여러 관절 변환의 가중 평균을 따라간다.

$$
v_i = \sum_{k=1}^{K} \mathcal{H}^{-1}\negthinspace \left(W_{k,i}\thinspace X_k\thinspace \mathcal{H}(V_{B,i})\right)
$$

$\beta$는 신원, $\phi$는 표정 계수, $X_k$는 관절 변환, $W$는 스키닝 가중치, $\mathcal{H}$는 동차 좌표 변환이다. $T, I, E, Q$는 데이터에서 학습하고, $W$와 관절 연결 구조는 아티스트가 설계했다. 모든 값이 0이면 중립 표정이 된다.

표정 기저는 얼굴 영역 마스크로 나눠 만들었다. 입을 벌렸는데 윙크가 함께 일어나는 식의 결합을 막기 위해서다.

![얼굴을 왼눈, 오른눈, 아래 얼굴 등으로 나눈 표정 영역 마스크](https://google.github.io/GNM/head/assets/sec4/expression_region_masks.png)

*표정 영역 마스크. 출처: [GNM Head 페이지](https://google.github.io/GNM/head/).*

#### 작은 숫자로 따라가 보기

점 하나만 가지고도 두 단계를 확인할 수 있다. 다음은 설치가 필요 없는 Python 예제이며 GNM의 코드나 데이터가 아니다.

```python
import math

def rot_x(p, deg):
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    x, y, z = p
    return (x, c * y - s * z, s * y + c * z)

def add(p, *terms):
    return tuple(a + sum(w * d[i] for w, d in terms) for i, a in enumerate(p))

def skin(p, weights, transforms):
    """각 관절이 옮긴 위치를 가중 평균한다"""
    moved = [f(p) for f in transforms]
    return tuple(sum(w * m[i] for w, m in zip(weights, moved)) for i in range(3))

# 1. 슬라이더: 평균 모양 + 계수 x 변화 방향
mean, wide, smile = (3.0, 0.0, 0.0), (1.0, 0.0, 0.0), (0.0, 0.5, 0.0)
print("계수 0:", mean, " 폭 +1, 미소 +2:", add(mean, (1, wide), (2, smile)))

# 2. 팔뚝 비틀기: x축이 팔 방향, 반지름 1인 표면의 점
for twist in (0, 90, 150, 180):
    p = skin((0.0, 1.0, 0.0), (0.5, 0.5), (lambda q: q, lambda q: rot_x(q, twist)))
    half = skin((0.0, 1.0, 0.0), (0.0, 1.0), (lambda q: q, lambda q: rot_x(q, twist / 2)))
    r = lambda q: math.hypot(q[1], q[2])
    print(f"비틀기 {twist:>3}도  두 관절 평균 반지름 {r(p):.2f}  중간 보조 관절 {r(half):.2f}")
```

```text
계수 0: (3.0, 0.0, 0.0)  폭 +1, 미소 +2: (4.0, 1.0, 0.0)
비틀기   0도  두 관절 평균 반지름 1.00  중간 보조 관절 1.00
비틀기  90도  두 관절 평균 반지름 0.71  중간 보조 관절 1.00
비틀기 150도  두 관절 평균 반지름 0.26  중간 보조 관절 1.00
비틀기 180도  두 관절 평균 반지름 0.00  중간 보조 관절 1.00
```

첫 줄은 슬라이더의 원리다. 평균 위치에 변화 방향을 더하면 된다. 아래 네 줄은 선형 블렌드 스키닝의 잘 알려진 약점이다. 팔뚝을 180도 비틀면 양쪽 관절이 옮긴 위치가 정반대가 되어, 평균을 내면 반지름이 0으로 쪼그라든다. 사탕 포장지의 꼬인 부분과 같다.

중간에 절반만 도는 관절을 하나 더 두면 반지름이 유지된다. 5장의 GNM Body가 **비틀림 보조 관절 24개**를 넣은 이유가 여기에 있다.

### 3.2 데이터

- 카메라 22대(6144×4096)와 조명 14개로 촬영. 약 5,000명, 약 15만 개의 표정 표본.
- 정합은 Mitsuba의 미분 가능 렌더링으로 RGB, 법선, 의미 분할, 랜드마크 오차를 줄이는 방식.
- 머리카락에 가려진 두개골은 아티스트가 만든 머리 200개로 추정.
- 치아는 절차적으로 만든 합성 형상 5,000개, 혀는 약 2,500개 표본.
- 성별: 남 41%, 여 36%, 비공개 23%. 연령은 15세부터이며 25~34세가 34%로 가장 많다.
- 인종 분류: 백인 38, 동아시아 24, 남아시아 14, 흑인 8, 히스패닉 7, 중동 4, 동남아 3, 기타 3 (%).

### 3.3 Semantic Sampler

"50대 여성의 놀란 얼굴"처럼 속성으로 뽑고 싶을 때 쓰는 조건부 VAE 두 개다. 신원 조건은 성별 2종과 인종 4종, 표정 조건은 20종이며, "기쁨 70% + 놀람 30%"처럼 섞을 수 있다. 연령은 조건에 없다. 12K 표본으로 학습했다. 저자들은 이분법 성별과 4개 인종 분류가 전 세계의 다양성을 대표하지 않는다고 밝힌다.

## 4. 사진·영상에서 3D로: GNM Prediction

```mermaid
flowchart LR
  A["이미지 또는 영상"] --> B["GLR<br/>2D 랜드마크 729개와 불확실성"]
  A --> C["GMR<br/>신원, 표정, 자세 초기값"]
  B --> D["JAX Fitter<br/>최적화"]
  C --> D
  D --> E["GNM Head 3D 메시"]
  E --> F["OpenXR Mapper<br/>블렌드셰이프 68개"]
  F --> G["아바타 리그"]
```

| 모델 | 구조 | 입력 | 크기 | 출력 |
| --- | --- | --- | --- | --- |
| GLR large | ViT-L | 448² | 약 1.6GB | 랜드마크 729개(얼굴 663 + 혀 66) |
| GLR small | ViT Edge XXS | 448² | 약 33MB | 같음 |
| GMR | ViT-L + cross-attention | 252² | 약 1.9GB | 신원 253, 표정 383, 회전, 이동 |
| OpenXR Mapper | MLP | 383 | 약 2.6MB | 0~1 값 68개 |

Fitter는 네 가지 오차의 합을 줄인다.

$$
E_{total}=w_{lan}E_{lan}+w_{prior}E_{prior}+w_{anat}E_{anat}+w_{temp}E_{temp}
$$

랜드마크 재투영 오차($lan$), 계수가 비정상적으로 커지지 않게 하는 사전 항($prior$), 메시가 스스로를 뚫지 않게 하는 해부학 항($anat$), 영상의 떨림을 줄이는 시간 항($temp$)이다. 사진 한 장, 같은 사람의 여러 장, 서로 다른 사진 묶음, 영상의 네 가지 시나리오를 지원한다. [README](https://github.com/google/GNM/blob/main/gnm/prediction/README.md)

![입력 영상이 GLR과 GMR을 거쳐 Fitter와 OpenXR Mapper로 이어지는 구성도](https://raw.githubusercontent.com/google/GNM/main/gnm/prediction/assets/pipeline.png)

*예측 파이프라인. 출처: [GNM 저장소](https://github.com/google/GNM) (Apache-2.0).*

68개 출력은 `XR_ANDROID_face_tracking` 형식의 블렌드셰이프다. 시선 방향 8개 채널은 신경망이 0으로 내며, 양쪽 눈 관절의 회전을 함께 넘겨야 채워진다.

## 5. GNM Body 미리보기

| 항목 | 값 |
| --- | --- |
| 메시 | 정점 37,105개, 사각면 37,000 / 삼각형 74,000 |
| 기본 자세 | 키 1.708m의 A-pose |
| 제어 자유도 | 930 = 신원 352 + 표정 383 + 자세 195 |
| 자세 195 | 제어 관절 64개 × 3 + 이동 3 |
| 보조 관절 | 비틀림 보조 24개 (팔을 돌릴 때 사탕 포장지처럼 꺾이는 현상 완화) |

신원 352개는 **골격 61개와 표면 291개로 분리**돼 있다. 살집을 바꿔도 눈을 제외한 관절 위치는 변하지 않는다. 골격 스케일 $s$는 뼈 길이를 대략 $\text{template}\times(1+s)$로 바꾼다. 신경망 층이나 학습된 자세 보정은 아직 없으며 이후 추가할 계획이다. [README](https://github.com/google/GNM/blob/main/gnm/shape/README_BODY.md)

![체형이 서로 다른 전신 메시가 자세를 바꾸는 애니메이션](https://raw.githubusercontent.com/google/GNM/main/gnm/shape/assets/readme/gnm_body_demo.gif)

*GNM Body 데모. 출처: [GNM 저장소](https://github.com/google/GNM).*

주의할 점이 있다. **표정 벡터는 Head와 Body 사이에 옮길 수 있지만 신원 벡터는 안 된다**(253과 352로 의미가 다르다). v4 Head는 월드 정렬, Body는 뼈 정렬 회전축을 쓰므로 회전값을 재사용하기 전에 `gnm.rotation_frame`을 확인한다. 또 사진에서 자동으로 복원하는 예측 모델은 **머리만** 있다.

## 6. 직접 써 보기

Python 3.12 이상이 필요하다.

```bash
git clone https://github.com/google/gnm.git && cd gnm
pip install -e .                 # 핵심 (NumPy + TensorFlow)
pip install -e ".[predict-all]"  # 예측 + Mitsuba
```

가상환경에서 설치하고, 코드와 가중치의 출처를 확인한 뒤 실행하는 것이 좋다. 가중치는 처음 쓸 때 내려받아 `~/.cache/gnm/`에 저장한다.

```python
from gnm.shape import gnm_numpy
import numpy as np, trimesh

gnm = gnm_numpy.GNM.from_remote(version=gnm_numpy.GNMMajorVersion.V4,
                                variant=gnm_numpy.GNMVariant.BODY)  # 또는 .HEAD
vertices = gnm(identity=np.zeros(gnm.identity_dim),
               expression=np.zeros(gnm.expression_dim),
               rotations=np.zeros((gnm.num_joints, 3)),
               translation=np.zeros((3,)))
trimesh.Trimesh(vertices=vertices, faces=gnm.triangles,
                process=False).export("gnm.obj")
```

모든 값을 0으로 두면 기준 메시가 `gnm.obj`로 저장된다. `identity`나 `expression`의 몇 칸을 1이나 −1로 바꿔 보면 슬라이더의 의미를 감으로 익힐 수 있다.

## 7. 성능 수치와 읽는 법

아래는 모두 Google이 보고한 값이며 독립 재현 결과는 찾지 못했다.

**머리 모델의 표현력** (FLAME과 비교, 스캔-메시 거리 mm, 낮을수록 좋음)

| 시험 | FLAME 평균 | GNM 평균 | GNM 중앙값 |
| --- | ---: | ---: | ---: |
| 보류 스캔 15,000개 | 0.968~0.971 | 0.748 | 0.623 |
| 합성 단일 이미지 2,000장 | 2.172 | 1.683 | 1.589 |

평균 오차는 두 시험 모두 약 23% 낮다(이 글의 계산). 다만 두 번째 시험의 **표준편차는 GNM 0.591, FLAME 0.458로 GNM이 더 컸다.**

**예측 모델:** 149명, 52,283프레임의 스튜디오 시험에서 GLR 2D 평균 오차는 large 약 1.8px, small 약 2.4px, GMR의 3D 정점 오차는 6.00mm(중립 자세 기준 3.06mm)다. [GLR 카드](https://github.com/google/GNM/blob/main/gnm/prediction/models/cards/glr_head_v4_0.md), [GMR 카드](https://github.com/google/GNM/blob/main/gnm/prediction/models/cards/gmr_head_v4_0.md)

읽을 때 주의할 점은 다음과 같다.

- 시험 스캔은 GNM 파이프라인으로 GNM 형식에 정합했고 FLAME은 추가 매핑이 필요했다. GNM에 유리할 수 있다.
- 합성 시험은 정답 랜드마크를 준 것이어서 실제 사진의 전 과정 정확도가 아니다.
- 보고서의 랜드마크는 약 600개, 공개 모델은 729개다. 보고서 실험과 공개 예측기는 같지 않다.
- 지연 시간이 공개된 것은 작은 Mapper(중앙값 0.046ms)뿐이다. 전체 파이프라인의 실시간성을 뜻하지 않는다.
- **Prediction 페이지의 데모 이미지와 영상은 생성 AI(Nano Banana 3, Gemini Omni)로 만든 것**이라고 적혀 있다. 실제 촬영 영상의 결과가 아니다. [Prediction 페이지](https://google.github.io/GNM/prediction/index.html)

## 8. 한계와 윤리

- 머리카락, 옷, 장신구, 피부 반사색이 없다.
- 크게 굽힌 자세에서는 부피가 줄거나 메시가 서로 뚫을 수 있다.
- Body 학습 집단은 주로 북미·유럽 성인이라고 전신 모델 문서가 밝힌다. GeekNews 요약은 이를 전체에 대한 말처럼 적었지만 원문은 Body에 관한 설명이다.
- 생체 식별, 감시, 의료 진단은 모델 카드의 사용 범위 밖이다.
- Apache-2.0은 저작권 조건이다. 사람 얼굴을 처리하는 서비스의 개인정보 보호 의무는 따로 검토해야 한다.

Hacker News에서는 얼굴 생체 인증 우회에 악용될 수 있다는 우려, MediaPipe보다 낫겠다는 기대, 데모의 턱·치아 움직임이 어색하다는 평이 나왔다. 모두 이용자 의견이며 검증된 내용은 아니다. [HN 토론](https://news.ycombinator.com/item?id=50997015)

## 9. 어디에 쓸 수 있나

| 분야 | 활용 | 지금의 빈틈 |
| --- | --- | --- |
| 게임·아바타 | 표정 리타게팅, 캐릭터 체형 생성 | 머리카락·옷·텍스처는 따로 |
| XR | 단일 카메라 얼굴 추적을 블렌드셰이프로 | 기기에서의 전체 지연 시간 미공개 |
| 생성 AI | 자세와 비율의 3D 가이드 | 사실적 외형은 별도 모델 |
| 연구 | 합성 데이터 생성, 인체 형상 분석 | 인구 집단 대표성 |

## 검토 범위

2026년 12월 26일에 공개 문서, 저장소, 보고서 v3, 모델 카드를 확인했다. GNM 코드를 실행하거나 가중치를 내려받지 않았고, 3.1절의 Python 예제만 실행했다. 3D 데모도 직접 조작하지 않았다. 예측 모델의 기술 보고서는 "출시 예정"이다. 표정 계수 수는 보고서 표에는 382, 코드와 사이트에는 383으로 적혀 있어 이 글은 공개 코드 기준인 383을 썼다.

## 참고

- [GeekNews · Google GNM](https://news.hada.io/topic?id=39716)
- [GNM 프로젝트 사이트](https://google.github.io/GNM/)
- [google/GNM 저장소](https://github.com/google/GNM)
- [arXiv 2607.23687 · GNM Head 기술 보고서](https://arxiv.org/abs/2607.23687)
- [Hacker News 토론](https://news.ycombinator.com/item?id=50997015)
