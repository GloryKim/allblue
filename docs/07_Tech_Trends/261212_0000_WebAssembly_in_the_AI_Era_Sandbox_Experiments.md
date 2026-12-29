# AI 시대의 WebAssembly: Mac에서 직접 실험한 샌드박스의 힘과 구멍

### AI가 빌드 설정을 대신해 주면서 WebAssembly의 문턱이 낮아졌고, 에이전트가 만든 코드를 가둘 상자의 수요는 커졌다. M1 Mac에서 직접 돌려 보니 "아무 권한 없이 시작한다"는 약속은 사실이었다. 대신 상자 안의 메모리 버그는 그대로였고, 무한 반복을 끊는 일은 호스트의 몫이었다.

WebAssembly(Wasm)는 여러 언어의 코드를 한 가지 실행 형식으로 바꿔 어디서나 돌리는 기술이다. 브라우저 성능 기술로 알려졌지만, 요즘은 **믿을 수 없는 코드를 가볍게 가두는 상자**로 다시 주목받는다.

이 글은 Sarah Drasner의 2026년 12월 12일 글 [Recalculating How We Use WebAssembly](https://sarah.dev/blog/recalculating-how-we-use-webassembly/)를 출발점으로 삼았다. 국내에는 [GeekNews](https://news.hada.io/topic?id=39060)에 소개됐다. 원문의 주장을 확인하고, 확인할 수 있는 것은 코드로 실험했다.

## 0. 먼저 결론

| 질문 | 실험 결과 |
| --- | --- |
| 모듈은 정말 권한 없이 시작하나 | 그렇다. 647바이트 모듈이 요구한 것은 `log` 함수 하나였다 |
| 상자 안은 안전한가 | 아니다. 길이 검사를 빠뜨리자 관리자 표시가 0에서 1로 바뀌었다 |
| 상자 밖으로 나가나 | 선형 메모리 끝을 넘는 읽기는 실행 오류로 멈췄다 |
| 시작이 빠른가 | 인스턴스 생성 중간값 약 19마이크로초, Node 프로세스 새로 띄우기는 약 95밀리초 |
| 항상 JavaScript보다 빠른가 | 아니다. 재귀 함수는 약 4배 빨랐고, 정수 반복문은 같았다 |
| 폭주하는 코드는 | 상자가 스스로 멈추지 않는다. 호스트가 종료해야 한다 |

## 1. 원문의 이야기

- **달라진 경제성.** 툴체인 설정과 언어 간 연결이라는 번거로운 일을 AI가 많이 덜어 준다. 운영 중 디버깅과 관측은 여전히 필요하다.
- **이식성.** 한 번 컴파일하면 하드웨어마다 다시 손보지 않아도 된다. 글쓴이는 Google에서 WASM 팀을 만든 경험을 든다.
- **서버리스.** 인스턴스를 1밀리초 안에 만들 수 있어 요청마다 새 환경을 쓸 수 있다.
- **컨테이너와의 관계.** 운영체제 전체가 필요하면 컨테이너, 가볍게 가둘 코드라면 Wasm이 어울린다.
- **샌드박스는 곧 안전이 아니다.** 메모리 버그, 런타임 취약점, 부채널을 함께 봐야 한다.

```mermaid
flowchart LR
    A["Rust · C++ · Go"] -->|"컴파일"| B[".wasm 모듈"]
    B --> C["런타임<br/>브라우저 · Node · Wasmtime"]
    C --> D["기계어로 실행"]
    H["호스트가 건네준 함수"] -.->|"imports"| B
```

### 1.1 확인한 주장

| 주장 | 판정 | 근거 |
| --- | --- | --- |
| Wasm 3.0에 GC, 64비트 메모리, 예외 처리 | 확인 | [Wasm 3.0 발표](https://webassembly.org/news/2025-09-17-wasm-3.0/) (2025-09-17) |
| WASI 0.3에 네이티브 비동기 | 확인 | [WASI 0.3](https://bytecodealliance.org/articles/WASI-0.3) (2026-06 확정) |
| Spin 콜드 스타트 약 0.5ms | 공급사 주장 | [Fermyon](https://dev.to/fermyon/introducing-fermyon-wasm-functions-on-akamai-3n3). 독립 측정은 찾지 못했다 |
| Google Sheets의 WasmGC | 확인, 단서 있음 | [사례 글](https://web.dev/case-studies/google-sheets-wasmgc). 첫 버전은 JS보다 약 2배 **느렸고** 최적화 뒤 약 2배 빨라졌다 |
| Wasm 안에서도 메모리 공격이 가능 | 확인 | [Lehmann 외, USENIX Security 2020](https://www.usenix.org/conference/usenixsecurity20/presentation/lehmann) |
| 2023년 Wasmtime 코드 생성 취약점 | 확인 | [CVE-2023-26489](https://github.com/bytecodealliance/wasmtime/security/advisories/GHSA-ff4p-7xrq-q5r8). x86_64에만 해당 |

## 2. 실험 환경

| 항목 | 값 |
| --- | --- |
| 컴퓨터 | Apple M1, 메모리 16GB, macOS 26 |
| Node.js | 26.13.1 (내장 `WebAssembly`, `node:wasi`) |
| Rust | 1.98.0, `wasm32-unknown-unknown`과 `wasm32-wasip1` 대상 |

Wasmtime과 Spin은 설치하지 않았다. 그래서 컴포넌트 모델, WASI 0.3, 서버리스 콜드 스타트는 실험하지 않았다.

## 3. 모듈 만들기

호스트와 주고받는 함수, 계산용 함수, 일부러 만든 취약점을 한 파일에 담았다. 외부 크레이트는 쓰지 않는다.

```rust
// guest.rs
#![no_std]
#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! { core::arch::wasm32::unreachable() }

// 호스트가 건네주는 함수. 이것 말고는 바깥을 만질 방법이 없다.
#[link(wasm_import_module = "env")]
extern "C" { fn log(x: i32); }

#[no_mangle]
pub extern "C" fn add_and_log(a: i32, b: i32) -> i32 { let s = a + b; unsafe { log(s) }; s }

#[no_mangle]
pub extern "C" fn fib(n: i32) -> i32 { if n < 2 { n } else { fib(n - 1) + fib(n - 2) } }

#[no_mangle]
pub extern "C" fn sum_loop(n: i32) -> i32 {
    let mut h: i32 = 0;
    let mut i = 0;
    while i < n { h = h.wrapping_mul(31).wrapping_add(i ^ (h >> 7)); i += 1; }
    h
}

// 일부러 만든 취약점: 길이를 검사하지 않는 복사
#[repr(C)]
struct Record { name: [u8; 8], is_admin: u32 }
static mut RECORD: Record = Record { name: [0; 8], is_admin: 0 };
static mut INPUT: [u8; 64] = [0; 64];

#[no_mangle]
pub extern "C" fn input_ptr() -> *mut u8 { core::ptr::addr_of_mut!(INPUT) as *mut u8 }

#[no_mangle]
pub extern "C" fn set_name(len: usize) -> u32 {
    unsafe {
        let dst = core::ptr::addr_of_mut!(RECORD) as *mut u8;
        let src = core::ptr::addr_of!(INPUT) as *const u8;
        let mut i = 0;
        while i < len { dst.add(i).write_volatile(src.add(i).read_volatile()); i += 1; }
        core::ptr::addr_of!(RECORD.is_admin).read_volatile()
    }
}

#[no_mangle]
pub extern "C" fn peek(addr: usize) -> u32 { unsafe { (addr as *const u8).read_volatile() as u32 } }
```

```bash
rustc --edition 2021 --target wasm32-unknown-unknown -O -C panic=abort -C strip=symbols --crate-type cdylib guest.rs -o guest.wasm
```

결과물은 647바이트다.

## 4. 실험 코드와 결과

```js
// run.mjs
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
const bytes = readFileSync('guest.wasm');
const logs = [];
const imports = { env: { log: (x) => logs.push(x) } };

console.log('== 1. 권한: 모듈이 요구하는 것');
const mod = new WebAssembly.Module(bytes);
console.log('imports', JSON.stringify(WebAssembly.Module.imports(mod)));
try { new WebAssembly.Instance(mod, {}); } catch (e) { console.log('빈 imports →', e.constructor.name); }
const { exports: w } = new WebAssembly.Instance(mod, imports);
console.log('add_and_log(2,3)', w.add_and_log(2, 3), 'host가 받은 값', logs);

console.log('== 2. 메모리 안의 넘침');
const put = (s) => { new Uint8Array(w.memory.buffer, w.input_ptr(), 64).set(Buffer.from(s)); return w.set_name(s.length); };
console.log('8바이트 이름 → is_admin', put('gloryabc'));
console.log('12바이트 이름 → is_admin', put('gloryabc\x01\x00\x00\x00'));
console.log('== 3. 메모리 밖');
console.log('주소 0 읽기', w.peek(0), '(트랩 없음)');
console.log('메모리 크기', w.memory.buffer.byteLength);
try { w.peek(w.memory.buffer.byteLength); } catch (e) { console.log('끝 바로 다음 →', e.constructor.name, e.message); }

console.log('== 4. 시작 시간 (마이크로초)');
const stat = (f, n) => { const t = []; for (let i = 0; i < n; i++) { const s = performance.now(); f(); t.push((performance.now() - s) * 1000); } t.sort((a, b) => a - b); return { p50: +t[n >> 1].toFixed(1), p99: +t[Math.floor(n * 0.99)].toFixed(1) }; };
console.log('compile+instantiate', stat(() => new WebAssembly.Instance(new WebAssembly.Module(bytes), imports), 1000));
console.log('instantiate only   ', stat(() => new WebAssembly.Instance(mod, imports), 1000));
console.log('node 프로세스 새로 띄우기', stat(() => spawnSync(process.execPath, ['-e', '0']), 30));

console.log('== 5. 계산 속도 (ms, 7회 중간값)');
const fibJs = (n) => (n < 2 ? n : fibJs(n - 1) + fibJs(n - 2));
const sumJs = (n) => { let h = 0; for (let i = 0; i < n; i++) h = (Math.imul(h, 31) + (i ^ (h >> 7))) | 0; return h; };
const med = (f) => { const t = []; for (let i = 0; i < 7; i++) { const s = performance.now(); f(); t.push(performance.now() - s); } return +t.sort((a, b) => a - b)[3].toFixed(1); };
console.log('fib(32)  wasm', med(() => w.fib(32)), 'js', med(() => fibJs(32)), '값 같음', w.fib(32) === fibJs(32));
console.log('loop 1e8 wasm', med(() => w.sum_loop(1e8)), 'js', med(() => sumJs(1e8)), '값 같음', w.sum_loop(1e8) === sumJs(1e8));
```

```text
== 1. 권한: 모듈이 요구하는 것
imports [{"module":"env","name":"log","kind":"function"}]
빈 imports → TypeError
add_and_log(2,3) 5 host가 받은 값 [ 5 ]
== 2. 메모리 안의 넘침
8바이트 이름 → is_admin 0
12바이트 이름 → is_admin 1
== 3. 메모리 밖
주소 0 읽기 0 (트랩 없음)
메모리 크기 1114112
끝 바로 다음 → RuntimeError memory access out of bounds
== 4. 시작 시간 (마이크로초)
compile+instantiate { p50: 23.8, p99: 1617.4 }
instantiate only    { p50: 19.2, p99: 1604.5 }
node 프로세스 새로 띄우기 { p50: 95927.3, p99: 101650.4 }
== 5. 계산 속도 (ms, 7회 중간값)
fib(32)  wasm 7.9 js 34 값 같음 true
loop 1e8 wasm 256.5 js 256.3 값 같음 true
```

### 4.1 권한은 호스트가 건네준 만큼

모듈은 파일이나 네트워크를 직접 열 방법이 없다. `log`를 건네주지 않으면 실행조차 되지 않는다. 반대로 말하면 **호스트가 건네주는 함수가 곧 권한**이다. 에이전트용 상자에 "아무 URL이나 요청하는 함수"를 넣으면 격리의 의미가 크게 줄어든다.

### 4.2 상자 안의 버그는 그대로

`Record`는 8바이트 이름 바로 뒤에 관리자 표시가 있다. 12바이트를 복사하자 넘친 4바이트가 표시를 덮었다.

```mermaid
flowchart LR
    subgraph R["Record (선형 메모리)"]
        direction LR
        N["name: 8바이트<br/>g l o r y a b c"] --- F["is_admin: 4바이트<br/>01 00 00 00"]
    end
    I["12바이트 입력"] --> R
```

샌드박스는 지켜졌지만 모듈의 판단은 망가졌다. 이 모듈이 호스트에 "관리자 맞음"이라고 답하면 호스트는 속는다. 또 네이티브 프로그램에서는 보통 오류가 나는 **주소 0 읽기**가 여기서는 조용히 성공했다. 선형 메모리에는 그런 보호 구역이 없다. Rust도 `unsafe`를 쓰면 같은 일이 벌어진다.

### 4.3 시작 시간

$$
\text{비율} = \frac{95{,}927\ \mu s}{19.2\ \mu s} \approx 5{,}000
$$

약 5천 배 차이지만 같은 것을 비교한 것은 아니다. Node 프로세스 시작에는 런타임 초기화가 들어가고, 인스턴스 생성은 이미 떠 있는 런타임 안에서 일어난다. Spin의 0.5ms나 컨테이너 콜드 스타트와도 직접 비교할 수 없다. 첫 실행에서는 p99가 56ms까지 튄 적도 있었고, 측정 중 다른 내려받기가 돌고 있었다.

### 4.4 속도는 작업에 따라

재귀 호출이 많은 `fib(32)`는 Wasm이 약 4배 빨랐다. 정수 연산 1억 번짜리 반복문은 두 쪽이 256ms로 같았다. 최신 JavaScript 엔진이 단순한 정수 반복문을 잘 최적화하기 때문으로 보이지만, 만들어진 기계어까지 확인하지는 않았다. **바꾸기 전에 내 작업을 재 봐야 한다.**

## 5. 파일 접근: WASI의 문 하나

WASI는 Wasm에 파일 같은 시스템 기능을 주는 표준이다. 폴더 하나만 `/data`로 열어 주고 바깥 파일을 읽어 봤다.

```rust
// fsdemo.rs
fn main() {
    for p in ["/data/ok.txt", "/data/../secret.txt", "/etc/passwd", "/data/link.txt"] {
        match std::fs::read_to_string(p) {
            Ok(s) => println!("{p} → 읽음: {}", s.lines().next().unwrap_or("")),
            Err(e) => println!("{p} → 거부: {:?}", e.kind()),
        }
    }
}
```

```js
// wasi.mjs
import { readFile } from 'node:fs/promises';
import { WASI } from 'node:wasi';
const wasi = new WASI({ version: 'preview1', preopens: { '/data': './box' } });
const { instance } = await WebAssembly.instantiate(await readFile('fsdemo.wasm'), wasi.getImportObject());
wasi.start(instance);
```

```bash
rustc --edition 2021 --target wasm32-wasip1 -O fsdemo.rs -o fsdemo.wasm
node wasi.mjs
```

`box/ok.txt`는 허용 폴더 안, `secret.txt`는 바깥이고, `box/link.txt`는 바깥의 `secret.txt`를 가리키는 심볼릭 링크다.

```text
/data/ok.txt → 읽음: 허용된 파일
/data/../secret.txt → 거부: Uncategorized
/etc/passwd → 거부: NotFound
/data/link.txt → 거부: Uncategorized
```

세 가지 우회가 모두 막혔다. 그래도 **`node:wasi`를 보안 경계로 삼으면 안 된다.** [Node 문서](https://nodejs.org/api/wasi.html)가 믿을 수 없는 코드 실행에 쓰지 말라고 밝히고 있다. 위 결과는 세 가지 경로를 시험한 것일 뿐이다.

## 6. 폭주하는 코드

에이전트가 만든 코드는 끝나지 않거나 메모리를 끝없이 요구할 수 있다.

```rust
// runaway.rs
#![no_std]
#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! { core::arch::wasm32::unreachable() }

#[no_mangle]
pub extern "C" fn spin() -> u32 { let mut x = 0u32; loop { unsafe { core::ptr::write_volatile(&mut x, x.wrapping_add(1)) } } }

/// 메모리를 1MiB(16쪽)씩 늘리다가 거절되면 늘린 횟수를 돌려준다.
#[no_mangle]
pub extern "C" fn hog() -> usize { let mut n = 0; while core::arch::wasm32::memory_grow(0, 16) != usize::MAX { n += 1; } n }
```

```js
// guard.mjs
import { readFileSync } from 'node:fs';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';

if (!isMainThread) {
  const { exports } = new WebAssembly.Instance(new WebAssembly.Module(workerData.bytes), {});
  parentPort.postMessage('시작');
  parentPort.postMessage(exports[workerData.fn]());
} else {
  const bytes = readFileSync('runaway.wasm');
  const run = (fn, ms) => new Promise((done) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { bytes, fn } });
    let timer, t0;
    w.on('message', (m) => {
      if (m === '시작') { t0 = Date.now(); timer = setTimeout(async () => { await w.terminate(); done(`${Date.now() - t0}ms에 강제 종료`); }, ms); }
      else { clearTimeout(timer); w.terminate(); done(`끝남, 반환값 ${m}`); }
    });
  });
  console.log('무한 반복 :', await run('spin', 500));
  console.log('메모리 폭주:', await run('hog', 5000), '(상한 64MiB)');
}
```

```bash
rustc --edition 2021 --target wasm32-unknown-unknown -O -C panic=abort -C strip=symbols --crate-type cdylib -C link-arg=--max-memory=67108864 runaway.rs -o runaway.wasm
node guard.mjs
```

```text
무한 반복 : 504ms에 강제 종료
메모리 폭주: 끝남, 반환값 63 (상한 64MiB)
```

무한 반복은 별도 스레드에서 돌리고 시간이 지나면 종료해야 했다. 메모리는 모듈에 상한을 걸자 그 이상 늘지 않았다. 남이 만든 모듈에는 그런 상한이 없을 수 있으니 호스트 쪽 제한이 필요하다. 전용 런타임은 실행량을 세는 방식의 제한을 제공한다.

## 7. 원문에 덧붙일 것

- **런타임 취약점은 2023년 이야기가 아니다.** 2026년에도 Wasmtime에 샌드박스 탈출 권고가 나왔다. 예를 들어 [GHSA-897f-g5gm-fmxm](https://github.com/bytecodealliance/wasmtime/security/advisories/GHSA-897f-g5gm-fmxm)이 있다. 런타임 갱신이 방어의 일부다.
- **강한 격리는 겹쳐야 한다.** 서로 믿지 않는 사용자의 코드를 돌리면 운영체제나 가상 머신 격리를 더한다.
- **검증 연구의 범위는 좁다.** WaVe는 호스트 호출 경계를, Cranelift 검증 연구는 일부 변환 규칙을 다룬다. 런타임 전체가 증명된 것은 아니다.

## 8. 언제 다시 볼 만한가

| 상황 | 판단 |
| --- | --- |
| 외부 플러그인 실행 | 좋은 후보. 건네는 함수를 작게 설계한다 |
| 에이전트가 만든 계산 코드 실행 | 좋은 후보. 시간·메모리 제한을 함께 건다 |
| 여러 플랫폼의 공통 로직 | 검토할 만하다. 성능은 직접 잰다 |
| 셸 명령과 기존 도구가 필요한 작업 | 컨테이너나 가상 머신이 낫다 |

## 검토 범위

원문과 연결한 자료를 읽고, 2026년 12월 29일에 위 코드를 M1 Mac에서 실행해 출력을 옮겼다. 시간 측정값은 한 컴퓨터의 결과다. Wasmtime, Spin, 컴포넌트 모델, 브라우저에서는 시험하지 않았다.

## 참고

- [Recalculating How We Use WebAssembly](https://sarah.dev/blog/recalculating-how-we-use-webassembly/)
- [GeekNews · AI 시대에 WebAssembly를 다시 주목해야 하는 이유](https://news.hada.io/topic?id=39060)
- [Wasm 3.0](https://webassembly.org/news/2025-09-17-wasm-3.0/) · [WASI 0.3](https://bytecodealliance.org/articles/WASI-0.3) · [컴포넌트 모델](https://component-model.bytecodealliance.org/design/why-component-model.html)
- [Node.js WASI](https://nodejs.org/api/wasi.html) · [Wasmtime 보안](https://docs.wasmtime.dev/security.html)
