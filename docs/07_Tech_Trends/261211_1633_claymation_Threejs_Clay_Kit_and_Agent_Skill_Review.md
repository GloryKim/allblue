# claymation 분석: 코드로 빚는 점토 애니메이션과 그것을 가르치는 에이전트 스킬

### claymation은 three.js 장면을 점토 인형처럼 만들어 주는 라이브러리이자, 코딩 에이전트에게 그 사용법을 가르치는 스킬이다. 3D 모델 파일도 영상 생성 AI도 쓰지 않고 수식으로 모양을 빚는다. 소스를 읽어 보니 핵심 장치는 단순하고 영리하다. 다만 장면 파일은 아무 제한 없는 Node 코드이고, 품질 평가는 저자가 직접 매긴 것이다.

"창가에서 조는 점토 고양이, 창밖에는 비, 6초 반복." 이렇게 말하면 에이전트가 장면 코드를 쓰고, 렌더한 그림을 스스로 보고 고친 뒤 영상을 내놓는 것이 이 프로젝트의 목표다. 저자는 Narinthon Yangngam이고 라이선스는 MIT다. 첫 커밋은 2026년 12월 11일 16시 33분(KST)이며, Hacker News에 [12월 28일 올라와](https://news.ycombinator.com/item?id=51090336) 800점 넘게 받았다.

![같은 개구리 장면의 세 단계. 매끈한 도형, 손으로 누른 듯한 요철과 그림자, 점토 표면과 조명과 렌즈 효과](https://raw.githubusercontent.com/fournarin/claymation/0dbe70696e4171008aa5a77b904545ac9a4046a7/gallery/breakdown.jpg)

*매끈한 3D 도형이 점토처럼 보이기까지. 출처: [fournarin/claymation](https://github.com/fournarin/claymation) (MIT).*

## 0. 먼저 결론

| 항목 | 평가 |
| --- | --- |
| 핵심 아이디어 | 모양을 거리 함수로 적고, 요철·지문·12포즈를 더해 손맛을 낸다 |
| 에이전트 스킬 | "만든 것을 반드시 눈으로 보라"는 반복 절차가 핵심이다 |
| 비용 | 라이브러리는 MIT로 무료. 에이전트 사용료는 별도다 |
| 성숙도 | 공개 3주가 안 된 1인 주도 프로젝트. 릴리스가 매우 잦다 |
| 주의점 | 장면 파일은 내 계정 권한으로 실행되는 코드다 |

**어울리는 일:** 랜딩 페이지 첫 화면, 짧은 반복 영상, 인사 영상, 점토 글자, 작은 게임, 수업 활동.

**어울리지 않는 일:** 실제 사람 얼굴, 많은 군중, 자유롭게 날아다니는 카메라, 손으로 만든 질감 자체가 중요한 작업.

## 1. 먼저 알아둘 말

| 용어 | 쉬운 설명 |
| --- | --- |
| three.js | 웹 브라우저에서 3D를 그리는 JavaScript 라이브러리 |
| SDF | 부호 거리 함수. 어떤 점이 표면에서 얼마나 떨어졌는지 알려 준다. 안쪽은 음수다 |
| 메싱 | 거리 함수로 적은 모양을 화면에 그릴 수 있는 삼각형 그물로 바꾸는 일 |
| 스톱모션 | 인형을 조금씩 움직이며 한 장씩 찍는 애니메이션 |
| 에이전트 스킬 | 코딩 에이전트가 읽고 따르는 작업 설명서와 도구 묶음 |

## 2. 전체 구조

```mermaid
flowchart LR
    A["한 문장 요청"] --> B["에이전트가<br/>장면 .js 작성"]
    B --> C["render.mjs<br/>Node + headless-gl"]
    C --> D["스틸·컨택트 시트"]
    D -->|"이상하면 수정"| B
    D -->|"통과"| E["ffmpeg"]
    E --> F["MP4 · WebP · GIF"]
```

눈에 띄는 점은 **렌더에 브라우저를 띄우지 않는다**는 것이다. Node에서 `gl`(headless-gl) 패키지로 WebGL 환경을 만들고 three.js를 직접 구동한다. 브라우저의 플레이그라운드와 Node 렌더러는 같은 `createStage`를 함께 쓴다. 영상은 원시 픽셀을 ffmpeg에 흘려보내 만든다.

헤드리스 렌더는 three.js 0.162.0에 고정돼 있다. 그다음 버전부터 WebGL1 지원이 빠졌기 때문이라는 주석이 있다. [render.mjs](https://github.com/fournarin/claymation/blob/0dbe70696e4171008aa5a77b904545ac9a4046a7/skills/claymation/scripts/render.mjs#L144-L182)

## 3. 모양: 수식으로 빚는 점토

### 3.1 거리 함수와 부드러운 접합

공 하나는 "중심까지의 거리에서 반지름을 뺀 값"으로 적을 수 있다.

$$
d_{\text{sphere}}(p) = \lVert p - c \rVert - r
$$

두 모양을 합치려면 둘 중 작은 값을 고르면 된다. 하지만 그러면 이음매가 날카롭다. 점토는 맞닿은 곳이 뭉개져야 한다. claymation은 작은 쪽 값에서 살짝 더 빼는 **smooth min**을 쓴다. $a, b$가 두 거리이고 $k$가 뭉개지는 폭일 때 다음과 같다.

$$
h = \frac{\max(k - \lvert a - b \rvert,\ 0)}{k}, \qquad
\operatorname{smin}(a, b) = \min(a, b) - \frac{k}{4}\,h^2
$$

소스의 구현도 한 줄이다. [claykit.js 218행](https://github.com/fournarin/claymation/blob/0dbe70696e4171008aa5a77b904545ac9a4046a7/skills/claymation/assets/lib/claykit.js#L218)

```js
if (k !== 0) { const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; }
```

효과를 보려고 같은 식을 독립 예제로 만들었다. 0.1만큼 떨어진 두 공의 정확히 가운데 점을 잰다.

```js
// smin.mjs
const sphere = (cx, r) => (x) => Math.abs(x - cx) - r;   // x축 위에서 본 공
const union = (a, b) => (x) => Math.min(a(x), b(x));
const smooth = (k, a, b) => (x) => {
  const d = a(x), e = b(x);
  const h = Math.max(k - Math.abs(d - e), 0) / k;
  return Math.min(d, e) - h * h * k * 0.25;
};
const a = sphere(-0.55, 0.5), b = sphere(0.55, 0.5); // 0.1만큼 떨어진 두 공
for (const [name, f] of [['그냥 합치기', union(a, b)], ['k=0.1', smooth(0.1, a, b)], ['k=0.3', smooth(0.3, a, b)]])
  console.log(name, '→ 가운데 거리', f(0).toFixed(3), f(0) < 0 ? '(붙음)' : '(떨어짐)');
```

```text
그냥 합치기 → 가운데 거리 0.050 (떨어짐)
k=0.1 → 가운데 거리 0.025 (떨어짐)
k=0.3 → 가운데 거리 -0.025 (붙음)
```

거리가 음수가 되면 그 점은 모양의 안쪽이다. $k$를 키우자 떨어져 있던 두 공 사이에 점토 다리가 생겼다.

### 3.2 삼각형으로 바꾸기

거리 함수는 그대로 그릴 수 없다. 소스 주석 기준으로 **Surface Nets** 방식을 쓴다. 공간을 작은 칸으로 나누고, 표면이 지나는 칸마다 정점 하나를 잡아 이어 붙인다. 먼저 4칸 간격으로 거칠게 훑고 표면 근처만 촘촘히 계산한다. 오목한 곳의 어두움(AO)은 거리 함수에서 미리 계산해 정점 색에 넣는다.

속도를 위한 장치도 있다. 기본 도형과 연산만 쓴 모양은 WebAssembly SIMD로, 그 밖의 모양은 `new Function`으로 만든 JavaScript로 계산한다. Node에서 큰 조각은 여러 스레드에 나눈다.

## 4. 질감: 점토처럼 보이게 하는 것

재질은 three.js의 `MeshPhysicalMaterial`에 셰이더 코드를 덧붙인 것이다. 손자국, 지문, 작은 흠, 색 얼룩, 그늘의 짙은 채도를 더한다. 거칠기는 `0.78 - shine * 0.3`, 금속성은 0이다.

가장 재미있는 장치는 **boil**이다. 실제 스톱모션은 사진 한 장마다 손으로 다시 만지므로 표면이 미세하게 끓는 것처럼 흔들린다. 이를 흉내 내어 새 포즈마다 정점을 법선 방향으로 조금 민다. [claykit.js 1604행](https://github.com/fournarin/claymation/blob/0dbe70696e4171008aa5a77b904545ac9a4046a7/skills/claymation/assets/lib/claykit.js#L1604)

```glsl
if (uClayBoil > 0.0) transformed += normal * uClayBoil * clayNoise(position * 9.0 + vec3(uClaySeed * 3.17, uClaySeed * 1.91, uClaySeed * 2.53));
```

조명은 그림자를 만드는 주 조명, 하늘빛 보조 조명, 가장자리 조명에 곡면 종이 배경을 더한 구성이고, studio·morning·golden·night 등 7가지 분위기를 제공한다. 마지막에 틸트시프트 초점, 비네트, 필름 입자를 입혀 작은 모형을 접사한 느낌을 낸다.

## 5. 움직임: 12포즈와 끊김 없는 반복

화면은 24fps지만 포즈는 **초당 12번**만 바뀐다. 애니메이션에서 "2프레임마다"라고 부르는 방식이다. 시계가 정수 포즈에서만 넘어간다. [claykit.js 2201행](https://github.com/fournarin/claymation/blob/0dbe70696e4171008aa5a77b904545ac9a4046a7/skills/claymation/assets/lib/claykit.js#L2201)

```js
const f = Math.floor(this.real * this.fps + 1e-6);
```

반복 영상이 매끄러우려면 모든 움직임의 주기가 영상 길이를 **나누어떨어뜨려야** 한다. 길이를 $L$, 주기를 $T$라 하면

$$
\frac{L}{T} \in \mathbb{N}
$$

이어야 한다. 2초 루프에 주기 0.5초와 0.8초의 뛰기를 넣어 마지막 포즈에서 첫 포즈로 넘어가는 차이를 쟀다.

```js
// loop.mjs
const fps = 12, seconds = 2;
const pose = (frame) => (frame / fps) % seconds;            // 루프 안의 시각
const hop = (t, period) => Math.abs(Math.sin(Math.PI * t / period));
for (const period of [0.5, 0.8]) {
  const first = hop(pose(0), period);
  const wrap = hop(seconds - 1 / fps, period);              // 마지막 포즈
  const next = hop(1 / fps, period);
  console.log(`주기 ${period}s: 이음매 차이 ${Math.abs(wrap - first).toFixed(3)}, 평소 한 칸 차이 ${Math.abs(next - first).toFixed(3)}`);
}
console.log('포즈 수', fps * seconds, '/ 24fps 영상 프레임 수', 24 * seconds);
```

```text
주기 0.5s: 이음매 차이 0.500, 평소 한 칸 차이 0.500
주기 0.8s: 이음매 차이 0.947, 평소 한 칸 차이 0.321
포즈 수 24 / 24fps 영상 프레임 수 48
```

0.8초 주기는 이음매에서 평소의 약 3배를 건너뛴다. 렌더러의 `--loopcheck`는 이 차이를 픽셀로 비교해 2배를 넘으면 실패시킨다. 자동으로 고쳐 주는 것이 아니라 어긴 것을 잡아 주는 검사다.

## 6. 에이전트 스킬: 보고 고치게 만들기

```bash
npx skills add fournarin/claymation
```

README에 따르면 Claude Code, Codex, Cursor 등에서 쓸 수 있고 Node 22.20 이상과 영상용 ffmpeg가 필요하다. 스킬 설명서([SKILL.md](https://github.com/fournarin/claymation/blob/0dbe70696e4171008aa5a77b904545ac9a4046a7/skills/claymation/SKILL.md))가 시키는 흐름은 다음과 같다.

1. 대상, 산출물, 화면비, 길이를 한 문장으로 정한다.
2. 견본 파일을 복사해 장면을 쓴다.
3. 스틸과 6포즈 모음 그림을 렌더해 **반드시 눈으로 본다.** 2~3번 고칠 것을 예상한다.
4. 의심스러운 부분을 예/아니요 질문으로 만들어, 그림과 질문만 새 서브에이전트에게 보여 준다.
5. 재질, 접합, 얼굴, 접지, 구도, 반복, 웹 성능 기준을 점검하고 전달한다.

"생성하고, 보고, 고친다"를 문서로 강제한 것이 이 스킬의 값어치다. 영화 캐릭터를 요청하면 원작 대신 새 캐릭터를 만들라는 지시도 들어 있다.

## 7. 평가 결과는 어떻게 읽어야 하나

저장소는 실패까지 포함한 평가 기록을 공개한다. 이 점은 드물고 좋다.

| 평가 | 방식 | 결과 |
| --- | --- | --- |
| 1라운드 | 저자가 스킬을 따라 10개 장면 제작 | 좋음 3, 보통 5, 미흡 2. 2.8~13.3분 |
| 2라운드 blind | 새 에이전트에게 요청문과 스킬만 주고 7개 | 좋음 4, 보통 3, 미흡 0. 11~21분 |
| 새 눈 검토 실험 | 결함을 알고 쓴 질문과 모르고 쓴 질문 비교 | 각각 2/4, 1/6 적발 |

![밤 등대 장면의 1라운드와 2라운드 비교. 왼쪽은 평평한 바닥에 흰 소시지 모양 파도, 오른쪽은 일렁이는 바다](https://raw.githubusercontent.com/fournarin/claymation/0dbe70696e4171008aa5a77b904545ac9a4046a7/evals/round2/compare-lighthouse.jpg)

*1라운드의 실패(왼쪽)와 바다 도구를 추가한 뒤(오른쪽). 출처: [fournarin/claymation](https://github.com/fournarin/claymation) (MIT).*

읽을 때 주의할 점이 있다.

- **채점자는 저자다.** 평가 문서에서 사용한 모델 이름도 찾지 못했다.
- README의 "장면당 3~21분"은 공개된 표와 대체로 맞는다.
- "M1 Max에서 스틸 한 장 약 0.5초"는 변경 기록에 적혀 있지만 뒷받침하는 측정 결과 파일은 찾지 못했다.
- 새 눈 검토 실험에서 저자 스스로, 짚어 주면 보지만 스스로 결함을 찾지는 못한다고 정리했다. **마지막 확인은 사람이 해야 한다.**

## 8. 설치하기 전에 알아둘 것

- **장면 파일은 프로그램이다.** 렌더러는 장면 파일을 `await import()`로 불러온다. 샌드박스가 없으므로 남이 준 장면 파일을 렌더하는 것은 남의 스크립트를 실행하는 것과 같다.
- **설치 대상에 네이티브 모듈이 있다.** `gl`은 설치 때 빌드 스크립트가 돈다. npm 12에서는 승인 절차가 필요할 수 있다.
- **버전이 고정되지 않는다.** 위 설치 명령은 릴리스를 지정하지 않는다. 업데이트할 때 스킬 설명서의 변경을 확인하는 편이 좋다.
- **낯선 플레이그라운드 링크를 조심한다.** 플레이그라운드는 링크에 담긴 코드를 열자마자 실행하는 구조이고, 실행용 iframe에 `sandbox` 속성이 없다. 소스를 읽고 판단한 것이며 재현하지는 않았다.

스크립트와 라이브러리 폴더를 검색한 범위에서는 외부로 데이터를 보내는 호출을 찾지 못했다. 정적 검색이므로 "없다"는 증명은 아니다.

## 9. 브라우저에서 그냥 놀아 보기

설치 없이 [그리기 페이지](https://fournarin.github.io/claymation/)에서 선을 그으면 부풀어 점토 캐릭터가 된다. 닫힌 선은 덩어리로, 열린 선은 말아 놓은 점토 끈으로 바뀌고 첫 획에 눈이 붙는다. 저장소 설명은 아무것도 업로드하지 않는다고 밝힌다. 살펴본 코드에서 업로드 호출은 보지 못했지만 전체를 감사하지는 않았다.

## 검토 범위

2026년 12월 29일에 커밋 `0dbe706`의 소스, README, 스킬 설명서, 평가 문서를 읽었다. **저장소의 코드는 실행하거나 설치하지 않았다.** 따라서 실제 화질, 속도, 설치 성공 여부는 평가하지 않았다. 본문의 `smin.mjs`와 `loop.mjs`는 원리를 보여 주려고 따로 작성해 실행한 것이며 claymation의 코드가 아니다. 별 개수나 점수 같은 수치는 조회 시점의 값이다.

## 참고

- [fournarin/claymation](https://github.com/fournarin/claymation)
- [프로젝트 사이트](https://fournarin.github.io/claymation/)
- [평가 기록](https://github.com/fournarin/claymation/tree/0dbe70696e4171008aa5a77b904545ac9a4046a7/evals)
- [npm: claymation](https://www.npmjs.com/package/claymation)
- [Hacker News 토론](https://news.ycombinator.com/item?id=51090336)
