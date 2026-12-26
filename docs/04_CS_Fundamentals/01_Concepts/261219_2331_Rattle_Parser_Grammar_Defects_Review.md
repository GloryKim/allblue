# Anthropic Rattle 파서의 문법 결함 3건 검토 보고서

2026년 12월 19일

## 요약

Modestas Valauskas는 Anthropic의 Rust 계열 언어 Rattle 연구 프리뷰에서 설계 의도상 허용됐을 법한 구문이 파싱 단계에서 거부되는 사례 세 건을 보고했다. 실행 가능한 문법 명세에 파서가 부합한다는 증명은 이 결과와 양립한다. 파서와 명세가 해당 입력을 똑같이 거부하면 두 동작은 여전히 일치하기 때문이다. [Valauskas 원문](https://modulovalue.com/blog/bugs-in-a-verified-parser/)

이 보고서는 원문의 실패·통과 예시와 Anthropic의 공개 문서를 대조한 문헌 검토다. 이 글에서 컴파일러를 직접 실행하지는 않았다. 다만 다른 이용자가 컴파일러를 빌드해 세 건을 모두 재현했고, 커뮤니티 포크인 Open Rattle에서는 세 건이 모두 수정됐다. [Valauskas 원문](https://modulovalue.com/blog/bugs-in-a-verified-parser/) · [Rattle 공식 저장소](https://github.com/anthropics/rattle)

## 날짜순 정리 (KST)

| 시각 | 일어난 일 |
| --- | --- |
| 2026-12-18 00:10 | [Rattle 저장소](https://github.com/anthropics/rattle) 생성. 원문은 12월 18일 연구 프리뷰로 공개됐다고 적는다 |
| 2026-12-19 08:17 | 결함 보고 글이 [Hacker News](https://news.ycombinator.com/item?id=50958822)에 등록 |
| 2026-12-19 11:04 | 이용자 gavinray가 컴파일러를 빌드해 [세 건을 재현](https://news.ycombinator.com/item?id=50960450) |
| 2026-12-20 00:10 | Open Rattle에 [추적 이슈](https://github.com/openrattleorg/rattle/issues/129) 등록 |
| 2026-12-20 07:08 | 힌트와 타깃 절 결함 [수정 병합](https://github.com/openrattleorg/rattle/pull/391) |
| 2026-12-22 13:16 | `spec` 이름 결함 [수정 병합](https://github.com/openrattleorg/rattle/pull/1061), 이슈 종료 |

## 구문 거부 사례

| 사례 | 거부된 구문과 통과한 비교 사례 | 원인 |
| --- | --- | --- |
| `match` 분기의 힌트 | 같은 `#[allow(...)]` 힌트 뒤에서 문자 리터럴로 시작하는 분기는 거부됐고, 정수 리터럴로 시작하는 분기는 통과했다. | 힌트 검사 범위가 닫는 `]` 바로 뒤의 토큰까지 걸친다. 그 자리에 문자·문자열·바이트 리터럴이 오면 힌트가 잘못된 것으로 처리된다. |
| 상위 트레이트 이름 `spec` | `spec`만 상위 트레이트로 선언하면 거부됐고, 뒤에 `+ Sized`를 붙이면 통과했다. | `spec`은 일반 이름으로도 쓸 수 있다. 트레이트 선언에서 `spec` 바로 뒤에 본문의 여는 `{`가 오면, 파서는 그 위치에서도 `spec`을 계약 절의 시작으로 해석해 제약 목록을 일찍 끝낸다. |
| 반환 타입 뒤의 타깃별 계약 절 | `impl Copy` 뒤에 타깃별 `for` 절이 오면 거부됐다. 같은 자리에 `ensures` 절을 쓰거나 반환 타입을 `u8`로 바꾸면 통과했다. | 제약 목록을 읽는 도중 `for`를 만나면 새 제약의 시작으로 처리한다. 이 위치에서 `for<…>`로 시작하는 수명 매개변수 제약과 `for "x86-64-v3"` 같은 타깃별 계약 절을 구분하지 못한다. |

통과 여부는 모두 **파싱 단계** 기준이다. 비교 사례는 힌트 뒤의 토큰 종류, `spec` 뒤의 구분자, `for` 앞의 반환 타입처럼 문법 판단에 영향을 준 조건을 보여 준다. [원문의 비교 사례](https://modulovalue.com/blog/bugs-in-a-verified-parser/)

### 코드로 보기

아래는 원문의 예시다. 각 쌍은 토큰 몇 개만 다르다.

```rust
// 1. 힌트 바로 뒤의 리터럴
match c {
    #[allow(unreachable_patterns)]
    'a' => 1,   // 거부됨
    _ => 0,
}
match n {
    #[allow(unreachable_patterns)]
    1 => 1,     // 통과
    _ => 0,
}

// 2. 계약 절 키워드와 같은 트레이트 이름
trait Shown: spec {}           // 거부됨
trait Shown: spec + Sized {}   // 통과

// 3. 제약 목록 뒤의 타깃별 계약 절
fn f() -> impl Copy for "x86-64-v3" { .. } { 1 }  // 거부됨
fn f() -> impl Copy ensures { .. } { 1 }          // 통과
fn f() -> u8 for "x86-64-v3" { .. } { 1 }         // 통과
```

`#[allow(...)]`은 프로그램의 의미를 바꾸지 않는 표시다. 그런 표시 하나 때문에 파일 전체가 거부되므로 사용자는 원인을 짐작하기 어렵다. 2번의 문제는 `spec`만의 것이 아니다. 계약 절을 시작하는 `always`, `canceled`, `panics_only_if`, `total_if`도 다른 곳에서는 평범한 이름으로 쓸 수 있다. [Valauskas 원문](https://modulovalue.com/blog/bugs-in-a-verified-parser/)

## 형식 검증의 범위

원문이 설명하는 파서 증명의 기준은 실행 가능한 문법 명세다. 어떤 구문을 허용해야 하는지는 언어 설계 의도와 문법 명세를 대조해 판단해야 한다. 예를 들어 `spec`이 일반 이름으로 허용되는 문맥이라면, 상위 트레이트 목록의 마지막에 올 때도 이름으로 읽어야 하는지가 명세 검토 대상이 된다. [Valauskas 원문](https://modulovalue.com/blog/bugs-in-a-verified-parser/)

Anthropic이 공개한 컴파일러 검증에서 프로그램의 계약은 중간 표현(MIR)에 대해 증명된다. 검증된 백엔드는 MIR을 실행 파일로 변환할 때 의미가 보존됨을 증명한다. 공식 문서는 소스 코드에서 MIR로 변환하는 프런트엔드의 정확성을 신뢰 기반에 포함한다. 따라서 보장 범위를 읽을 때는 문법 명세에 대한 파서의 일치 여부와 MIR에서 기계어까지의 의미 보존이 각각 어디서 시작하는지 확인해야 한다. [Rattle 공식 개요](https://github.com/anthropics/rattle#overview) · [공식 위협 모델](https://github.com/anthropics/rattle/blob/main/rattle/docs/THREAT_MODEL.md#what-is-trusted)

```mermaid
flowchart LR
  src["Rattle 소스"] --> parse["파서"]
  parse --> fe["프런트엔드<br/>소스에서 MIR로 변환"]
  fe --> mir["MIR<br/>프로그램 계약을 증명"]
  mir --> be["검증된 백엔드<br/>MIR에서 기계어로"]
  be --> bin["실행 파일"]
  parse -.- p1["증명: 실행 가능한 문법 명세와 일치<br/>명세가 거부하는 입력은 파서도 거부"]
  fe -.- p2["공식 문서의 신뢰 기반"]
  be -.- p3["증명: 의미 보존"]
```

### 증명은 맞는데 결과가 이상한 이유

검증된 파서가 보장하는 것은 다음 식이다. 모든 입력 $s$에서 파서의 판단이 명세의 판단과 같다는 뜻이다.

$$
\forall s:\quad \mathrm{Parser}(s) = \mathrm{Spec}(s)
$$

사용자가 기대하는 것은 $\mathrm{Parser}(s)=\mathrm{Intent}(s)$, 곧 설계자의 의도와 같은 결과다. 두 식 사이에는 $\mathrm{Spec}=\mathrm{Intent}$라는 전제가 숨어 있고, 의도는 수식으로 적혀 있지 않으므로 증명 도구가 검사할 수 없다. 건물이 설계도와 똑같이 지어졌다는 검사로는 설계도에 문이 빠진 것을 찾지 못하는 것과 같다.

1번 결함을 축소한 모형으로 확인할 수 있다. 실제 Rattle 코드가 아니라 "닫는 `]` 다음 토큰까지 검사한다"는 원인만 옮긴 Python 예제다.

```python
import re

TOKEN = re.compile(r"""'[^']'|"[^"]*"|\#|\[|\]|\(|\)|=>|,|[A-Za-z_]\w*|\d+""")
LITERAL = re.compile(r"""^['"]""")

def tokens(src):
    return TOKEN.findall(src)

def arm_ok(src, buggy):
    """힌트 하나 + 패턴 + => + 값 으로 된 match 분기를 읽는다"""
    ts = tokens(src)
    i = 0
    if ts[0] == "#":
        end = ts.index("]")
        checked = ts[: end + 2] if buggy else ts[: end + 1]   # 결함: ] 다음 토큰까지 검사
        if any(LITERAL.match(t) for t in checked):
            return False
        i = end + 1
    return len(ts) - i == 3 and ts[i + 1] == "=>"

def spec(src):  return arm_ok(src, buggy=True)    # 실행 가능한 명세
def parser(src): return arm_ok(src, buggy=True)   # 명세와 일치함이 증명된 파서
def intent(src): return arm_ok(src, buggy=False)  # 설계자가 뜻한 규칙

pairs = {
    "숫자 분기": "#[allow(unreachable_patterns)] 1 => 1",
    "문자 분기": "#[allow(unreachable_patterns)] 'a' => 1",
}
for name, src in pairs.items():
    print(name, "| 파서 = 명세:", parser(src) == spec(src),
          "| 파서:", parser(src), "| 의도:", intent(src))
```

```text
숫자 분기 | 파서 = 명세: True | 파서: True | 의도: True
문자 분기 | 파서 = 명세: True | 파서: False | 의도: True
```

두 줄 모두 파서와 명세는 일치한다. 문자 분기에서만 의도와 어긋난다. 이 차이를 드러낸 것은 일치 증명이 아니라 **의도를 따로 적어 둔 비교 입력**이다.

## 수정은 어디에서 이루어졌나

Open Rattle의 두 수정은 파서 코드만 고치지 않았다. 첫 번째 수정은 `parser/hints.rt`, `parser/types.rt`와 함께 명세인 `specs/Hints.antt`, `specs/Grammar/Types.antt`를 바꿨다. 두 번째 수정은 문법 명세와 그에 딸린 보조정리와 증명 파일을 바꿨다. **명세가 틀렸다면 명세부터 고치고 증명을 다시 맞춰야 한다**는 점이 변경 파일 목록에 드러난다. [첫 번째 수정](https://github.com/openrattleorg/rattle/pull/391) · [두 번째 수정](https://github.com/openrattleorg/rattle/pull/1061)

Rattle을 만든 사람 중 한 명인 Sujay Jayakar는 의도를 형식 명세에 담는 일이 아직 큰 미해결 설계 문제라고 답했다. 원본 저장소에 같은 수정이 반영됐는지는 확인하지 않았다. [Hacker News 답글](https://news.ycombinator.com/item?id=50962427)

## 명세 검토에 주는 시사점

세 사례는 문법 기능을 조합할 때 경계에서 예상치 못한 거부가 생길 수 있음을 보여 준다. 힌트의 끝과 다음 패턴의 시작, 상위 트레이트 목록과 선언 본문의 경계, 반환 타입의 제약과 타깃별 계약 절의 경계가 각각 문제였다. 의도한 허용·거부 결과를 실행 가능한 문법과 독립적으로 정한 뒤, 토큰 하나나 구문 위치를 바꾼 입력 쌍을 회귀 테스트로 남기면 이런 차이를 검토할 수 있다. [Valauskas 원문](https://modulovalue.com/blog/bugs-in-a-verified-parser/)

| 검토 방법 | 찾을 수 있는 것 | 찾기 어려운 것 |
| --- | --- | --- |
| 파서와 명세의 일치 증명 | 구현 실수 | 명세 자체의 실수 |
| 토큰 하나만 바꾼 입력 쌍 | 경계에서 생기는 뜻밖의 거부 | 작성자가 떠올리지 못한 조합 |
| 문법에서 입력을 자동 생성 | 드문 조합 | 무엇이 옳은 결과인지는 따로 정해야 함 |
| 다른 구현과 결과 비교 | 해석이 갈리는 지점 | 두 구현이 함께 틀린 경우 |

## 참고

- [Modestas Valauskas · Three bugs in Anthropic's verified Rattle parser](https://modulovalue.com/blog/bugs-in-a-verified-parser/)
- [anthropics/rattle](https://github.com/anthropics/rattle)
- [openrattleorg/rattle](https://github.com/openrattleorg/rattle)
- [Rattle의 계약에서 x86까지 (이 저장소의 관련 글)](261218_0010_Rattle_From_Contracts_to_Verified_x86.md)
