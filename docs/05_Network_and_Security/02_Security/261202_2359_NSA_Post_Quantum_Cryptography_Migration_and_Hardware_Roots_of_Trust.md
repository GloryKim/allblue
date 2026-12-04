# NSA가 서두르는 양자내성암호 전환, 장비 구매가 보안 수명을 좌우한다

### 오래 보관해야 할 데이터는 지금부터 보호해야 하고, 부팅과 업데이트를 검증하는 암호는 장비가 현장에 나가기 전에 바꿀 수 있어야 한다. 미국 국가안보시스템의 CNSA 2.0 일정과 펌웨어·조달·운영에서 확인할 증거를 짚는다.

미국 국가안보국(NSA)은 2026년 12월 2일 국가안보시스템(NSS)의 소유자·운영자·공급업체에 양자내성암호(PQC) 전환을 즉시 앞당기라고 발표했다. 장기간 보호해야 하는 통신과 함께 펌웨어 서명, 하드웨어 신뢰의 뿌리를 특별히 지목했다. 어떤 제품은 납품 후에도 서버 설정이나 인증서를 바꿀 수 있지만, 전원을 켤 때 맨 처음 실행되는 검증기가 칩 제조 단계에서 고정된 장비는 알고리즘을 바꾸려면 장비를 교체해야 할 수 있다. [NSA 보도자료](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/)

