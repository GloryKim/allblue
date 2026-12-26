# REA는 소프트웨어 동작의 근거를 어떻게 남길까

### 소스 파일을 두 개 읽었을 때와 진입점 파일만 읽었을 때, REA가 식별한 애플리케이션은 같았다. 분석한 구문과 남겨 둔 미확인 항목은 달라졌다. 직접 만든 견적 계산 예제로 이 차이를 확인하고, 할인 규칙의 실행 결과를 별도의 Node 테스트로 검증했다.

코딩 에이전트에게 “이 가격은 어디에서 계산하나요?”라고 물으면 함수 이름이나 파일 경로가 답으로 돌아올 수 있다. 유지보수에 쓰려면 한 걸음 더 필요하다. 어느 버전의 파일을 읽었는지, 호출 관계를 어디에서 찾았는지, 어떤 입력을 주어 실제 값을 확인했는지까지 돌아갈 수 있어야 한다. **REA는 이런 분석 결과를 근거 레코드인 Evidence로 남기는 로컬 도구**다. JavaScript·Electron의 파일 및 소스 관계를 관찰하는 기능과, 분석 결과를 터미널이나 코딩 에이전트에 전달하는 기능을 함께 제공한다. [REA 저장소](https://github.com/morluto/rea) · [JavaScript·Electron 공식 가이드](https://rea.tools/guides/javascript/)

GitHub 저장소 생성 시각은 2026년 4월 14일 09:51:32 KST다. 설계와 소스 경로는 `cfc4b8095c4595d9a7056068f4bb121b5589e2c3`에서 확인했다. 이 체크아웃의 `package.json`은 `7.1.0`을 기록하고 있으며, 실험은 별도로 배포된 npm 패키지 `rea-agents@7.2.0`으로 수행했다. 아래 수치는 배포판 CLI의 출력이다. [GitHub 저장소 메타데이터](https://api.github.com/repos/morluto/rea) · [검토한 소스 리비전](https://github.com/morluto/rea/tree/cfc4b8095c4595d9a7056068f4bb121b5589e2c3) · [체크아웃 패키지 정의](https://github.com/morluto/rea/blob/cfc4b8095c4595d9a7056068f4bb121b5589e2c3/package.json) · [7.2.0 릴리스](https://github.com/morluto/rea/releases/tag/rea-agents-7.2.0)

## 1. 배포 파일에서 어떤 근거를 얻을 수 있나

소스 저장소가 남아 있는 사내 앱에도 이런 분석이 필요할 수 있다. 예를 들어 오래된 배포본의 동작을 확인할 때는 **당시 배포한 파일**을 기준으로 진입점과 모듈 의존 관계를 찾아야 한다. Electron은 여러 파일을 `app.asar`라는 아카이브로 묶을 수 있다. REA의 JavaScript 정적 분석은 이 아카이브와 추출된 앱 디렉터리를 입력으로 받는다. 먼저 들어 있는 파일을 목록화하고, 분석 범위에 들어온 JavaScript를 실행 없이 구문 트리로 읽는다. 구문 트리(AST)는 선언, 함수 호출, 조건식 같은 문법의 구조를 노드로 표현한 것이다. [JavaScript 애플리케이션 입력 계약](https://github.com/morluto/rea/blob/cfc4b8095c4595d9a7056068f4bb121b5589e2c3/src/contracts/javascript/javascriptApplicationContract.ts) · [설치 및 일회성 CLI 안내](https://rea.tools/get-started/)

| 결과 | 견적 예제로 읽는 의미 |
| --- | --- |
| 아티팩트와 인벤토리 | 가격 계산 앱 디렉터리, 진입점을 선언한 `package.json`, 두 JavaScript 파일을 식별한다. |
| 앱 그래프 | 진입점, 로컬 모듈, 콘텐츠의 소속 및 의존 관계를 노드와 연결로 표현한다. |
| 의미 관계 그래프 | 함수, 인수, 값의 흐름, 반환 관계 등 소스 내부에서 추적한 후보와 미확인 항목을 표현한다. |
| Evidence 레코드 | 어떤 입력과 분석기가 어떤 위치에서 근거를 얻었는지, 분석 범위와 제약을 함께 기록한다. |

Electron에서는 화면 코드와 운영체제 기능을 처리하는 코드가 다른 프로세스에 있을 수 있다. 공식 가이드는 노트 내보내기 예제로 렌더러의 호출과 프리로드에서 노출한 API, 메인 프로세스의 파일 쓰기 처리기를 연결한다. 메시지 채널 이름이 소스에 문자열 리터럴로 드러나면 정적으로 이어 볼 수 있다. 실행 중 값으로 채널 이름을 만들거나 처리기 후보가 여럿이면 미확인·모호한 관계가 남을 수 있다. 임의의 호출이 실제로 실행되는지, 실패 조건에서 어떤 응답이 나오는지는 별도 실행에서 확인할 질문이다. [공식 노트 내보내기 예제](https://rea.tools/guides/javascript/) · [앱 그래프 구조와 권위](https://github.com/morluto/rea/blob/cfc4b8095c4595d9a7056068f4bb121b5589e2c3/docs/guides/javascript/javascript-application-graph.md)

## 2. CLI와 MCP가 공유하는 분석 경로

MCP는 코딩 에이전트가 도구에 구조화된 입력을 전달하고 결과를 받는 인터페이스다. 이 프로젝트에서는 터미널의 `analyze-javascript-application`과 MCP의 `analyze_javascript_application`이 같은 JavaScript 분석 서비스에 도달한다. CLI는 입력을 구문·스키마 검증을 거쳐 넘기고 파일이나 표준출력으로 결과를 내보낸다. MCP 바인딩은 도구 계약의 입력을 받고 분석을 호출한 뒤, 세션에 근거를 보존하고 규약에 맞는 결과를 보낸다. 공통 서비스는 입력 형식과 범위에 따른 인벤토리 및 구문 분석을 거쳐 그래프 연결을 검증하고 Evidence를 만든다. [CLI 구현](https://github.com/morluto/rea/blob/cfc4b8095c4595d9a7056068f4bb121b5589e2c3/src/cli/javascriptApplicationAnalysis.ts) · [MCP 도구 바인딩](https://github.com/morluto/rea/blob/cfc4b8095c4595d9a7056068f4bb121b5589e2c3/src/server/browserToolBindings.ts) · [공통 분석 서비스](https://github.com/morluto/rea/blob/cfc4b8095c4595d9a7056068f4bb121b5589e2c3/src/application/javascript/JavaScriptApplicationService.ts)

```mermaid
flowchart LR
    CLI["터미널 CLI"] --> A["JavaScript 애플리케이션 분석"]
    MCP["코딩 에이전트의 MCP 호출"] --> A
    F["로컬 디렉터리 또는 ASAR"] --> A
    A --> I["파일 인벤토리와 아티팩트 식별"]
    I --> S["선택한 소스의 구문 분석"]
    S --> G["앱 그래프와 의미 관계"]
    G --> E["Evidence · 출처와 범위 포함"]
    E --> V["요약 또는 저장된 전체 레코드"]
    T["별도의 Node 실행"] --> B["주어진 입력의 실제 출력"]
    V --> R["분석과 실행 결과 대조"]
    B --> R
```

전체 레코드에는 분석을 납득하는 데 필요한 세부 항목이 많다. 에이전트가 매 호출에서 전부 읽으면 맥락이 빠르게 커진다. `detail: "summary"` 요청을 지원하는 MCP 세션에서는 요약을 받고 `parent_evidence_id`를 써서 `inspect_analysis_view`로 세부 범위를 조회할 수 있다. CLI에서 실험한 `--detail summary --evidence_output FILE`은 표준출력으로 요약을 보내고 새 파일에 전체 Evidence 번들을 보존한다. 기존 번들의 정보로 원하는 보기를 만들면 대상 입력을 다시 읽을 필요가 없다. [MCP 결과 전달 계약](https://github.com/morluto/rea/blob/cfc4b8095c4595d9a7056068f4bb121b5589e2c3/docs/reference/mcp-contracts.md#tool-results) · [CLI와 Evidence](https://github.com/morluto/rea/blob/cfc4b8095c4595d9a7056068f4bb121b5589e2c3/docs/getting-started/cli.md)

분석 범위를 줄이는 설정은 따로 있다. CLI의 `--source-path index.cjs`에 대응하는 도구 입력은 `source_paths`다. 이미 인벤토리에 있는 정확한 상대 경로를 지정한다. 가져오는 모듈이 인벤토리에 있어 연결을 찾더라도, 선택하지 않은 파일의 소스 분석은 자동으로 추가되지 않는다. **어떤 바이트를 살펴봤는지와 어떤 결과를 한 번에 받는지는 별개의 결정**이다. [소스 선택과 출력 상세도 계약](https://github.com/morluto/rea/blob/cfc4b8095c4595d9a7056068f4bb121b5589e2c3/src/contracts/javascript/javascriptApplicationContract.ts) · [JavaScript 결과 조회 가이드](https://github.com/morluto/rea/blob/cfc4b8095c4595d9a7056068f4bb121b5589e2c3/docs/guides/javascript/javascript-application-workflows.md)

## 3. 같은 파일을 대상으로 두 번 분석했다

예제는 직접 만든 일반 CommonJS 패키지다. `package.json`의 `main`은 `index.cjs`를 가리킨다. `index.cjs`는 로컬 `discount.cjs`를 불러 할인율을 확인한다. 이 작은 구조를 택하면 대상 파일, 정적으로 발견한 연결, 실제 실행에서 확인할 산술 규칙을 함께 읽을 수 있다.

아래는 이 구조를 다시 적은 코드다. 당시 분석한 파일의 바이트까지 같다고 보장하지는 않으므로, 표의 AST 노드 수나 해시와 비교하는 용도로는 쓰지 않는다.

```js
// discount.cjs
exports.discountRate = (quantity) => (quantity >= 5 ? 0.1 : 0);
```

```js
// index.cjs
const { discountRate } = require("./discount.cjs");

function quote(quantity, unitPrice) {
  const subtotal = quantity * unitPrice;
  return subtotal - Math.floor(subtotal * discountRate(quantity));
}

module.exports = { quote };
```

| 확인한 값 | 소스 전체 | `index.cjs` 지정 |
| --- | ---: | ---: |
| 인벤토리의 관련 파일 | 3 | 3 |
| 파싱한 JavaScript 파일 | 2 | 1 |
| 방문한 AST 노드 | 67 | 45 |
| 발견 항목 | 4 | 3 |
| 파싱 실패 | 0 | 0 |
| 의미 관계 그래프의 미확인 항목 | 28 | 36 |
| 앱 그래프 범위 | `complete` | `partial` |
| 표준출력 요약 크기 | 10,453 B | 11,537 B |
| 내보낸 Evidence 번들 크기 | 138,330 B | 114,639 B |

두 실행에서 `normalized_result.root_artifact_sha256`은 같은 `c33a8df9…8004b7f`였다. 진입점 분석에서도 `require("./discount.cjs")`가 로컬 파일로 연결된다는 추론을 찾았다. 이 연결의 Evidence는 `index.cjs` 1행, 열 25–50을 가리킨다. `state`는 `inferred`, `authority`는 `static-relationship-inference`, `confidence`는 `high`였다. 값의 흐름을 분석하지 못한 지점은 미확인으로 남았다. 진입점만 선택했을 때는 `incomplete-module` 이유가 붙은 의미 관계가 12건 생겼다. 파싱 실패 0과 범위 `partial`은 동시에 성립한다.

#### 근거 레코드의 뼈대를 직접 만들어 보기

"어느 파일의 어디를 보고 한 말인가"를 남기는 원리는 짧은 코드로 확인할 수 있다. 다음은 위의 `index.cjs`에서 로컬 모듈 호출을 찾아 위치와 파일 해시를 적는 예제다. 정규식으로 글자만 찾으므로 구문 트리를 쓰는 REA를 대신하지 못한다.

```js
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const file = "index.cjs";
const source = readFileSync(new URL(file, import.meta.url), "utf8");
const lines = source.split("\n");
const evidence = [];

lines.forEach((line, i) => {
  for (const m of line.matchAll(/require\("(\.[^"]+)"\)/g)) {
    evidence.push({
      claim: `${file} → ${m[1]}`,
      state: "inferred", // 글자로 찾은 관계이며 실행해 본 것은 아니다
      at: { line: i + 1, columns: [m.index, m.index + m[0].length] },
      sha256: createHash("sha256").update(source).digest("hex").slice(0, 12),
    });
  }
});
console.log(JSON.stringify(evidence, null, 2));
```

출력에서 핵심만 옮기면 다음과 같다.

```json
{
  "claim": "index.cjs → ./discount.cjs",
  "state": "inferred",
  "at": { "line": 1, "columns": [25, 50] },
  "sha256": "46490a18dc0b"
}
```

파일이 한 글자라도 바뀌면 해시가 달라진다. 나중에 보고서를 읽는 사람은 **근거를 찾은 그 파일이 맞는지**부터 확인할 수 있다. `inferred`는 코드의 글자를 보고 추론했다는 뜻이며, 실제로 실행해 확인했다는 뜻이 아니다.

범위 표시는 그래프와 요약 보기마다 붙는다. 전체 실행에서 **앱 그래프의 범위는 `complete`**였다. 같은 출력의 의미 관계 그래프 `semantic_graph.unknowns`에는 호출 결과와 같은 미확인 항목 28개가 남았다. 진입점 실행에서는 앱 그래프가 `partial`이어도 요약 보기의 범위는 `complete-within-view`로 반환됐다. 이 상태는 요청한 보기에서 해당하는 항목을 모두 반환했다는 뜻이다. 실제로 전체 소스 요약은 보기 항목 4개 중 4개, 진입점 요약은 3개 중 3개를 반환했다. 두 결과를 함께 보관할 때 그래프 범위, 의미 관계 미확인 항목, 보기 범위를 각각 읽어야 한다. [그래프 범위 정의](https://github.com/morluto/rea/blob/cfc4b8095c4595d9a7056068f4bb121b5589e2c3/docs/guides/javascript/javascript-application-graph.md)

요약과 번들의 바이트 수도 독립적으로 달라졌다. 분석 범위를 줄이니 전체 번들은 약 17.1% 작아졌고 표준출력 요약은 약 10.4% 커졌다. 요약에는 범위와 제약 같은 메타데이터도 들어간다. 한 번의 소형 예제가 보여주는 것은 입력 범위, 저장 크기, 모델에 바로 전달할 크기가 서로 다른 지표라는 점이다. 이 수치로 대형 앱의 처리시간이나 에이전트 토큰 사용량을 추정하려면 추가 계측이 필요하다. [CLI 전달 계약](https://github.com/morluto/rea/blob/cfc4b8095c4595d9a7056068f4bb121b5589e2c3/docs/getting-started/cli.md)

## 4. 할인 경계는 입력을 넣어 확인했다

코드를 읽으면 수량 5개부터 할인율이 10%라는 설명을 세울 수 있다. 정적 분석은 모듈 관계와 소스 위치를 제공했다. 실제 산술 규칙은 예제 함수를 Node에서 호출해 기대값과 대조했다. 단가가 정수 센트인 경우 수량을 $q$, 단가를 $p$, 할인율을 $r(q)$라 두면 계산은 다음과 같다.

$$
r(q)=\begin{cases}
0 & q<5\cr
0.1 & q\geq 5
\end{cases}
\qquad
\operatorname{quote}(q,p)=qp-\lfloor qp\thinspace r(q)\rfloor.
$$

| 입력 | 기대값 | 별도 Node 실행 | 확인한 조건 |
| --- | ---: | ---: | --- |
| 4개 × 200센트 | 800센트 | 800센트 | 할인 시작 직전 |
| 5개 × 200센트 | 900센트 | 900센트 | 할인 시작 지점 |
| 5개 × 199센트 | 896센트 | 896센트 | 995센트에서 내림한 할인액 99센트를 뺌 |

같은 확인을 Node의 내장 테스트 도구로 적으면 다음과 같다.

```js
const test = require("node:test");
const assert = require("node:assert/strict");
const { quote } = require("./index.cjs");

for (const [quantity, unitPrice, expected] of [
  [4, 200, 800], // 할인 시작 직전
  [5, 200, 900], // 할인 시작 지점
  [5, 199, 896], // 할인액 99.5를 99로 내림
]) {
  test(`${quantity}개 × ${unitPrice}센트`, () => {
    assert.equal(quote(quantity, unitPrice), expected);
  });
}
```

`node --test`로 실행하면 세 건이 모두 통과한다. `discount.cjs`의 `>= 5`를 `> 5`로 바꾸면 세 건 가운데 두 건이 실패한다. 할인 경계를 한 개만 잘못 옮겨도 5개짜리 입력이 잡아낸다. 4개와 6개만 시험했다면 이 실수를 놓쳤을 것이다.

결과 파일에 세 입력과 기대값, 실제값을 보존했다. 수량·단가의 입력 검증, 음수, 큰 정수, 통화 처리 정책은 이 검증 범위 밖이다. 공개 배포품의 분석 결과도 같은 방식으로 읽을 수 있다. 소스에서 본 문법, 도구가 연결한 관계, 직접 넣은 입력의 결과는 서로 다른 근거를 가진다.

## 5. 어디까지 자동으로 받아들이고 어디서 확인해야 하나

| 리포트에 적고 싶은 주장 | 함께 남길 근거 |
| --- | --- |
| “프로그램의 진입점은 이 파일이다” | 분석한 아티팩트 식별값, `package.json`에 기록된 진입점, 값이 발견된 위치 |
| “이 모듈을 가져오는 경로가 있다” | 소스 범위, `imports` 연결, 해석된 파일 경로, 추론 상태 |
| “이 입력에서 이 결과가 나온다” | 동일한 배포 버전이나 테스트 예제, 실행 환경, 입력, 기대값 및 실제값 |
| “분석 도구가 이 구간을 확인하지 못했다” | 어떤 파일을 골랐는지, 분석 범위, 미확인 이유, 제한에 걸린 위치 |

대규모 앱의 효율적인 조사 순서는 문제를 작은 가설로 만들고, 가설을 평가할 수 있는 진입점과 의존 파일을 선택한 뒤, 결과 근거에서 비어 있는 부분을 확인하는 흐름이다. 예를 들어 사내 Electron 앱에서 “CSV 파일의 생성 위치”를 조사한다면 후보 처리기로 좁힌 정적 그래프를 보고, 테스트 사용자와 임시 디렉터리에서 실제 내보내기를 실행해 파일 경로와 내용 형식을 확인할 수 있다. 의존 파일을 좁혀 볼 때는 중간 단계가 빠진 상태를 기록하고 필요한 범위만 추가하면 된다. 배포판이 바뀌면 새 아티팩트의 식별값과 근거 위치도 다시 확인한다. [JavaScript 조사 순서와 근거](https://github.com/morluto/rea/blob/cfc4b8095c4595d9a7056068f4bb121b5589e2c3/docs/guides/javascript/javascript-application-workflows.md) · [공식 CSV 예제](https://rea.tools/guides/javascript/)

REA는 호스트에서 분석을 실행한다. 연결된 에이전트가 받는 Evidence에는 경로·코드 조각 등 업무 자료가 들어갈 수 있다. 조직에서 쓸 때는 조사할 앱의 접근 권한과 별도로, 세션과 증거 파일을 누가 읽을 수 있는지 확인할 필요가 있다. 이번 예제는 외부 데이터와 상용 분석기에 의존하지 않는 작은 소스 두 파일을 대상으로 했다. [MCP 요청 범위](https://github.com/morluto/rea/blob/cfc4b8095c4595d9a7056068f4bb121b5589e2c3/docs/reference/mcp-contracts.md#request-scope-and-local-effects) · [데이터와 공유 안내](https://rea.tools/faq/)

## 6. 실행 환경과 검증 범위

macOS 14 arm64에서 Node v24.22.3과 공식 npm 배포판 `rea-agents@7.2.0`을 사용했다. 패키지는 임시 경로에 설치했고 옵셔널 패키지와 설치 스크립트는 제외했다. 이 환경에서는 정적 분석에 쓰이는 로컬 Swift 보조 프로세스가 컴파일러 캐시에 접근할 수 있는 셸에서 두 실행이 완료됐다. CLI와 독립 Node 테스트를 직접 확인했으며 MCP 연결 및 네이티브 분석 백엔드는 문서와 소스 검토 범위다. [릴리스 설치와 체크아웃의 차이](https://github.com/morluto/rea/blob/cfc4b8095c4595d9a7056068f4bb121b5589e2c3/docs/getting-started/installation.md#released-package-and-main)

정확한 답이 “함수 A가 B를 부른다”에서 끝나는 경우에도, **어느 앱의 어떤 위치에서 그 관계를 찾았고 어떤 경우에 그 실행을 확인했는지**를 알면 답을 버전 변경 이후에도 재검토할 수 있다. 이번 실험에서 입력 아티팩트가 같은 두 보고서의 범위가 달랐던 이유도 Evidence로 확인할 수 있었다.

## 참고

- [REA 저장소](https://github.com/morluto/rea)
- [REA 시작 안내](https://rea.tools/get-started/)
- [JavaScript·Electron 분석 가이드](https://rea.tools/guides/javascript/)
- [`rea-agents` 7.2.0 릴리스](https://github.com/morluto/rea/releases/tag/rea-agents-7.2.0)
- [Node.js 테스트 러너 문서](https://nodejs.org/api/test.html)
