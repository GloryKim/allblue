# Rune 기술 보고서 · OpenCode 2.6.0의 데스크톱·웹 전환

2026년 12월 19일

**Rune은 Anomaly가 만든 MIT 라이선스의 Rust UI 프레임워크다.** OpenCode는 2026년 12월 17일 공개한 2.6.0에서 데스크톱과 `opencode serve`의 내장 웹 UI를 Rune으로 다시 구현했다. 데스크톱에서는 Rust 네이티브 앱이 화면을 직접 그리고, 웹에서는 공유 Rust UI 코드를 WebAssembly로 실행한다. 두 클라이언트는 OpenCode 서버에 연결해 세션과 에이전트 기능을 사용한다. 이번 전환의 중심은 코딩 에이전트의 화면을 그리는 방식과 클라이언트의 배포 구조다. [Rune 공식 저장소](https://github.com/anomalyco/rune) · [OpenCode 2.6.0 공식 변경 기록](https://opencode.ai/changelog/v2.6.0) · [전환 PR #70567](https://github.com/anomalyco/opencode/pull/70567)

| 시각 (KST) | 일어난 일 |
| --- | --- |
| 2026-10-22 14:51 | `anomalyco/rune` 저장소 생성 |
| 2026-11-05 02:45 | 실험용 클라이언트 `opencode-rune` 저장소 생성 |
| 2026-12-13 19:09 | OpenCode 본 저장소에 전환 PR #70567 병합 |
| 2026-12-16 | `opencode-rune` 보관 처리 |
| 2026-12-17 17:44 | OpenCode 2.6.0 공개 |
| 2026-12-18 20:30 | 2.6.4 공개. 웹의 JSPI 요구 사항 제거 |

![Rune으로 만든 어두운 테마의 설정 화면. 테마 선택, 강조 색, 스위치, 속도 조절 막대가 보인다](https://raw.githubusercontent.com/anomalyco/rune/fe9b5cfd5409a32d66958d3ecad4645197ae2c75/demo/settings-dark.png)

*Rune 저장소의 설정 화면 예제. 스위치와 글자까지 웹 브라우저 없이 Rune이 그린다. 출처: [Rune](https://github.com/anomalyco/rune)*

### 먼저 알아둘 말

| 용어 | 쉬운 설명 |
| --- | --- |
| Electron | 앱마다 Chromium 브라우저를 함께 넣어 웹 화면을 데스크톱 앱처럼 보여 주는 방식 |
| 네이티브 렌더링 | 브라우저를 거치지 않고 앱이 그래픽 장치에 직접 그리는 방식 |
| WebAssembly | Rust 같은 언어로 만든 프로그램을 브라우저에서 실행하는 형식 |
| 요소 트리 | 화면을 "상자 안에 글자와 버튼" 같은 포함 관계로 적은 구조 |
| 접근성 트리 | 화면 읽기 프로그램에 "이것은 켜진 스위치"라고 알려 주는 별도의 구조 |

브라우저는 글자 선택, 입력기, 화면 읽기 지원을 오랫동안 갖춰 왔다. 브라우저를 빼면 시작이 가벼워지는 대신 **이런 기능을 프레임워크가 직접 맡아야 한다.** 뒤에 나오는 접근성과 입력 지연 보고도 이 관점에서 읽을 수 있다.

## Rune은 화면을 어떻게 그리나

Rune 앱은 현재 상태를 받는 Rust 함수에서 `El` 요소 트리를 만든다. 예를 들어 버튼을 누르면 핸들러가 상태를 바꾸고, Rune이 뷰를 다시 평가해 목표 위치와 스타일을 계산한다. 개발자가 부여한 `.key(...)`는 업데이트 전후에 같은 요소를 식별하는 데 쓰인다. 런타임은 계산된 트리를 유지하며, 애니메이션 중에는 보존한 스프링 상태를 매 프레임 진행할 수 있다. 버튼의 목표 위치가 한 번 정해지면 이동 중인 매 프레임마다 뷰 함수를 호출할 필요가 없다. [Rune 코어 API 문서](https://github.com/anomalyco/rune/blob/dev/crates/rune/README.md) · [Rune 프레임 처리 구조](https://github.com/anomalyco/rune/blob/dev/ARCHITECTURE.md#one-frame-os-event-to-present)

```mermaid
flowchart LR
  st["앱 상태"] --> view["Rust 뷰 함수"]
  view --> tree["El 요소 트리<br/>key로 요소 식별"]
  tree --> lay["레이아웃·텍스트<br/>목표 위치와 스타일 계산"]
  lay --> draw["그리기 데이터"]
  draw --> gpu["GPU 백엔드<br/>Metal · D3D12 · Vulkan"]
  draw --> cpu["CPU 렌더링"]
  draw --> web["WebAssembly 캔버스<br/>WebGPU · WebGL2"]
  gpu --> scr["화면"]
  cpu --> scr
  web --> scr
  ev["입력 이벤트"] -->|"핸들러가 상태 변경"| st
```

### 코드로 보기

다음은 Rune의 `hello` 예제에서 스위치 부분을 줄여 옮긴 것이다. 원본은 MIT 라이선스다.

```rust
fn view(s: &State, _: &mut Cx<State>) -> El {
    let t = tok::theme(true);
    let knob = el().key("knob").size(18.0, 18.0).radius(9.0).fill(t.knob)
        .absolute(if s.on { 18.0 } else { 2.0 }, 2.0);
    let switch = el().key("switch").role("switch").label("Lights")
        .checked(s.on).focusable(true).size(38.0, 22.0).radius(11.0)
        .fill(if s.on { tok::accent(0, true) } else { t.control_off })
        .motion(motion::SNAPPY)
        .on_press(|s: &mut State| s.on = !s.on)
        .child(knob);
    col().w_full().h_full().center().child(switch)
}
```

손잡이의 목표 위치는 꺼짐일 때 2, 켜짐일 때 18이다. 코드에는 중간 위치가 없다. `.role`, `.label`, `.checked`는 눈에 보이는 모양이 아니라 화면 읽기 프로그램에 전달할 의미다. [hello 예제 원본](https://github.com/anomalyco/rune/blob/fe9b5cfd5409a32d66958d3ecad4645197ae2c75/examples/hello/src/main.rs)

중간 위치는 스프링 계산이 채운다. 현재 위치를 $x$, 속도를 $v$, 목표를 $x^*$라 하면 가속도는 다음과 같다. $k$는 당기는 힘, $c$는 멈추게 하는 힘이다.

$$
a = k\thinspace (x^* - x) - c\thinspace v
$$

이 구조를 작은 JavaScript 모형으로 옮기면 화면 함수를 몇 번 부르는지 셀 수 있다. Rune의 구현이 아니며 $k$와 $c$도 설명을 위해 정한 값이다.

```js
let viewCalls = 0;
const view = (state) => { viewCalls++; return { knob: state.on ? 18 : 2 }; };

const state = { on: false };
let target = view(state);               // 목표 위치 계산
const knob = { x: target.knob, v: 0 };  // key "knob"으로 유지되는 값

state.on = true;                        // 버튼을 눌러 상태가 바뀜
target = view(state);                   // 화면 함수는 이때 한 번 더 실행

const stiffness = 400, damping = 40, dt = 1 / 120;
const path = [];
for (let frame = 0; frame <= 60; frame++) {
  if (frame % 12 === 0) path.push(knob.x.toFixed(1));
  knob.v += (stiffness * (target.knob - knob.x) - damping * knob.v) * dt;
  knob.x += knob.v * dt;
}
console.log("손잡이 위치:", path.join(" → "));
console.log("그린 프레임: 61, view 호출:", viewCalls);
```

```text
손잡이 위치: 2.0 → 12.1 → 16.5 → 17.6 → 17.9 → 18.0
그린 프레임: 61, view 호출: 2
```

프레임 61개를 그리는 동안 화면 함수는 처음과 버튼을 누른 순간, 두 번만 실행됐다. `.key("knob")`은 새 트리의 손잡이가 조금 전의 그 손잡이라는 것을 알려 현재 위치와 속도를 이어 가게 한다.

### 구성 요소별 역할

| 구성 | 역할 |
| --- | --- |
| 레이아웃과 텍스트 | 요소의 크기·위치를 계산하고, 줄바꿈과 문자 배치를 처리해 화면에 그릴 데이터를 만든다. `rune-text`는 텍스트 배치, 글꼴 탐색, 글리프 래스터화를 맡는다. |
| 렌더링 | 그리기 데이터를 플랫폼의 그래픽 백엔드에 넘긴다. 대표 경로는 macOS의 Metal, Windows의 D3D12, Linux의 Vulkan이다. Rune은 첫 화면이나 GPU를 쓸 수 없는 환경을 위한 CPU 렌더링도 제공한다. |
| 플랫폼 통합 | 창과 메뉴, 클립보드, 한글 조합에 쓰이는 입력기(IME), 접근성 트리 등을 운영체제에 연결한다. 플랫폼별 지원 범위는 다르다. |
| 브라우저 | WebAssembly로 실행한 뷰를 캔버스에 그린다. 프레임워크는 WebGPU와 WebGL2 경로를 문서화하고 있으며, 화면 읽기 도구에 의미를 전달하는 별도 DOM 트리도 둔다. |

윈도와 메뉴처럼 운영체제 기능에 의존하는 부분은 Rune의 이식 가이드에서 지원 수준을 플랫폼별로 확인할 수 있다. [Rune 아키텍처](https://github.com/anomalyco/rune/blob/dev/ARCHITECTURE.md) · [Rune 웹 타깃 문서](https://github.com/anomalyco/rune/blob/dev/WEB.md) · [Electron 이식 가이드](https://github.com/anomalyco/rune/blob/dev/ELECTRON.md)

Rune은 macOS·Windows·Linux에 더해 iOS·Android·웹을 프레임워크 타깃으로 명시한다. OpenCode 2.6.0에서 확인되는 적용 대상은 데스크톱 3종과 브라우저다. Rune은 정식 릴리스 전 단계이며, 공식 문서는 `dev` 브랜치의 특정 커밋을 Cargo 의존성에 고정하도록 안내한다. [Rune 지원 대상과 의존성 설치 안내](https://github.com/anomalyco/rune#add-it) · [OpenCode 데스크톱 워크스페이스](https://github.com/anomalyco/opencode/blob/dev/packages/desktop/README.md)

Rune의 헤드리스 도구는 창을 열지 않고 화면을 PNG로 저장하는 `--snap`, 요소·좌표·접근성 트리를 파일로 출력하는 `--tree`, 입력을 재현하는 `--script`를 제공한다. 예를 들어 탭을 닫는 입력을 재현한 뒤 PNG로 화면을 비교하고, 트리에서 포커스 이동과 버튼 이름을 검사할 수 있다. 문서에 따르면 디버그 빌드에는 이 기능이 기본 포함되며 릴리스 빌드에서는 `tooling` 기능으로 켠다. [Rune 헤드리스 도구](https://github.com/anomalyco/rune/blob/dev/crates/rune/README.md) · [실행 예제 목록](https://github.com/anomalyco/rune/blob/dev/examples/README.md)

## OpenCode에 적용된 범위와 통합 경로

| 구성 | 2.6.0에서의 역할 |
| --- | --- |
| 데스크톱 앱 | `packages/desktop/apps/desktop`을 중심으로 Rust와 Rune이 채팅, 세션, 파일 검토 등 기본 화면을 그린다. Chromium 실행이 메인 UI의 시작 경로에서 빠졌다. |
| 웹 UI | `packages/desktop/apps/web`이 공유 UI를 WebAssembly로 빌드한다. 일반 배포판의 `opencode serve`는 이 번들을 제공한다. |
| 서버와 터미널 클라이언트 | OpenCode 서버가 세션과 에이전트 작업을 제공한다. CLI와 TUI는 별도 구성 요소다. 데스크톱은 로컬 OpenCode 서비스를 발견하거나 시작하고, 원격 서버에 연결할 수도 있다. |
| 데스크톱 안의 웹 브라우저 | 웹사이트를 여는 Chromium Embedded Framework(CEF) 기반 별도 프로세스다. `opencode serve`로 접속하는 웹 UI와 용도가 다르다. |

```mermaid
flowchart TB
  srv["OpenCode 서버<br/>세션과 에이전트 작업"]
  subgraph cl["2.6.0 클라이언트"]
    desk["데스크톱 앱<br/>apps/desktop · Rust와 Rune"]
    webui["웹 UI<br/>apps/web · WebAssembly<br/>opencode serve가 제공"]
  end
  crates["공유 crates<br/>UI와 세션 구성 요소"]
  cef["CEF 기반 내장 브라우저<br/>별도 프로세스"]
  cli["CLI · TUI<br/>별도 구성 요소"]
  desk --> srv
  webui --> srv
  cli --> srv
  crates -.-> desk
  crates -.-> webui
  desk -.-> cef
```

소스 트리에서는 `apps/desktop`과 `apps/web`이 실행 대상을 나누고, `crates/` 아래의 UI와 세션 구성 요소를 공유한다. [OpenCode 전환 PR #70567](https://github.com/anomalyco/opencode/pull/70567) · [웹 서버 연결 화면 PR #70593](https://github.com/anomalyco/opencode/pull/70593) · [데스크톱 워크스페이스 구성](https://github.com/anomalyco/opencode/blob/dev/packages/desktop/README.md) · [로컬 서비스 연결 안내](https://github.com/anomalyco/opencode-rune/blob/dev/docs/trying-opencode-rune.md)

12월 13일 전환 PR이 `anomalyco/opencode-rune`의 개발 이력을 OpenCode 본 저장소의 `packages/desktop`에 병합했다. 실험용 클라이언트 저장소 `opencode-rune`은 12월 16일 보관 처리됐고, 12월 17일 2.6.0에 통합 클라이언트가 출시됐다. 프레임워크 소스는 별도의 `anomalyco/rune` 저장소에서 관리한다. 로컬 OpenCode 체크아웃은 `891bb1ba`(2.4.5)이며, 해당 버전의 데스크톱 `package.json`에서 Electron과 SolidJS 의존성을 확인했다. [전환 PR과 병합 이력](https://github.com/anomalyco/opencode/pull/70567) · [보관된 클라이언트 저장소](https://github.com/anomalyco/opencode-rune) · [2.6.0 릴리스](https://github.com/anomalyco/opencode/releases/tag/v2.6.0)

## 2.6.0에서 사용자가 체감하는 변화

| 영역 | 변경 사항 |
| --- | --- |
| 창과 탭 | 탭을 끌어 별도 창으로 빼거나 다른 창으로 옮길 수 있다. 최근 닫은 창 최대 10개를 탭·패널·미전송 초안과 함께 복원한다. 닫은 초안 탭은 `Cmd/Ctrl+Shift+T`로 최대 7일 동안 첨부 파일까지 복원할 수 있다. |
| 세션과 화면 | 재시작하면 열었던 탭이나 새 초안으로 들어간다. 최근 열어 본 세션 30개를 캐시해 오프라인에서도 읽을 수 있다. 상단 탭이 기본이며 탐색 설정에서 측면 탭이나 사이드바를 선택할 수 있다. |
| 터미널과 문서 | 내장 터미널 에뮬레이터는 Ghostty-VT를 사용한다. Word·Excel·PowerPoint 미리보기는 필요할 때 별도 렌더러를 내려받는다. 내장 웹 UI에서는 Office 문서와 인라인 PDF 미리보기가 제공되지 않는다. |
| 렌더러 설정 | `Settings → Appearance → Renderer`에서 `Automatic`, `GPU`, `CPU`를 선택한다. 기본 글자 렌더링은 Windows·Linux에서 Windfoil, macOS에서 CoreText 안티앨리어싱이다. |
| 채팅과 검토 | 답변의 `ui` 코드 블록을 테마가 적용된 읽기 전용 화면 시안으로 표시한다. 인라인 diff에서 파일을 열 수 있고, Context 패널에서 사용량과 출처별 구성을 살펴보거나 JSON으로 내보낼 수 있다. |
| 내장 브라우저 | 기능을 켜면 앱 실행 직후 약 134~186 MB의 브라우저 엔진을 백그라운드에서 내려받는다. 일반 링크는 OS 기본 브라우저로 열리고, `Shift`를 누른 채 클릭하면 OpenCode 안에서 열 수 있다. 내장 브라우저를 처음 시작할 때 기존 Electron 브라우저 쿠키를 가져온다. |

하드웨어 GPU를 사용하는 데스크톱에서는 대화 타임라인의 부드러운 스크롤이 기본으로 켜진다. [OpenCode 2.6.0 공식 변경 기록](https://opencode.ai/changelog/v2.6.0) · [GeekNews 한국어 요약](https://news.hada.io/topic?id=39184)

## 성능 수치와 측정 조건

공식 발표는 **최대 100배 속도 향상, 설치 파일 최대 40% 감소, Windows 작업 관리자에서 메모리 최저 CPU 40 MB·GPU 90 MB**를 제시한다. 릴리스 노트에는 100배를 기록한 동작이나 측정 환경이 명시돼 있지 않다. CPU와 GPU 메모리는 서로 다른 항목이며, 릴리스 노트의 수치만으로 서버와 내장 브라우저까지 합친 사용량을 계산할 수 없다. [2.6.0 공식 발표의 성능 수치](https://opencode.ai/changelog/v2.6.0)

| 공개된 Windows 웜 스타트 기록 | 첫 화면 지표 | 입력 준비 지표 | 측정 조건 |
| --- | ---: | ---: | --- |
| Electron 44.4.3 빌드 | `firstPaint` 556 ms | `composerEditable` 597 ms | 패키징 빌드, 동일 번들 CLI, 이미 실행 중인 서비스, 5회 중앙값. [Electron PR #50327](https://github.com/anomalyco/opencode/pull/50327#benchmarks) |
| Rune 최적화 실험 빌드 | `first_frame` 38.1 ms | `input_ready` 40.0 ms | Windows 11, Core i7-12800H, GPU 캐시가 준비된 상태, 실험군과 대조군 18쌍. [Rune 클라이언트 PR #905](https://github.com/anomalyco/opencode-rune/pull/905) |

두 기록은 측정 시점과 지표 정의가 다르다. Rune 쪽 `first_frame`은 앱의 계측 지점이며, 화면 픽셀을 읽어 확인하는 `painted` 항목은 해당 실험에서 건너뛰었다. 같은 Rune 실험 안에서는 실행 파일의 일부 메모리 페이지를 미리 읽는 변경으로 첫 프레임 중앙값이 41.3 → 38.1 ms, 입력 준비 중앙값이 43.1 → 40.0 ms로 줄었다. 전환 전후의 배율을 구하려면 같은 환경과 지표로 두 앱을 비교한 측정이 필요하다. [Electron 벤치마크 조건](https://github.com/anomalyco/opencode/pull/50327#benchmarks) · [Rune 웜 스타트 실험 원자료](https://github.com/anomalyco/opencode-rune/pull/905)

## 업그레이드와 호환성

- **데스크톱 배포.** 2.5.1에서 자동 마이그레이션한다. SQLite 스키마 변경은 순방향이며, 같은 데이터베이스를 이전 버전에서 그대로 여는 다운그레이드는 지원하지 않는다. 배포 채널은 `latest`와 `dev`로 정리됐다. 업데이트는 전체 앱을 다시 받는 대신 검증된 바이너리 변경분을 적용하며, 쓰기 가능한 Linux AppImage와 압축을 푼 `.tar.zst` 설치본은 제자리에서 업데이트할 수 있다. [2.6.0 업그레이드 안내](https://opencode.ai/changelog/v2.6.0)
- **시스템 요구 사항.** 2.6.0 기준 macOS 13.0 이상, Windows 10 1803 이상, Linux `glibc 2.31` 이상이다. 설치 시 Linux x64는 `SSE4.2`와 `POPCNT`, Intel Mac은 `AVX`를 요구한다. [2.6.0 플랫폼과 CPU 요구 사항](https://opencode.ai/changelog/v2.6.0)
- **GUI 플러그인.** 2.6.0의 실험적 Psychoscript 방식은 일반 JavaScript 파일과 `plugin.toml`로 GUI 확장을 작성하고, `opencode plugin add`로 설치한 뒤 권한을 승인한다. `--plugin-hot`으로 개발 중 변경 사항을 다시 불러올 수 있다. 기존 GUI 플러그인은 새 런타임에 맞춰 수정하고 타입 가져오기 경로를 `@opencode/plugin/gui*`에서 `@opencode/plugin/gui-experimental/*`로 옮겨야 한다. `GET /api/plugin/gui`는 코드 대신 로컬 파일 경로를 반환한다. `server`와 `tui` 진입점은 계속 로드되며, 실험적 MCP Apps GUI 플러그인은 2.6.0 당시 이식 전이었다. [2.6.0 GUI 플러그인 변경 기록](https://opencode.ai/changelog/v2.6.0)
- **웹 페어링과 배포.** 기존 웹 UI의 `opencode_session` 쿠키 대신 다시 페어링하는 절차를 사용한다. 이는 데스크톱 내장 브라우저가 기존 웹사이트 쿠키를 가져오는 기능과 별개다. 리버스 프록시를 쓰는 경우 `app.js`와 `app_bg.wasm`의 `Cache-Control: no-cache`와 `ETag`를 보존한다. 2.6.0의 Nix flake CLI 패키지는 임시로 내장 웹 UI를 뺐으며, npm·Homebrew·AUR 등 일반 CLI 배포에는 포함했다. [2.6.0 웹 업그레이드 안내](https://opencode.ai/changelog/v2.6.0) · [웹 번들 통합 PR #70567](https://github.com/anomalyco/opencode/pull/70567)
- **웹 브라우저 버전.** 2.6.0 출시 시점에는 WebAssembly JSPI가 필요해 Chrome·Edge 137+, Firefox 153+, Safari·iOS·iPadOS 27+를 요구했다. WebGPU는 선택이었다. 12월 18일 2.6.4에서는 웹의 비동기 작업에 표준 Rust `async`/`await`를 사용하도록 바꿔 JSPI 요구 사항을 제거했다. 이에 따라 Chrome·Edge 114+, Firefox 112+, Safari·iOS 17.4+로 지원 범위가 넓어졌다. [2.6.0 브라우저 조건](https://opencode.ai/changelog/v2.6.0) · [2.6.4 변경 기록](https://opencode.ai/changelog/v2.6.4#broader-browser-support-on-web) · [JSPI 제거 PR #72249](https://github.com/anomalyco/opencode/pull/72249)
- **접근성과 입력 지연.** Rune은 플랫폼 접근성 트리를 제공하지만, 초기 2.6.x에서는 Windows NVDA 사용자가 대화 응답을 읽기 어려웠다는 보고와 일부 Windows 환경에서 입력란이 느려진다는 보고가 올라왔다. 2.6.4 릴리스에는 렌더링과 접근성 관련 수정이 포함됐다. [NVDA 회귀 보고 #72299](https://github.com/anomalyco/opencode/issues/72299) · [Windows 입력 지연 보고 #72295](https://github.com/anomalyco/opencode/issues/72295) · [2.6.4 수정 내역](https://opencode.ai/changelog/v2.6.4)

## 같은 버전에 포함된 에이전트·자동화 변경

다음은 2.6.0에 함께 배포된 OpenCode 기능이다. 렌더러의 응답성과 별도로 실제 세션 동작에 영향을 준다. [OpenCode 2.6.0 공식 변경 기록](https://opencode.ai/changelog/v2.6.0)

| 기능 | 2.6.0에서 달라진 점 |
| --- | --- |
| 자동화 | 전용 화면에서 스크립트와 인수를 보고, 기록과 상태를 유지하면서 편집할 수 있다. 코드 자동화의 기본 30초 제한이 빠졌으며, 필요하면 `timeout`을 지정한다. 포그라운드 `shell` 호출은 10분 뒤 백그라운드로 넘어간다. |
| 서브에이전트 | 기본 중첩 깊이가 1에서 2로 늘어 서브에이전트가 작업을 한 단계 더 위임할 수 있다. 로컬 세션끼리 생성·메시지 기능도 기본 활성화됐다. |
| 긴 대화 압축 | Claude의 432,000토큰 초과 컨텍스트에 432,000토큰 상한을 적용하고 약 367,200토큰에서 자동 압축한다. 직접 OpenAI API 키를 쓰는 GPT-6.1+ Sol·Terra의 입력 상한은 500,000토큰으로 안내됐다. |
| 이미지·영상과 모델 | `generate_image`의 참조 이미지는 최대 8장에서 16장으로 늘었다. 비율·해상도를 지정하고 반환된 이미지를 모두 보관할 수 있다. 이미지·영상 작업 진행률이 표시되며, GPT-6.3 Astra 전용 시스템 프롬프트와 일부 로그인 방식의 `persistent` 변형도 추가됐다. |
| MCP와 게이트웨이 | 연결된 MCP 서버가 `서버명:스킬명` 형태로 스킬을 노출한다. LiteLLM, Kong AI Gateway, 회사 계정 로그인과 사용자 지정 공급자의 모델 검색 기능이 기본 제공된다. |

## 검토 범위

공식 2.6.0 릴리스 노트를 중심으로 Rune 문서, 저장소 통합 PR, 공개 벤치마크 원자료, 2.6.4 변경 기록을 대조했다. 로컬에서는 2.4.5 체크아웃의 커밋과 데스크톱 의존성을 읽었다. 이 Mac에서 2.6.x를 빌드하거나 실행하는 검증과 독립 성능 측정은 이번 조사 범위 밖이다. Rust 예제는 공식 코드를 읽고 줄여 옮긴 것으로 빌드하지 않았고, 스프링을 설명하는 JavaScript 모형만 실행했다.

## 참고

- [Rune 저장소](https://github.com/anomalyco/rune)
- [Rune 아키텍처 문서](https://github.com/anomalyco/rune/blob/dev/ARCHITECTURE.md)
- [OpenCode 2.6.0 변경 기록](https://opencode.ai/changelog/v2.6.0)
- [OpenCode 2.6.4 변경 기록](https://opencode.ai/changelog/v2.6.4)
- [OpenCode 전환 PR #70567](https://github.com/anomalyco/opencode/pull/70567)
- [OpenCode 2.6의 데스크톱과 웹 전환을 다룬 글](261218_0140_OpenCode_2.6_Rune_Desktop_and_Web.md)
