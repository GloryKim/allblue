# Dropbear SSH의 응답 시간에서 개인키가 샌다… CVE-2026-146431과 두 겹의 패치

### ECDSA 서명 중 큰 정수를 처리하는 시간이 달라져 장기 개인키가 노출될 수 있다. 공개 CVE 기록의 영향 범위는 Dropbear 2013.62 이상, 2026.95 미만이다. 시스템 libtomcrypt를 연결한 환경에서는 Dropbear 버전과 암호 라이브러리의 수정 상태를 함께 확인해야 한다.

SSH 서버가 올바른 비밀번호를 거부하고 있어도 서버의 신원을 증명하는 개인키가 안전하다는 뜻은 아니다. Dropbear SSH에서 공개된 **CVE-2026-146431**은 ECDSA 서명 계산에 걸리는 시간의 차이가 네트워크 밖에서 관측될 수 있다는 문제다. 공격자는 반복되는 서명과 시간 정보를 이용해 개인키 정보를 추론할 수 있다. 취약점은 프로그램이 비밀을 응답 본문에 출력해서가 아니라, 같은 종류의 작업을 수행하는 시간이 비밀값에 따라 달라져 발생한다. [NVD 기록](https://nvd.nist.gov/vuln/detail/CVE-2026-146431), [공식 CVE 데이터](https://raw.githubusercontent.com/CVEProject/cvelistV5/main/cves/2026/146xxx/CVE-2026-146431.json)

Dropbear는 2026년 12월 9일 공개한 **2026.95**에서 관련 수정을 제공했다. 중요한 조건이 하나 더 있다. 운영체제의 `libtomcrypt`를 사용하는 빌드라면 그 라이브러리도 수정돼야 한다. 실행 파일 하나를 교체한 뒤 점검을 끝내면, 실제 서명 연산을 담당하는 구성요소가 그대로 남을 수 있다. [Dropbear 공식 변경 기록](https://matt.ucc.asn.au/dropbear/CHANGES)

이 글의 배포판 상태와 데이터베이스 정보는 **2026년 12월 14일 한국시간 확인 기준**이다. NVD 웹페이지는 동적으로 구성돼 본문 추출이 되지 않아, 같은 기관의 공개 JSON API에서 해당 레코드를 직접 읽고 CVE Program 데이터와 대조했다. 주요 조회 값은 함께 제공한 `261210_0524_CVE_2026_146431_Source_Snapshot.json`에 남겼다. [조회한 NVD API](https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2026-146431)

## 1. 한눈에 보기

| 항목 | 확인한 내용 |
|---|---|
| 취약점 | CVE-2026-146431 |
| 제품·경로 | Dropbear SSH의 ECDSA 서명과 libtomcrypt 타원곡선 연산 |
| 공개 영향 범위 | Dropbear **2013.62 이상, 2026.95 미만**. 배포판 백포트는 별도 확인 |
| 약점 분류 | CWE-208, 관측 가능한 시간 차이 |
| CVSS | **3.1 기준 8.7, High**. CNA `cve@mitre.org`가 제공한 점수 |
| 공격 조건 | 네트워크에서 취약한 서명 연산을 반복해 시간 차이를 관측할 수 있는 환경 |
| 노출 대상 | 서버 호스트 개인키 또는 취약한 클라이언트 경로의 사용자 인증 개인키 |
| P-256 관련 규모 | CVE 설명은 32비트 약 1,500회, 64비트 약 150만 회의 연결을 제시 |
| 수정 | Dropbear 2026.95 및 연결 방식에 따른 libtomcrypt 패치 |
| 당장 가능한 완화 | 관리망으로 접근 제한, 취약 경로에서 ECDSA 대신 지원되는 RSA·Ed25519 사용 검토 |
| 조사 시점 NVD 상태 | `Received`. 이 상태와 공개된 수정의 존재는 별개 |

영향 범위와 서명 조건은 공식 CVE 레코드, CVSS 출처와 NVD 상태는 API 응답을 기준으로 했다. 임시 완화 방향은 Red Hat의 권고와도 일치한다. 이 CVE를 원격 코드 실행이나 모든 SSH 구현의 결함으로 확대해 읽어서는 안 된다. [CVE 레코드](https://raw.githubusercontent.com/CVEProject/cvelistV5/main/cves/2026/146xxx/CVE-2026-146431.json), [NVD API](https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2026-146431), [Red Hat 권고](https://access.redhat.com/security/cve/cve-2026-146431)

## 2. Dropbear와 SSH 키를 먼저 구분한다

Dropbear는 작은 자원으로 동작하도록 설계된 SSH 서버와 클라이언트다. 무선 라우터 등 임베디드 Linux 장비에 적합하며 서버·클라이언트·키 도구를 하나의 실행 파일로 묶을 수도 있다. 따라서 일반 서버의 패키지 목록뿐 아니라 펌웨어, 복구용 이미지, 컨테이너에 포함된 사본도 조사 대상이 될 수 있다. [Dropbear 프로젝트 소개](https://matt.ucc.asn.au/dropbear/dropbear.html)

SSH에 등장하는 키는 역할이 서로 다르다.

| 구분 | 증명하거나 보호하는 것 | 이번 문제와의 관계 |
|---|---|---|
| 서버 호스트 키 | 접속 상대가 신뢰한 서버라는 사실 | 취약한 서버의 ECDSA 서명 경로에서 개인키 노출 가능 |
| 사용자 인증 키 | 접속을 시도한 사용자의 신원 | 취약한 클라이언트가 ECDSA 서명을 수행하는 경로도 확인 필요 |
| 세션 암호화 키 | 해당 연결에서 오가는 실제 통신 내용 | 호스트 키와 같은 키가 아니며 별도 키 교환으로 정해짐 |
| ECDH 계열의 키 교환 | 양쪽이 세션용 비밀을 합의하는 과정 | ECDSA 서명과 역할이 다름 |

ECDSA와 ECDH는 모두 타원곡선을 이용하지만 같은 기능이 아니다. RFC 5656도 SSH에서 키 교환과 디지털 서명을 별도로 규정한다. “ECDSA 개인키가 유출될 수 있다”는 설명을 “타원곡선 기반 SSH 통신 전체가 수학적으로 깨졌다”는 주장으로 바꿀 수는 없다. [RFC 5656](https://www.rfc-editor.org/rfc/rfc5656.html)

호스트 개인키를 얻은 공격자는 해당 신원을 사칭할 기반을 얻는다. 그러나 실제로 사용자를 가짜 서버에 연결시키는 조건은 별도로 필요하다. 사용자 키도 그 키가 허용된 계정과 시스템의 권한 안에서 영향을 준다. 또한 호스트 키 유출만으로 순방향 비밀성을 갖춘 과거 세션의 암호문이 모두 복호화된다고 단정할 수 없다. 신원 인증과 세션 비밀을 분리해서 영향 범위를 판단해야 한다.

## 3. 로그인 전에 수행되는 서명이 중요하다

SSH에서는 사용자 로그인을 끝내기 전에 서버의 신원을 검증한다. 서버는 키 교환 과정에 관련된 데이터에 서명하고, 클라이언트는 이를 확인한다. 이 때문에 서버 호스트 키에 대한 공격 가능성을 평가할 때는 비밀번호나 다중 요소 인증만 살펴봐서는 부족하다. [RFC 5656의 ECDH 키 교환](https://www.rfc-editor.org/rfc/rfc5656.html#section-4)

```mermaid
sequenceDiagram
    participant C as 접속자
    participant S as Dropbear 서버
    participant L as 서명·암호 라이브러리
    C->>S: SSH 연결과 키 교환 시작
    S->>L: 호스트 키로 서명 요청
    L-->>S: 서명 결과, 계산 시간은 내부 처리에 영향받음
    S-->>C: 서버 신원 검증에 필요한 서명
    Note over C,S: 취약한 구현에서는 반복 관측한 시간이 단서가 될 수 있음
    C->>S: 이후 사용자 인증 단계
```

여기서 두 가지 운영상의 차이가 나온다.

- 사용자의 로그인 키를 Ed25519로 바꿔도 서버가 여전히 취약한 ECDSA 호스트 키로 서명한다면 서버 측 노출은 남을 수 있다.
- 서버의 ECDSA 호스트 키 사용을 중단해도, 별도의 취약한 `dbclient`가 사용자 ECDSA 개인키로 서명하는 경로까지 자동으로 정리되는 것은 아니다.

따라서 “어떤 종류의 키 파일을 보유하는가”와 함께 **어느 프로세스가 실제로 그 키로 서명하는가**를 확인해야 한다. 공식 CVE 설명도 호스트 키와 사용자 인증 키를 모두 언급한다. [공식 CVE 설명](https://raw.githubusercontent.com/CVEProject/cvelistV5/main/cves/2026/146xxx/CVE-2026-146431.json)

## 4. 시간 차이가 서명용 비밀값에 관한 단서가 되는 이유

타이밍 부채널은 비밀값을 직접 읽지 않고 계산에 걸린 시간처럼 외부에서 관측할 수 있는 특성으로 정보를 추론하는 방식이다. 문을 여는 암호는 보이지 않지만 자물쇠가 특정 숫자에서만 조금 빨리 반응한다면, 반복 관측이 단서가 될 수 있는 것과 비슷하다. CWE-208은 보안상 의미가 있는 처리 시간 차이를 이런 약점으로 분류한다. [CWE-208](https://cwe.mitre.org/data/definitions/208.html)

ECDSA의 서명 관계를 단순화하면 다음처럼 적을 수 있다.

$$
s = k^{-1}(z + rd) \pmod n
$$

| 기호 | 의미 |
|---|---|
| $d$ | 오랫동안 사용하는 개인키 |
| $k$ | 서명마다 사용하는 비밀 스칼라, 흔히 nonce라고 부르는 값 |
| $z$ | 서명 대상 메시지에서 계산한 해시의 정수 표현 |
| $r,s$ | 공개되는 서명의 두 구성요소 |
| $n$ | 사용하는 생성점의 위수 |

핵심은 매번 다른 비밀값 $k$에 대한 정보가 장기 개인키 $d$와 무관하지 않다는 점이다. $k$의 전체 값을 그대로 노출하지 않더라도, 반복된 서명에서 얻은 부분적인 제약이 문제가 될 수 있다. 이 식은 의존 관계를 설명하기 위한 것으로, 개인키 복구 알고리즘이나 실제 공격 성공률을 계산한 모델은 아니다.

한편 nonce를 결정적으로 생성하는 RFC 6979 같은 방법과 연산 시간을 비밀값과 분리하는 구현은 서로 다른 문제를 해결한다. 결정적 생성은 고품질 난수에 대한 의존을 줄일 수 있지만, 계산 과정의 부채널까지 자동으로 사라진다는 뜻은 아니다. [RFC 6979](https://www.rfc-editor.org/rfc/rfc6979.html)

## 5. 원인은 큰 정수의 상위 부분을 건너뛴 최적화였다

암호 라이브러리는 큰 정수를 CPU가 처리할 수 있는 여러 조각으로 나눈다. 이 조각을 limb 또는 digit이라고 부른다. 문제의 `ltc_ecc_mulmod()`는 서명에 필요한 타원곡선 연산에서 비밀 스칼라의 상위 조각이 0이면 일부 계산을 건너뛰었다. 비밀값의 모양에 따라 처리량이 달라진 것이다. Dropbear의 수정 설명은 이 차이가 현대 데스크톱 CPU에서 약 **200마이크로초** 수준일 수 있다고 기록한다. 이는 패치 작성자가 제시한 값이며 이 보고서의 실측은 아니다. [Dropbear의 libtomcrypt 수정](https://github.com/mkj/dropbear/commit/851c0bd19f2bf57c9983c1a0b2a7da9939cbdb87)

외부 관측 시간을 설명하는 단순한 모델은 다음과 같다.

$$
T_{\mathrm{observed}} = T_{\mathrm{protocol}} + T_{\mathrm{sign}}(k) + T_{\mathrm{network}} + \epsilon
$$

네트워크 지연과 스케줄링 잡음 $\epsilon$ 때문에 서명 시간만 바로 분리해서 읽을 수는 없다. 그러나 잡음이 있다고 해서 비밀 의존적인 차이가 반드시 숨겨지는 것은 아니다. 공식 설명은 반복된 연결을 통한 네트워크 관측이 가능하다고 명시한다. 임의의 지연을 추가하는 방식만으로 수정된 암호 구현을 대신할 수 있다고 판단해서는 안 된다. [NVD API의 취약점 설명](https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2026-146431)

### 수정의 첫 축: 비밀값 대신 공개된 크기를 기준으로 처리한다

핵심 변화는 “비밀 스칼라가 지금 몇 조각을 사용하는가”에 맞춰 연산 범위를 줄이지 않고, 공개된 곡선 파라미터의 크기를 기준으로 필요한 처리를 수행하도록 하는 것이다. 개념적으로는 다음과 같다.

```text
수정 전 개념: 비밀값의 유효 길이에 따라 처리할 조각 수를 줄임
수정 후 개념: 공개된 파라미터 크기를 기준으로 처리 범위를 정함
```

실제 upstream libtomcrypt의 최종 패치에는 다음 계산이 들어갔다. 이는 수정 방향을 보여 주는 일부이며, 모든 버전·수학 백엔드에 그대로 적용하는 독립 패치 지침은 아니다.

```c
digidx = (ltc_mp_count_bits(modulus) + 1) / LTC_MP_DIGIT_BIT;
```

개발 과정에서는 Windows의 digit 설정, 곡선의 위수와 소수 모듈러스 크기 차이도 검토했다. PR #836은 이 논의를 거쳐 12월 11일 병합됐고, 이슈 #837도 완료 처리됐다. 작은 수정처럼 보여도 플랫폼과 수학적 경계 조건까지 확인해야 하는 암호 구현의 사례다. [libtomcrypt 최종 수정](https://github.com/libtom/libtomcrypt/commit/e019291702c064459ee8cbff57fab2098f7f518c), [PR #836](https://github.com/libtom/libtomcrypt/pull/836), [이슈 #837](https://github.com/libtom/libtomcrypt/issues/837)

### 수정의 두 번째 축: Dropbear의 서명 연산에도 무작위화를 적용한다

별도의 Dropbear 패치는 `buf_put_ecdsa_sign()`의 계산에 무작위 인자를 적용해, 중간 연산이 장기 비밀값에 관한 정보를 드러내는 것을 줄인다. 보통 블라인딩(blinding)이라고 부르는 접근이다. 최종 서명이 만족해야 하는 관계는 유지하면서 중간 계산을 무작위화한다. 패치 설명은 앞선 libtomcrypt 문제의 시간 차이가 더 크며, 시스템 라이브러리는 별도 갱신해야 한다고 강조한다. **서명 연산의 무작위화만 확인하고 라이브러리 수정을 생략하면 안 되는 이유**다. [Dropbear ECDSA 무작위화 패치](https://github.com/mkj/dropbear/commit/0a33465c653e7829c390c3d650925649b500b45b)

## 6. 32비트와 64비트에서 필요한 관측 수가 크게 다른 이유

공식 릴리스가 제시한 곡선·플랫폼별 수치는 다음과 같다. 표는 이상적인 시간 측정 조건에 기반한 프로젝트의 대략적인 추정치이며, 실제 장비에서 정해진 연결 횟수만 채우면 반드시 성공한다는 뜻은 아니다. [Dropbear 2026.95 릴리스](https://github.com/mkj/dropbear/releases/tag/DROPBEAR_2026.95)

| 곡선 | 32비트 계열의 예상 서명·핸드셰이크 수 | 64비트 계열의 예상 서명·핸드셰이크 수 |
|---|---:|---:|
| P-256 | 약 1,300~2,000 | 약 130만~200만 |
| P-384 | 약 2,600만~3,100만 | 약 3억 3,500만~4억 2,000만 |
| P-521 | 약 500만~600만 | 약 $3\times10^{13}$ |

일반적으로 큰 키가 더 안전하다는 직관만으로는 이 차이를 설명하기 어렵다. 여기에는 큰 정수를 나누는 내부 조각의 폭과 상위 부분이 0이 되는 패턴이 관여한다. 동일한 알고리즘 이름도 라이브러리의 수학 백엔드와 빌드 조건에 따라 부채널 노출이 달라질 수 있다.

특히 **CPU가 64비트인지와 해당 프로그램·수학 백엔드가 어떤 폭으로 연산하는지는 같은 질문이 아니다.** 64비트 하드웨어라는 사실만으로 표의 오른쪽 조건을 확정하지 않는다. 임베디드 제품은 펌웨어의 사용자 공간과 실제 빌드 구성을 확인한다.

P-384나 P-521에서 특정 조건의 추정 횟수가 크다는 사실도 패치 불필요 판정은 아니다. 표는 노출 조건을 이해하는 자료다. 현재 적용 중인 패치, 사용 키, 접근 가능한 공격 표면을 함께 평가해야 한다.

## 7. CVSS 8.7과 ‘알려진 악용 없음’을 해석하는 법

NVD 응답에 실린 벡터는 `CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:C/C:H/I:H/A:N`이다. 출처는 `cve@mitre.org`이고 NVD API에서는 `Secondary`로 표시된다. 따라서 이 점수를 NIST가 독립적으로 산정한 최종 분석이라고 적지 않는다. [NVD JSON](https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2026-146431)

| 지표 | 값 | 운영자가 읽을 의미 |
|---|---|---|
| 공격 경로 | Network | 로컬에서만 가능한 약점으로 보지 않음 |
| 복잡도 | High | 관측 조건과 분석이 필요하며 단일 요청형 공격과 다름 |
| 사전 권한·상호작용 | None / None | 서버 호스트 키 경로에서는 로그인 성공을 전제로 하지 않음 |
| 범위 | Changed | 유출된 신원 정보가 다른 보안 영역에도 영향을 줄 수 있다는 평가 |
| 기밀성·무결성 | High / High | 개인키와 신원 사칭의 영향을 중하게 평가 |
| 가용성 | None | 이 취약점의 점수에 직접적인 가용성 손실을 반영하지 않음 |

NVD의 `Received` 상태는 레코드의 처리 상태다. 이미 존재하는 CVE 발행 정보, 공급자 패치와 별도로 읽는다. 또한 공개 CVE의 CISA ADP에는 **12월 9일 작성된 SSVC 평가**로 `Exploitation: none`, `Automatable: no`, `Technical Impact: total`이 들어 있다. 이는 그 평가 시점의 기록이지, 12월 14일 전 세계에서 악용이 없음을 보장하는 실시간 관측 결과가 아니다. [CVE Program의 CISA ADP](https://raw.githubusercontent.com/CVEProject/cvelistV5/main/cves/2026/146xxx/CVE-2026-146431.json)

공격이 어렵다는 평가와 패치 우선순위는 별개다. 관리망 밖에서 접근 가능한 장비, 교체하기 어려운 장기 호스트 키, 여러 장비에 복제된 같은 키, 취약한 32비트 빌드가 확인된 환경은 노출을 줄일 이유가 충분하다. 이때 점수 하나보다 자산의 위치와 키의 사용 범위를 기록하는 편이 대응 결정에 도움이 된다.

## 8. 버전 문자열 하나로 판정할 수 없는 두 가지 연결 방식

Dropbear는 암호 라이브러리를 함께 포함해 빌드하거나 시스템에서 제공하는 라이브러리를 사용할 수 있다. 공식 변경 기록은 사용 가능한 경우 기본적으로 시스템 라이브러리를 사용하며, 번들 사용을 강제하는 빌드 옵션으로 `configure --enable-bundled-libtom`을 안내한다. 실제 배포판이나 장비 제조사의 빌드 설정은 별도로 확인한다. [공식 CHANGES](https://matt.ucc.asn.au/dropbear/CHANGES)

```mermaid
flowchart TD
    A["실제로 실행하는 Dropbear 확인"] --> B{"libtomcrypt 연결 방식"}
    B -- 번들 --> C["수정된 소스를 포함한 실행 파일·펌웨어 확인"]
    B -- 시스템 라이브러리 --> D["Dropbear 패치와 OS libtomcrypt 패치 확인"]
    C --> E["새 실행 파일로 프로세스 재기동"]
    D --> E
    E --> F["실행 중인 코드·키 사용·접속 검증"]
```

| 배포 형태 | 빠뜨리기 쉬운 대상 | 확인할 근거 |
|---|---|---|
| 정적 링크·번들 실행 파일 | 바이너리에 들어간 오래된 암호 코드 | 빌드 입력, 공급자 권고, 새 바이너리의 배포 증거 |
| 시스템 동적 라이브러리 | Dropbear만 올리고 남겨 둔 libtomcrypt | 패키지 수정 이력과 실제 로드된 라이브러리 |
| 컨테이너 | 호스트를 갱신해도 바뀌지 않는 이미지 내부 사본 | 이미지의 패키지·레이어·빌드 시각과 재배포 결과 |
| 라우터·임베디드 장비 | 소스 업데이트와 별개로 남아 있는 설치 펌웨어 | 제조사 수정 공지와 장비의 실제 펌웨어 빌드 |
| 복구·초기 부팅 환경 | 루트 파일시스템 밖에 보관된 별도 Dropbear | 해당 initramfs·복구 이미지의 구성과 재생성 결과 |

위 표의 이미지·프로세스 확인은 배포 구조에 따른 운영 점검이다. 이 표만으로 특정 컨테이너 제품이나 복구 환경이 취약하다고 단정하는 것은 아니다. 핵심은 저장소에 패치가 있는지와 **운영 중인 코드에 그 패치가 들어갔는지**를 구분하는 데 있다.

## 9. Debian·Ubuntu·OpenWrt·Red Hat에서 확인한 차이

아래는 2026년 12월 14일 확인한 공개 추적 정보의 일부다. 버전 문자열은 배포판의 패키지 이름 공간에 속한다. 다른 배포판이나 펌웨어에 같은 숫자를 직접 적용하지 않는다.

| 환경 | 확인한 상태 | 대응 시 의미 |
|---|---|---|
| Debian 12 bookworm의 dropbear | `2022.83-1+deb12u3` 취약, security의 `2022.83-1+deb12u4` 수정 | upstream 2026.95보다 낮은 버전 번호라도 백포트 수정판이 존재 |
| Debian 12 bookworm의 libtomcrypt | `1.18.2-6` 취약, security의 `1.18.2-6+deb12u1` 수정 | 애플리케이션과 암호 라이브러리를 각각 확인 |
| Debian trixie·forky | 추적기에 취약한 dropbear 버전이 표시됨 | 배포판 스트림별 최신 권고를 재확인 |
| Debian sid | dropbear `2026.95-1`은 fixed, libtomcrypt 소스 패키지는 별도 미수정 상태로 표시 | 한 소스 패키지의 상태를 다른 패키지의 완료 근거로 쓰지 않음 |
| Ubuntu | CVSS High 8.7, 배포판 우선순위 Medium, 열거된 릴리스의 dropbear는 `Needs evaluation` | 점수·벤더 우선순위·수정 상태는 서로 다른 필드 |
| OpenWrt | 2026.95 갱신 PR #27374가 `main`에 병합됨 | 설치한 안정판·제조사 이미지까지 수정됐다는 뜻은 아님 |
| 일반적인 RHEL 기본 설치 | Red Hat은 기본 SSH가 OpenSSH이며 Dropbear를 제공하지 않는다고 설명 | 커스텀 설치·별도 이미지가 있으면 그 경로를 따로 조사 |

Debian은 소스 패키지 기준으로 상태를 표시한다. 실제 설치된 바이너리 패키지의 버전과 의존성도 함께 본다. 위 표는 확인 시점의 상태이며, 특히 평가 중인 항목은 이후 달라질 수 있다. [Debian 추적기](https://security-tracker.debian.org/tracker/CVE-2026-146431), [Ubuntu 추적기](https://ubuntu.com/security/CVE-2026-146431), [OpenWrt PR](https://github.com/openwrt/openwrt/pull/27374), [Red Hat 권고](https://access.redhat.com/security/cve/cve-2026-146431)

OpenWrt PR에는 이 CVE 외에 OpenWrt 전용 root 인증·권한 검사 수정도 함께 들어 있다. 여러 수정이 한 릴리스에 들어갔다는 이유만으로 이들을 모두 같은 원인이나 같은 CVE로 묶지 않는다. [OpenWrt의 갱신 설명](https://github.com/openwrt/openwrt/pull/27374)

## 10. 운영자가 먼저 모을 수 있는 읽기 전용 정보

다음은 관리하는 **Linux 호스트에서 직접 실행하는 인벤토리 예시**다. 설치 정보와 프로세스 이름을 확인하며, 원격 서비스에 반복 연결하거나 서명 시간을 측정하지 않는다. 배포판에 없는 명령은 오류를 낼 수 있으므로 필요한 묶음만 선택한다. 이 보고서를 작성하면서 사용자의 장비나 운영 서버에서 아래 조사를 실행하지는 않았다.

```bash
# 실행 파일 위치와 버전: 설치되지 않았으면 찾을 수 없다는 메시지가 나온다.
command -v dropbear dbclient
dropbear -V 2>&1
dbclient -V 2>&1

# 프로세스 이름만 확인한다. 환경변수나 개인키 내용은 출력하지 않는다.
ps -eo pid=,comm= | awk '$2 ~ /^(dropbear|dropbearmulti|dbclient)$/ {print}'

# Debian·Ubuntu 계열: 설치된 바이너리 패키지의 버전
dpkg-query -W -f='${binary:Package}\t${Version}\n' \
  dropbear dropbear-bin libtomcrypt1

# RPM 계열에서 해당 패키지를 별도 설치했다면 확인
rpm -q dropbear libtomcrypt
```

가능한 환경에서는 ELF의 라이브러리 의존성도 확인한다.

```bash
db_path="$(command -v dropbear)"
if [ -n "$db_path" ]; then
  readelf -d "$db_path" | grep -E 'NEEDED|RPATH|RUNPATH'
fi
```

여기에 `libtomcrypt`가 보이면 동적 의존성의 단서가 된다. 보이지 않는다고 곧바로 안전 판정은 할 수 없다. 정적 링크, 번들 포함, 다른 로딩 구조를 빌드 기록과 함께 봐야 한다. 설치 파일을 고친 뒤에도 프로세스가 이전 코드를 계속 실행할 수 있으므로, 운영 절차에 맞춰 새 코드의 실행까지 검증한다.

Dropbear의 `-r`는 사용할 호스트 키 파일을 지정하는 옵션이며 `-R`는 자동 생성과 관련된다. 서비스 관리자나 장비 설정이 실제로 어떤 호스트 키를 로드하는지 확인해야 한다. 단지 디렉터리에서 ECDSA 파일을 찾았다는 사실만으로 사용 중이라고 단정하지 않고, 파일을 찾지 못했다고 미사용 판정을 하지도 않는다. 사용자 지정 경로나 펌웨어 설정이 있을 수 있다. [Dropbear 매뉴얼](https://manpages.debian.org/unstable/dropbear-bin/dropbear.8.en.html)

### NVD 등록 시각을 재현하는 Python 예제

다음 코드는 공개 NVD 레코드의 등록 시각을 조회해 한국시간으로 바꾼다. `published`와 CVE Program의 최초 공개 시각이 다를 수 있어, 파일명 근거를 확인하는 데 쓸 수 있다. 조회 결과는 실행 시점에 갱신된 내용일 수 있다.

```python
import json
from datetime import datetime, timezone
from urllib.request import urlopen
from zoneinfo import ZoneInfo

url = "https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2026-146431"
with urlopen(url, timeout=30) as response:
    record = json.load(response)["vulnerabilities"][0]["cve"]

published = datetime.fromisoformat(record["published"])
if published.tzinfo is None:
    published = published.replace(tzinfo=timezone.utc)
local_time = published.astimezone(ZoneInfo("Asia/Seoul"))
print(record["id"], record["vulnStatus"])
print(local_time.isoformat())
print(local_time.strftime("%y%m%d_%H%M"))
```

확보한 NVD JSON으로 날짜 변환을 확인한 결과는 `2026-12-10T05:24:04.690000+09:00`, 접두사는 `261210_0524`다. 시간대 변환에는 운영체제의 시간대 데이터가 필요하다. API 조회 자체가 취약점 검사나 장비의 안전성 판정을 수행하는 것은 아니다.

## 11. 패치·키 교체·접속 검증은 서로 다른 작업이다

첫 단계는 접근 가능한 범위를 줄이는 일이다. 관리망·VPN·신뢰한 주소에서만 접근하도록 제한하면 반복 관측의 기회를 줄일 수 있다. ECDSA를 대신할 키 방식이 장비와 클라이언트에서 지원된다면 해당 서명 경로를 사용하지 않는 완화도 검토한다. 이는 공급자 패치를 대신하는 영구적인 수정 판정과 구분한다. [Red Hat의 완화 안내](https://access.redhat.com/security/cve/cve-2026-146431)

서비스 설정과 방화벽은 원격 관리의 통로이기도 하다. 적용 전에 콘솔이나 별도 복구 경로를 확보하고, 현재 접속을 유지한 채 새 접속으로 확인하는 절차를 마련한다. 변경 명령을 모든 장비에 일괄 적용하기보다 장비별 서비스 관리자와 키 설정을 기준으로 준비하는 편이 안전하다.

다음 단계에서 Dropbear와 실제 암호 라이브러리를 공급자 수정판으로 올린다. 동적 연결이면 해당 라이브러리 패키지도, 정적·번들 빌드이면 새 코드가 포함된 실행 파일·이미지도 확인한다. 장비에서는 설치된 펌웨어의 빌드까지 확인한다.

**패치는 이미 유출된 개인키를 회수하지 못한다.** 취약한 경로에 노출됐거나 침해 가능성을 배제하기 어려운 키는 패치·노출 차단 뒤 교체 계획을 세운다. 모든 키가 이미 유출됐다고 단정하는 것과, 이전 키를 계속 신뢰해도 되는지 평가하는 것은 다른 판단이다.

| 교체 대상 | 함께 바꿔야 할 신뢰 정보 | 완료 확인 |
|---|---|---|
| 서버 호스트 키 | 관리 도구의 핀, `known_hosts`, 장비 인벤토리 등 해당 키의 신뢰 기록 | 새 지문을 신뢰한 별도 경로로 확인한 뒤 접속 |
| 사용자 인증 키 | 허용된 서버의 `authorized_keys` 또는 중앙 관리 설정 | 새 키로 정상 인증, 이전 키의 접근 권한 제거 |
| 이미지에 복제된 동일 키 | 같은 키가 포함된 이미지와 파생 장비 | 새 배포에서 이전 키가 다시 생기지 않음 |

호스트 키 변경 경고를 단순히 지우고 새 키를 무조건 수락하면 서버 신원 확인의 의미가 사라진다. 변경한 지문을 관리 채널로 전달하고, 이전 키의 사용 범위를 추적해 신뢰 관계를 갱신한다. 사용자 키도 새 파일 생성만으로 교체가 끝나지 않는다. 예전 공개키가 여전히 허용되는 곳이 남았는지 확인한다.

```mermaid
flowchart LR
    A["자산·키·연결 방식 확인"] --> B["노출 제한"]
    B --> C["Dropbear와 암호 라이브러리 수정"]
    C --> D["새 코드로 재기동·접속 확인"]
    D --> E["노출 가능 키의 교체·신뢰 갱신"]
    E --> F["이전 키와 이미지 잔존 여부 확인"]
```

## 12. 같은 릴리스의 다른 보안 수정과 설정 변화

2026.95에는 이 타이밍 누출 외의 수정도 포함됐다. 아래 항목은 배포할 때 함께 확인할 변경이며 모두 CVE-2026-146431의 원인이라는 뜻은 아니다. [공식 릴리스 노트](https://github.com/mkj/dropbear/releases/tag/DROPBEAR_2026.95)

| 영역 | 발표된 변화 | 운영에서 확인할 점 |
|---|---|---|
| 명령행 처리 | `-m`·`-c` 값의 끝 쉼표와 관련된 범위 밖 읽기 수정 | 외부 입력으로 인자를 만드는 래퍼 프로그램 |
| 공개키 파일 권한 | 2025.87부터의 `authorized_keys` 파일 자체 권한 검사 회귀 수정 | 디렉터리뿐 아니라 파일의 소유권·권한 |
| 포워딩 제한 | 특정 `authorized_keys` 제한이 있으면 Unix stream 포워딩도 막도록 변경 | TCP 제한만 예상했던 자동화와 포워딩 정책 |
| scp | setuid·setgid 비트 처리의 불완전한 수정 보완, 제어 코드와 상대 오류 메시지 처리 수정 | 파일 수신·출력 처리 경로 |
| 서버·플랫폼 | 권한 강하와 stream 포워딩 관련 빌드 검사·설정 개선 | 사용자 정의 빌드 옵션 |
| 기타 안정성 | `/etc/shells` 파싱의 힙 오버플로, `max-packet=0` 처리 등 수정 | 설정 입력과 프로토콜 경계 처리 |
| 호환성·기본값 | ECDSA P-384 기본 키 생성, 클라이언트 ECDH 선호 순서 변경, plugin 지원 제거, 서버 TCP Fast Open 기본 비활성화 등 | 키 생성 자동화·연동 기능과 배포 전 회귀 테스트 |

릴리스의 곡선 선호도 변경은 ECDSA 서명의 시간 누출 수정과 구분해서 읽는다. 이를 근거로 Ed25519나 모든 256비트 곡선이 이 CVE로 깨졌다고 결론내릴 수는 없다. 또한 새 키를 생성할 때의 기본값을 바꿔도, 이미 저장된 호스트 개인키가 자동으로 교체되는 것은 아니다.

## 13. 공개·수정의 시간을 구분하면 파일명도 명확해진다

같은 사건에도 소프트웨어 릴리스 시각, CVE 공개 시각, NVD 등록 시각이 따로 있다. 이 글은 사용자가 지정한 NVD URL에 맞춰 **NVD API의 `published`를 파일명 기준**으로 삼았다.

| 사건 | 공개 데이터의 UTC 시각 | 한국시간 |
|---|---|---|
| Dropbear 2026.95 GitHub 릴리스 | 2026-12-09 15:13:29 | 12월 10일 00:13:29 |
| CVE Program 최초 공개 | 2026-12-09 16:51:24.102 | 12월 10일 01:51:24.102 |
| NVD 등록 | **2026-12-09 20:24:04.690** | **12월 10일 05:24:04.690** |
| OpenWrt `main` 갱신 PR 병합 | 2026-12-10 22:22:32 | 12월 11일 07:22:32 |
| libtomcrypt PR #836 병합 | 2026-12-11 12:31:26 | 12월 11일 21:31:26 |
| 확인한 NVD 최종 수정 시각 | 2026-12-13 21:17:40.810 | 12월 14일 06:17:40.810 |

릴리스·PR의 시각은 GitHub 공개 API, CVE 시각은 공식 JSON, NVD 시각은 NVD API에서 읽었다. 나중에 추가된 참고 링크나 배포판 수정 상태를 최초 발행 당시에 이미 존재했던 정보처럼 다루지 않도록 구분한다. [Dropbear 릴리스 API](https://api.github.com/repos/mkj/dropbear/releases/tags/DROPBEAR_2026.95), [CVE JSON](https://raw.githubusercontent.com/CVEProject/cvelistV5/main/cves/2026/146xxx/CVE-2026-146431.json), [NVD API](https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2026-146431), [OpenWrt PR API](https://api.github.com/repos/openwrt/openwrt/pulls/27374), [libtomcrypt PR API](https://api.github.com/repos/libtom/libtomcrypt/pulls/836)

12월 11일 oss-security 공지와 12월 13일 후속 토론은 수정된 libtomcrypt의 공급·백포트 문제를 다시 다룬다. **코드가 공개됐다는 상태와 운영체제 보안 저장소에서 사용할 수 있다는 상태 사이에 시간 차이가 생길 수 있다**는 점을 보여준다. [12월 11일 공지](https://www.openwall.com/lists/oss-security/2026/12/11/4), [12월 13일 후속 토론](https://www.openwall.com/lists/oss-security/2026/12/13/2)

## 14. 대응 완료를 판단할 때 남길 증거

| 질문 | 남길 자료 | 아직 부족한 근거 |
|---|---|---|
| 어느 장비가 해당하는가 | 장비·이미지·실행 프로세스와 빌드 목록 | “우리 회사는 보통 OpenSSH를 쓴다”는 추정 |
| 어떤 키가 사용되는가 | 실제 서명 역할과 키 지문·알고리즘의 인벤토리 | 기본 키 생성 방식만 확인 |
| 암호 라이브러리도 수정됐는가 | 링크 방식, 패키지 권고, 공급자 빌드·패치 증거 | Dropbear 버전 문자열 하나 |
| 수정 코드가 실행되는가 | 재배포·재기동과 새 프로세스 확인 | 저장소나 이미지에만 새 파일 존재 |
| 노출 가능 키를 정리했는가 | 교체 기록, 이전 키의 권한 제거와 신뢰 갱신 | 새 키 파일 생성만 수행 |
| 운영 기능이 유지되는가 | 새 접속, 필요한 인증·전달 기능의 회귀 확인 | 기존 연결이 아직 유지된다는 사실 |

로그에서는 사용자 인증 성공·실패뿐 아니라 비정상적인 연결 반복과 키 교환 부담도 조사할 수 있다. 다만 반복 접속은 정상 점검이나 인터넷 스캔에서도 발생하고, 키 추론의 성공 여부가 명확한 로그 한 줄로 남는다고 기대할 수도 없다. 흔적이 없다는 사실만으로 개인키의 비노출을 증명하지 않는다.

공개 패치와 권고로 확인할 수 있는 것은 원인, 수정 방향, 알려진 영향 범위다. 특정 운영 장비의 링크 구성, 실제 네트워크 관측 난도, 침해 여부는 그 장비의 증거가 더 필요하다. 이 보고서는 원격 타이밍 공격을 재현하거나 사용자의 호스트를 취약하다고 판정하지 않았다. 공식 자료의 주장과 확인한 API 값, 배포 구조에 따른 운영상의 분석을 구분해 기록했다.

## 참고

- [NVD — CVE-2026-146431](https://nvd.nist.gov/vuln/detail/CVE-2026-146431), [동일 레코드의 NVD JSON API](https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2026-146431): 등록·수정 시각, CVSS 출처, 상태와 참고 링크.
- [CVE Program 공식 레코드](https://raw.githubusercontent.com/CVEProject/cvelistV5/main/cves/2026/146xxx/CVE-2026-146431.json): 최초 공개 시각, 버전 범위, CNA 및 CISA ADP 평가.
- [Dropbear 공식 소개](https://matt.ucc.asn.au/dropbear/dropbear.html), [CHANGES](https://matt.ucc.asn.au/dropbear/CHANGES), [2026.95 릴리스](https://github.com/mkj/dropbear/releases/tag/DROPBEAR_2026.95): 제품 특성, 수정과 호환성 변경.
- [Dropbear의 libtomcrypt 수정 `851c0bd`](https://github.com/mkj/dropbear/commit/851c0bd19f2bf57c9983c1a0b2a7da9939cbdb87): 시간 누출 원인과 플랫폼·곡선별 추정치.
- [Dropbear ECDSA 무작위화 `0a33465`](https://github.com/mkj/dropbear/commit/0a33465c653e7829c390c3d650925649b500b45b): 서명 경로의 추가 수정과 시스템 라이브러리 갱신 조건.
- [libtomcrypt upstream 수정 `e019291`](https://github.com/libtom/libtomcrypt/commit/e019291702c064459ee8cbff57fab2098f7f518c), [PR #836](https://github.com/libtom/libtomcrypt/pull/836), [이슈 #837](https://github.com/libtom/libtomcrypt/issues/837): 최종 구현과 검토 과정.
- [CWE-208](https://cwe.mitre.org/data/definitions/208.html): 관측 가능한 시간 차이의 약점 분류.
- [RFC 5656](https://www.rfc-editor.org/rfc/rfc5656.html), [RFC 6979](https://www.rfc-editor.org/rfc/rfc6979.html): SSH의 타원곡선 알고리즘 역할과 결정적 서명.
- [Debian 보안 추적기](https://security-tracker.debian.org/tracker/CVE-2026-146431), [Ubuntu 보안 추적기](https://ubuntu.com/security/CVE-2026-146431), [Red Hat 권고](https://access.redhat.com/security/cve/cve-2026-146431): 배포판별 상태와 완화 방향.
- [OpenWrt PR #27374](https://github.com/openwrt/openwrt/pull/27374): 2026.95 갱신과 OpenWrt 별도 수정.
- [oss-security 12월 11일](https://www.openwall.com/lists/oss-security/2026/12/11/4), [12월 13일](https://www.openwall.com/lists/oss-security/2026/12/13/2): 릴리스 안내와 백포트 논의.
- [Dropbear 매뉴얼](https://manpages.debian.org/unstable/dropbear-bin/dropbear.8.en.html): 키 지정과 실행 옵션.

조회 시각을 보존한 JSON은 기사와 같은 폴더의 `261210_0524_CVE_2026_146431_Source_Snapshot.json`에 있다. 이 파일은 재현용 공개 메타데이터이며 개인키·내부 시스템 정보는 포함하지 않는다.
