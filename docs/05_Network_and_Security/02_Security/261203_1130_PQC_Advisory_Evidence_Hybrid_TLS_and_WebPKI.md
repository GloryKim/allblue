# AI가 암호를 깼다는 말은 어디까지 사실인가? NSA 권고 이후의 TLS와 웹 인증서 전환

### 미국 정부의 공동성명, 공개 격자 연구, 암호 엔지니어의 해석은 각각 다른 근거를 제시한다. 이를 실제 운영에 대입하면 이미 오가는 데이터를 보호하는 하이브리드 키 교환과 앞으로 상대를 검증할 인증서 전환이 별도의 작업으로 드러난다.

2026년 12월 3일 GeekNews에는 미국 국가안보국(NSA)이 국가안보시스템(NSS)의 운영자와 공급업체에 양자내성암호(PQC) 전환을 앞당기라고 권고했다는 소식이 올라왔다. 같은 발표에 달린 토론에서는 256비트 타원곡선의 안전성, AI 연구의 실용성, 기존 웹 인증서의 교체 시점까지 논의가 이어졌다. 이 질문에 답하려면 미국 현지 12월 2일에 나온 두 정부 문서, 그보다 앞서 공개된 격자 연구, TLS 1.3에서 암호가 맡는 역할을 함께 읽어야 한다. [GeekNews 토픽](https://news.hada.io/topic?id=38259) · [NSA 보도자료](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/)

## 1. 전환 권고, 위협 평가, 연구 결과

| 공개 자료 | 확인할 수 있는 사실 | 이 자료가 다루는 범위 |
| --- | --- | --- |
| NSA 보도자료와 기술 권고 | NSS 운영자는 전환을 시작하고 키 설정·인증서·서명 등에서 암호 의존성을 파악해야 한다. 기술 권고는 하이브리드 키 교환이 필요한 경우 RFC 10024에 따르도록 안내한다. | 미 국가안보시스템을 중심으로 한 전환 조치 |
| ONCD·NSA·CISA 공동성명 | 미국 AI 기업들이 일부 현용 암호에 영향을 미치는 발견을 공개했다. 기업과 협의한 당시 평가는 그 진전이 해당 암호에 즉각적이고 광범위한 위협을 가하는 수준에는 이르지 않았다는 것이다. | 현재 영향에 관한 정부 평가. 발견의 대상 알고리즘, 방법, 비용은 비공개 |
| Anthropic 논문과 CIRG 초기 평가 | 일부 모듈 격자 문제에 대한 새로운 양자 알고리즘이 공개됐다. 현행 ML-KEM·ML-DSA 매개변수에 적용할 때는 기존에 알려진 공격보다 연산량이 훨씬 크다는 평가다. | 공개 연구 한 건에 대한 수학적 결과와 매개변수별 영향 |
| 기술기업 공동성명 | Amazon, Anthropic 등 참여 기업이 정부의 지침과 전환 가속을 지지했다. | 제품 및 산업 전환에 관한 공동 입장 |

위 자료의 날짜와 적용 범위는 각 문서에서 확인할 수 있다. SI(Super Intelligence)는 정부가 성명에서 사용한 표현이다. 정부의 비공개 발견과 Anthropic의 공개 논문이 어떤 관계인지도 성명에는 설명되어 있지 않다. [NSA 기술 권고](https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF) · [미국 정부 공동성명](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/article/4662453/joint-statement-from-oncd-nsa-and-cisa-on-recent-advances-in-cryptographic-and/) · [CIRG 초기 평가](https://cirg.org/statements/1/) · [기술기업 공동성명](https://www.anthropic.com/news/joint-statement-post-quantum-cryptography)

### 1.1 모든 전환 작업에는 준비 시간이 든다

기관의 현재 위협 평가는 지금 알려진 능력과 피해 범위를 다룬다. 전환을 언제 시작할지 결정할 때는 여기에 장기 기밀의 남은 수명과 배포에 필요한 기간까지 더해야 한다. 인증기관이나 인증서 자동 갱신 시스템을 바꾸는 데 수년이 걸린다면, 전환을 시작할 시점은 실용적인 공격이 공개되는 시점보다 앞선다. 영국 국가사이버보안센터(NCSC)도 이번 권고와 관련해 고가치 데이터를 다루거나 암호 의존성이 복잡한 조직에 최고 우선순위 작업을 2031년 1월 1일까지 완료하라는 기존 지침을 다시 강조했다. 이 일정은 영국 NCSC의 지침이고, 미국 NSS에는 해당 기관의 전환 요건이 적용된다. [영국 NCSC 전환 성명](https://www.ncsc.gov.uk/news/ncsc-advises-urgent-action-on-migration-to-post-quantum-cryptography) · [NSA 기술 권고](https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF)

### 1.2 타원곡선 우려는 어떻게 나온 것인가

암호 엔지니어 필리포 발소르다(Filippo Valsorda)는 기술 권고의 점검 목록과 허용 범위를 읽고, P-256과 Curve25519 계열의 보안이 예상보다 낮을 가능성을 제기했다. P-256은 TLS에서 키 교환이나 서명에 쓰일 수 있고, Curve25519 계열의 X25519와 Ed25519도 각각 키 교환과 서명에 쓰인다. 발소르다가 주목한 대목은 권고가 기존 CNSA 프로필에서 승인하지 않은 알고리즘을 점검하도록 하면서 P-384·P-521 외의 곡선과 EdDSA를 예시로 들고, 인프라의 신뢰 뿌리를 갱신할 때 RSA 3K 또는 P-384를 언급한다는 점이다. [발소르다의 기술 권고 해석](https://words.filippo.io/nsa-advisory/) · [NSA 기술 권고](https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF)

승인 목록은 기관이 허용하는 알고리즘을 알려준다. 특정 알고리즘의 안전성이 실용적으로 무너졌다고 판단하는 데에는 적용 가능한 매개변수, 공격자가 갖춰야 할 접근 조건, 연산·메모리 비용, 독립 검토가 필요하다. 이번 정부 공개문에서 확인 가능한 범위는 **일부 암호에 영향을 미치는 연구가 보고됐고 기관이 전환 가속을 권고했다**는 데까지다. 타원곡선에 관한 해석은 자산 목록에서 살펴볼 우선순위를 정하는 정보로 쓸 수 있다. [미국 정부 공동성명](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/article/4662453/joint-statement-from-oncd-nsa-and-cisa-on-recent-advances-in-cryptographic-and/) · [발소르다의 공개 해석](https://words.filippo.io/nsa-advisory/)

## 2. 공개 격자 연구에서 실제 시스템까지

NIST가 표준화한 **ML-KEM**은 두 시스템이 나중에 대칭 암호에 사용할 비밀의 재료를 공유하는 키 캡슐화 메커니즘이다. **ML-DSA**는 디지털 서명으로 키 소유를 증명하거나 문서와 코드가 발급 후 바뀌었는지 검증한다. 두 표준은 구조를 가진 모듈 격자의 난제에 의존한다. 격자는 일정한 규칙으로 배치된 점들의 집합이다. 암호학에서는 높은 차원의 구조에서 약간의 오차가 섞인 관계를 보고 숨겨진 값을 찾는 문제 등을 활용한다. [NIST FIPS 203 · ML-KEM](https://csrc.nist.gov/pubs/fips/203/final) · [NIST FIPS 204 · ML-DSA](https://csrc.nist.gov/pubs/fips/204/final) · [영국 NCSC 공개 격자 연구 평가](https://www.ncsc.gov.uk/sites/default/files/2026-12/NCSC-statement-on-recent-post-quantum-cryptography-research_0.pdf)

Anthropic은 격자 문제를 다룬 논문 네 편과 Lean 4로 작성한 형식화 자료를 공개했다. CIRG가 검토한 대표 결과는 **일부 모듈 격자 문제를 푸는 준다항 시간 양자 알고리즘**이다. 준다항 시간은 입력 규모를 크게 늘릴 때 연산량이 증가하는 방식을 설명한다. 여기서 주목할 부분은 두 가지다. 첫째, 연구 결과를 찾는 데 AI가 쓰였어도 그 결과가 제안하는 계산 절차를 실행하려면 대규모 양자컴퓨터가 필요하다. 둘째, 랭크를 고정하고 차수 등 다른 매개변수를 늘렸을 때의 복잡도와 현재 배포된 고정 매개변수에서의 연산량은 별도로 확인해야 한다. CIRG는 현재 표준 매개변수의 요구 연산량이 이전에 알려진 최선의 공격보다 훨씬 크다고 보고했고, 영국 NCSC도 현행 배포에 실용적 위협이 되지 않는다고 평가했다. [Anthropic 연구 자료](https://github.com/anthropics/formal-math/tree/main/lattices) · [CIRG 초기 평가](https://cirg.org/statements/1/) · [영국 NCSC 평가](https://www.ncsc.gov.uk/sites/default/files/2026-12/NCSC-statement-on-recent-post-quantum-cryptography-research_0.pdf)

보안 설계에 남는 질문은 교체 경로다. ML-KEM과 ML-DSA는 역할은 다르지만 모듈 격자에 기반한다. 같은 수학적 기반에 영향을 주는 미래의 발견이 키 교환과 서명에 동시에 영향을 줄 수 있으므로, 각 역할에서 알고리즘을 독립적으로 교체할 수 있는지 확인할 가치가 있다. 예를 들어 NIST의 SLH-DSA는 해시 기반 서명으로 수학적 기반이 다르다. 실제 채택 여부는 서명 크기, 검증 지연, HSM(암호 키를 보관하고 연산하는 장치), 클라이언트의 구현 지원을 함께 봐야 한다. [CIRG 권고](https://cirg.org/statements/1/) · [NIST FIPS 205 · SLH-DSA](https://csrc.nist.gov/pubs/fips/205/final)

## 3. TLS 1.3에서 키 교환과 인증이 만나는 지점

브라우저가 은행 웹사이트에 접속하면 두 가지 질문에 답한다. **이 서버가 실제 은행의 서버인지**는 인증서와 서명으로 검증한다. **이 연결의 내용을 어떻게 비밀로 유지할지**는 키 교환으로 공유 비밀을 만든 뒤 그 비밀에서 파생된 키로 해결한다. 둘을 묶어 핸드셰이크라고 부른다. 아래 그림은 새 키 교환과 인증서를 갖는 TLS 1.3 연결을 간단히 나타낸 것이다. [IETF RFC 9846 · TLS 1.3](https://www.rfc-editor.org/rfc/rfc9846.html) · [IETF RFC 10024 · 하이브리드 그룹](https://www.rfc-editor.org/rfc/rfc10024.html)

```mermaid
sequenceDiagram
    participant C as 브라우저 또는 API 클라이언트
    participant S as TLS를 종료하는 서버
    C->>S: ClientHello와 키 교환 그룹 및 공개 데이터 제안
    S-->>C: ServerHello와 선택한 그룹 및 응답 데이터
    Note over C,S: 예시로 X25519와 ML-KEM에서 공유 비밀을 각각 계산
    S-->>C: 암호화된 Certificate와 CertificateVerify 및 Finished
    Note over C: 인증서 체인과 서버 서명을 검증
    C->>S: Finished
    Note over C,S: 파생한 대칭 키로 애플리케이션 데이터 보호
```

### 3.1 이미 수집된 트래픽과 앞으로의 사칭

수동 도청자가 오늘의 세션과 공개 키 교환 메시지를 저장해 두면, 나중에 키 교환을 풀 수 있을 때 저장한 데이터의 복호화를 시도할 수 있다. 이 위협을 **지금 수집하고 나중에 복호화하기(HNDL)**라고 부른다. 서버 인증서만 먼저 바꾸면 기존 방식으로 성립한 키 교환에는 이 효과가 남는다. 반면 하이브리드 키 교환으로 성립한 세션은 규격의 전제 아래에서, 구성 요소 하나가 훗날 약해져도 나머지 구성 요소가 안전한 동안 공유 비밀을 보호하도록 설계됐다. 이미 기록된 과거 세션에는 당시 협상된 그룹이 적용된다. [NSA 보도자료](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/) · [IETF RFC 9954 · TLS에서의 하이브리드 키 교환](https://www.rfc-editor.org/rfc/rfc9954.html)

능동 공격자는 연결 시점에 개입해 서버를 사칭할 수 있다. 예를 들어 향후 기존 서버 서명을 위조할 수 있게 된다면, 공개 인증서 체인과 핸드셰이크 서명에 의존하는 클라이언트는 가짜 상대와 새 하이브리드 세션을 맺을 위험이 생긴다. 양자내성 인증 과제에는 서버 인증서와 서명뿐 아니라 중간 인증기관, 클라이언트 신뢰 저장소, 인증서 발급·갱신도 들어간다. 서비스 간 상호 TLS(mTLS)라면 양쪽의 발급·검증 경로를 모두 확인해야 한다. [IETF RFC 9846 · 인증 메시지](https://www.rfc-editor.org/rfc/rfc9846.html#section-4.4) · [Cloudflare의 키 교환과 인증 전환 계획](https://blog.cloudflare.com/project-quantum-leap)

### 3.2 RFC 10024가 실제로 추가하는 바이트

| TLS 그룹 | 기존 키 교환 + 양자내성 KEM | 클라이언트 `key_exchange` | 서버 `key_exchange` |
| --- | --- | ---: | ---: |
| `X25519MLKEM768` | X25519 + ML-KEM-768 | 1,216 B | 1,120 B |
| `SecP256r1MLKEM768` | P-256 ECDHE + ML-KEM-768 | 1,249 B | 1,153 B |
| `SecP384r1MLKEM1024` | P-384 ECDHE + ML-KEM-1024 | 1,665 B | 1,665 B |

표는 TLS 메시지의 `key_exchange` 필드만 센다. `X25519MLKEM768`은 순수 X25519의 32바이트 필드와 비교하면 클라이언트 쪽에 1,184바이트, 서버 쪽에 1,088바이트가 더해진다. 이 그룹은 내부적으로 **ML-KEM의 32바이트 공유 비밀을 먼저, X25519의 32바이트 공유 비밀을 뒤에** 이어 붙여 TLS 키 일정에 넘긴다. 실제 연결 키는 TLS의 키 파생 절차에서 만들어진다. 운영에서 기존 프로토콜 구현의 그룹 설정을 사용해야 하는 이유는 메시지 순서, 결합 방식, 상대 키 검증이 하나의 규격으로 맞아야 하기 때문이다. [IETF RFC 10024 · §4](https://www.rfc-editor.org/rfc/rfc10024.html#section-4) · [IETF RFC 9846 · 키 일정](https://www.rfc-editor.org/rfc/rfc9846.html#section-7.1)

전송 비용은 `ClientHello` 전체 크기와 경로를 기준으로 재야 한다. 접속할 서버 이름(SNI), 애플리케이션 프로토콜 제안(ALPN), 여러 그룹의 공개 데이터도 첫 메시지에 들어갈 수 있다. 큰 `ClientHello`를 처리하기 어려운 방화벽이나 프록시가 있으면 일부 경로에서 타임아웃과 재시도가 늘어난다. `HelloRetryRequest`는 서버가 클라이언트에게 다른 키 교환 데이터를 다시 요청하는 TLS 절차다. 정상 협상에서도 추가 왕복을 만들 수 있으므로 이를 연결 실패나 구형 그룹을 허용하는 정책과 구분해 집계한다. [IETF RFC 9846 · HelloRetryRequest](https://www.rfc-editor.org/rfc/rfc9846.html#section-4.1.4) · [Cloudflare의 원본 연결 호환성 분석](https://blog.cloudflare.com/automatic-key-exchange-for-origins/)

## 4. 운영에서 전환을 확인하는 방법

### 4.1 연결을 실제로 끊고 다시 맺는 지점을 찾는다

사용자와 서비스가 HTTPS로 이어져 보이는 경우에도, 브라우저에서 CDN까지의 TLS와 CDN에서 원본 서버까지의 TLS는 각각 협상된다. 서비스 메시에서 프록시가 연결을 끝내고 다시 열거나, 데이터베이스 클라이언트가 별도의 TLS 라이브러리를 갖는 경우도 있다. 장기 보존 데이터가 오가는 경로라면 이런 종단별로 협상 그룹, 인증서 체인, 라이브러리 버전과 담당 팀을 대응시킨다. 2026년 12월 3일 Cloudflare는 인증을 포함한 전사 PQC 목표를 2029년에서 2027년으로 앞당겼다고 발표했다. 이 사례에서 확인할 수 있는 변화는 한 공급자의 로드맵이며, 자체 원본 서버나 다른 업체를 거치는 연결은 각각의 구성과 측정값으로 확인해야 한다. [Cloudflare의 2026년 4월 로드맵](https://blog.cloudflare.com/post-quantum-roadmap/) · [Cloudflare의 2026년 12월 전환 로드맵](https://blog.cloudflare.com/project-quantum-leap) · [영국 NCSC TLS 운용 지침](https://www.ncsc.gov.uk/guidance/using-tls-to-protect-data)

### 4.2 암호 설정과 실제 트래픽 지표를 함께 본다

다음은 자체 서비스에 적용할 수 있는 배포 검증 예시다. 성능 허용 범위와 구형 연결 차단 시점은 서비스의 목표와 이용자 구성을 기준으로 잡는다.

| 관측 항목 | 수집하는 값 | 판단할 수 있는 것 |
| --- | --- | --- |
| 새 TLS 연결의 협상 그룹 | 정상 완료한 전체 핸드셰이크 수, 하이브리드 그룹별 성공 수 | 설정이 실제 사용으로 이어졌는지, 어떤 상대가 구형 그룹에 남았는지 |
| 접속 실패 | 클라이언트 버전·프록시 유무·네트워크 경로별 실패율과 타임아웃 | 하이브리드를 켠 뒤 호환성을 잃는 구간이 있는지 |
| 협상 비용 | `ClientHello` 크기, `HelloRetryRequest` 비율, 핸드셰이크 p95 지연 | 추가 메시지가 느린 경로에 주는 영향 |
| 재연결과 조기 데이터 | 재개 연결 비중, 새 키 교환을 동반한 재개, 0-RTT 사용 여부 | 기존 세션에서 파생된 비밀에 의존하는 트래픽이 얼마인지 |
| 인증 | 인증서 서명과 `CertificateVerify` 알고리즘, 체인 검증 및 발급·갱신 성공률 | 인증 전환이 어느 클라이언트와 구간에서 끝났는지 |

하이브리드 협상률을 집계할 때는 세션 재개를 제외한 새 핸드셰이크의 성공 건수를 분모로 쓰고, 전체 접속 실패율을 곁에 둔다. 예를 들어 새 연결 시도 1,000건 가운데 100건이 실패하고 성공한 900건이 모두 하이브리드라면, 협상률은 100%이고 전체 접속 실패율은 10%다. 지연은 평균과 함께 p95, 즉 전체 측정값의 95%가 그 이하에 들어가는 값도 본다. TLS 재개에 쓰이는 PSK(사전 공유 키)와 0-RTT(핸드셰이크 완료 전에 보내는 데이터)의 보안 특성은 완전한 새 핸드셰이크와 다르므로 별도로 집계한다. [IETF RFC 9846 · 보안 속성](https://www.rfc-editor.org/rfc/rfc9846.html#appendix-F.1) · [IETF RFC 9846 · 0-RTT](https://www.rfc-editor.org/rfc/rfc9846.html#section-2.3)

### 4.3 인터넷 공개 인증과 내부 인증은 배포 조건이 다르다

사내 인증 체계는 조직이 발급자와 검증 클라이언트를 함께 관리할 수 있다. 시험용 인증기관부터 시작해 대상 서비스 몇 곳에서 발급, 교차 검증, 만료, 갱신, 폐기까지 반복하면 교체에 필요한 연동을 드러낼 수 있다. 인터넷 공개 인증(Public WebPKI)에는 브라우저 신뢰 저장소, 인증기관, 인증서 발급 자동화, 인증서 투명성 로그가 함께 얽힌다. 서버에서 ML-DSA 키를 만들 수 있는 시점과 사용자 브라우저가 그 인증서를 실서비스에서 검증할 수 있는 시점은 각각의 배포 일정에 달려 있다. [NIST FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) · [Chrome의 양자내성 HTTPS 프로그램](https://blog.google/security/cultivating-a-robust-and-efficient-quantum-safe-https/)

Chrome이 추진 중인 **Merkle Tree Certificates(MTC)**는 여러 인증서 정보를 머클 트리로 모아 검증에 필요한 정보를 효율적으로 전달하려는 작업이다. 머클 트리는 여러 항목의 해시를 가지처럼 합쳐 하나의 루트 값으로 묶는다. 검증자는 전체 목록을 전송받지 않고도 검증에 필요한 증명을 받아 해당 항목이 포함됐는지 확인할 수 있다. 이는 커진 양자내성 서명과 인증서 투명성 데이터를 처리하는 데 생기는 대역폭 부담을 줄이는 접근이다. 2026년 12월 4일 기준으로 IETF PLANTS 작업반의 활성 초안이며, 공개 인터넷에서의 인증서 전환은 브라우저와 발급 인프라의 채택이 필요하다. [IETF MTC 초안](https://datatracker.ietf.org/doc/draft-ietf-plants-merkle-tree-certs/) · [Chrome의 양자내성 HTTPS 프로그램](https://blog.google/security/cultivating-a-robust-and-efficient-quantum-safe-https/)

## 5. 당장 필요한 의사결정

기밀성이 오래 유지돼야 하는 데이터의 전송 경로부터 적고, 각 경로에서 실제로 하이브리드 그룹이 협상되는지 확인한다. 고객 단말이나 연동 업체 때문에 기존 그룹이 계속 필요한 경로에는 담당자와 재평가 날짜를 붙인다. 인증서는 발급자, 서버, 검증 클라이언트가 함께 전환해야 하므로 키 교환과 병행해 시험 체인을 운영한다. NSS를 운영하거나 공급하는 경우에는 해당 시스템의 CNSA 승인 프로필과 예외를 적용한다. 범용 TLS에서 쓰이는 RFC 10024 그룹의 지원은 특정 NSS의 조달·검증 요건과 별도로 확인한다. [NSA 기술 권고](https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF) · [IETF RFC 10024](https://www.rfc-editor.org/rfc/rfc10024.html)

이때 전환의 증거는 설정 파일의 옵션 하나보다 넓다. **데이터가 지나는 구간에서 협상된 그룹, 상대를 인증하는 서명 체인, 구형 연결이 남은 이유와 교체 일정**이 함께 기록되어야 어떤 위험이 줄었는지 설명할 수 있다.

## 참고 링크

- [GeekNews 토픽과 토론](https://news.hada.io/topic?id=38259)
- [NSA 기술 권고 · Immediate Actions to Push Toward Post-Quantum](https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF)
- [ONCD·NSA·CISA의 암호·사이버보안 역량에 관한 공동성명](https://www.whitehouse.gov/wp-content/uploads/2026/12/Encryption-Statement.pdf)
- [CIRG의 Anthropic 격자 연구 초기 평가](https://cirg.org/statements/1/)
- [IETF RFC 9846 · TLS 1.3](https://www.rfc-editor.org/rfc/rfc9846.html), [RFC 10024 · 하이브리드 키 교환 그룹](https://www.rfc-editor.org/rfc/rfc10024.html)
- [IETF Merkle Tree Certificates 초안](https://datatracker.ietf.org/doc/draft-ietf-plants-merkle-tree-certs/)