NSA는 첨단 AI 기업들이 현재 쓰이는 일부 암호체계와 관련된 발견을 미국 정부에 비공개로 제보했다고 밝혔다. 보도자료에는 대상 알고리즘이나 공격의 비용·재현 결과가 공개되지 않았다. 같은 날 미국 국가사이버국장실(ONCD)·NSA·사이버보안 및 인프라보안청(CISA)의 공동성명은 최근 AI 발전이 해당 암호에 즉각적이고 광범위한 위협을 제기하지는 않는다는 평가를 덧붙였다. 전환 결정을 내릴 수 있는 공개 근거는 이미 있다. 기존 공개키 암호의 양자 취약성은 알려져 있고, 기기와 신뢰 체계를 바꾸는 데는 여러 해가 걸린다. [ONCD·NSA·CISA 공동성명](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/article/4662453/joint-statement-from-oncd-nsa-and-cisa-on-recent-advances-in-cryptographic-and/) · [NIST 양자내성암호 전환 보고서](https://www.nist.gov/publications/transition-post-quantum-cryptography-standards)

## 1. 한눈에 보기

| 보호 대상 | 암호가 하는 일 | 전환의 완료 조건 |
|---|---|---|
| 장기 기밀 통신 | 양쪽이 세션 비밀을 만들고 그 비밀로 데이터를 보호한다 | 보호 대상 데이터가 지나는 각 TLS·VPN 구간에서 허용한 방식으로 키가 실제 수립된다 |
| 서버·사용자·기기 신원 | 공개키와 신원을 인증서로 묶고 검증한다 | 모든 주요 검증기가 새 인증서 체인을 처리하고 기존 신뢰 경로의 종료를 확인한다 |
| 펌웨어·소프트웨어 배포 | 발행자를 확인하고 파일의 변조 여부를 검증한다 | 현장 장비가 새 서명으로 부팅·업데이트·복구에 성공하고 승인되지 않은 이미지를 거부한다 |
| 변경 불가능한 장비 | 초기 검증기와 신뢰 키가 전체 장비의 기준이 된다 | 장비마다 전환·교체·폐기 일정이 잡히고 전환 전의 완화책과 만료일이 기록된다 |

**PQC**는 보통의 컴퓨터에서 실행되며, 기존 컴퓨터와 미래의 양자컴퓨터를 이용한 공격을 모두 견디도록 설계한 암호 알고리즘이다. **키 수립**은 통신 당사자들이 같은 비밀을 얻는 과정이다. **전자서명**은 누가 승인한 데이터인지, 중간에 바뀌었는지를 확인하는 데 쓰인다. 같은 서비스가 두 기능을 모두 쓰고도 기능별 전환 상태는 다를 수 있다. [NIST PQC 프로젝트](https://csrc.nist.gov/Projects/Post-Quantum-Cryptography) · [IETF RFC 9958](https://datatracker.ietf.org/doc/html/rfc9958)

## 2. 데이터와 장비는 서로 다른 시간표를 갖는다

### 2.1 장기 기밀성은 데이터를 보낼 때 결정된다

RSA는 큰 정수의 인수분해, ECDH와 ECDSA는 타원곡선 이산로그의 어려움에 의존한다. 해당 문제를 풀 수 있을 만큼 큰 오류보정 양자컴퓨터가 등장하면 Shor 알고리즘이 이런 공개키 방식에 위협이 된다. 세션의 본문을 강한 대칭키로 암호화했더라도, 그 세션 키를 수립하던 공개키 방식이 깨지면 미리 저장한 핸드셰이크와 암호문으로부터 과거 통신이 복호화될 수 있다. 보통의 ECDHE 순방향 비밀성은 장기 인증서 키가 나중에 유출되는 상황을 막아도, 기록에 남은 임시 공개키의 수학적 문제가 나중에 풀리는 상황까지 막아 주지는 않는다. NSA가 언급한 ‘지금 수집하고 나중에 복호화’ 위험이 여기에 해당한다. [IETF RFC 9958](https://datatracker.ietf.org/doc/html/rfc9958) · [NSA 기술 권고문](https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF)

NIST가 소개하는 Mosca 모형에는 세 값이 들어간다. $X$는 데이터의 기밀성을 유지해야 하는 기간, $Y$는 전환을 끝내는 데 필요한 기간, $Z$는 현행 암호를 위협할 양자컴퓨터가 등장하기까지 남은 기간이다.

$$
X + Y > Z
$$

이 조건에서는 전환 직전까지 기존 방식으로 보호한 데이터가 기밀성 요구 기간을 채우기 전에 노출될 수 있다. 가령 기밀성 요구 기간이 12년이고 전환이 3년 걸리는 데이터 흐름이라면 합은 15년이다. 위협 시점을 10년으로 가정하면 이 흐름을 늦게 전환할수록 위험 구간이 커진다. 10년은 설명을 위해 둔 가정이다. 조직에서는 $Z$를 여러 시나리오로 바꾸고, $X$와 $Y$를 데이터 유형과 제품별로 추정해 순서를 정할 수 있다. [NIST IR 8547, §3](https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf#page=15)

### 2.2 장비 서명은 검증기가 살아 있는 동안 중요하다

서명 쪽의 시간표는 **검증기가 기존 키와 알고리즘을 언제까지 받아들이는가**에 달려 있다. 2027년에 납품해 10년 쓰는 산업용 제어기가 2037년에도 제조 당시 내장된 공개키로만 업데이트를 검증한다면, 그 키와 검증기의 신뢰성도 장비 수명 전체에 영향을 준다. 펌웨어 이미지에 새 서명을 추가하려면 먼저 기기가 새 서명을 이해하고 새 신뢰 키를 받아들이는 경로가 있어야 한다. 이 경로가 변경 불가능한 부품에서 끊긴다면, 이미 배포된 장비의 업그레이드는 해당 부품이나 장비를 교체하는 일로 바뀐다. [NSA CNSA 2.0 FAQ, 18~19쪽](https://media.defense.gov/2022/Sep/07/2003071836/-1/-1/0/CSI_CNSA_2.0_FAQ_.PDF#page=18) · [NIST SP 800-193](https://csrc.nist.gov/pubs/sp/800/193/final)

## 3. CNSA 2.0은 NSS에서 어떤 암호를 쓸지 정한다

NIST의 FIPS 203·204·205는 각각 ML-KEM·ML-DSA·SLH-DSA를 정의한다. CNSA 2.0은 이처럼 공개된 표준 중 미국 NSS에서 사용할 알고리즘·매개변수·용도를 골라 적용하는 정책 묶음이다. 예를 들어 FIPS 203이 정의한 ML-KEM-512·768·1024 중 CNSA 2.0이 지정한 방식은 ML-KEM-1024다. FIPS 205의 SLH-DSA는 NIST 표준이며, 아래 CNSA 2.0의 펌웨어·소프트웨어 서명 허용 목록에는 ML-DSA와 조건에 맞는 LMS·XMSS가 들어간다. [NIST PQC FIPS 공표](https://csrc.nist.gov/News/2024/postquantum-cryptography-fips-approved/) · [NSA 기술 권고문, 부록 표 I](https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF#page=6)

| 역할 | CNSA 2.0 선택 | 확인할 사항 |
|---|---|---|
| 비대칭 키 수립 | ML-KEM-1024, FIPS 203 | 통신 양쪽과 중간 장비가 실제 프로토콜에서 선택한 방식 |
| 전자서명 | ML-DSA-87, FIPS 204 | 제품별 지원 용도와 키·인증서·서명 검증의 호환성 |
| 펌웨어·소프트웨어 서명의 별도 허용 방식 | LMS·XMSS, NIST SP 800-208 | 승인된 매개변수와 서명 상태의 보존·복구 방법 |
| 대칭 암호·해시 | AES-256, SHA-384 또는 SHA-512 | 용도별 설정과 검증 범위. SHA3-384·512는 부록에 명시한 내부 하드웨어 기능으로 제한 |

NSS 상용 제품의 일정은 **신규 조달 요구**, **지원 불가 장비의 퇴역**, **알고리즘 사용 의무화**로 이어진다. NSA의 2026년 10월 FAQ는 제품 보호 프로파일과 예외가 일정 판단에 영향을 준다고 설명한다. NSS가 아닌 조직은 자기 시스템에 적용되는 규정·계약·표준을 확인한 뒤 이 사례에서 전환 순서와 검증 방식을 가져올 수 있다. [NSA CNSA 2.0 FAQ, 17~19쪽](https://media.defense.gov/2022/Sep/07/2003071836/-1/-1/0/CSI_CNSA_2.0_FAQ_.PDF#page=17) · [NSA PQC 리소스 허브](https://www.nsa.gov/Cybersecurity/Post-Quantum-Cryptography-Resource-Hub/)

| 시점 | NSA FAQ의 NSS 적용 일정 |
|---|---|
| 2027년 1월 1일 | NSS 신규 조달에 CNSA 2.0 알고리즘 요구. 신규 배포에도 준수를 기대하며 제품 프로파일에 명시된 예외를 적용 |
| 2030년 12월 31일 | CNSA 2.0을 지원할 수 없는 NSS 장비·서비스의 단계적 퇴역 완료. 승인된 예외는 별도 관리 |
| 2031년 12월 31일 | 별도로 명시된 경우를 제외하고 NSS에서 CNSA 2.0 알고리즘 사용 의무화 |

FAQ에는 2027년 초에 적합한 인증 제품이 없을 때, 공급사의 계약상 업데이트 약속과 2030년 기한을 충족하는 현실적 배포 계획을 바탕으로 배포가 수용될 수 있는 경우도 나온다. 진행 상황을 추적·보고해야 하고, 특히 펌웨어 갱신 경로는 구매 후 바꾸기 어려워 도입 시점부터 확인하도록 권고한다. [NSA CNSA 2.0 FAQ, 18쪽](https://media.defense.gov/2022/Sep/07/2003071836/-1/-1/0/CSI_CNSA_2.0_FAQ_.PDF#page=18)

## 4. 부팅·업데이트·복구를 각각 시험해야 하는 이유

**신뢰의 뿌리(root of trust)**는 시스템이 신뢰 판단을 시작할 때 의존하는 구성 요소다. 아래는 읽기 전용 부팅 코드가 신뢰 기준을 가지고 있는 장비의 예다. 제품마다 초기 검증기, 신뢰 키의 위치, 복구 이미지에 적용되는 정책은 달라진다. NIST는 펌웨어 복원력을 보호·탐지·복구로 다룬다. 이 중 복구 경로가 구형 서명만 지원한다면 운영 중 새 서명을 사용할 수 있어도 현장 전환은 끝나지 않은 상태다. [NIST SP 800-193](https://csrc.nist.gov/pubs/sp/800/193/final)

```mermaid
flowchart LR
  Root["하드웨어 신뢰의 뿌리<br/>부팅 ROM · 신뢰 키 해시"] -->|첫 단계 검증| Boot["부트로더"]
  Boot -->|정상 부팅| Image["운영 펌웨어"]
  Boot -->|복구 부팅| Recovery["복구 이미지"]
  Package["공급업체가 서명한 갱신 패키지"] --> Update["장비의 업데이트 검증기"]
  Update -->|설치 승인| Image
```

조달 시험에서는 제품이 새 서명을 어디서 처리하는지 따라가 본다. 같은 모델의 장비라도 하드웨어 리비전과 부트로더 버전에 따라 결과가 다를 수 있다.

1. **부팅** — 새 알고리즘으로 서명한 운영 이미지로 전원을 껐다 켠다. 초기 부트로더의 서명은 구형 방식으로 남아 있는지, 그 부분을 교체할 수 있는지도 확인한다.
2. **업데이트** — 현장에 남아 있는 가장 오래된 지원 버전에서 시작해 중간 갱신과 키 교체까지 실행한다. 제조사가 제공한 새 이미지가 실제 배포 도구와 현장 기기 양쪽에서 승인되는지 본다.
3. **복구** — 전원 차단이나 설치 실패를 모사해 복구 환경으로 진입한다. 새 신뢰 키가 적용된 승인 이미지를 찾고 검증할 수 있는지 확인한다.
4. **거부** — 변조 이미지, 폐기된 키로 서명한 이미지, 정책상 허용되지 않는 이전 버전을 각각 입력해 기기가 안전하게 거부하는지 본다. 시험 결과에는 장비 리비전과 펌웨어 버전까지 붙인다.

RSA나 ECDSA용으로 짠 서명 저장 공간이 새 방식의 크기를 받아들일지도 살펴야 한다. FIPS 204에서 ML-DSA-87의 원시 공개키는 2,592바이트이고 서명은 4,627바이트다. 서명 필드가 4 KiB로 고정된 가상 장비라면 서명만으로 531바이트가 모자란다. 매니페스트 헤더나 인증서 체인을 같은 슬롯에 담아야 한다면 공간은 더 필요하다. 플래시 공간 외에도 최대 RAM 사용량, 부팅 지연, 검증 도중 워치독 타이머, 인증서·서명 파서의 길이 제한을 실제 보드에서 측정한다. [FIPS 204, 표 2](https://nvlpubs.nist.gov/nistpubs/fips/NIST.FIPS.204.pdf#page=26) · [NSA CNSA 2.0 FAQ, 19쪽](https://media.defense.gov/2022/Sep/07/2003071836/-1/-1/0/CSI_CNSA_2.0_FAQ_.PDF#page=19)

LMS·XMSS를 쓰는 경우에는 **서명 측 상태**가 별도 운영 항목이 된다. 키 하나의 일회용 서명 인덱스를 다시 쓰면 안전 보장이 훼손된다. 서명 장비를 이중화하거나 백업에서 복원할 때도 인덱스가 되돌아가지 않는지, 서명 가능 횟수 소진 전에 키를 어떻게 교체하는지 확인한다. SP 800-208은 승인된 매개변수와 함께 서명 키 생성·서명을 수행하는 하드웨어 암호 모듈의 요구사항을 제시한다. 이 표준이 정의하는 다중 트리 방식 `HSS`와 `XMSS^MT`는 NSS 허용 범위에서 제외된다. [NIST SP 800-208](https://csrc.nist.gov/pubs/sp/800/208/final) · [NSA CNSA 2.0 FAQ, 11쪽](https://media.defense.gov/2022/Sep/07/2003071836/-1/-1/0/CSI_CNSA_2.0_FAQ_.PDF#page=11)

## 5. 지원 여부를 운영 증거로 바꾸는 방법

### 5.1 암호 인벤토리의 단위는 ‘제품에서 실제로 쓰이는 기능’이다

NSA 기술 권고문은 TLS·IPsec·SSH, PKI와 인증서, 코드 서명, Wi-Fi, 신원 자격증명을 조사 범위에 넣는다. 제품 이름과 라이브러리 버전을 적는 데서 시작해, 어떤 경계에서 **키 수립·인증서 검증·서명**이 일어나는지 사용처별로 기록한다. 암호 구성 명세서(CBOM), 공급업체 문서, 제품 설정, 승인된 관측 지점의 프로토콜 협상 결과를 대조하면 ‘문서상 지원’과 ‘실제 사용’을 구분할 수 있다. [NSA 기술 권고문](https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF) · [ASD ACSC·CISA·NSA 공급업체 지침](https://www.cyber.gov.au/publication/post-quantum-questions-to-ask-your-vendors)

예를 들어 공개 API의 연결은 브라우저에서 로드밸런서로 이어지고, 로드밸런서에서 내부 원본 서버까지 다시 암호화될 수 있다. 앞 구간에서 PQC 키 수립을 관측했어도 뒤 구간에는 별도 협상 결과가 필요하다. TLS 1.3에서는 암호 스위트 이름과 키 수립 그룹, 서버 인증에 쓴 서명 방식이 각각 선택된다. `TLS_AES_256_GCM_SHA384`라는 이름은 대칭 암호와 해시에 관한 정보이고, PQC 키 수립과 인증서 체인의 상태는 별도 필드로 확인한다. NSA는 가능한 곳에서 승인된 TLS 1.3 설정을 적용하고, 당장 불가능한 NSS 환경의 고전 암호 설정과 미전환 자산도 완화 계획에 남기라고 권고한다. [RFC 9846, §4.2.1](https://www.rfc-editor.org/rfc/rfc9846.html#section-4.2.1) · [NSA 기술 권고문, 2쪽](https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF#page=2)

다음은 장비 하나의 암호 사용처를 기록한 가상 예다. 서명 키나 인증 토큰 대신 담당자와 시험 결과를 찾을 수 있는 참조만 둔다.

```yaml
asset_id: plant-controller-014
owner: plant-operations
hardware_revision: B
installed_firmware: "4.8.2"
support_end: "2033-12-31"
cryptographic_dependencies:
  - use: first-stage-boot-verification
    observed_algorithm: ECDSA-P256
    trust_anchor: chip-provisioned-key-hash
    migration_status: vendor-evidence-pending
    evidence_ref: LAB-BOOT-014
  - use: remote-update-signature-verification
    observed_algorithm: ECDSA-P256
    trust_anchor: approved-vendor-update-key
    migration_status: pilot-pending
    evidence_ref: LAB-UPDATE-014
migration_decision:
  due_date: "2027-06-30"
  evidence_required: production-equivalent boot, update and recovery tests
  fallback: replace-at-next-approved-maintenance-window
```

### 5.2 전환 우선순위는 파급 범위와 바꾸는 데 걸리는 시간으로 정한다

| 먼저 다룰 대상 | 판단 근거 | 작업 완료를 보여 주는 증거 |
|---|---|---|
| 장기 기밀 데이터를 넓게 운반하는 경계 | 수집된 기존 통신은 나중에 전환해도 다시 보호하기 어렵다 | 대상 데이터 경로별 새 키 수립 관측, 호환 실패율과 예외의 만료 기록 |
| 여러 시스템이 의존하는 CA·코드 서명·업데이트 서비스 | 신뢰 인프라 준비가 늦으면 개별 제품의 전환도 막힌다 | 서명·검증 양방향 시험, 새 신뢰 키 배포, 옛 신뢰 키 철회 기록 |
| 교체 주기가 긴 장비의 부트 ROM·보안 모듈 | 장비 도입 뒤 초기 검증기를 바꾸기 어렵고 예산을 미리 잡아야 한다 | 해당 제품·리비전의 부팅·복구 시험 또는 구매·교체 계획 승인 |
| 지금 개선하기 어려운 기존 장비 | 생산 운영 시간, 제조사 지원, 물리적 접근 제약이 있다 | 분리·접근 범위 제한의 검증, 잔존 암호 탐지, 책임자·기한이 있는 전환 계획 |

외부에 노출된 장비만 세면 내부 인증기관이나 서명 서비스처럼 많은 시스템이 의존하는 자산이 빠진다. 영향을 받는 제품을 전부 동시 교체하면 장애 복구가 어려워진다. 소수 환경에서 새 설정을 시험하고, 적용 범위와 예외를 단계마다 기록한 뒤 넓힌다. 적용 후에는 **현재 협상과 검증 결과**를 확인한다. NSA는 바꾸기 어려운 장비의 접근 경로를 제한하고, 실제 트래픽에서 잔존하는 취약한 암호를 찾아 후속 조치에 반영하라고 권고한다. [NSA 기술 권고문, 4쪽](https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF#page=4)

## 6. ‘PQC 지원’이라는 답을 조달에서 검증하는 질문

| 질문 | 받아야 할 증거 |
|---|---|
| 어느 제품·하드웨어 리비전·펌웨어에서 무엇을 지원하는가? | 출시 버전과 기능별 매개변수·프로토콜 표. TLS, 관리 인터페이스, 부팅, 업데이트, 복구 각각의 범위 |
| 기기에 들어간 신뢰 키와 첫 검증기를 어떻게 바꾸는가? | 문서화한 전환·키 교체·폐기 절차와 실물 장비의 실패 복구 시험 결과 |
| 검증받은 모듈과 우리가 도입할 제품은 어떻게 연결되는가? | 해당하는 모듈 검증 번호·버전·운영 환경, NSS라면 적용되는 제품 보호 프로파일과 NIAP 등 제품 검증 범위 |
| 새 암호를 적용해도 성능·복구 요건을 만족하는가? | 운영과 같은 트래픽·장비에서 측정한 부팅·연결 지연, CPU·RAM·플래시 사용량, 실패 시 동작 |
| 업데이트를 나중에 제공한다면 언제 무엇을 인수할 수 있는가? | 정식 제공일, 지원 기간과 라이선스 범위, 측정 가능한 인수 기준, 일정 지연 시 조치가 담긴 계약 |

검증 범위는 세 층으로 나뉜다. **알고리즘 표준 준수**, 해당 구성의 **암호 모듈 검증**, 해당 용도를 대상으로 한 **제품 검증과 현장 시험**이다. 공급업체가 제공하는 인증 번호는 어느 층의 어느 제품·버전·설정에 해당하는지 확인해야 한다. 새 TLS 기능이 검증 범위에 있어도 같은 장비의 펌웨어 복구 경로는 따로 시험할 수 있다. [NIST Cryptographic Module Validation Program](https://csrc.nist.gov/projects/cryptographic-module-validation-program) · [NSA CNSA 2.0 FAQ](https://media.defense.gov/2022/Sep/07/2003071836/-1/-1/0/CSI_CNSA_2.0_FAQ_.PDF) · [ASD ACSC·CISA·NSA 공급업체 지침](https://www.cyber.gov.au/publication/post-quantum-questions-to-ask-your-vendors)

**암호 민첩성(cryptographic agility)**은 새 알고리즘과 키를 환경 전체에 적용하고, 예전 신뢰를 회수할 수 있는 능력이다. 신뢰 저장소와 정책을 안전하게 갱신할 수 있어야 하고, 새 알고리즘을 실행할 메모리·처리 여유와 실제 사용 여부를 관측할 방법도 필요하다. 장애 대응용 소프트웨어 롤백을 설계할 때는 이미 폐기한 키와 허용 종료한 알고리즘이 복원되지 않도록 설치 버전과 신뢰 정책을 함께 시험한다. [NIST CSWP 39upd1, Considerations for Achieving Crypto Agility](https://csrc.nist.gov/pubs/cswp/39/upd1/considerations-for-achieving-crypto-agility/final) · [NIST SP 800-193](https://csrc.nist.gov/pubs/sp/800/193/final)

## 7. 정리

장기 기밀 데이터에는 **어느 통신 구간에서 오늘도 기존 암호로 키가 수립되는가**를 묻고, 장수명 장비의 구매 계약에는 **앞으로 어느 검증기와 신뢰 키까지 바꿀 수 있는가**를 묻는다. 첫 질문은 라이브 트래픽에서, 두 번째 질문은 도입할 하드웨어의 부팅·업데이트·복구 시험에서 답을 얻는다. NSA의 권고를 운영 일정으로 옮기면 암호 의존성 목록, 교체와 조달 예산, 신뢰 키의 폐기 조건이 연결된다.

## 참고 링크

- [NSA 보도자료, 2026-12-02](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/)
- [NSA, Immediate Actions to Push Toward Post-Quantum, PP-26-4956](https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF) · [동일 문서 사본](https://omb.report/downloads/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-national-security-systems-national-security-agency-central-security-service-press-relea/pdf)
- [NSA, CNSA Suite 2.0 and Quantum Computing FAQ v2.2](https://media.defense.gov/2022/Sep/07/2003071836/-1/-1/0/CSI_CNSA_2.0_FAQ_.PDF#page=17) · [미국 행정명령 14412](https://www.whitehouse.gov/presidential-actions/2026/06/securing-the-nation-against-advanced-cryptographic-attacks/)
- [NIST FIPS 203, ML-KEM](https://csrc.nist.gov/pubs/fips/203/final) · [FIPS 204, ML-DSA](https://csrc.nist.gov/pubs/fips/204/final) · [FIPS 205, SLH-DSA](https://csrc.nist.gov/pubs/fips/205/final)
- [NIST SP 800-193, Platform Firmware Resiliency Guidelines](https://csrc.nist.gov/pubs/sp/800/193/final) · [SP 800-208, Stateful Hash-Based Signature Schemes](https://csrc.nist.gov/pubs/sp/800/208/final)
- [ASD ACSC·CISA·NSA, Post-quantum questions to ask your vendors](https://www.cyber.gov.au/publication/post-quantum-questions-to-ask-your-vendors)
