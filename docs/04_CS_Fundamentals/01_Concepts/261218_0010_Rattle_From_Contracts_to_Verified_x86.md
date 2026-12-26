# Anthropic의 Rattle은 어디까지 증명하나… 함수 계약에서 x86 실행 파일까지

### Rattle은 Rust와 닮은 시스템 프로그래밍 언어다. 함수 계약을 AnTT의 증명 목표로 바꾸고, 중간 표현에서 확보한 보장을 x86-64 Linux 실행 파일까지 전달하는 백엔드를 공개했다. 증명이 적용되는 범위는 계약의 내용, 소스 해석의 정확성, 실행 환경에 대한 가정이 함께 결정한다.

좌석을 한 자리 예약한다고 하자. 사용 중인 좌석이 `used`이고 수용량이 `limit`일 때, 호출자는 `used < limit`를 보이고 함수는 예약 직후에도 수용량을 넘지 않는다고 약속한다. 테스트는 7석이 찬 8석짜리 방 같은 사례를 실행한다. 증명은 호출 조건을 만족하는 모든 입력을 다룬다. Rattle이 더하는 질문은 이렇다. 컴파일러의 최적화와 기계어 생성을 거친 뒤에도 같은 약속이 성립하는가. [Rattle 공개 저장소](https://github.com/anthropics/rattle) · [언어 가이드](https://github.com/anthropics/rattle/blob/main/rattle/docs/GUIDE.md)

GitHub 저장소 등록은 **2026년 12월 18일 00시 10분 54초 KST**다. 초기 공개 커밋 `3237c1496bb7`을 가리키는 `main` 브랜치 생성 활동은 같은 날 **03시 59분 46초 KST**에 기록됐다. 파일명은 저장소 등록 시각을 따른다. Anthropic은 이 저장소를 Apache 2.0 기반 연구 프리뷰로 공개했다. 검토 기준은 해당 초기 공개 커밋이다. [GitHub 저장소 메타데이터](https://api.github.com/repos/anthropics/rattle) · [브랜치 생성 기록](https://api.github.com/repos/anthropics/rattle/activity?direction=asc) · [Initial release 커밋](https://github.com/anthropics/rattle/commit/3237c1496bb7566637d2bacf51c67d8c984d4e56)

### 먼저 알아둘 말

| 용어 | 쉬운 설명 |
| --- | --- |
| 계약 | 함수를 부르는 쪽과 만드는 쪽의 약속. 부르기 전의 조건이 `requires`, 끝난 뒤의 약속이 `ensures`다 |
| 증명 의무 | 약속이 지켜진다는 것을 보이기 위해 풀어야 할 문제 |
| 커널 | 증명이 맞는지 마지막으로 채점하는 작은 프로그램 |
| MIR | 소스와 기계어 사이의 중간 표현. 사람이 쓴 코드를 단순한 동작으로 풀어 쓴 것 |
| 정제 | 실행 파일이 하는 모든 행동이 MIR에서 허용한 행동 안에 있다는 관계 |
| 부트스트랩 | 컴파일러를 그 컴파일러 자신으로 다시 만드는 과정 |

## 1. Rattle, AnTT, x86 모델이 맡는 일

| 구성요소 | 들어가는 것 | 결과와 역할 |
|---|---|---|
| Rattle 프런트엔드와 증명 생성부 | 코드, 함수 계약, 타입과 참조 관계 | 소스를 제어 흐름과 메모리 조작이 드러나는 중간 표현인 MIR로 변환하고, MIR에 대한 증명 의무를 만든다 |
| AnTT | 계약을 표현한 명제와 컴파일러·전술·개발자가 만든 증명 항 | 명제에 맞는 증명 항이 구성됐는지 커널에서 검사한다 |
| Rattle 백엔드 | 증명한 MIR, 코드 생성과 연결 규칙 | x86-64 Linux 실행 파일을 생성하고, 모델에서 관찰되는 동작이 MIR와 어떻게 대응하는지 정리로 명시한다 |
| x86 및 Linux 프로세스 모델 | 실행 파일 바이트, 초기 상태, 환경 가정 | 기계 명령과 시스템 호출을 수학적으로 해석해 실행 파일의 보장을 말할 기준을 제공한다 |

Rattle의 문법에는 Rust 사용자에게 익숙한 소유권, 빌림, 트레이트, 패턴 매칭이 있다. 메모리와 참조의 규칙을 처리하는 검사는 계약 검증에 필요한 사실도 제공한다. 예를 들어 참조가 유효하다는 사실은 메모리 이용의 전제다. 함수가 수용량을 보존한다는 결론에는 정수에 관한 규칙이 추가로 필요하다. Rattle은 후자를 표현할 자리를 함수 선언에 두고, 두 종류의 사실을 MIR 위에서 연결한다. [Rattle 구현 안내](https://github.com/anthropics/rattle/blob/main/rattle/README.md) · [Rattle 언어 가이드](https://github.com/anthropics/rattle/blob/main/rattle/docs/GUIDE.md)

MIR는 컴파일러 내부에서 함수가 수행할 연산을 표현한다. 소스의 반복문이나 패턴은 그 과정에서 분기와 값의 이동으로 풀린다. Rattle은 MIR의 의미론을 따로 정의했으므로 증명할 명제를 각 단계의 상태 변화와 연결할 수 있다. 배포할 산출물은 Linux가 읽는 실행 파일 형식인 ELF다. 이 결과를 해석하려면 x86 명령과 Linux 프로세스의 의미가 필요하다. [MIR 의미론](https://github.com/anthropics/rattle/tree/main/rattle/logic/semantics) · [백엔드 정리](https://github.com/anthropics/rattle/blob/main/rattle/compiler/backend/refinement/README.md)

```mermaid
flowchart LR
    S["Rattle 소스와 함수 계약"] --> F["프런트엔드"]
    F --> M["형식 의미론을 가진 MIR"]
    M --> O["MIR에 대한 증명 의무"]
    O --> A["AnTT가 증명 항 검사"]
    M --> B["백엔드 최적화와 기계어 생성"]
    B --> E["x86-64 Linux ELF"]
    A --> G["MIR가 계약을 충족"]
    E --> R["모델에서 MIR와 실행의 동작이 대응"]
    X["x86과 Linux 모델 및 환경 가정"] --> R
    G --> C["검증 빌드의 보장"]
    R --> C
```

## 2. 계약을 쓰면 호출자에게도 의무가 생긴다

한 자리 예약을 정수 함수로 줄이면 호출 직전의 전제와 반환 직후의 보장이 드러난다. 아래는 Rattle 계약 표기를 사용한 설명용 예시다.

```rust
#[total]
pub fn reserve_one(used: u8, limit: u8) -> u8
    requires { used < limit }
    ensures { (result ≡ used + 1) × (result ≤ limit) }
{
    used + 1
}
```

호출자는 현재 수용량이 남아 있음을 증명한다. 함수 구현은 그 사실을 받아서 `used + 1`이 `u8` 범위에 있으며, 새로 계산한 결과가 `limit` 이하임을 보인다. 호출 경계마다 조건을 넘겨 주므로, 이 함수를 쓰는 쪽은 구현을 다시 해석할 필요 없이 `ensures`를 이후 증명의 근거로 쓸 수 있다. `requires`는 빌드 중에 검사하는 조건이다. 환경에서 받은 값이라면 애플리케이션 코드가 실제 분기나 입력 검사를 통해 그 조건을 확보해야 한다. [계약과 반환 보장](https://github.com/anthropics/rattle/blob/main/rattle/docs/GUIDE.md#contracts)

$$
0 \le u < L \le 255
\quad\Longrightarrow\quad
u + 1 \le L \le 255.
$$

여기서 $u$는 현재 좌석 수, $L$은 정원이다. $L=8$과 $u=7$을 대입하면 결과는 $8$이다. 따라서 후조건에서 $u+1<L$을 요구하면 마지막 한 자리를 허용한다는 요구사항과 충돌한다. `ensures`가 충분히 강한지 검토하는 일이 중요한 이유다. 자리를 하나 예약한다는 약속에는 정확히 한 자리 증가하는 조건과 정원 이하라는 조건이 둘 다 들어 있다.

### 계약의 세기를 직접 비교하기

`u8`은 256가지 값뿐이라 이 함수는 가능한 입력을 모두 넣어 볼 수 있다. 다음 Python 예제는 전제를 만족하는 모든 입력에서 계약을 확인한다. Rattle을 실행한 것이 아니라 계약의 의미를 살펴보는 모형이다.

```python
def reserve_one(used, limit):
    return used + 1

def check(ensures):
    """requires를 만족하는 모든 u8 입력에서 ensures를 확인한다"""
    count = 0
    for limit in range(256):
        for used in range(256):
            if not used < limit:        # requires { used < limit }
                continue
            count += 1
            result = reserve_one(used, limit)
            if not (0 <= result <= 255 and ensures(used, limit, result)):
                return f"반례 used={used}, limit={limit}, result={result}"
    return f"{count:,}개 입력 모두 통과"

print("원래 계약:  ", check(lambda u, l, r: r == u + 1 and r <= l))
print("너무 강한 계약:", check(lambda u, l, r: r == u + 1 and r < l))
print("너무 약한 계약:", check(lambda u, l, r: r <= l))

reserve_one = lambda used, limit: used      # 자리를 늘리지 않는 잘못된 구현
print("잘못된 구현 + 약한 계약:", check(lambda u, l, r: r <= l))
print("잘못된 구현 + 원래 계약:", check(lambda u, l, r: r == u + 1 and r <= l))
```

```text
원래 계약:   32,640개 입력 모두 통과
너무 강한 계약: 반례 used=0, limit=1, result=1
너무 약한 계약: 32,640개 입력 모두 통과
잘못된 구현 + 약한 계약: 32,640개 입력 모두 통과
잘못된 구현 + 원래 계약: 반례 used=0, limit=1, result=0
```

마지막 두 줄이 중요하다. 자리를 하나도 늘리지 않는 잘못된 구현도 "정원을 넘지 않는다"는 약한 계약은 통과한다. **검증을 통과했다는 말은 계약에 적은 만큼만 옳다는 뜻이다.**

입력이 `u64` 두 개라면 조합이 $2^{128}$개라 모두 넣어 볼 수 없다. 이때 필요한 것이 식의 성질로 모든 경우를 한꺼번에 다루는 증명이다.

`ensures`는 함수가 반환했을 때의 명제다. `#[total]`은 패닉 없이 종료한다는 요구도 더하며, 프로젝트 문서의 종료 보장은 스레드가 영구히 굶지 않는 조건과 자원 한계를 전제로 읽어야 한다. 가변 참조에는 `old`와 `new`를 써서 빌림 전후의 값을 적을 수 있다. 반복문이라면 각 반복에서 유지되는 **루프 불변식**이, 종료까지 요구하는 경우에는 매 반복 감소하는 척도가 증명의 근거가 된다. [Rattle 언어 가이드](https://github.com/anthropics/rattle/blob/main/rattle/docs/GUIDE.md) · [보장과 실행 환경](https://github.com/anthropics/rattle/blob/main/rattle/docs/THREAT_MODEL.md)

## 3. AnTT는 증명 생성과 판정을 어떻게 연결하나

AnTT에서 명제는 타입으로 쓰고, 증명은 그 타입에 속하는 항으로 작성한다. `(used limit : ℕ) → used < limit → used + 1 ≤ limit`은 두 자연수와 전제의 증명을 인자로 받아 결론의 증명을 만드는 타입이다. 명제의 타입에 값인 `used`와 `limit`가 들어간다는 점이 **의존 타입**의 예다. AnTT는 이를 지원하는 데카르트 큐비컬 타입 이론을 구현하며, 항 사이의 동일성도 타입 이론 안에서 표현한다. [AnTT 소개](https://github.com/anthropics/rattle/tree/main/antt) · [AnTT 입문서](https://github.com/anthropics/rattle/blob/main/antt/docs/primer.md)

엘라보레이터는 사람이 적은 소스의 생략된 인자와 타입 등을 채워 커널이 읽는 증명 항을 만든다. `omega` 같은 전술은 주어진 산술 사실부터 목표까지 시도하고, 성공하면 커널이 검사할 항을 생성한다. 새 정리의 의미 자체는 사람이 적은 명세와 전처리 과정이 결정하므로, 중요한 정리는 커널이 읽은 문장과 애초에 의도한 문장을 함께 확인할 필요가 있다. AnTT가 제공하는 `antt-core`는 엘라보레이터를 연결하지 않고 이미 작성된 코어 항을 다시 읽는 도구다. [AnTT 판정 범위](https://github.com/anthropics/rattle/blob/main/antt/docs/what-accepted-says.md) · [antt-core 문서](https://github.com/anthropics/rattle/blob/main/antt/docs/core-checker.md)

Rattle은 계약에서 재사용하는 수학적 정의를 `specs/`에 두고, 의무를 해결하는 코드를 `proofs/`에 둔다. 증명 작성에는 자동 전술, 사람이 만든 보조정리, 해당 함수의 제어 흐름 정보가 함께 쓰인다. 입력 조건과 반환 결과를 바꿀 때는 계약 및 불변식이, 구현의 속도만 바꿀 때는 기존 계약을 새로운 구현도 만족하는지가 검토 대상이 된다. 같은 명세로 서로 다른 zlib 구현을 비교할 수 있는 근거도 여기에 있다. [프로젝트 구성과 증명](https://github.com/anthropics/rattle/blob/main/rattle/docs/GUIDE.md#setting-up-a-crate) · [검증한 zlib 구현](https://github.com/anthropics/rattle/blob/main/rattle/examples/zlib/README.md)

## 4. 실행 파일까지 이어지는 정리와 신뢰 가정

백엔드의 `IsCompiledFrom`은 x86-64 Linux 모델에서 일어나는 실행을 MIR의 실행과 연결하는 **정제 정리**다. 개발 문서에 따르면 적용 조건을 만족하는 실행은 스레드별로 같은 시스템 호출을 하고, 요청·응답의 순서와 종료 방식이 대응한다. 메모리나 스레드 관리처럼 런타임 자체가 쓰는 시스템 호출은 정리가 정한 방식으로 다룬다. 여러 스레드가 있을 때에는 스케줄러가 실행 가능한 스레드를 영구히 굶기지 않는 공정성 가정이 관계된다. 실행은 무한할 수도 있으며, 강제 종료나 스택 고갈에 관한 예외가 정리 안에 들어 있다. [백엔드 정리와 적용 조건](https://github.com/anthropics/rattle/blob/main/rattle/compiler/backend/refinement/README.md)

환경 가정과 예외 처리를 고정하면, 정리가 다루는 방향은 아래처럼 표현할 수 있다. 실행 파일에서 관찰하는 동작마다 그 동작에 대응하는 MIR 실행이 존재한다. $\mathrm{Obs}$는 시스템 호출과 종료 방식처럼 정리가 대상으로 삼는 관찰을 뜻한다.

$$
\forall \tau_{\mathrm{ELF}}\ \exists \tau_{\mathrm{MIR}} \quad
\mathrm{Obs}(\tau_{\mathrm{ELF}}) \simeq
\mathrm{Obs}(\tau_{\mathrm{MIR}}).
$$

| 검토 지점 | 보장이 의존하는 내용 |
|---|---|
| 소스 해석 | 계약과 소스 코드를 프런트엔드가 올바른 MIR와 증명 의무로 낮춘다. 현재 공개된 보존 정리의 시작점은 MIR다. |
| 명세 | 호출 조건과 반환 규칙, 표준 라이브러리 계약이 의도한 동작을 표현한다. |
| 증명 검사 | AnTT 커널과 항을 전달하는 구현, 사용한 공리와 확장, 빌드에 사용한 캐시의 무결성을 신뢰한다. |
| 외부 코드 | 호출한 외부 함수의 계약은 공리로 들어간다. 이 구성을 포함한 프로그램에 대해 프로젝트가 제시하는 검증 범위는 MIR까지다. |
| 운영체제와 CPU | 적용 가능한 x86-64-v3 프로세서 및 명시된 Linux 환경을 가정한다. 실제 시스템과 모델의 대응은 프로젝트의 구현 테스트가 뒷받침한다. |
| 실행 중 자원과 효과 | 스택·힙과 스레드 자원의 고갈, 강제 종료는 정리의 명시된 조건으로 읽는다. 응답 시간이나 파일에 남은 최종 결과는 각각의 운영체제 동작과 추가 요구사항에 달려 있다. |

이 표에서 프런트엔드가 특히 중요하다. 소스가 뜻하는 계산과 MIR가 뜻하는 계산이 달라지면, 이후 증명이 정확해도 그 증명이 설명하는 계산은 MIR의 계산이다. 컴파일러의 검증 판정을 읽을 때 `*.verdict`와 사용 공리 목록, 빌드가 사용한 입력 버전과 백엔드 대상도 함께 알아야 검증 범위를 해석할 수 있다. 공개 저장소는 연구용으로 제공되며 보안 감사와 운영 지원은 연구 프리뷰의 범위 밖에 있다. [Rattle 신뢰 모델](https://github.com/anthropics/rattle/blob/main/rattle/docs/THREAT_MODEL.md)

컴파일러도 Rattle로 작성돼 초기 실행 파일을 만드는 부트스트랩이 필요하다. 첫 단계에서는 Rust 도구 체인으로 AnTT를 빌드한다. AnTT로 작성된 참조 프런트엔드와 소형 백엔드가 초기 컴파일러를 만들고, 그다음 여러 차례 자체 컴파일을 진행한다. 마지막 두 O3 빌드의 바이트가 일치하는지 검사하며, 백엔드 증명을 AnTT로 다시 확인하는 경로도 제공한다. 바이트 일치는 이 빌드 순서의 산출물 일관성을 확인하는 검사다. 백엔드 소스의 정리, 실제로 빌드한 `rattle` 도구의 신뢰 범위, 그 도구가 생성한 개별 프로그램의 판정은 각각 따로 읽어야 한다. [부트스트랩 단계](https://github.com/anthropics/rattle/blob/main/rattle/bootstrap/README.md) · [백엔드 증명 재검사](https://github.com/anthropics/rattle/blob/main/rattle/bootstrap/recheck/README.md)

## 5. 세 데모가 보여주는 검증의 실용 범위

| 공개 데모 | 명세나 보장 | 확인할 세부 조건 |
|---|---|---|
| 작은 식 언어 컴파일러 | 생성된 실행 파일이 명세 인터프리터와 같은 값을 출력한다 | Linux가 파일을 로드하고 표준 출력에 쓸 수 있다는 실행 가정을 사용한다. 명령행 드라이버와 컴파일 함수의 계약 범위는 문서에 각각 명시된다. |
| zlib | 압축 결과를 참조 디코더가 복원한다. 디코더는 출력 공간이 충분한 경우 참조 결과를 반환하며, 오류 반환 조건도 적혀 있다 | 같은 명세에 lean-zip 계열 구현, 고속 구현, AVX-512 어셈블리 구현이 연결된다. |
| 레이 트레이서 | 실수 위에서 세운 렌더링 명세와 유한 샘플·부동소수점 구현을 이어 준다 | 허용 오차와 샘플링을 명세에 포함한다. 예제 이미지를 만드는 실행 드라이버와 그림 출력을 계약으로 가진 프로그램이 각각 제공된다. |

식 언어 예제의 핵심은 입력 문자열 파싱보다 **실행 파일의 바이트가 어떤 출력으로 이어지는가**다. 한쪽 정리가 생성된 명령이 식의 값을 레지스터에 남긴다고 말하고, 다음 정리가 그 값을 문자열로 출력하는 실행 파일을 구성한다고 말한다. 이 두 정리를 조합하면 소스 표현식의 의미와 프로세스의 관찰 가능한 출력이 연결된다. [검증한 식 언어 컴파일러](https://github.com/anthropics/rattle/blob/main/rattle/examples/exprc/README.md)

레이 트레이서의 예제는 정확성을 수치 계산에 적용하는 방법을 보여준다. 기준이 되는 물리 모델은 반사광을 방향 전체에 대해 적분한다. 프로그램은 유한한 수의 광선을 샘플링한다. 따라서 명세 작성자는 수렴에 관한 정리와 기하 오차 조건을 작성하고, 구현 검증은 최적화된 코드가 그 명세가 허용하는 계산을 하는지를 잇는다. [검증한 레이 트레이서와 렌더링 명세](https://github.com/anthropics/rattle/blob/main/rattle/examples/ray_tracer/README.md)

![Anthropic Rattle 저장소의 레이 트레이서가 그린 실내 장면](https://raw.githubusercontent.com/anthropics/rattle/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/examples/ray_tracer/room.jpg)

*Anthropic이 공개한 레이 트레이서 예제 출력. [이미지의 저장소 위치](https://github.com/anthropics/rattle/blob/main/rattle/examples/ray_tracer/room.jpg)*

## 6. 1.5배 디코딩과 10배 빌드 목표를 읽는 법

저장소의 `libdeflate` 비교는 **제작팀의 예비 결과**다. 대표 수치에서 AMD EPYC 9R45의 워밍업한 프로세스는 튜닝에 쓰지 않은 전체 파일을 디코딩할 때 `rattle-faster`가 `libdeflate`의 1.51배, `rattle-assembly`가 1.56배였다. 각 표의 값은 반복별 중앙값을 계산한 다음 입력에 대해 기하평균한 처리량 비율이다. 입력 크기와 프로세스 상태가 다른 행을 읽으면 이 수치가 나온 조건이 보인다. [zlib 벤치마크 방법과 원자료 표](https://github.com/anthropics/rattle/blob/main/rattle/examples/zlib/benchmark/README.md)

| `libdeflate` 대비 zlib 디코딩 | `rattle-faster` | `rattle-assembly` |
|---|---:|---:|
| AMD, 전체 파일, 워밍업 | 1.51배 | 1.56배 |
| AMD, 전체 파일, 새 프로세스 | 1.28배 | 1.31배 |
| AMD, 32 KiB 조각, 새 프로세스 | 0.76배 | 0.78배 |
| Intel, 전체 파일, 워밍업 | 1.41배 | 1.45배 |
| Intel, 전체 파일, 새 프로세스 | 0.93배 | 0.96배 |

새 프로세스의 정의는 파일 하나의 호출을 재며 출력 페이지를 처음 만지는 비용을 포함한다는 뜻이다. 프로세스 시작 자체는 측정에서 제외된다. 제작팀은 AMD Zen 5에서 구현을 튜닝했고, 비교 대상의 일부는 프로파일로 최적화했다. 이 결과의 의미는 검증한 고속 구현이 특정 디코딩 조건에서 경쟁력에 도달했다는 데 있다. 서비스의 요청 분포에 적용할 때는 실제 조각 크기, CPU의 SIMD 지원, 메모리와 초기화 비용까지 조건에 넣어야 한다. [코덱별 빌드 옵션과 입력 집합](https://github.com/anthropics/rattle/blob/main/rattle/examples/zlib/benchmark/README.md)

Rust 디버그 빌드보다 10배 빠른 컴파일과 수정 후 100 ms 미만의 증분 빌드는 프로젝트가 제시한 **설계 목표**다. 초기 부트스트랩, 첫 표준 라이브러리 증명, 변경분만 다시 검사하는 편집 루프는 각각 수행하는 일이 다르다. 공식 절차상 전체 컴파일러를 소스에서 처음 부트스트랩하는 데는 12코어와 메모리 32 GiB 기준 4~6시간이 든다. 한편 AnTT가 Mathlib의 대규모 번역을 검사한 데모는 증명 검사 규모에 관한 자료다. 이 결과들은 각각 다른 작업의 비용을 보여준다. [Rattle 프로젝트 목표](https://github.com/anthropics/rattle#rattle) · [전체 컴파일러 빌드 안내](https://github.com/anthropics/rattle/blob/main/rattle/README.md#building-from-source) · [AnTT 대규모 증명 소개](https://github.com/anthropics/rattle/blob/main/antt/README.md)

## 7. Apple Silicon에서 산술 계약의 증명 검사

실험에 사용한 소스는 커밋 `3237c1496bb7566637d2bacf51c67d8c984d4e56`이다. Apple M2 Ultra, macOS 14, Rust 안정판 1.99.0 환경에서 `antt`와 `antt-core`를 arm64 실행 파일로 빌드했다. 프로젝트가 지정한 의존성을 내려받은 뒤 네트워크 연결 없이 진행한 릴리스 빌드에 9분 14초가 걸렸다. 실험 범위는 AnTT 도구와 2절의 예약 계약 중 수용량에 관한 산술 명제다. 전체 Rattle 컴파일러의 공식 빌드 대상은 AVX2를 지원하는 x86-64 Linux다. [Rattle 설치 요구사항](https://github.com/anthropics/rattle/blob/main/rattle/README.md#getting-started) · [AnTT 빌드 요구사항](https://github.com/anthropics/rattle/blob/main/antt/README.md#getting-started)

```text
from Prim.Native.Nat use ℕ, ◌+◌, ◌<◌, ◌≤◌

pub reserve-respects-capacity : (used limit : ℕ) → used < limit → used + 1 ≤ limit
reserve-respects-capacity used limit below = omega below
```

| 실제 실행 | 판정 | 확인한 내용 |
|---|---|---|
| `antt check --no-cache src` | 종료 코드 `0` | 정원 미만일 때 한 자리를 더해도 정원 이하라는 명제 한 건을 승인했다 |
| `antt print`로 코어 항 출력 후 `antt-core --kernel new` | 종료 코드 `0`, `passed` | 내보낸 정리의 타입과 본문을 주 커널로 다시 검사했다. 판정에 사용된 네이티브 확장은 `nat`이며, 출력된 공리 목록은 비어 있었다 |
| 후조건을 `used + 1 < limit`로 바꿔 다시 검사 | 종료 코드 `1`, `TacticRefused` | 검사기가 `used = 0`, `limit = 1`에서 새 후조건이 성립하지 않는다고 보고했다 |

macOS에서는 AnTT가 실행 파일을 식별하는 Linux의 `/proc/self/exe` 경로를 쓸 수 없어서, 코어 항을 파일로 내보내 재검사했다. `antt-core`의 `new`는 `antt check`와 같은 주 커널을 사용한다. 이번 결과는 그 커널이 소스에서 생성한 항과 파일로 내보낸 항을 각각 받아들였다는 기록이다. [antt-core의 커널과 입력 형식](https://github.com/anthropics/rattle/blob/main/antt/docs/core-checker.md)

## 8. 검증 결과를 리뷰할 때 남는 일

Rattle의 증명 단위는 **명시한 속성**이다. 예를 들어 예약 코드의 명세에 수용량만 적으면 예약이 어느 계정에 기록되는지는 별도로 결정해야 한다. 요구사항을 논리 식으로 바꾸는 단계가 구현 검토의 앞부분에 들어온다. 코드 생성 도구가 구현과 증명을 동시에 제안하는 경우에도 사람은 입력 경계, 상태 변화의 범위, 자원 한계에서의 행동을 계약에 얼마나 담을지 검토하게 된다. [Rattle 가이드](https://github.com/anthropics/rattle/blob/main/rattle/docs/GUIDE.md) · [형식 검증 활용에 관한 Anthropic 연구](https://www.anthropic.com/research/formal-verification)

이 설계의 위치는 다른 도구와도 비교할 수 있다. Verus는 Rust 계열 코드에서 명세와 증명으로 기능 정확성을 검사하는 데 집중한다. CompCert는 형식 의미론이 정의된 입력 프로그램의 동작을 컴파일러가 보존하는 데 초점을 맞춘다. Rattle은 시스템 코드의 계약과 검증한 백엔드를 MIR 경계에서 결합한다. 세 접근에서 검토할 공통 질문은 보장을 어디서 시작하는지, 어떤 동작을 관찰하는지, 실행 환경까지 가기 위해 무엇을 가정하는지다. [Verus 공식 가이드](https://verus-lang.github.io/verus/guide/) · [CompCert 공식 설명](https://compcert.org/compcert-C.html) · [Rattle 백엔드 정리](https://github.com/anthropics/rattle/blob/main/rattle/compiler/backend/refinement/README.md)

팀이 검증 결과를 함께 읽으려면 계약, 모델, 실제로 검사한 산출물을 같은 버전에서 볼 수 있어야 한다. 예약 함수 사례라면 마지막 좌석을 채우는 경계가 테스트와 형식 명세에서 같은 결과를 뜻하는지, 함수의 외부 호출에 어떤 전제가 붙는지, 해당 전제가 실제 배포 설정에서도 성립하는지까지 확인한다. 테스트는 이 경계가 제품에서 의도한 행동인지 드러내고, 증명은 계약이 선택한 행동을 모든 허용 입력에 대해 검사한다.

---

**참고 자료**

- [Anthropic Rattle 저장소와 초기 공개 커밋](https://github.com/anthropics/rattle/tree/3237c1496bb7566637d2bacf51c67d8c984d4e56)
- [GitHub 활동 API의 초기 브랜치 기록](https://api.github.com/repos/anthropics/rattle/activity?direction=asc)
- [Rattle 사용자 가이드](https://github.com/anthropics/rattle/blob/main/rattle/docs/GUIDE.md)
- [Rattle 신뢰 모델](https://github.com/anthropics/rattle/blob/main/rattle/docs/THREAT_MODEL.md)
- [MIR와 실행 파일을 잇는 백엔드 정리](https://github.com/anthropics/rattle/blob/main/rattle/compiler/backend/refinement/README.md)
- [AnTT 입문서](https://github.com/anthropics/rattle/blob/main/antt/docs/primer.md)
- [x86 프로세서 모델과 데모](https://github.com/anthropics/rattle/tree/main/x86-model)
- [zlib 디코딩 벤치마크](https://github.com/anthropics/rattle/blob/main/rattle/examples/zlib/benchmark/README.md)
- [Rattle 제작자들이 참여한 공개 토론](https://news.ycombinator.com/item?id=50953345)
