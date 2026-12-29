# fframes 전반 리뷰: Rust 코드로 영상을 만드는 프레임워크, 빠르다는 말은 어디까지 맞나

### fframes는 "몇 번째 프레임인가"를 넣으면 그림 한 장을 돌려주는 Rust 함수로 영상을 만든다. 브라우저를 띄우지 않고 Skia로 그린 뒤 FFmpeg로 압축한다. 소스를 읽어 보니 프레임 분배, 캐시, 검사 도구의 설계가 꼼꼼하다. 반면 유명한 "29배" 수치는 한 장면을 한 번씩 잰 값이고, 같은 장면을 다르게 구현한 외부 측정에서는 브라우저가 더 빨랐다.

영상 편집 프로그램에서는 사람이 막대를 끌어 움직임을 만든다. 상품 1,000개의 홍보 영상을 만들거나 매주 숫자만 바뀌는 보고 영상을 만든다면 이 방식은 금세 한계에 부딪힌다. 영상을 코드로 만들면 데이터만 바꿔 다시 실행할 수 있고, 변경 내용을 Git으로 비교할 수 있다. fframes는 이 일을 Rust로 하는 오픈소스 프로젝트다.

이 글은 2026년 12월 29일 09시 51분(KST)에 소개된 [GeekNews 토픽](https://news.hada.io/topic?id=39904)에서 출발했다. [저장소](https://github.com/dmtrKovalenko/fframes)를 커밋 `4c2a9e16`에 고정해 소스와 문서, 벤치마크 원자료, CI 설정을 읽고 정리했다. 안정판은 1.5.0이며, 검토한 커밋은 그보다 15개 앞서 있다.

![fframes 로고와 A framework for fast video making from code 문구, 주황색 줄무늬 입체 글자가 있는 공식 소개 이미지](https://fframes.studio/share.jpg)

*공식 소개 이미지. 출처: [fframes.studio](https://fframes.studio/).*

## 0. 먼저 결론

| 항목 | 평가 | 근거 |
| --- | --- | --- |
| 핵심 아이디어 | 단순하고 강력하다 | 프레임 번호를 받아 SVG를 돌려주는 순수한 함수 하나로 통일했다 |
| 렌더링 속도 | 빠르지만 광고 수치는 좁게 읽어야 한다 | 도형 10만 개를 겹친 장면 하나, 방식마다 1회 측정 |
| 검사 도구 | 가장 돋보이는 부분 | 프레임 추출, 겹친 움직임 보기, 갑자기 튀는 부분 찾기, 음량 분석을 명령으로 제공한다 |
| 소리 처리 | 예상보다 깊다 | 자동 음량 낮춤, 리미터, 이퀄라이저, LUFS 정규화를 갖췄다 |
| 코드 품질 | 테스트가 많고 주석이 충실하다 | Rust 약 11만 줄, 테스트 함수 477개 |
| 성숙도 | 아직 젊다 | 172개 커밋이 최근 넉 달에 몰렸고 자료 동기화 버그가 남아 있다 |
| 유지보수 위험 | 높은 편 | 기여의 대부분이 한 사람에게서 나온다 |
| 배우기 | Rust를 모르면 어렵다 | 오류 메시지와 빌드 환경까지 Rust 생태계를 따른다 |

**추천하는 경우:** 도형과 글자 중심의 영상을 대량으로, 반복해서, 자동으로 만들어야 하고 Rust를 쓸 수 있는 팀.

**미루는 편이 나은 경우:** 영상 한두 편이 급하거나, 웹 화면을 그대로 영상에 넣어야 하거나, 여러 촬영본을 편집하는 일이 중심인 팀.

## 1. 날짜순 정리 (KST)

| 시각 | 일어난 일 |
| --- | --- |
| 2021-09-19 | 첫 커밋 "POC" |
| 2021-11-22 | [GitHub 저장소](https://github.com/dmtrKovalenko/fframes) 생성 |
| 2021-12 | [Rust 포럼에 발표](https://users.rust-lang.org/t/announcing-rust-video-creation-framework/68431). 대기자 명단을 받는 단계 |
| 2024-04-04 | crates.io에 1.0.0-beta.1 등록 |
| 2025-11 ~ 2026-09 | 약 열 달 동안 기본 브랜치에 커밋이 없음 |
| 2026-09-16 | Skia 렌더러를 크게 고치며 개발 재개 |
| 2026-09-28 | **1.0.0**. 네이티브 미리보기, Windows, GPU 셰이더 지원을 갖춤 |
| 2026-09-30 | 1.1.0 |
| 2026-10-04 | 1.2.0. GPU에서 인코더로 프레임을 바로 넘기는 경로 추가 |
| 2026-10-21 | 1.3.0. 3D, Lottie, 트랙별 소리 효과 |
| 2026-12-03 | 1.4.2 |
| 2026-12-07 | 1.4.4. 하드웨어 인코더가 부족할 때 기다리는 처리 등 |
| 2026-12-16 | [1.5.0](https://github.com/dmtrKovalenko/fframes/releases/tag/v1.5.0). 미리보기 화면에 의견과 그림 남기기 |
| 2026-12-29 09:51 | GeekNews 소개 |

```mermaid
timeline
  title fframes가 걸어온 길
  2021년 : 첫 커밋 : 공개 발표와 대기자 명단
  2024년 : 첫 베타 패키지
  2025년 11월부터 : 약 열 달의 공백
  2026년 9월 : 개발 재개 : 1.0
  2026년 10월 : 3D와 Lottie
  2026년 12월 : 1.5
```

"5년 된 프로젝트"라는 말은 시작 시점으로는 맞다. 다만 기본 브랜치의 커밋 369개 중 172개가 2026년 9월부터 12월 사이에 나왔다. **오래 검증된 코드라기보다, 오래된 아이디어를 최근에 빠르게 다시 만든 코드**로 보는 편이 정확하다.

GitHub 별은 12월 29일 기준 8,147개다. 10월 2일의 [보관된 화면](https://web.archive.org/web/20261002000225/https://github.com/dmtrkovalenko/fframes)에는 1,807개였다. 별은 관심의 지표일 뿐 실제 사용 규모를 뜻하지 않는다.

## 2. 먼저 알아둘 말

| 용어 | 쉬운 설명 |
| --- | --- |
| **프레임** | 영상을 이루는 그림 한 장. 초당 30장이면 30fps다 |
| **렌더링** | 코드로 적은 장면을 실제 픽셀 그림으로 그리는 일 |
| **SVG** | 원, 선, 글자를 글로 적는 그림 형식. 확대해도 깨지지 않는다 |
| **이징** | 움직임의 빠르기 변화. 천천히 출발해 부드럽게 멈추게 한다 |
| **인코더** | 그림들을 작은 영상 파일로 압축하는 프로그램. x264가 유명하다 |
| **GOP** | 온전한 그림 하나와 뒤이은 변화 기록의 묶음. 그 묶음부터 바로 재생할 수 있다 |
| **셰이더** | 픽셀마다 색을 계산하는 GPU용 작은 프로그램 |
| **Skia** | Chrome과 Android도 쓰는 2D 그리기 엔진 |
| **LUFS** | 사람이 느끼는 소리 크기의 단위. 영상 플랫폼의 음량 기준에 쓴다 |

## 3. 핵심 아이디어: 영상은 함수다

fframes의 세계관은 한 줄로 쓸 수 있다.

$$
\mathrm{image} = f(\mathrm{frame})
$$

플립북을 떠올리면 된다. 100번째 장에 무엇을 그릴지가 99번째 장을 실제로 그렸는지에 달려 있지 않다. 번호만 알면 그릴 수 있다. 이 성질에서 많은 장점이 따라온다.

| 성질 | 얻는 것 |
| --- | --- |
| 앞 프레임에 의존하지 않음 | 여러 스레드가 서로 다른 구간을 동시에 그린다 |
| 같은 번호는 같은 그림 | 중간의 한 장만 뽑아 확인할 수 있다 |
| 입력이 데이터 | 이름과 숫자만 바꿔 영상을 여러 편 만든다 |
| 결과가 코드 | 리뷰, 테스트, 버전 관리를 그대로 쓴다 |

대가도 있다. 입자가 부딪히며 흩어지는 장면처럼 앞의 상태가 필요한 효과는 미리 계산해 두거나 시간의 식으로 바꿔 적어야 한다.

### 3.1 실제 코드

다음은 공식 [hello-world 예제](https://github.com/dmtrKovalenko/fframes/tree/main/examples/hello-world)를 줄인 것이다.

```rust
impl Video for HelloWorldVideo<'_> {
    const FPS: usize = 30;
    const WIDTH: usize = 1920;
    const HEIGHT: usize = 1080;

    fn duration(&self) -> Duration<'_> { Duration::Seconds(30.) }
    fn audio(&self) -> AudioMap<'_> { AudioMap::none() }

    fn render_frame<'a>(&'a self, frame: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        fframes::svgr!(
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080"
                 width={Self::WIDTH} height={Self::HEIGHT}>
                <rect x="400" y="400" width="200" height="200" fill="blue"
                    transform={frame.animate(&fframes::timeline!(
                        at 0. => 2., animate Transform::translate(0, 0)
                            => Transform::translate(200, 480), Easing::EaseInOut,
                    ))} />
                <text x="100" y="300" font-family="JetBrains Mono" font-size="74">
                    {format!("{:.2}초", frame.seconds())}
                </text>
            </svg>
        )
    }
}
```

HTML과 비슷한 문법 안에 Rust 식을 `{}`로 끼운다. React의 JSX를 써 봤다면 익숙하다. 다른 점은 `svgr!`가 **컴파일할 때 처리되는 매크로**라는 것이다. SVG 글자를 매번 해석하지 않고 미리 나무 모양의 자료로 바꿔 둔다.

### 3.2 장면 나누기

긴 영상은 `Scene`으로 나눈다. 장면 안의 시간은 0부터 다시 시작하고, 앞뒤 장면과 겹치게 해 부드럽게 넘길 수 있다. 전체 길이는 장면 길이의 합이나 음악 파일의 길이로 자동 계산할 수도 있다. 음악에 맞춘 영상에서 특히 편한 설계다.

## 4. 전체 구조

```mermaid
flowchart TB
  code["내 영상 코드<br/>Video와 Scene"] --> core["fframes 코어<br/>시간, 애니메이션, 글자, 소리"]
  media["사진, 영상, 글꼴, 소리, 자막"] --> dec["fframes-media<br/>FFmpeg로 해독"]
  dec --> core
  three["fframes-three-d<br/>3D 장면"] --> core
  core --> tree["SVG 나무"]
  tree --> cpu["CPU 렌더러<br/>tiny-skia"]
  tree --> skia["Skia 렌더러<br/>Metal 또는 Vulkan"]
  cpu --> enc["FFmpeg 인코더"]
  skia --> enc
  skia --> player["네이티브 미리보기 창"]
  enc --> mp4["영상 파일"]
  tree --> web["웹 편집기<br/>WebAssembly"]
```

| 묶음 | 맡은 일 | Rust 줄 수 | 테스트 | `unsafe` 언급 줄 |
| --- | --- | ---: | ---: | ---: |
| `fframes` | 코어, 명령줄, 인코딩 | 25,677 | 196 | 187 |
| `fframes-skia-renderer` | GPU 렌더링 | 14,592 | 79 | 140 |
| `fframes-three-d` | 3D | 12,068 | 40 | 5 |
| `fframes-native-player` | 미리보기 창 | 9,969 | 63 | 26 |
| `fframes-media` | 영상, 소리, 글꼴 해독 | 6,830 | 46 | 163 |
| `svgr-macro` | `svgr!` 문법 | 2,122 | 1 | 0 |
| `media-dir-macro` | 파일을 실행 파일에 포함 | 1,364 | 3 | 0 |
| `examples` | 예제 영상 | 30,487 | 5 | 2 |

커밋 `4c2a9e16`에서 직접 센 값이다. 줄 수에는 주석과 빈 줄, 테스트가 들어 있고, 그 밖의 작은 묶음은 뺐다. 웹 편집기는 ReScript로 따로 작성돼 있다.

`unsafe`는 Rust가 메모리 안전을 자동으로 보장하지 못하는 구간이다. FFmpeg와 GPU처럼 C로 된 외부 기능을 부르는 부분에 몰려 있어 자연스러운 분포다. 다만 **외부에서 받은 영상 파일을 해독하는 경로가 바로 이 구간**이다. 이용자가 올린 파일을 서버에서 처리한다면 별도로 격리된 환경에서 돌려야 한다.

`svgr!` 매크로의 테스트 함수가 하나뿐인 점은 눈에 띈다. 별도 묶음인 `fframes-test-utils`의 스냅샷 테스트 27개가 이 부분을 보완한다.

## 5. 애니메이션: 시간표와 스프링

`timeline!`은 "언제부터 언제까지, 무엇에서 무엇으로, 어떤 빠르기로"를 적는 문법이다. 숫자, 색, 위치 변환을 같은 방식으로 움직인다. 기본 빠르기는 선형, 가속, 감속, 베지어 곡선과 스프링이다.

스프링은 물체를 용수철에 매단 것처럼 움직인다. 질량을 $m$, 강성을 $k$, 감쇠를 $c$라 하면 흔들림의 성격은 다음 두 값이 정한다.

$$
\omega_0 = \sqrt{\frac{k}{m}}, \qquad \lambda = \frac{c}{2m}
$$

$\lambda < \omega_0$이면 목표를 지나쳤다가 돌아오고, 같으면 지나치지 않고 가장 빨리 멈춘다. $\lambda$가 더 크면 물리적으로는 꿀 속에서 움직이듯 **더 느리게** 도착해야 한다.

### 5.1 소스에서 찾은 특이점

[스프링 코드](https://github.com/dmtrKovalenko/fframes/blob/4c2a9e163fb82a67316b9c5944d6592c3e3a3b5c/fframes/src/animation/spring.rs)는 감쇠가 큰 경우에도 임계 감쇠 곡선을 그대로 쓴다. 주석에도 기존 곡선을 유지한다고 적혀 있어 실수가 아니라 의도한 동작이다. 같은 식을 옮겨 물리 해와 비교했다.

```python
import math

def spring(t, mass, stiffness, damping, physical=False):
    """0에서 출발해 1에 멈추는 스프링의 진행률"""
    w2, decay = stiffness / mass, damping / (2 * mass)
    f2 = w2 - decay ** 2
    if f2 > 0:                                   # 출렁이며 멈춤
        f = math.sqrt(f2)
        return 1 - math.exp(-decay * t) * (math.cos(f * t) + decay / f * math.sin(f * t))
    if physical and f2 < 0:                      # 물리 법칙대로 푼 과감쇠
        r = math.sqrt(-f2)
        a, b = -decay + r, -decay - r
        return 1 + (b * math.exp(a * t) - a * math.exp(b * t)) / (a - b)
    x = math.sqrt(w2) * t                        # fframes는 임계 감쇠 곡선을 쓴다
    return 1 - (1 + x) * math.exp(-x)

print("시간   감쇠 20   감쇠 60(fframes)  감쇠 60(물리)")
for t in (0.1, 0.2, 0.3, 0.5, 1.0):
    print(f"{t:.1f}초  {spring(t, 1, 180, 20):7.3f}  {spring(t, 1, 180, 60):12.3f}"
          f"  {spring(t, 1, 180, 60, True):14.3f}")
print("감쇠 10일 때 최댓값:", round(max(spring(i / 1000, 1, 180, 10) for i in range(3000)), 3))
```

```text
시간   감쇠 20   감쇠 60(fframes)  감쇠 60(물리)
0.1초    0.449         0.388           0.229
0.2초    0.882         0.748           0.438
0.3초    1.020         0.910           0.590
0.5초    1.009         0.991           0.783
1.0초    1.000         1.000           0.955
감쇠 10일 때 최댓값: 1.283
```

감쇠 60에서 0.3초 뒤 fframes는 91%까지 갔지만 물리 법칙대로면 59%다. 영상에서는 빨리 멈추는 편이 보기 좋을 수 있다. 그러나 **다른 도구에서 쓰던 스프링 값을 그대로 옮기면 움직임이 달라진다.** 감쇠를 더 올려도 더 느려지지 않는다는 점도 기억할 만하다.

세심한 부분도 있다. 정수 위치로 움직이는 스프링은 남은 흔들림이 1픽셀보다 작아지면 끝난 것으로 계산한다. 눈에 보이지 않는 움직임 때문에 장면이 길어지지 않는다.

## 6. 빠른 이유 1: 일을 나누는 방법

영상 전체를 여러 조각으로 잘라 동시에 그리고 압축한 뒤 이어 붙인다. 까다로운 점은 조각의 경계다. 컴퓨터가 빠른 정도에 따라 경계가 달라지면 같은 코드로도 매번 다른 파일이 나온다.

[스케줄러](https://github.com/dmtrKovalenko/fframes/blob/4c2a9e163fb82a67316b9c5944d6592c3e3a3b5c/fframes/src/renderer/scheduler.rs)는 경계를 **프레임 수와 GOP 길이만으로** 정한다. 최대 128조각이고, 조각의 길이는 항상 GOP의 배수다. 어차피 온전한 그림이 들어갈 자리에서 자르므로 이어 붙여도 손해가 작다. 전체 프레임을 $N$, GOP를 $g$라 하면 조각 길이는 다음과 같다.

$$
L = g \left\lceil \frac{\lceil N/128 \rceil}{g} \right\rceil
$$

원본 규칙을 Python으로 옮겨 확인했다.

```python
import math, random

MAX_SEGMENTS = 128

def cut(total, gop):
    """영상을 자르는 규칙. 작업자 수는 들어가지 않는다"""
    length = max(math.ceil(math.ceil(total / MAX_SEGMENTS) / gop) * gop, gop)
    count = max(math.ceil(total / length) if total % length >= gop else total // length, 1)
    return [(i * length, (i + 1) * length if i + 1 < count else total) for i in range(count)]

for name, frames, gop in (("10초", 300, 30), ("10초+10프레임", 310, 30), ("30분", 54_000, 30)):
    s = cut(frames, gop)
    print(f"{name}: {len(s)}조각, 첫 조각 {s[0]}, 마지막 {s[-1]}")

def render(total, workers, seed):
    """조각을 무작위 순서로 끝내도 번호순으로 이으면 결과가 같다"""
    rng, todo, done = random.Random(seed), cut(total, 30), {}
    rng.shuffle(todo)
    while todo:
        batch = [todo.pop() for _ in range(min(workers, len(todo)))]
        rng.shuffle(batch)
        for start, end in batch:
            done[start] = [f"프레임{n}" for n in range(start, end)]
    return [frame for start in sorted(done) for frame in done[start]]

print("작업자 1명과 16명의 결과가 같은가:", render(310, 1, 1) == render(310, 16, 9))
```

```text
10초: 10조각, 첫 조각 (0, 30), 마지막 (270, 300)
10초+10프레임: 10조각, 첫 조각 (0, 30), 마지막 (270, 310)
30분: 120조각, 첫 조각 (0, 450), 마지막 (53550, 54000)
작업자 1명과 16명의 결과가 같은가: True
```

10프레임이 남으면 짧은 조각을 새로 만들지 않고 마지막 조각에 붙인다. 먼저 끝난 스레드는 남은 일이 가장 많은 스레드에게서 뒷부분을 넘겨받는다. 식당에서 손이 빈 직원이 가장 바쁜 직원의 주문을 나눠 맡는 것과 같다.

```mermaid
sequenceDiagram
  participant S as 스케줄러
  participant A as 작업자 A
  participant B as 작업자 B
  participant W as 조각 기록기
  S->>A: 1~4번 조각
  S->>B: 5~8번 조각
  A->>W: 1, 2번 조각 완성
  B->>W: 5~8번 조각 완성
  B->>S: 할 일이 없음
  S->>B: A가 시작하지 않은 4번 조각
  B->>W: 4번 조각 완성
  A->>W: 3번 조각 완성
  W->>W: 번호순으로 이어 붙이고 소리 결합
```

소스 주석은 작업자 수나 속도와 관계없이 같은 바이트가 나온다고 설명한다. 이는 **조각을 자르는 규칙**에 관한 보장으로 읽어야 한다. GPU나 드라이버, 하드웨어 인코더가 다르면 픽셀이나 압축 결과가 달라질 수 있다.

하드웨어 인코더에는 동시에 열 수 있는 개수에 한도가 있다. 코드는 한도를 미리 알 수 없다는 점을 인정하고, 거절당하면 그때의 개수를 한도로 기억한 뒤 기다렸다 다시 시도한다. 실제 환경에서 겪은 문제를 반영한 처리로 보인다.

## 7. 빠른 이유 2: 다시 그리지 않는 방법

영상의 많은 부분은 움직이지 않는다. `svgr!`는 컴파일할 때 `{}`가 없는 부분을 찾아 지문(해시)을 붙인다. Skia 렌더러는 같은 지문의 그림을 다시 쓴다.

```python
import hashlib

calls = 0
def draw(shape):                     # 비싼 그리기 작업을 흉내 낸다
    global calls
    calls += 1
    return f"그림({shape})"

cache = {}
def cached(shape):
    key = hashlib.sha256(shape.encode()).hexdigest()
    if key not in cache:
        cache[key] = draw(shape)
    return cache[key]

def frame_static(i):                 # 배경은 고정, 투명도만 바깥에서 바뀜
    return [cached("배경 500개 도형"), f"투명도 {i / 300:.2f}"]

def frame_moving(i):                 # 배경 전체가 움직이는 변환 안에 있음
    return [draw(f"배경 500개 도형 @ x={i}")]

for name, frame in (("고정 부분을 분리", frame_static), ("모두 움직임", frame_moving)):
    calls = 0
    for i in range(300):
        frame(i)
    print(f"{name}: 300프레임에서 그리기 {calls}회")
```

```text
고정 부분을 분리: 300프레임에서 그리기 1회
모두 움직임: 300프레임에서 그리기 300회
```

300번 그릴 일을 한 번으로 줄인 셈이다. 실제 절약 폭은 장면마다 다르다. 여기서 중요한 작성 규칙이 나온다.

```rust
// 캐시되지 않는다: 움직이는 변환 안에 배경 전체가 들어 있다
<g transform={slide}> {background} {card} </g>

// 배경은 캐시되고 카드만 다시 그린다
<g> {background} </g>
<g transform={slide}> {card} </g>
```

공식 문서에 적힌 규칙을 설명용으로 줄인 코드다. 값이 변하지 않는 변환도 `{}`로 넣으면 움직이는 것으로 취급되므로 글자 그대로 적어야 한다.

캐시에는 고전적인 위험이 있다. 겉보기에 같은 부분이 부모의 색이나 그라데이션 때문에 다르게 그려져야 할 수 있다. fframes는 재사용하기 전에 **실제로 적용될 상태의 지문을 한 번 더 비교**한다. 큰 도형은 속도를 위해 점을 전부 보지 않고 일부만 뽑아 비교한다.

도형이 64개 이상인 묶음에서는 뒤에 완전히 가려진 도형을 찾아 그리지 않는 처리도 한다. 뒤에서 볼 벤치마크 장면이 바로 **수많은 도형이 겹친 장면**이라 이 처리의 이득을 볼 수 있는 구조다. 실제로 얼마나 기여했는지는 재지 않았다.

## 8. 빠른 이유 3: GPU 밖으로 꺼내지 않는 방법

GPU에서 그린 그림을 일반 메모리로 꺼냈다가 다시 인코더에 넣으면 4K 한 장에 약 33 MB가 오간다.

$$
3840 \times 2160 \times 4\ \mathrm{bytes} \approx 33.2\ \mathrm{MB}
$$

초당 30장이면 1 GB에 가깝다. fframes는 환경에 맞는 가장 짧은 길을 고른다.

| 순서 | 방법 | 조건 |
| ---: | --- | --- |
| 1 | 인코더가 GPU의 그림을 바로 읽음 | macOS의 VideoToolbox, 또는 Vulkan Video를 지원하는 드라이버 |
| 2 | GPU에서 영상용 색 형식으로 바꾼 뒤 그 결과만 꺼냄 | yuv420p 등 일부 형식 |
| 3 | RGBA 그대로 꺼내 CPU에서 변환 | 그 밖의 형식, CPU 렌더러 |

첫 번째 길은 문서상 `yuv420p`와 `nv12`에서만 쓸 수 있다. 투명 배경 영상을 만들면 다른 길을 타므로 속도도 달라진다.

## 9. "29배"를 뜯어보기

![M4 Max에서 네 방식의 내보내기 시간을 비교한 막대그래프. 4.07초, 81.14초, 118.68초, 131.64초](https://fframes.studio/fframes-vs-remotion/m4-max.png)

*제작자 측정. 그림에도 방식마다 한 번 내보냈다고 적혀 있다. 출처: [fframes.studio](https://fframes.studio/fframes-vs-remotion/).*

### 9.1 무엇을 쟀나

- 4K, 30fps, 10초, 소리 없음
- 겹쳐진 원 99,000개와 바뀌는 숫자 1,000개. 모든 원이 움직이고 색이 변한다
- Apple M4 Max에서 **방식마다 1회**
- 빌드, 브라우저 실행, 번들링, 3프레임 예열은 시간에서 제외

프로젝트도 이 시험이 SVG를 겹쳐 그리는 부하 시험이며 모든 Remotion 영상에 대한 주장이 아니라고 [직접 적어 두었다](https://github.com/dmtrKovalenko/fframes/blob/main/render-bench/vs-remotion/README.md).

### 9.2 원자료에서 다시 계산하기

저장소의 [원자료](https://github.com/dmtrKovalenko/fframes/blob/main/render-bench/vs-remotion/measurements/m4-max-skia-fast-shapes.json)에는 파일 크기도 있다. 실제 비트레이트를 계산했다.

```python
rows = [("fframes + Skia GPU", 4.074, 75_597_541), ("fframes CPU", 81.141, 31_442_170),
        ("Remotion + FFmpeg", 118.680, 73_293_202), ("Remotion + MediaBunny", 131.637, 66_626_599)]
base = rows[0][1]
for name, seconds, size in rows:
    print(f"{name:<22} {300 / seconds:5.1f} fps  {seconds / base:5.1f}배  실제 {size * 8 / 10 / 1e6:4.1f} Mbps")
```

```text
fframes + Skia GPU      73.6 fps    1.0배  실제 60.5 Mbps
fframes CPU              3.7 fps   19.9배  실제 25.2 Mbps
Remotion + FFmpeg        2.5 fps   29.1배  실제 58.6 Mbps
Remotion + MediaBunny    2.3 fps   32.3배  실제 53.3 Mbps
```

**목표는 모두 8 Mbps였는데 실제 결과는 25~60 Mbps였다.** 복잡한 장면이라 인코더가 목표를 지키지 못한 것으로 보인다. 파일 크기가 두 배 넘게 다르므로 화질과 압축 노력까지 같은 비교가 아니다. 특히 CPU 방식은 소프트웨어 인코더인 x264를, 나머지는 하드웨어 인코더를 우선 썼다.

| 같은 자료를 다르게 읽으면 | 결과 |
| --- | --- |
| M4 Max, GPU 대 Remotion과 FFmpeg | 29.1배 |
| M5 Max의 10월 측정, 같은 비교 | 15.1배 |
| M5 Max에서 Remotion을 탭 8개로 돌렸을 때 | 13.7배 |
| M4 Max, **GPU 없이 CPU로** 그린 fframes 대 Remotion과 FFmpeg | 1.5배 |

M5 Max 측정은 이전 버전의 렌더러였다. 또 이 측정에서 Remotion과 FFmpeg를 쓴 쪽의 브라우저는 GPU가 아니라 소프트웨어로 그림을 그렸다. GPU가 없는 서버에서 돌릴 계획이라면 29배가 아니라 마지막 줄부터 봐야 한다.

원자료에는 측정 당시 저장소에 커밋되지 않은 변경이 있었다는 표시(`dirty: true`)도 있다. 기록된 커밋만으로 같은 실행 파일을 만들 수 있다고 보기는 어렵다.

### 9.3 반대 결과가 나온 외부 측정

브라우저용 영상 도구 Mediabunny 쪽 개발자는 같은 장면을 **1080p**로 다시 만들어 [비교를 공개했다](https://github.com/Vanilagy/fframes-mediabunny-benchmark). React 대신 브라우저의 Canvas 2D를 직접 호출했다.

| Apple M4 (10코어), 3회 | 내보내기 시간 |
| --- | --- |
| fframes | 17.7초, 18.7초, 18.0초 |
| Chrome과 Mediabunny | **13.8초, 13.6초, 14.0초** |

이 조건에서는 브라우저가 약 1.3배 빨랐다. 작성자는 4K에서는 fframes가 조금 더 빠르다고 적었지만 수치는 제시하지 않았다. 이 측정도 이해관계가 있는 쪽의 결과이고, 10월 초의 fframes를 썼으므로 이후 개선은 들어 있지 않다.

두 결과를 함께 보면 그림이 선명해진다. **느린 것은 "브라우저" 자체보다 10만 개의 React 컴포넌트를 매 프레임 다루는 방식에 가깝다.** fframes가 빠른 것은 사실이지만 "네이티브라서 브라우저보다 29배 빠르다"는 요약은 맞지 않는다. 제삼자의 중립적인 측정은 찾지 못했다.

### 9.4 직접 잴 때의 조건

1. 자기 영상에서 대표 장면 세 개를 고른다. 글자 위주, 사진과 영상 위주, 효과 위주로 나누면 좋다.
2. 해상도, 코덱, 화질 설정을 맞추고 **결과 파일 크기와 화질**도 함께 기록한다.
3. 최소 다섯 번 재고 순서를 섞는다. 앞 작업의 열과 부하가 다음 측정에 영향을 준다.
4. 첫 빌드 시간과 코드를 고친 뒤 다시 빌드하는 시간을 따로 잰다. 실제 작업에서는 이 시간이 더 자주 든다.

## 10. 검사 도구: 이 프로젝트의 숨은 강점

모든 fframes 영상은 같은 명령줄 도구를 갖는다.

| 명령 | 하는 일 | 쓰임 |
| --- | --- | --- |
| `render` | 영상 전체나 일부 내보내기 | `--draft`는 크기를 절반으로 줄여 빠르게 확인 |
| `frame 1s,50%` | 원하는 시점의 그림만 저장 | 글자 잘림, 정렬 확인 |
| `strip -n 12` | 여러 시점을 한 장에 모음 | 전체 흐름 훑어보기 |
| `onion` | 여러 프레임을 겹쳐 한 장으로 | 움직임의 경로 확인 |
| `inspect` | 없는 글꼴과 파일, 화면 밖으로 잘린 글자, 잘못된 숫자 찾기 | 자동 검사. 오류가 있으면 종료 코드 2 |
| `inspect --pops` | 한 프레임 만에 갑자기 바뀐 부분 찾기 | 요소가 툭 나타나는 실수 발견 |
| `audio analyze` | 음량, 최대치, 무음 구간 분석 | 업로드 전 음량 점검 |
| `timeline` | 장면과 소리의 배치 출력 | 구조 확인 |

`inspect --pops`는 화면을 8픽셀 칸으로 나눠 비교한다. 앞뒤로는 가만히 있는데 한 프레임에서만 크게 바뀐 칸을 찾고, 화면의 30%를 넘게 바뀌면 장면 전환으로 본다. 빠르게 지나가 눈으로 놓치기 쉬운 결함을 기계가 잡는다.

이 도구들은 결과를 **그림 파일과 JSON**으로 내놓는다. CI에서 영상의 문법 검사처럼 쓸 수 있고, 영상을 직접 재생할 수 없는 AI 코딩 도구도 결과를 확인할 수 있다.

```bash
cargo run --release -- inspect --pops --json
cargo run --release -- strip -n 12
cargo run --release -- audio analyze --waveform waveform.png
```

## 11. 네이티브 미리보기

![주황색 GPU 장면 아래에 장면 표시, 필름 띠, 소리 파형 세 줄이 있는 네이티브 미리보기 창](https://raw.githubusercontent.com/dmtrKovalenko/fframes/4c2a9e163fb82a67316b9c5944d6592c3e3a3b5c/fframes-native-player/screenshots/fframes-intro.webp)

*장면, 필름 띠, 소리를 함께 보여 주는 미리보기. 출처: [fframes](https://github.com/dmtrKovalenko/fframes) (MIT).*

1.5.0에서는 화면을 멈추고 오른쪽 버튼으로 의견이나 그림을 남길 수 있다. 남긴 내용은 프레임 번호, 장면 이름, 좌표와 함께 JSON으로 나온다. "두 번째 장면의 로고를 조금 왼쪽으로"라는 말 대신 정확한 위치가 전달된다.

두 가지를 알고 써야 한다. 의견은 창을 닫으면 사라지므로 복사하거나 출력을 저장해야 한다. 그리고 Windows에서는 이 의견 창에 [일본어 등 비라틴 문자가 네모(□)로 표시되는 문제](https://github.com/dmtrKovalenko/fframes/issues/343)가 열려 있다. 신고에 따르면 전달되는 JSON은 정상이며, 영상 속 글자의 문제도 아니다. 한글도 같은 영향을 받을 가능성이 있다.

## 12. 글자, 자막, 한국어

글자 너비를 글꼴 파일에서 직접 재므로 줄바꿈 위치가 컴퓨터마다 달라지지 않는다. 단, 글꼴을 프로젝트의 `media/` 폴더에 넣었을 때의 이야기다. 시스템 글꼴에 의존하면 다른 컴퓨터에서 모양이 달라진다.

![같은 자막을 강조, 노래방, 차례로 나타내기, 단어별 표시의 네 방식으로 보여 주는 화면](https://raw.githubusercontent.com/dmtrKovalenko/fframes/4c2a9e163fb82a67316b9c5944d6592c3e3a3b5c/examples/_previews/captions.png)

*같은 대본에 적용한 네 가지 자막 방식. 출처: fframes 저장소.*

한국어 영상을 만들 때는 다음을 먼저 확인한다.

- 쓰려는 굵기의 한글 글꼴 파일을 모두 넣는다. 새 프로젝트에 기본으로 들어 있는 것은 DM Sans 한 굵기다.
- 글꼴의 영상 사용과 파일 포함 배포가 허용되는지 확인한다. 글꼴이 실행 파일에 그대로 들어갈 수 있다.
- `inspect`로 빠진 글자가 없는지 검사한다.
- 긴 문장의 줄바꿈을 직접 본다. [태국어 줄바꿈이 되지 않는 문제](https://github.com/dmtrKovalenko/fframes/issues/357)가 열려 있어 언어별 처리가 완전하지 않다. 한국어에서는 시험하지 않았다.

## 13. 소리: 작은 믹싱 장비가 들어 있다

```rust
AudioMap::from([
    AudioTrack::new("music.mp3", Second(0.)..Eof)
        .gain_db(-16.).fade_in(1.).fade_out(2.)
        .duck_under_voice(),               // 말할 때 음악을 자동으로 낮춘다
    AudioTrack::new("voice.wav", Second(0.5)..Eof)
        .highpass(80.)                     // 낮은 울림 제거
        .normalize_lufs(-16.)              // 음량 맞추기
        .voice(),
])
```

음성이 나올 때 음악을 12 dB 낮추는데, 말이 시작되기 **직전부터** 부드럽게 줄인다. 미리 전체 배치를 알고 있어 가능한 방식이다. 12 dB는 진폭으로 약 4분의 1이다.

$$
10^{-12/20} \approx 0.25
$$

마지막에는 5밀리초 앞을 내다보는 리미터가 최대치를 −1 dBFS로 제한한다. 문서는 웹 영상에 전체 음량 약 −14 LUFS를 권한다. 소리 편집 프로그램을 따로 오가지 않아도 되는 수준이다.

효과를 넣은 트랙은 메모리에 통째로 올린다. 48 kHz 스테레오 기준 1분에 약 23 MB이므로, 30분짜리라면 트랙 하나에 약 690 MB가 된다.

## 14. 셰이더와 3D

![검은 배경 위에 보라색 점으로 이루어진 뒤틀린 고리](https://raw.githubusercontent.com/dmtrKovalenko/fframes/4c2a9e163fb82a67316b9c5944d6592c3e3a3b5c/examples/_previews/shader-mode.jpg)

*GPU 셰이더 예제. 출처: fframes 저장소.*

SkSL이나 Shadertoy 코드를 SVG의 그림처럼 끼워 넣을 수 있다. 자르기, 투명도, 위치 변환이 그대로 적용된다. Shadertoy 코드 중 `texture()` 호출과 함수형 매크로는 고쳐 써야 한다.

![흰색 로봇 팔이 작업대 위에 글자를 놓는 3D 장면](https://raw.githubusercontent.com/dmtrKovalenko/fframes/4c2a9e163fb82a67316b9c5944d6592c3e3a3b5c/examples/_previews/arm.jpg)

*내장 3D 기능으로 만든 단편. 출처: fframes 저장소.*

3D는 three.js와 비슷한 구성을 따른다. 금속 재질, 부드러운 그림자, 반사, 심도, 움직임 흐림을 갖췄고 glTF 모델도 읽는다. 그림자는 해 역할의 빛만 만들고 반사면은 장면당 하나라는 제한이 있다. **제품 소개나 짧은 연출에는 충분하지만 Blender를 대신하는 도구는 아니다.**

![3D 모니터 화면 안에 SVG로 만든 화면과 회전하는 입방체가 보이는 장면](https://raw.githubusercontent.com/dmtrKovalenko/fframes/4c2a9e163fb82a67316b9c5944d6592c3e3a3b5c/examples/_previews/svg-in-3d.jpg)

*SVG 화면을 3D 모니터에 붙이고 그 안에 다시 3D를 넣은 예제. 출처: fframes 저장소.*

렌더러마다 할 수 있는 일이 다르다는 점이 함정이다.

| 기능 | CPU (tiny-skia) | Skia CPU | Skia GPU | 웹 편집기 |
| --- | --- | --- | --- | --- |
| 도형과 글자 | 됨 | 됨 | 됨 | 됨 |
| 셰이더 | **아무것도 그리지 않음** | 됨 | 됨 | 자리 표시만 |
| 3D | 됨 | 됨 | 됨 | 절반 크기 |
| 새 프로젝트의 `preview` 명령 | 없음 | - | 됨 | - |

셰이더를 쓴 영상을 CPU 방식으로 내보내면 그 부분이 비어 나온다. CI의 기본 렌더러가 무엇인지 확인해야 하는 이유다.

## 15. AI 코딩 도구와 함께 쓰는 설계

프로젝트는 스스로를 "비디오 바이브 코딩 프레임워크"라고 소개한다. AI 도구용 [작업 지침](https://github.com/dmtrKovalenko/fframes/blob/main/skills/fframes-video/SKILL.md)도 함께 배포한다. 문구만 보면 유행처럼 보이지만 내용은 구체적이다. 먼저 시청자와 핵심 메시지를 정하게 하고, 모든 요소가 같은 방식으로 떠오르거나 박자마다 화면 전체가 흔들리는 흔한 실수를 금지 목록으로 적었다.

```mermaid
flowchart LR
  brief["기획<br/>누가, 어디서, 무엇을"] --> code["코드 작성"]
  code --> check["자동 검사<br/>inspect, strip, audio"]
  check -->|"문제 발견"| code
  check --> preview["사람이 미리보기"]
  preview -->|"위치와 그림이 담긴 의견"| code
  preview --> render["최종 내보내기"]
```

AI가 특히 약한 부분은 결과를 눈으로 확인하는 일이다. fframes는 한 장짜리 그림과 숫자로 결과를 돌려주어 이 약점을 보완한다. 물론 **AI 없이도 쓸 수 있다.** 이용자의 같은 질문에 제작자는 기본적인 Rust와 SVG이므로 [직접 읽고 쓰면 된다](https://github.com/dmtrKovalenko/fframes/issues/363)고 답했다.

## 16. 설치와 첫 영상

```bash
cargo install --locked cargo-fframes
cargo fframes new my-video
cd my-video
cargo run --release -- preview
cargo run --release -- render
```

| 환경 | 준비된 바이너리 | 주의할 점 |
| --- | --- | --- |
| macOS (arm64, x86_64) | FFmpeg, Skia | 가장 많이 시험된 환경으로 보인다 |
| Linux (arm64, x86_64) | FFmpeg, Skia | 시스템 패키지가 필요하다. 배포판의 x264 버전 차이로 [연결에 실패한 사례](https://github.com/dmtrKovalenko/fframes/issues/192)가 있었고, 수정은 1.5.0 이후에 들어갔다 |
| Windows (x86_64) | FFmpeg | FFmpeg를 소스에서 빌드할 수 없다. LLVM과 MSVC가 필요하다 |

미리 만들어진 조합을 벗어나면 첫 빌드가 약 20분까지 걸릴 수 있다고 안내한다. 이 과정에서 외부 바이너리를 내려받으므로, 폐쇄망이나 엄격한 보안 환경에서는 출처와 해시를 먼저 확인해야 한다.

## 17. 라이선스: MIT지만 결과물의 배포 방식에 따라 달라진다

fframes 자체는 MIT다. 문제는 함께 묶이는 부품이다. H.264 인코더 x264와 H.265 인코더 x265는 GPL이다. 새 프로젝트는 x264를 쓰는 설정으로 만들어지며, 이때 `libav-agree-gpl` 기능을 켜서 조건에 동의한다고 표시한다.

| 하려는 일 | 생각할 점 |
| --- | --- |
| 회사 안에서 돌려 **영상 파일만** 배포 | 보통 GPL의 소스 공개 문제와는 거리가 있다. 코덱 특허는 별도로 확인 |
| x264가 들어간 **실행 프로그램을 고객에게 배포** | GPL 의무를 검토해야 한다. FFmpeg는 정적으로 묶인다 |
| GPL을 피해야 함 | 하드웨어 인코더 등 다른 코덱 구성을 고르고 실제로 묶인 라이브러리를 확인 |

법률 자문이 아니라 확인할 항목의 정리다. [FFmpeg의 라이선스 안내](https://www.ffmpeg.org/legal.html)를 함께 읽고, 제품에 넣는다면 전문가의 검토를 받는 편이 안전하다.

## 18. 품질 관리와 알려진 문제

### 18.1 잘하고 있는 것

- 예제의 주요 프레임을 기준 이미지와 비교하는 시험을 Linux, macOS, Windows에서 돌린다. 세 렌더러가 **같은 기준 이미지**를 통과해야 한다.
- 프레임이 정확히 한 번씩 배정되는지, 조각이 이어지는지 확인하는 테스트가 있다.
- 그래픽카드가 없는 Linux와 Windows 시험 서버에서는 소프트웨어로 구현한 Vulkan을 써서 GPU 경로까지 시험한다.

### 18.2 소스에서 찾은 빈틈

[CI 설정](https://github.com/dmtrKovalenko/fframes/blob/4c2a9e163fb82a67316b9c5944d6592c3e3a3b5c/.github/workflows/main.yml)의 Linux "Build and Test" 작업에는 `continue-on-error: true`가 있다. **형식 검사, Clippy, 단위 테스트가 실패해도 전체 결과는 통과로 표시될 수 있다.** 화면 비교 시험과 Windows 작업은 별도로 실패를 잡으므로 무방비 상태는 아니다. 그래도 초록색 표시만 보고 모든 테스트가 통과했다고 믿으면 안 된다. 외부 도구 하나를 고정된 버전이 아니라 `master`로 불러오는 점도 공급망 관점에서 고칠 만하다.

### 18.3 열려 있는 문제

12월 29일 기준 이슈는 열린 것 20건, 닫힌 것 50건이다. 도입 전에 볼 만한 것을 골랐다. 모두 신고 내용이며 이 글에서 재현하지 않았다.

| 문제 | 영향받는 작업 |
| --- | --- |
| [늦게 시작하는 소리가 앞당겨져 재생됨](https://github.com/dmtrKovalenko/fframes/issues/381) | 화면 녹화 파일 편집 |
| [B프레임이 있는 AVI가 마지막 장면에서 멈춤](https://github.com/dmtrKovalenko/fframes/issues/380) | 오래된 영상 파일 |
| [영상 해독기를 끝까지 닫지 않아 메모리가 늘어남](https://github.com/dmtrKovalenko/fframes/issues/327) | 여러 촬영본을 쓰는 긴 영상 |
| [8 GB Mac에서 3분 영상이 6.98 GB를 사용하고 끝나지 않음](https://github.com/dmtrKovalenko/fframes/issues/214) | 메모리가 작은 컴퓨터 |
| [진행률이 100%인데 한참 더 걸림](https://github.com/dmtrKovalenko/fframes/issues/344) | 진행 상황을 보여 주는 서비스 |
| [AMD 그래픽 드라이버에서 비정상 종료](https://github.com/dmtrKovalenko/fframes/issues/179) | AMD GPU를 쓰는 Linux |

여러 스레드에서 [그림이 서로 뒤바뀌는 문제](https://github.com/dmtrKovalenko/fframes/issues/356)는 1.5.0에서도 재현됐고 12월 28일에 닫혔다(UTC). **1.5.0보다 나중에 고쳐진 문제**이므로, 사진을 많이 쓰는 영상이라면 다음 안정판을 기다리거나 결과를 꼼꼼히 확인해야 한다.

목록을 모아 보면 경향이 보인다. 도형과 글자로 만드는 모션 그래픽은 탄탄하고, **외부 영상 파일을 다루는 부분에 문제가 몰려 있다.**

8 GB Mac 사례에는 실용적인 교훈도 있다. 신고자가 사진을 필요할 때 읽게 고치고, 인코더 스레드를 3개로 줄이고, 하드웨어 인코더를 쓰자 같은 영상이 1.24 GB로 67초에 끝났다. 기본값이 큰 컴퓨터에 맞춰져 있으므로 메모리가 작으면 설정을 줄여야 한다.

## 19. 다른 도구와 비교

| 도구 | 언어 | 그리는 방법 | 라이선스 | 잘 맞는 일 |
| --- | --- | --- | --- | --- |
| **fframes** | Rust | Skia, tiny-skia | MIT (코덱은 별도) | 대량 자동 생성, 모션 그래픽 |
| [Remotion](https://www.remotion.dev/) | TypeScript, React | 브라우저 | 자체 라이선스. 직원 4명 이상의 영리 회사는 유료 | 웹 기술과 기존 화면을 활용한 영상 |
| [Motion Canvas](https://motioncanvas.io/) | TypeScript | 브라우저 Canvas | MIT | 설명 영상, 편집기와 함께 작업 |
| [Revideo](https://github.com/midrender/revideo) | TypeScript | 브라우저 | MIT | API로 영상 생성 |
| [Manim Community](https://www.manim.community/) | Python | Cairo, OpenGL | MIT | 수학과 과학 설명 |

Remotion은 개인, 직원 3명 이하의 영리 회사, 비영리단체가 [무료로 쓸 수 있다](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md). 속도 말고 다음 질문이 선택을 더 잘 가른다.

- **팀이 이미 React를 쓰는가.** 그렇다면 Remotion의 배우는 비용이 훨씬 낮다. CSS와 웹 부품을 그대로 쓸 수 있다.
- **HTML과 CSS 배치가 필요한가.** fframes의 화면은 SVG다. 자동으로 늘어나는 상자 배치 같은 기능을 기대하면 직접 계산할 일이 많다.
- **수식이 많은가.** Manim이 이 분야의 도구와 예제를 가장 많이 갖췄다.
- **브라우저 없이 가볍게 돌려야 하는가.** fframes의 장점이 가장 크게 드러나는 조건이다.

## 20. 유지보수와 생태계

기여 기록은 제작자 Dmitriy Kovalenko에게 집중돼 있다. GitHub 집계에서 제작자가 301개, 다음 기여자가 7개다. 제작자는 이미지 비교 도구 odiff도 만들었고 그 도구를 이 프로젝트의 화면 시험에 쓴다. 개인 사이트에는 현재 OpenAI에서 일한다고 적혀 있지만, fframes가 그 회사의 프로젝트라는 근거는 찾지 못했다.

한 사람이 이끄는 프로젝트는 방향이 일관되고 빠르다. 반대로 그 사람이 바빠지면 멈춘다. 실제로 2025년 11월부터 약 열 달의 공백이 있었다. AMD와 NVIDIA 문제에서는 제작자가 해당 그래픽카드를 갖고 있지 않다고 밝힌 적도 있다. macOS 밖에서는 더 넉넉하게 시험해야 한다.

주변 프로젝트로는 6초 단편 [ff-tracking](https://github.com/mrsarac/ff-tracking), 음악과 화면을 맞춘 [ff-unmute](https://github.com/mrsarac/ff-unmute), Python 연결 도구 [fframes-py](https://github.com/Scr44gr/fframes-py), 자료 모음 [awesome-fframes](https://github.com/mrsarac/awesome-fframes)가 있다.

## 21. 도입 판단표

![Give numbers a rhythm 문구와 막대 네 개로 주간 활성 수치를 보여 주는 화면](https://raw.githubusercontent.com/dmtrKovalenko/fframes/4c2a9e163fb82a67316b9c5944d6592c3e3a3b5c/examples/_previews/signal-lab.jpg)

*데이터만 바꿔 반복 제작하기 좋은 형태의 예제. 출처: fframes 저장소.*

| 만들 것 | 추천 | 이유 |
| --- | --- | --- |
| 매주 숫자가 바뀌는 보고 영상 | 추천 | 데이터가 입력이고 결과를 자동 검사할 수 있다 |
| 이름만 다른 영상 수천 편 | 추천 | 실행 파일 하나로 서버에서 돌릴 수 있다 |
| 음악에 맞춘 제품 소개 | 추천 | 소리 분석과 정밀한 시간표를 갖췄다 |
| 팟캐스트 파형과 자막 | 시험 후 결정 | 기능은 있으나 긴 소리의 [시작 지연](https://github.com/dmtrKovalenko/fframes/issues/277)을 확인해야 한다 |
| 여러 촬영본을 자르고 붙이는 편집 | 비추천 | 열린 문제가 이 부분에 몰려 있다 |
| 웹사이트 화면을 그대로 넣기 | 비추천 | 브라우저 기반 도구가 자연스럽다 |
| 비개발자가 직접 고치는 영상 | 비추천 | 문구 하나를 바꿔도 코드와 빌드를 거친다 |

도입한다면 작은 것부터 단계를 밟는다.

1. 15초 영상 한 편을 골라 CPU와 GPU로 각각 내보내고 결과를 비교한다.
2. 실제로 쓸 서버와 같은 환경에서 시간, 최대 메모리, 파일 크기를 잰다.
3. 글꼴을 모두 프로젝트에 넣고 다른 컴퓨터에서 같은 그림이 나오는지 확인한다.
4. `inspect`를 CI에 넣어 빠진 글자와 파일을 막는다.
5. 버전을 `=1.5.0`처럼 고정한다. 과거에 [내부 패키지 버전이 맞지 않아 빌드가 깨진 일](https://github.com/dmtrKovalenko/fframes/issues/272)이 있었다.
6. 실행 파일을 배포한다면 묶인 코덱의 라이선스를 정리한다.

## 22. 정리

fframes의 진짜 강점은 "29배"라는 숫자보다 **영상을 검사할 수 있는 코드로 만들었다**는 데 있다. 프레임 하나를 뽑아 보고, 튀는 부분을 찾고, 음량을 재고, 같은 규칙으로 조각내어 이어 붙이는 과정이 잘 짜여 있다. 도형과 글자 중심의 영상을 자동으로 많이 만드는 팀이라면 진지하게 시험해 볼 만하다.

약점도 분명하다. 짧은 기간에 빠르게 커졌고, 한 사람에게 크게 의존하며, 외부 영상 파일을 다루는 부분은 아직 다듬는 중이다. 속도를 보고 고르더라도 결정은 자기 장면으로 잰 값으로 내려야 한다.

## 검토 범위

2026년 12월 29일에 커밋 `4c2a9e16`의 소스, README, 개발 문서, 벤치마크 원자료, CI 설정, 릴리스, 이슈를 읽었다. 모든 파일을 한 줄씩 읽은 것은 아니며 스프링, 스케줄러, 조각 기록기, 캐시, 검사 도구, 소리 혼합을 중심으로 봤다.

**fframes를 설치하거나 빌드하지 않았고 영상을 내보내지도 않았다.** 따라서 화질, 실제 속도, 사용감은 평가하지 않았다. 본문의 Python 예제 네 개는 소스의 규칙이나 공개된 수치를 옮긴 모형으로, 실행해 출력을 확인했다. Rust와 셸 예제는 공식 문서를 옮기거나 줄인 것으로 실행하지 않았다. GeekNews 본문과 댓글은 자동 접근이 차단돼 읽지 못했고, 게시 시각은 GeekNews의 공식 Bluesky 게시물로 확인했다.

## 참고

- [GeekNews · fframes](https://news.hada.io/topic?id=39904)
- [dmtrKovalenko/fframes](https://github.com/dmtrKovalenko/fframes)
- [fframes 공식 사이트](https://fframes.studio/)
- [docs.rs · fframes](https://docs.rs/fframes)
- [공식 벤치마크와 측정 방법](https://github.com/dmtrKovalenko/fframes/blob/main/render-bench/vs-remotion/README.md)
- [Vanilagy의 fframes와 Mediabunny 비교](https://github.com/Vanilagy/fframes-mediabunny-benchmark)
- [Remotion 라이선스](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md)
- [FFmpeg 라이선스 안내](https://www.ffmpeg.org/legal.html)
