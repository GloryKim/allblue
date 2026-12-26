# 첫 세 값만 필요한 프로그램은 어떻게 달라지나… 반복자로 읽는 멀티패러다임 프로그래밍

### 유인동의 『멀티패러다임 프로그래밍』 예제 저장소는 반복자를 중심으로 객체 지향, 함수형, 명령형의 역할을 연결한다. 배열에서 찾은 첫 세 홀수의 제곱 합은 두 구현 모두 35였다. 배열 방식은 아홉 값을 검사했고, 지연 방식은 다섯 번째 값에서 멈췄다. 같은 패턴은 비동기 작업 시작 시점과 화면 상태에도 적용된다.

검색 결과가 1만 건이어도 화면에 처음 20건만 보여 줄 수 있다. 검색 결과 전체를 변환하는 배열과, 화면이 요구하는 만큼 값을 건네는 반복자는 이 상황에서 서로 다른 양의 작업을 한다. 마플의 예제는 이 차이를 `next()` 한 번부터 설명하고, 작업 풀과 Todo 앱까지 확장한다. 저장소는 2025년 1월 11일 12:02:24 KST에 생성됐고, 한국어판은 4월 21일에 출간됐다. 여기서는 2025년 5월 28일 커밋 `70c00e2`의 코드와 공개 원고를 대조했다. [GitHub 저장소 메타데이터](https://api.github.com/repos/marpple/multi-paradigm-programming) · [한빛미디어 도서 소개](https://m.hanbit.co.kr/books/B5977685248?code=B5977685248) · [분석 커밋](https://github.com/marpple/multi-paradigm-programming/tree/70c00e248c93f901ffa06936439cfb38c10cf10c)

![한빛미디어에서 출간한 유인동의 멀티패러다임 프로그래밍 표지](https://raw.githubusercontent.com/marpple/multi-paradigm-programming/70c00e248c93f901ffa06936439cfb38c10cf10c/img/book.jpg)

*도서 표지. 이미지 출처는 프로젝트의 공식 저장소다.*

## 1. 일곱 장에 걸쳐 같은 문제를 다른 크기로 푼다

한국어와 영어로 1~3장의 원고를 읽을 수 있다. 책의 TypeScript 예제는 `apps/example/src/chapters`에 있고, 강의용 실습은 `apps/lecture/src/part-*`에 있다. 4~7장은 저장소 목차와 소스 코드로 살펴볼 수 있다. `fx2.ts`와 `fx4.ts`는 반복 및 합성의 원리를 읽을 수 있는 책 예제의 구현이다. 결제 대사 예제 등에서는 별도 패키지인 `@fxts/core`를 가져온다. [한국어 목차](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/book/ko/README.md) · [소스 구성과 실행 안내](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/README.md)

| 장 | 주요 예제 | 코드에서 읽을 개념 |
|---|---|---|
| 1 | 배열과 유사한 객체의 반복자, 제너레이터, `NodeList` | 값의 저장 구조와 값이 나오는 순서를 별개로 설계한다 |
| 2 | 제네릭 고차 함수, `FxIterable`, Lisp의 합성 | 입력과 결과의 타입 관계를 보존하고 함수들을 조합한다 |
| 3 | 홀수 제곱의 합, `find`, `some`, `every` | 검사·변환·중단을 나눠 중간 결과의 생성을 줄인다 |
| 4 | Promise 생성 시점, 비동기 이터레이션, 오류 처리 | 작업을 언제 시작할지와 언제 결과를 관찰할지를 표현한다 |
| 5 | 커머스 데이터, 결제 내역 대사, 패턴별 리스트 처리 | 페이지 종료 조건과 주문 ID 조회 방법을 코드에 드러낸다 |
| 6 | 태그드 템플릿과 작업 풀 | 객체가 상태를 소유하고 함수가 변환 규칙을 표현한다 |
| 7 | Setting, Todo, 확인창과 채팅 UI | 도메인 상태, 표시 상태, 사용자 이벤트의 전달 경계를 잡는다 |

읽는 순서는 1장에서 `next()`의 반환값을 확인하고, 3장에서 지연 파이프라인의 소비 순서를 추적한 뒤, 4장과 7장 중 더 익숙한 쪽으로 넘어가면 된다. 2장의 Lisp 비교는 함수와 데이터에 공통 규약을 적용하는 관점을 소개한다. 3장의 Haskell 예제는 커링, 합성, 실패 가능성을 타입에 넣는 방법을 같은 처리 문제로 보여 준다. Kotlin 부록에서는 즉시 평가되는 컬렉션 처리와 `Sequence`를 비교할 수 있다. [영어판 원고와 목차](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/book/en/README.md) · [Clojure 시퀀스](https://clojure.org/reference/sequences) · [Kotlin Sequence 문서](https://kotlinlang.org/docs/sequences.html)

## 2. 이터러블은 순회 방법을 주고, 이터레이터는 현재 위치를 기억한다

이터러블은 `[Symbol.iterator]()`로 반복자를 내주는 값이다. 이터레이터는 `next()` 호출에 현재 값과 종료 여부를 응답한다. 배열은 이터러블이므로 `for...of`가 먼저 반복자를 얻고, 이후 `next()`를 호출한다. 배열에서는 순회를 새로 시작할 때 새 반복자를 만들 수 있다. 제너레이터 함수가 돌려준 제너레이터 객체는 자기 자신을 반복자로 내주며 현재 위치를 기억한다. 이 객체를 끝까지 읽은 뒤 다시 순회하면 새 값이 나오려면 제너레이터 함수를 다시 호출해야 한다. `done: true`에는 제너레이터의 최종 반환값이 들어갈 수 있으므로 종료 여부는 `value === undefined` 대신 `done`으로 확인한다. [ECMAScript 반복자 규약](https://tc39.es/ecma262/multipage/control-abstraction-objects.html#sec-iteration) · [MDN 이터레이션 프로토콜](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Iteration_protocols)

1장 첫 예제에서 `ArrayLikeIterator` 객체는 숫자 인덱스와 입력을 저장한다. 배열 메서드가 없는 `{ 0: 10, 1: 20, 2: 30, length: 3 }`도 `ArrayLike`로 받아 순회할 수 있다. 이 클래스의 `next()`를 직접 네 번 호출하면 10, 20, 30, 종료가 돌아온다. 같은 장은 인덱스를 직접 증감하는 제너레이터와 콜백을 넘기는 `map`까지 한 가지 규약으로 이어 붙인다. 배열과 `Set`, DOM이 제공하는 이터러블은 공통 부모 클래스 없이도 같은 함수를 사용할 수 있다. [1장 첫 반복자 예제](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/apps/example/src/chapters/chapter-1/1-1/main.ts) · [1장 Symbol.iterator 예제](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/apps/example/src/chapters/chapter-1/1-3/main.ts)

| 표현 | 담당하는 결정 | 제곱 합 예제 |
|---|---|---|
| 객체 지향 | 누가 데이터나 상태를 갖고 어떤 메서드를 드러내는가 | `FxIterable`이 현재 입력과 체인의 인터페이스를 갖는다 |
| 함수형 | 어떤 기준으로 고르고 어떤 값으로 바꿀 것인가 | 홀수 판정, 제곱, 덧셈을 함수로 전달한다 |
| 명령형 | 어떤 순서로 진행하고 어디에서 멈출 것인가 | 제너레이터 안에서 읽기·건너뛰기·반환을 구현한다 |

이 설계에서 공개된 메서드가 `fx(input).filter(...).map(...)`처럼 이어져도 변환은 제너레이터가 값을 한 건씩 요구할 때 진행된다. 제네릭 `map<A, B>`가 `Iterable<A>`와 `(A) => B`를 받아 `IterableIterator<B>`를 반환하므로 문자열에서 숫자로 바꾸는 단계가 있으면 뒤 단계에서도 숫자라는 타입을 알 수 있다. `FxIterable`은 고차 함수를 메서드 형태로 제공해 그 합성을 읽기 쉽게 한다. [2장 타입과 체이닝 예제](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/apps/example/src/chapters/chapter-2/2-3/main.ts) · [책 예제의 fx2.ts](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/apps/example/src/lib/fx2.ts)

## 3. 지연 평가의 차이는 호출 횟수에서 보인다

3장 1절은 `for`와 `break`에서 출발해 `filter`, `map`, `take`, `reduce`를 차례로 분리한다. 원본 실행에서 여섯 구현 모두 `[1,2,3,4,5,6,7,8,9]`의 첫 세 홀수 제곱을 합쳐 35를 출력했다. 아래 코드는 같은 입력에서 전체 배열을 단계별로 만드는 방식과 책의 지연 라이브러리를 같은 기준으로 비교한다. 양쪽의 출력과 코드 실행 로그를 대조했다. [3장 제곱 합 원본 예제](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/apps/example/src/chapters/chapter-3/3-1/main.ts)

```typescript
import { fx } from './multi-paradigm-programming/apps/example/src/lib/fx2';

const values = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const isOdd = (n: number) => n % 2 !== 0;
const square = (n: number) => n * n;
const sum = (a: number, b: number) => a + b;

const eager = values.filter(isOdd).map(square).slice(0, 3).reduce(sum, 0);
const lazy = fx(values).filter(isOdd).map(square).take(3).reduce(sum, 0);
console.log(eager, lazy); // 35 35
```

책의 저장소를 내려받지 않아도 같은 차이를 볼 수 있다. 최신 JavaScript에는 반복자 메서드가 내장돼 있다. 다음 코드는 Node 26에서 설치 없이 실행했다.

```js
const values = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function run(source) {
  const calls = { odd: 0, square: 0 };
  const isOdd = (n) => (calls.odd++, n % 2 !== 0);
  const square = (n) => (calls.square++, n * n);
  return { sum: source(isOdd, square), ...calls };
}

console.log("배열:  ", run((f, m) => values.filter(f).map(m).slice(0, 3).reduce((a, b) => a + b, 0)));
console.log("반복자:", run((f, m) => values.values().filter(f).map(m).take(3).reduce((a, b) => a + b, 0)));
```

```text
배열:   { sum: 35, odd: 9, square: 5 }
반복자: { sum: 35, odd: 5, square: 3 }
```

뷔페에서 음식을 전부 접시에 담은 뒤 세 개만 먹는 것이 배열 방식이고, 하나 먹을 때마다 다음 하나를 가져오는 것이 반복자 방식이다.

```mermaid
sequenceDiagram
    participant C as reduce
    participant T as take
    participant M as map
    participant F as filter
    participant S as 입력 반복자
    C->>T: 다음 결과 요청
    T->>M: 다음 제곱 요청
    M->>F: 다음 홀수 요청
    F->>S: 다음 입력 요청
    S-->>F: 짝수 2
    F->>S: 다음 입력 요청
    S-->>F: 홀수 3
    F-->>M: 3
    M-->>T: 9
    T-->>C: 9
    Note over C,S: 요구한 세 번째 결과 뒤 입력 소비 종료
```

| 관찰값 | 배열 연산 | 예제의 반복자 체인 |
|---|---:|---:|
| 홀수 검사 호출 | 9 | 5 |
| 제곱 호출 | 5 | 3 |
| 합산값 | 35 | 35 |
| 단계 사이 값의 전달 | 필터 및 제곱 결과를 배열로 만든다 | 다음 값이 필요할 때 하나씩 전달한다 |

길이 $n$인 배열에 조건을 만족하는 값이 $m$개 있고 $1\le k\le m$인 첫 $k$개를 취한다고 하자. $p_k$는 $k$번째로 만족하는 값이 있는 1부터 센 위치다. 위 구조에서 콜백 호출 횟수는 다음과 같다.

$$
(N_{\mathrm{filter}},N_{\mathrm{map}})_{\mathrm{eager}}=(n,m),
\qquad
(N_{\mathrm{filter}},N_{\mathrm{map}})_{\mathrm{lazy}}=(p_k,k).
$$

조건을 만족하는 값이 $k$개보다 적으면 유한 입력을 끝까지 읽는다. 고정된 수의 제너레이터와 숫자 누산기만 두면 지연 구현의 추가 상태는 입력 길이에 비례해 커지지 않는다. 정렬처럼 전체 순서를 알아야 하는 연산, `toArray()`로 결과를 모두 담는 단계, 또는 무한 입력에서 끝없이 거짓인 필터에서는 지연 평가의 효과가 달라진다. 호출 횟수는 작업량의 한 요소다. 작은 배열의 실행 시간에는 런타임의 배열 최적화와 반복자 호출 비용도 영향을 준다. [3장 소비 순서 예제](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/apps/example/src/chapters/chapter-3/3-3/main.ts) · [FxTS 지연 평가 문서](https://fxts.dev/docs/lazy-evaluation/)

## 4. 끝나는 조건, 비어 있는 값과 정리 시점을 구분한다

`find`는 첫 일치값이 나오면 끝난다. 책은 이 동작을 `filter` 뒤의 `head`로 표현한다. `some`은 첫 참을, `every`는 첫 거짓을 찾는 문제로 바꿀 수 있다. 반면 각 항목을 불리언으로 바꾸고 `reduce`만 호출하면 누산기의 답이 확정된 뒤에도 입력을 계속 요청한다. 예제는 `take(1)`로 중단 조건을 파이프라인에 명시한다. 반환형 `A | undefined`는 못 찾은 경우를 호출자에게 드러내며, `undefined` 자체가 유효한 데이터일 때는 `done`이나 별도의 결과 구조로 두 경우를 구별할 수 있다. [3장 find·some·every 구현](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/apps/example/src/chapters/chapter-3/3-4/main.ts)

실제 코드에서 경계 조건 세 가지를 추가로 확인했다.

| 입력 또는 상황 | 이번 커밋에서 확인한 동작 | 설계에서 확인할 계약 |
|---|---|---|
| `fx(input).filter(...).map(...).take(3)`을 두 번 소비 | 첫 실행 뒤 같은 체인의 `toArray()`가 빈 배열을 반환 | 다시 순회하려면 새 제너레이터나 새 파이프라인이 필요하다 |
| `[...take(0, [7, 8])]` | 책의 `fx2.ts`는 `[7, 8]`을 반환 | 이 구현은 값을 먼저 꺼낸 뒤 한도를 줄인다. ECMAScript 내장 `Iterator.prototype.take(0)`은 원소를 산출하지 않는다 |
| `finally`가 달린 입력 제너레이터에 책의 `take(1)` 사용 | 결과 하나를 꺼내고 끝나도 입력의 `finally`는 실행되지 않았다. 입력의 `return()`을 호출하자 실행됐다 | `next()`를 수동으로 호출하는 래퍼에서는 조기 종료가 입력에 어떻게 전달되는지 결정해야 한다 |

마지막 항목은 열린 파일이나 페이지 스트림의 수명을 관리할 때 중요하다. 1장 초반의 `reverse()`처럼 멈추는 인덱스를 손으로 정하는 코드도 첫 값, 마지막 값, 빈 입력을 따로 살펴볼 만하다. 그 예제는 `idx-- >= 0`을 사용하므로 값이 모두 나온 뒤 `arrayLike[-1]`을 한 번 더 읽고 나서 종료를 알린다. 뒤 절의 제너레이터 역순 예제는 루프 범위를 본문에 드러낸다. [책의 take·head 구현](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/apps/example/src/lib/fx2.ts) · [MDN Iterator.prototype.take](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Iterator/take) · [1장 제너레이터 예제](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/apps/example/src/chapters/chapter-1/1-2/main.ts)

입력을 닫는 문제는 짧은 코드로 비교할 수 있다. 다음 `takeManual`은 책의 코드가 아니라 `next()`만 직접 부르는 방식을 줄여 쓴 것이다.

```js
function* lines() {
  try {
    yield "첫 줄";
    yield "둘째 줄";
  } finally {
    console.log("  입력을 닫음");
  }
}

// next()만 직접 호출하는 래퍼
function* takeManual(limit, iterable) {
  const it = iterable[Symbol.iterator]();
  while (limit-- > 0) {
    const { done, value } = it.next();
    if (done) return;
    yield value;
  }
}

// for...of는 도중에 나갈 때 입력의 return()도 호출한다
function* takeClosing(limit, iterable) {
  if (limit <= 0) return;
  for (const value of iterable) {
    yield value;
    if (--limit <= 0) return;
  }
}

console.log("직접 호출:", [...takeManual(1, lines())]);
console.log("for...of:", [...takeClosing(1, lines())]);
console.log("내장 take:", lines().take(1).toArray());
```

```text
직접 호출: [ '첫 줄' ]
  입력을 닫음
for...of: [ '첫 줄' ]
  입력을 닫음
내장 take: [ '첫 줄' ]
```

세 방식의 결과는 같지만 첫 번째만 입력을 닫지 않았다. 숫자 배열이라면 문제가 없고, 파일이나 DB 커서라면 열린 채로 남는다. **결과만 비교하는 테스트로는 이 차이를 찾을 수 없다.**

## 5. I/O에서는 작업을 만들 때와 시작할 때를 제어한다

`Promise`는 비동기 작업의 결과를 나타낸다. 생성자에 전달한 실행 함수는 `new Promise(...)`를 호출하는 순간 동기적으로 실행되고, 이미 생성된 Promise들을 `Promise.all`에 넘기는 행위는 작업의 시작을 늦추지 않는다. 4장 예제는 파일 조회를 `() => getFile(name)` 같은 함수에 담는다. 이 함수는 호출될 때 조회를 시작하므로, 실행기가 그때 남은 동시 실행 자리 수에 맞춰 작업을 시작할 수 있다. `AsyncIterable`에서는 `next()`의 결과를 기다린 뒤 다음 값을 읽는다. 어느 시점에 여러 작업을 먼저 시작할지는 별도의 실행 정책으로 정한다. [4장 작업 시작 시점 예제](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/apps/example/src/chapters/chapter-4/4-2/main.ts) · [동기·비동기 반복자 구현](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/apps/example/src/lib/fx4.ts) · [MDN Promise 생성자](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/Promise)

| 실행 방식 | 작업을 시작하는 기준 | 확인할 비용 |
|---|---|---|
| 먼저 호출한 뒤 `Promise.all` | 배열을 만들 때 전부 시작 | 항목 수만큼 동시에 실행될 수 있으며, 결과 배열은 입력 순서를 따른다 |
| 정해진 크기만큼 묶어서 시작 | 현재 묶음이 전부 끝나면 다음 묶음을 시작 | 가장 느린 작업이 끝날 때까지 빈 실행 자리가 생길 수 있다 |
| 작업 풀 | 작업 하나가 끝나면 다음 작업으로 빈자리를 채움 | 동시 실행 상한, 결과 순서, 오류와 취소 시 처리 방침을 따로 정의한다 |

작업 풀은 반복자의 "현재 위치를 기억한다"는 성질을 그대로 쓴다. 일꾼 여럿이 반복자 하나를 함께 읽으면 같은 작업을 두 번 집지 않는다. 책의 구현이 아닌 최소 예제다.

```js
async function pool(limit, tasks) {
  const results = [];
  const queue = tasks.entries(); // 일꾼들이 반복자 하나를 함께 쓴다
  const worker = async () => {
    for (const [i, task] of queue) results[i] = await task();
  };
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}

let running = 0, peak = 0;
const job = (name, ms) => async () => {
  peak = Math.max(peak, ++running);
  await new Promise((done) => setTimeout(done, ms));
  running--;
  return name;
};

console.log(await pool(2, [job("A", 60), job("B", 10), job("C", 10), job("D", 10)]));
console.log("동시에 실행된 최대 개수:", peak);
```

```text
[ 'A', 'B', 'C', 'D' ]
동시에 실행된 최대 개수: 2
```

A가 60ms 동안 자리 하나를 쓰는 사이에 다른 일꾼이 B, C, D를 차례로 처리한다. 끝난 순서와 관계없이 결과는 입력 순서로 들어간다. 이 예제에는 오류 처리와 취소가 없으므로 작업 하나가 실패하면 전체가 실패로 끝나도 이미 시작한 작업은 계속될 수 있다.

6장 `TaskRunner`는 첫 호출의 Promise를 저장하고 후속 호출에 같은 작업 결과를 돌려준다. 작업 목록의 생성에 지연 반복자를 쓰는 예제도 있다. 그 예제의 `runAll()`은 완료된 작업까지 배열에 누적하므로, 무한 입력에서는 최종 배열을 돌려줄 시점이 없고 누적 공간도 계속 늘 수 있다. 오류·취소는 별도다. `Promise.race`가 먼저 결과를 내도 나머지 I/O가 자동으로 취소되지는 않는다. `AbortSignal` 등 해당 I/O가 정한 취소 방법을 호출자와 실행기 사이에서 전달해야 한다. [6장 작업 풀 예제](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/apps/example/src/chapters/chapter-6/6-2/main.ts) · [MDN Promise.race](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/race)

## 6. 결제 대사와 Todo UI에서 상태를 두는 곳

5장 결제 대사 예제에서 `PgApi`와 `StoreDB`는 고정된 데이터와 타이머로 외부 시스템을 흉내 낸다. 코드는 결제 페이지를 읽어 마지막 페이지를 포함해 멈추고, 결제의 주문 ID와 스토어의 결제 완료 주문을 맞춘다. 매 결제마다 주문 배열을 `some`으로 훑으면 최악에 결제 수 $P$와 주문 수 $O$의 곱만큼 비교한다. 주문 ID를 먼저 색인해 평균 상수 시간 조회가 가능하다고 가정하면 예상 작업량은 $\Theta(P+O)$, 색인의 추가 공간은 $\Theta(O)$다. `takeUntilInclusive`는 행이 세 개보다 적은 첫 페이지까지 포함한다. 그 페이지에도 처리할 결제가 들어 있기 때문이다. 실제 결제 취소를 연결할 때는 비교 성능과 별도로 재시도에서 중복 취소를 막는 멱등성과 결제·주문 사이의 시점 차이를 검증해야 한다. [5장 결제 대사 예제](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/apps/example/src/chapters/chapter-5/5-3/main.ts)

6장 HTML 템플릿 예제의 `Html` 클래스는 태그드 템플릿의 고정 문자열 조각과 삽입값을 저장한다. `fillTemplate`은 삽입값을 변환한 후 고정 조각과 차례대로 짝짓고 이어 붙인다. 일반 삽입값은 HTML 이스케이프 함수로 처리하고, 이 클래스가 만든 자식 템플릿은 `toHtml()`로 재귀적으로 렌더링한다. 복잡한 화면을 표현하는 구조는 객체가 보존하고, 조각을 변환하는 로직은 함수에서 읽을 수 있다. [6장 HTML 템플릿 예제](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/apps/example/src/chapters/chapter-6/6-1/main.ts)

7장 Todo는 화면과 데이터가 함께 움직이는 문제로 바뀐다. `TodoItemView`는 체크 표시의 `on`을 도메인의 `completed`와 동기화한다. `ToggleListController`는 항목의 완료 상태를 읽고 쓰는 일급 함수를 받아 Setting과 Todo 양쪽에서 쓰일 수 있다. `FilterState` 객체는 필터 이름과 판정 함수를 짝지어 들고, 상태가 바뀌면 목록이 현재 판정 함수에 맞춰 다시 계산된다. `ToggleView.setOn()`은 데이터와 CSS 클래스를 갱신하고 클릭 전용 `toggle()`이 이벤트를 발행한다. 상태 동기화 메서드가 사용자 이벤트를 다시 발행하지 않는 구조 덕분에 동기화 도중 같은 이벤트가 순환하는 경로를 줄인다. [Todo 원본](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/apps/example/src/chapters/chapter-7/7-2_3_4/todo.ts) · [ToggleListController](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/apps/example/src/chapters/chapter-7/7-2_3_4/lib/ToggleListController.ts) · [ToggleView](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/apps/example/src/chapters/chapter-7/7-2_3_4/lib/ToggleView.ts)

```mermaid
flowchart LR
    INPUT["사용자가 할 일 추가"] --> ITEM["TodoPage가 목록 상태 갱신"]
    CHECK["사용자가 완료 체크"] --> SYNC["TodoItemView가 completed 반영"]
    ITEM --> FILTER["선택된 predicate로 필터"]
    SYNC --> FILTER
    SELECT["All, Active, Completed 선택"] --> FILTER
    FILTER --> VIEW["ListView가 표시할 행을 갱신"]
```

## 7. 원본 코드와 브라우저에서 확인한 결과

macOS arm64에서 Bun 1.5.0으로 변경 없는 1-1, 3-1, 3-3의 `main()`을 실행했다. Node v22.8.0과 pnpm 10.0.0으로 잠금 파일의 의존성을 설치하고, Rune Server 1.0.24로 예제 앱을 빌드했다. 클라이언트 번들 크기 경고가 있었고 빌드는 완료됐다. 샌드박스에서 개발 서버의 보조 포트 바인딩이 막혀 임시 복사본의 프로덕션 빌드와 로컬 서버로 브라우저를 검증했다.

| 확인 대상 | 확인 결과 |
|---|---|
| `/`, `/3-1`, `/7-234` | 세 경로 HTTP 200 |
| `/3-1` 브라우저 콘솔 | 여섯 변형 모두 35 출력 |
| `/7-234`에서 새 항목 입력 후 Enter | 기존 3개에 `Trace a lazy iterator`가 추가되고 입력칸 비워짐 |
| 새 항목 체크 후 `Completed` | 완료된 `Dinner`와 방금 완료한 항목만 Todo 목록에 표시 |

저장소가 지정한 환경은 Node 22와 pnpm 10 계열이다. 예제 저장소 루트에서 아래처럼 빌드하고 브라우저에서 `http://localhost:2118/`을 연다. `/3-1`은 개발자 도구의 콘솔에 결과를 출력하고, `/7-234`는 화면에 Todo와 Setting을 렌더링한다. 검증 스크립트는 별도 포트 22118을 사용했다. [프로젝트 환경 설정](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/package.json) · [예제 앱 스크립트](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/apps/example/package.json)

```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm -F example build
pnpm -F example start --port 2118
```

## 8. 예제를 가져와 설계 판단에 쓰는 방법

짧은 목록을 한 번 전부 바꾸고 끝나는 코드라면 배열 메서드와 단순한 루프만으로 소비 범위가 충분히 드러난다. 큰 입력이나 I/O에서 처음 몇 결과를 얻을 때에는 `take`와 `find`가 어디에서 순회를 끊는지, 두 번 순회할 수 있는지, 종료 시 입력 자원을 누가 닫는지가 중요해진다. 화면처럼 여러 단계에 걸쳐 상태가 유지되는 부분에서는 객체가 상태를 소유하고 콜백이 교체 가능한 정책을 표현할 수 있다. 클래스, 함수, 루프를 나누는 판단은 결국 **데이터를 누가 기억하고, 계산을 누가 시작하며, 어떤 조건에서 끝나는지**를 코드에서 읽을 수 있게 만드는 일이다.

예제 코드는 MIT로, 공개 원고의 텍스트는 저장소 안내에 따라 CC BY-NC-SA로 제공된다. 본문의 설명과 실행 자료는 분석용으로 작성했다. [예제 코드 라이선스](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/apps/LICENSE_MIT_code.txt) · [저장소 라이선스 안내](https://github.com/marpple/multi-paradigm-programming/blob/70c00e248c93f901ffa06936439cfb38c10cf10c/README.md)

## 참고

- [marpple/multi-paradigm-programming 저장소](https://github.com/marpple/multi-paradigm-programming)
- [한빛미디어 도서 소개](https://m.hanbit.co.kr/books/B5977685248?code=B5977685248)
- [MDN 이터레이션 프로토콜](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Iteration_protocols)
- [MDN Iterator](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Iterator)
- [FxTS 지연 평가 문서](https://fxts.dev/docs/lazy-evaluation/)
