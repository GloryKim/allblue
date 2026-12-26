# Anthropic Rattle 파서의 문법 결함 3건 검토 보고서

2026년 12월 19일

## 요약

Modestas Valauskas는 Anthropic의 Rust 계열 언어 Rattle 연구 프리뷰에서 설계 의도상 허용됐을 법한 구문이 파싱 단계에서 거부되는 사례 세 건을 보고했다. 실행 가능한 문법 명세에 파서가 부합한다는 증명은 이 결과와 양립한다. 파서와 명세가 해당 입력을 똑같이 거부하면 두 동작은 여전히 일치하기 때문이다. [Valauskas 원문](https://modulovalue.com/blog/bugs-in-a-verified-parser/)

이 보고서는 원문의 실패·통과 예시와 Anthropic의 공개 문서를 대조한 문헌 검토다. 파싱 결과는 원문의 관찰에 근거하며, 컴파일러를 실행해 독립적으로 재현하지는 않았다. [Valauskas 원문](https://modulovalue.com/blog/bugs-in-a-verified-parser/) · [Rattle 공식 저장소](https://github.com/anthropics/rattle)

## 구문 거부 사례

| 사례 | 거부된 구문과 통과한 비교 사례 | 원인 |
| --- | --- | --- |
| `match` 분기의 힌트 | 같은 `#[allow(...)]` 힌트 뒤에서 문자 리터럴로 시작하는 분기는 거부됐고, 정수 리터럴로 시작하는 분기는 통과했다. | 힌트 검사 범위가 닫는 `]` 바로 뒤의 토큰까지 걸친다. 그 자리에 문자·문자열·바이트 리터럴이 오면 힌트가 잘못된 것으로 처리된다. |
| 상위 트레이트 이름 `spec` | `spec`만 상위 트레이트로 선언하면 거부됐고, 뒤에 `+ Sized`를 붙이면 통과했다. | `spec`은 일반 이름으로도 쓸 수 있다. 트레이트 선언에서 `spec` 바로 뒤에 본문의 여는 `{`가 오면, 파서는 그 위치에서도 `spec`을 계약 절의 시작으로 해석해 제약 목록을 일찍 끝낸다. |
| 반환 타입 뒤의 타깃별 계약 절 | `impl Copy` 뒤에 타깃별 `for` 절이 오면 거부됐다. 같은 자리에 `ensures` 절을 쓰거나 반환 타입을 `u8`로 바꾸면 통과했다. | 제약 목록을 읽는 도중 `for`를 만나면 새 제약의 시작으로 처리한다. 이 위치에서 `for<…>`로 시작하는 수명 매개변수 제약과 `for "x86-64-v3"` 같은 타깃별 계약 절을 구분하지 못한다. |

통과 여부는 모두 **파싱 단계** 기준이다. 비교 사례는 힌트 뒤의 토큰 종류, `spec` 뒤의 구분자, `for` 앞의 반환 타입처럼 문법 판단에 영향을 준 조건을 보여 준다. [원문의 비교 사례](https://modulovalue.com/blog/bugs-in-a-verified-parser/)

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

## 명세 검토에 주는 시사점

세 사례는 문법 기능을 조합할 때 경계에서 예상치 못한 거부가 생길 수 있음을 보여 준다. 힌트의 끝과 다음 패턴의 시작, 상위 트레이트 목록과 선언 본문의 경계, 반환 타입의 제약과 타깃별 계약 절의 경계가 각각 문제였다. 의도한 허용·거부 결과를 실행 가능한 문법과 독립적으로 정한 뒤, 토큰 하나나 구문 위치를 바꾼 입력 쌍을 회귀 테스트로 남기면 이런 차이를 검토할 수 있다. [Valauskas 원문](https://modulovalue.com/blog/bugs-in-a-verified-parser/)
