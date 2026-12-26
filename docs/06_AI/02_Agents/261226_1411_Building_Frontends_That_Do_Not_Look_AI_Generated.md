# AI 느낌 안 나는 프런트엔드 만들기: "예쁘게" 대신 규칙, 부품, 근거를 주는 법

### 보라색 그라데이션, 똑같은 카드 3개, 가운데 정렬 히어로. AI에게 "세련되게 만들어 줘"라고만 하면 비슷한 화면이 나온다. 해결책은 더 긴 칭찬 형용사가 아니라 **결정을 대신 내려 주는 것**이다. 색·글자·간격을 파일로 고정하고, 핵심 부품은 검증된 것을 가져오고, 실제 서비스를 보고 구조를 정한 뒤, 숫자로 검사한다.

이 글은 2026년 12월 26일에 각 도구의 공식 사이트·저장소·요금 페이지를 확인해 정리했다. 개발을 처음 접하는 디자이너·기획자도 읽을 수 있게 용어를 풀어 썼고, 바로 붙여 쓸 코드와 지시문을 함께 실었다.

## 1. 왜 다 비슷해 보이는가

언어 모델은 다음에 올 내용을 확률로 고른다. 지시가 비어 있으면 학습 데이터에서 흔했던 "안전한 선택"이 반복해서 뽑힌다. Anthropic은 이 현상을 **분포 수렴(distributional convergence)** 이라고 부르고, Inter 글꼴, 보라색 그라데이션, 밋밋한 모션을 대표적인 결과로 들었다. [Anthropic 블로그, 2025-11-12](https://claude.com/blog/improving-frontend-design-through-skills)

![지시 없이 생성한 프로젝트 관리 서비스 랜딩 페이지. 흰 배경에 파랑에서 보라로 가는 그라데이션 제목과 버튼, 대시보드 자리표시 상자가 있다](https://assets.claude.com/5096e4e90054d8456dce2c8caa8c39e55e912119.png)

*별도 지침 없이 만든 화면. 출처: [Anthropic 블로그](https://claude.com/blog/improving-frontend-design-through-skills).*

![디자인 지침을 준 뒤 생성한 같은 주제의 랜딩 페이지. 어두운 배경과 큰 글자를 썼지만 여전히 그라데이션이 있다](https://assets.claude.com/0b9a125ecab8f3a75aaf877ac838dc371185ed5e.png)

*지침을 준 뒤의 화면. 출처: 같은 글. 훨씬 개성 있지만 제목과 버튼에 여전히 그라데이션이 남아 있다.*

### 1.1 보라색만 빼면 될까

아니다. 한 가지 기본값을 금지하면 모델은 **다음 기본값**으로 옮겨 가기 쉽다. Anthropic의 [frontend-design 지침](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md)은 새로 굳어진 "티 나는 조합"도 경계한다.

- 크림색 배경 + 세리프 제목 + 테라코타 강조색
- 거의 검은 배경 + 형광 강조색 하나
- 가는 선으로 칸을 나눈 신문 지면풍
- 같은 그림자를 가진 둥근 카드 반복
- 모든 소제목 위의 대문자 작은 라벨, 모든 버튼 끝의 `→`

즉 **"AI 느낌"은 특정 색이 아니라 이유 없이 고른 흔한 값**이다. 그래서 금지 목록보다 "이 서비스는 누구의 어떤 일을 돕는가"에서 출발한 선택이 필요하다.

## 2. 전체 작업 흐름

```mermaid
flowchart LR
  brief["1. 브리프<br/>누가, 무엇을, 어떤 분위기"] --> ref["2. 레퍼런스<br/>실제 서비스 3개 이상"]
  ref --> design["3. DESIGN.md<br/>색, 글자, 간격, 금지"]
  design --> parts["4. 핵심 부품<br/>필요한 곳만"]
  parts --> gen["5. 에이전트 구현"]
  gen --> check{"6. 검사<br/>대비, 키보드, 모션, 모바일"}
  check -->|"실패"| design
  check -->|"통과"| ship["7. 배포"]
```

순서가 중요하다. 화려한 부품부터 고르면 페이지가 부품 전시장이 된다. 규칙을 먼저 정하고 부품을 규칙에 맞춘다.

## 3. 브리프: 형용사 대신 사실

| 나쁜 지시 | 바꾼 지시 |
| --- | --- |
| 예쁘게 만들어 줘 | 병원 원무과 직원이 하루 8시간 보는 접수 화면이다. 한 화면에 환자 20명이 보여야 한다 |
| 모던하게 | 장식보다 정보 밀도가 우선이다. 강조색은 "지금 처리할 일"에만 쓴다 |
| 애플처럼 | 본문 16px, 여백은 8의 배수, 그림자 없이 1px 선으로 구분한다 |

오른쪽처럼 쓰면 모델이 추측할 빈칸이 줄고, 결과가 틀렸을 때 무엇이 틀렸는지 말할 수 있다.

## 4. DESIGN.md: 디자인 결정을 파일로 고정하기

`DESIGN.md`는 색·글꼴·간격 같은 값(**디자인 토큰**)과 그 값을 쓰는 이유를 한 마크다운 파일에 적는 방식이다. 채팅에 매번 설명하는 대신 저장소에 두고 에이전트가 읽게 한다.

Google Labs는 이 형식의 명세를 공개했다. 저장소는 2026년 4월 11일 02:54 KST에 만들어졌고, [발표 글](https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-design-md/)은 4월 22일 01:00 KST에 올라왔다. 라이선스는 Apache-2.0이며 **아직 alpha 단계**다. [google-labs-code/design.md](https://github.com/google-labs-code/design.md)

![Google Stitch의 DESIGN.md 발표 이미지. DESIGN.md 파일의 형식 설명과 색 토큰 예시, 편집기 화면이 보인다](https://storage.googleapis.com/gweb-uniblog-publish-prod/images/Google_Stitch_Thumbnail_Sets_A_New_Standard.max-1440x810.png)

*출처: [Google 블로그](https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-design-md/).*

### 4.1 직접 써 보는 예시

파일은 두 층이다. 위의 YAML은 기계가 읽는 정확한 값, 아래 본문은 사람이 읽는 의도다. `{colors.primary}`처럼 토큰을 참조할 수 있다.

```md
---
version: alpha
name: Clinic Desk
colors:
  surface: "#F7F8F6"
  text: "#1B1F1D"
  text-muted: "#56605B"
  primary: "#0F6B52"
  on-primary: "#FFFFFF"
typography:
  h1:
    fontFamily: Pretendard
    fontSize: 1.75rem
  body:
    fontFamily: Pretendard
    fontSize: 1rem
rounded:
  sm: 4px
spacing:
  sm: 8px
  md: 16px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
    padding: 12px
---
## Overview
접수 직원이 종일 보는 업무 도구. 조용하고 밀도 높게.

## Colors
primary는 "지금 눌러야 하는 것"에만 쓴다. 장식에 쓰지 않는다.

## Layout
표를 기본으로 한다. 같은 크기의 카드 3개를 나열하지 않는다.

## Do's and Don'ts
- Do: 숫자는 오른쪽 정렬, 고정폭 숫자를 쓴다.
- Don't: 그라데이션, 이모지 아이콘, 의미 없는 통계 카드.
- Don't: 이 파일에 없는 색을 새로 만들지 않는다. 필요하면 먼저 묻는다.
```

명세의 도구 `@google/design.md`는 `lint`(깨진 참조, 대비 등 검사), `diff`, `export`(Tailwind·DTCG 변환) 명령을 제공한다. 위 예시는 명세 문법을 따라 이 글에서 작성한 것이며 공식 lint는 실행하지 않았다. 토큰 참조와 대비는 7.2절의 작은 검사기로 확인했다.

### 4.2 남이 만든 DESIGN.md 모음

| 곳 | 내용 | 비용 (2026-12-26) | 주의 |
| --- | --- | --- | --- |
| [Refero Styles](https://styles.refero.design/) | 사이트 소개상 "2,000+" 디자인 시스템 (Beta) | 열람·복사는 무료라는 2차 자료, 유료 조건은 확인 못 함 | 확인한 1개 항목은 YAML 머리말이 없었다. Google 명세 호환으로 가정하지 않는다 |
| [getdesign.md](https://getdesign.md/) | 요금 페이지 기준 750개, 그중 135개 무료 | Lite 0달러, Pro 연 199달러 | 홈 화면은 733개로 표시. 전체가 명세를 지키는지는 미확인 |
| [awesome-design-md](https://github.com/VoltAgent/awesome-design-md) | 134개 항목의 공개 저장소 | MIT | getdesign.md와 같은 VoltAgent 팀 운영 |

![Refero Styles 소개 이미지. 여러 서비스 로고에 둘러싸여 AI 에이전트를 위한 design.md 라이브러리라고 적혀 있다](https://styles.refero.design/opengraph-image.png)

*출처: [Refero Styles](https://styles.refero.design/).*

흔히 "550개 이상"처럼 소개되지만 수치는 계속 바뀐다. 더 중요한 것은 **권리**다. 이 파일들은 공식 자료가 아니라 제3자의 분석이다. 저장소의 MIT 라이선스는 텍스트 파일에 대한 것이지 그 브랜드의 로고·글꼴·이미지·고유한 외형을 쓸 권리가 아니다. 간격의 리듬과 글자 위계 같은 **원리를 빌리고, 색·글꼴·자산은 내 것으로 바꾼다.**

## 5. 핵심 부품만 가져오기

페이지 전체를 생성하게 하지 말고, 차별점이 필요한 한두 곳(히어로, 전환 효과)만 좋은 부품을 가져온다.

| 도구 | 성격 | 가져오는 방법 | 비용·라이선스 |
| --- | --- | --- | --- |
| [shadcn/ui](https://ui.shadcn.com) | 기본 부품. 코드가 내 프로젝트에 복사된다 | `npx shadcn@latest add <이름>` | MIT |
| [21st.dev](https://21st.dev) | 커뮤니티 React·Tailwind 부품 | "Copy prompt"로 Claude Code·Cursor에 붙여 넣기, 또는 CLI | 무료 하루 2회 잠금 해제, Pro는 연 결제 시 편집자당 월 10달러. 라이선스는 부품별 |
| [Aceternity UI](https://ui.aceternity.com) | 애니메이션 부품 | 레지스트리 등록 후 `npx shadcn@latest add @aceternity/<이름>` | 무료 100개 이상. 무료 부품의 명시적 라이선스는 찾지 못함 |
| [Magic UI](https://magicui.design) | 랜딩 페이지용 모션 부품 | `pnpm dlx shadcn@latest add @magicui/<이름>` | 본체 MIT, Pro 199달러(개인) |
| [Design Spells](https://designspells.com) | **코드가 아니라** 마이크로 인터랙션 사례집 | 보고 아이디어를 얻는다 | 조건 미확인 |

21st.dev는 2026년 12월 23일에 에이전트용 디자인 도구 중심으로 개편했다고 안내한다. 예전 사용법 글은 맞지 않을 수 있다. [21st.dev llms.txt](https://21st.dev/llms.txt)

"기본 shadcn/ui는 밋밋하니 화려한 라이브러리를 쓰자"는 조언은 절반만 맞다. 모두가 같은 반짝이 효과를 복사하면 그것이 새로운 AI Slop이 된다. **한 화면에 눈에 띄는 움직임은 하나**를 원칙으로 삼자.

### 5.1 움직임에는 끄는 방법이 있어야 한다

운영체제에서 "동작 줄이기"를 켠 사용자가 있다. 큰 확대나 이동은 어지럼을 일으킬 수 있다. [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion). 또한 5초 넘게 자동으로 움직이는 콘텐츠가 다른 내용과 함께 보이면, 필수가 아닌 한 멈추거나 숨길 수 있어야 한다(WCAG 2.2.2, 가장 기본인 A 등급). [W3C](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)

```css
.hero-item { animation: rise 420ms ease-out both; }

@keyframes rise {
  from { opacity: 0; transform: translateY(12px); }
  to   { opacity: 1; transform: none; }
}

@media (prefers-reduced-motion: reduce) {
  .hero-item { animation: none; }
}
```

위 코드는 `transform`과 `opacity`만 움직여 화면 배치를 다시 계산하는 비용을 피한다. [web.dev](https://web.dev/articles/animations-guide) 복사해 온 부품이 이 설정을 따르는지는 **부품마다 다르다.** 레지스트리 코드를 문자열로 훑어본 결과 일부에는 처리가 있고 일부에는 없었다(실행 시험은 아니다). React의 Motion을 쓴다면 `<MotionConfig reducedMotion="user">`가 도움이 되지만 CSS·캔버스 애니메이션은 따로 확인한다. [Motion 문서](https://motion.dev/docs/react-accessibility)

## 6. 레퍼런스: 만들기 전에 실제 화면 보기

| 갤러리 | 볼 것 | 거르는 기준 | 비용 |
| --- | --- | --- | --- |
| [유아이볼](https://uibowl.io) | 국내 앱·웹 화면. 온보딩, 로그인 등 패턴별 | 패턴, 컴포넌트, 업종, MAU, 매출, 색 | 무료 + 유료 멤버십 |
| [Land-book](https://land-book.com) | 랜딩 페이지 모음 | 색, 글꼴, 스타일, 업종 (2차 자료) | 부분 유료 (2차 자료, 자동 접속이 막혀 직접 확인 못 함) |
| [Awwwards](https://www.awwwards.com) | 수상 후보·수상 웹사이트 | 분류, 태그, 기술, 국가, 색, 글꼴 | 열람 외 유료 요금제 있음 |

![Awwwards의 오늘의 사이트 인증서 여러 장](https://assets.awwwards.com/assets/redesign/images/pages/evaluation-system/cover.jpg)

*출처: [Awwwards 평가 안내](https://www.awwwards.com/about-evaluation/).*

Awwwards 평가 비중은 다음과 같다. [평가 기준](https://www.awwwards.com/about-evaluation/)

$$
S = 0.40\thinspace D + 0.30\thinspace U + 0.20\thinspace C + 0.10\thinspace T
$$

$D$는 디자인, $U$는 사용성, $C$는 창의성, $T$는 콘텐츠 점수다. 디자인과 창의성이 60%이므로, 수상작의 실험적인 구성을 업무용 화면에 그대로 옮기면 맞지 않을 수 있다.

### 6.1 베끼지 않고 참고하기

- 한 곳이 아니라 **3곳 이상**을 비교해 공통 원리(위계, 여백, 흐름)를 뽑는다.
- 문구, 그림, 아이콘, 색은 직접 만든다.
- 남의 화면 캡처 한 장을 주고 "똑같이 만들어"라고 하지 않는다.

국내에서는 UI를 베낀 서비스에 부정경쟁방지법 위반을 인정한 판결이 보도된 바 있고([기사](https://v.daum.net/v/20210422104946493)), 화면 디자인도 디자인권 등록 대상이 될 수 있다([법률신문](https://www.lawtimes.co.kr/news/articleViewAmp.html?idxno=169023)). 구체적인 사안은 법률 검토가 필요하다.

## 7. "의도 있어 보이는" 화면의 기초 세 가지

### 7.1 간격과 글자 크기를 몇 개로 제한한다

13px, 17px, 23px가 섞이면 어수선해진다. IBM Carbon의 간격 단계는 2, 4, 8, 12, 16, 24, 32, 40, 48, 64px… 처럼 정해져 있다. [Carbon Spacing](https://carbondesignsystem.com/elements/spacing/overview/) 글자 크기는 흔히 기준값에 비율을 곱해 만든다.

$$
size_n = base \times r^{\thinspace n}
$$

예를 들어 $base=16$px, $r=1.25$이면 16, 20, 25, 31.25px가 된다. 관례적인 방법이며 반드시 따라야 하는 표준은 아니다.

### 7.2 색은 대비를 계산한다

WCAG의 대비율은 밝은 색과 어두운 색의 상대 휘도 $L_1, L_2$로 계산한다. [W3C](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

$$
CR = \frac{L_1 + 0.05}{L_2 + 0.05}, \qquad L = 0.2126R + 0.7152G + 0.0722B
$$

($R,G,B$는 sRGB 값을 선형화한 값이다.) 본문 글자는 4.5:1 이상, 큰 글자는 3:1 이상이 AA 기준이다. 위 예시 색을 계산하면 다음과 같다.

| 글자 / 배경 | 대비율 | 본문 AA |
| --- | ---: | --- |
| `#1B1F1D` / `#F7F8F6` | 15.64 | 통과 |
| `#56605B` / `#F7F8F6` | 6.12 | 통과 |
| `#FFFFFF` / `#0F6B52` | 6.47 | 통과 |
| `#9AA39E` / `#F7F8F6` (흐린 회색) | 2.43 | **실패** |
| `#FFFFFF` / `#A855F7` (흔한 보라 버튼) | 3.96 | **실패** (큰 글자만 가능) |

"세련돼 보이는" 흐린 회색 글씨가 읽히지 않는 경우가 많다. 눈대중 대신 계산한다.

#### 파일을 고칠 때마다 자동으로 검사하기

4.1절의 `DESIGN.md`를 읽어 없는 토큰을 참조하는지, 글자 대비가 4.5:1을 넘는지 검사하는 Node 코드다. 설치할 패키지는 없다. 이 예시의 구조만 읽는 작은 검사기이므로 공식 lint를 대신하지는 않는다.

```js
import { readFileSync } from "node:fs";

const doc = readFileSync(process.argv[2] ?? "DESIGN.md", "utf8");
const front = doc.split(/^---$/m)[1];

// 이 예시에 필요한 만큼만 읽는 작은 해석기 (일반 YAML 해석기가 아니다)
const tokens = {};
const stack = [];
for (const line of front.split("\n")) {
  const m = line.match(/^(\s*)([\w-]+):\s*(.*)$/);
  if (!m) continue;
  stack.length = m[1].length / 2;
  stack.push(m[2]);
  if (m[3]) tokens[stack.join(".")] = m[3].replace(/^"|"$/g, "");
}

const resolve = (value) =>
  value.replace(/^\{(.+)\}$/, (_, path) => {
    if (!(path in tokens)) throw new Error(`없는 토큰: ${path}`);
    return tokens[path];
  });

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const pairs = [
  ["본문", "{colors.text}", "{colors.surface}"],
  ["보조 글자", "{colors.text-muted}", "{colors.surface}"],
  ["주 버튼", tokens["components.button-primary.textColor"], tokens["components.button-primary.backgroundColor"]],
];
let failed = false;
for (const [name, fg, bg] of pairs) {
  const ratio = contrast(resolve(fg), resolve(bg));
  const ok = ratio >= 4.5;
  failed ||= !ok;
  console.log(`${ok ? "통과" : "실패"} ${name} ${ratio.toFixed(2)}:1`);
}
process.exitCode = failed ? 1 : 0;
```

```text
통과 본문 15.64:1
통과 보조 글자 6.12:1
통과 주 버튼 6.47:1
```

보조 글자를 `#9AA5A0`으로 흐리게 바꾸면 `실패 보조 글자 2.39:1`이 나오고 종료 코드가 1이 된다. 버튼 색을 정의하지 않은 `{colors.brand}`로 바꾸면 `없는 토큰: colors.brand` 오류로 멈춘다. CI에 넣으면 **"대비를 지켜라"라는 부탁이 통과하지 못하면 합칠 수 없는 조건**으로 바뀐다.

### 7.3 색 단계는 OKLCH로 만든다

`oklch(밝기 채도 색상각)`은 숫자의 밝기가 사람이 느끼는 밝기와 비교적 잘 맞아, 같은 색의 옅은 단계와 진한 단계를 만들기 좋다. [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/oklch)

```css
:root {
  --brand-strong: oklch(0.40 0.09 170);
  --brand:        oklch(0.50 0.10 170);
  --brand-soft:   oklch(0.94 0.03 170);

  --space-1: 4px;  --space-2: 8px;  --space-3: 16px;
  --space-4: 24px; --space-5: 40px;
}
```

OKLCH를 써도 대비가 자동으로 보장되지는 않으니 조합은 따로 계산한다.

## 8. 에이전트에게 주는 지시문

```text
1. 코드를 쓰기 전에 DESIGN.md를 읽고, 이 화면의 주 사용자와 가장 중요한 행동을 한 문장으로 말해.
2. 배치안 2개를 글로 제안해. 서로 구조가 달라야 해. 내가 고르면 구현해.
3. DESIGN.md에 없는 색, 글꼴, 간격을 만들지 마.
4. 내용이 없는 통계, 가짜 고객 후기, 가짜 로고를 채우지 마. 비면 비었다고 표시해.
5. 눈에 띄는 애니메이션은 화면당 하나, prefers-reduced-motion을 처리해.
6. 끝나면 375px와 1440px 화면을 직접 확인하고, 키보드만으로 조작해 본 결과를 보고해.
```

4번이 특히 중요하다. "10,000개 팀이 신뢰" 같은 문구는 AI가 쓴 티가 날 뿐 아니라 사실이 아니면 사용자를 속이게 된다.

## 9. 배포 전 점검표

| 항목 | 확인 방법 |
| --- | --- |
| 화면의 주인공이 하나인가 | 흐리게(블러) 보고도 가장 중요한 것이 보이는지 |
| 카드가 정말 필요한가 | 비교·선택 대상이 아니면 목록이나 표로 |
| 글꼴·크기·색 수가 적은가 | 개발자 도구에서 실제 값 확인 |
| 대비 | 본문 4.5:1, UI 요소 3:1 |
| 키보드 | Tab 이동 순서와 포커스 표시 |
| 모션 | 동작 줄이기 설정을 켜고 확인 |
| 모바일 | 가로 스크롤, 터치 영역 |
| 실제 데이터 | 긴 이름, 0건, 오류, 로딩 상태 |
| 권리 | 글꼴·이미지·부품의 라이선스 |

마지막 두 줄이 사람이 만든 것 같은 인상을 만든다. 빈 목록에 무엇을 보여 줄지, 이름이 40자일 때 어떻게 접을지 정한 화면은 생성 직후의 예시 화면과 다르다.

## 10. 정리

도구는 출발점을 줄 뿐이다. 순서는 **사용자 사실 → 레퍼런스에서 원리 추출 → DESIGN.md → 필요한 부품만 → 계산과 실사용 점검**이다. 디자인 시스템 파일과 컴포넌트 라이브러리를 그대로 복사하면 "남의 서비스 느낌"이나 "라이브러리 느낌"이 날 뿐이다. 자기 서비스의 이유가 담긴 선택이 있어야 AI 느낌이 사라진다.

## 검토 범위

2026년 12월 26일에 공개 페이지와 저장소를 확인했다. 어떤 도구도 설치하거나 가입하지 않았고, CSS 예시는 브라우저에서 실행하지 않았다. DESIGN.md 예시는 공식 lint 대신 7.2절의 검사기로 확인했으며, 정상 파일과 일부러 틀리게 만든 파일 두 개를 실행했다. 가격, 항목 수, 기능은 자주 바뀌므로 사용 전에 원문을 확인해야 한다. 외부 이미지의 권리는 각 출처에 있다.

## 참고

- [Anthropic · Improving frontend design through Skills](https://claude.com/blog/improving-frontend-design-through-skills)
- [anthropics/skills · frontend-design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md)
- [google-labs-code/design.md](https://github.com/google-labs-code/design.md)
- [Refero Styles](https://styles.refero.design/) · [getdesign.md](https://getdesign.md/) · [awesome-design-md](https://github.com/VoltAgent/awesome-design-md)
- [shadcn/ui](https://ui.shadcn.com) · [21st.dev](https://21st.dev) · [Aceternity UI](https://ui.aceternity.com) · [Magic UI](https://magicui.design) · [Design Spells](https://designspells.com)
- [유아이볼](https://uibowl.io) · [Land-book](https://land-book.com) · [Awwwards](https://www.awwwards.com)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [MDN oklch()](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/oklch)
