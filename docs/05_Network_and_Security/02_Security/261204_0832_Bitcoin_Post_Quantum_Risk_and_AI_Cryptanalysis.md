# 비트코인 급락이 던진 양자 보안 질문… AI 암호 연구와 서명 전환의 현실

### 2026년 12월 3일 한국시간, Coinbase에서 비트코인 가격이 5만 1천 달러 아래까지 내려갔다. 비슷한 시기에 미국 국가안보국(NSA)은 국가안보시스템의 양자내성암호 전환을 앞당기라고 권고했고, Anthropic은 모듈 격자 문제에 관한 이론적 결과를 공개했다. 가격 하락에서 보안 우려의 기여도를 계산하려면 별도의 시장 자료가 필요하다. 비트코인의 기술적 과제는 공개키 노출을 줄이고 새 서명과 기존 자금의 이전 규칙을 합의하는 일이다.

2026년 12월 4일 기준. 양자내성암호(PQC)는 미래의 대규모 양자컴퓨터를 고려해 설계한 암호다. 오늘 쓰는 인터넷과 비트코인은 모두 공개키 암호에 의존하지만, 인터넷 통신은 대화 내용을 비밀로 유지해야 하고 비트코인은 거래를 승인한 사람을 검증해야 한다. 이 차이 때문에 같은 양자 위험에도 필요한 전환이 달라진다. [NIST PQC 표준화 프로젝트](https://csrc.nist.gov/Projects/Post-Quantum-Cryptography) · [BIP 340 Schnorr 서명 표준](https://github.com/bitcoin/bips/blob/master/bip-0340.mediawiki)

## 1. 가격 데이터로 확인할 수 있는 범위

다음 표는 Coinbase Exchange의 `BTC-USD` 현물 거래를 1시간씩 집계한 값이다. 시작 시각은 한국시간으로 변환했다. 각 행의 저가는 구간 내 최저 체결가이고, 종가는 마지막 체결가다.

| 1시간 구간 시작, 한국시간 | 시가 (USD) | 저가 (USD) | 종가 (USD) |
|---|---:|---:|---:|
| 12월 3일 09:00 | 58,857.37 | 58,857.37 | 59,188.26 |
| 12월 3일 14:00 | 58,615.86 | 56,729.64 | 56,732.49 |
| 12월 3일 18:00 | 55,785.71 | 52,033.31 | 52,908.51 |
| 12월 3일 21:00 | 52,398.04 | 50,730.05 | 51,294.88 |
| 12월 4일 07:00 | 53,658.91 | 53,408.50 | 53,629.11 |

12월 3일 09:00 시가와 같은 날 21:00 구간 저가를 비교하면 약 **13.8% 하락**이다. 시가와 장중 저가를 고른 비교이므로, 한국시간 자정 기준 일간 수익률이나 거래소 전체 시세와는 값이 달라질 수 있다. [Coinbase Exchange 원시 캔들](https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=3600&start=2026-12-02T00%3A00%3A00Z&end=2026-12-04T00%3A00%3A00Z) · [캔들 필드 정의](https://docs.cdp.coinbase.com/api-reference/exchange-api/rest-api/products/get-product-candles)

가격과 거래량으로는 체결의 시점과 규모까지 확인할 수 있다. 참가자들이 양자 보안 우려로 매도했는지, 레버리지 포지션의 강제 청산이 낙폭을 얼마나 키웠는지, 같은 시기의 시장 전체 움직임이 얼마를 설명하는지는 별도 문제다. 기여도를 추정하려면 공지와 재전파의 정확한 시각을 정리하고, 거래소별 현물 가격과 파생상품 청산·미결제약정, 비교 자산 수익률을 같은 시간축에 놓아야 한다. NSA 보도자료에 공개 분이 표시되지 않으므로 여기서는 공지 전후를 분 단위로 잘라 효과를 추정하지 않았다. [NSA 보도자료](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/) · [Coinbase Exchange 원시 캔들](https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=3600&start=2026-12-02T00%3A00%3A00Z&end=2026-12-04T00%3A00%3A00Z)

## 2. 인터넷 통신과 비트코인은 무엇을 보호하나

공개키와 개인키는 역할이 다른 한 쌍이다. 공개키는 배포할 수 있고, 개인키는 소유자만 보관한다. 통신에서는 공개키 기법으로 두 당사자가 공유 비밀을 합의하고, 실제 메시지에는 이 비밀로 만든 대칭키를 쓸 수 있다. 전자서명은 개인키로 만든 승인 증거다. 검증자는 공개키로 메시지의 변경 여부와 서명을 검증한다. 이 두 기능은 독립적으로 교체·검증할 수 있어야 한다. [NIST FIPS 203](https://csrc.nist.gov/pubs/fips/203/final) · [NIST FIPS 204](https://csrc.nist.gov/pubs/fips/204/final)

| 보호 기능 | 어려움의 예 | 충분히 강력한 양자컴퓨터가 생길 때의 위험 |
|---|---|---|
| RSA 공개키 암호·서명 | 큰 정수의 소인수분해 | 공개 정보에서 개인키를 알아낼 수 있는 기반이 생긴다 |
| 타원곡선 키 설정 | 타원곡선 이산로그 | 기록된 키 교환에서 공유 비밀을 복구할 가능성이 생긴다 |
| 비트코인 ECDSA·Taproot Schnorr 서명 | `secp256k1` 타원곡선 이산로그 | 공개키가 알려진 자금의 지출 서명이 위조될 수 있다 |
| 비트코인 채굴·거래 식별에 쓰이는 해시 | 해시 출력에 맞는 입력을 찾는 등의 문제 | 서명과는 다른 계산 문제다. 이산로그에 대한 쇼어 알고리즘의 결과를 그대로 적용할 수 없다 |

쇼어 알고리즘은 양자 계산에서의 주기 찾기를 이용해 소인수분해와 이산로그를 효율적으로 푸는 방법을 제시했다. 실제 크기의 암호를 대상으로 하려면 오류를 보정하며 많은 논리 연산을 수행하는 하드웨어가 필요하다. 따라서 알고리즘의 존재, 특정 구현의 실험 결과, 현장에 배포된 키에 대한 실용적인 공격은 서로 다른 수준의 증거다. [Peter Shor 논문](https://arxiv.org/abs/quant-ph/9508027) · [BIP 360의 위협 모델](https://bitcoin.org/bip/360/)

통신에서 먼저 생기는 문제는 암호화된 트래픽을 지금 수집해 훗날 복호화하는 상황이다. 앞으로 10년간 비밀이어야 할 연구 데이터나 의료 정보는 오늘 전송해도 장기간 보호가 필요하다. 비트코인의 거래 기록은 공개되므로 시간차 위험의 대상은 과거 거래 내용의 복호화보다 공개키와 그 키로 아직 지출할 수 있는 자금이다. [NSA PQC 해설](https://www.nsa.gov/Cybersecurity/Post-Quantum-Cryptography-Resource-Hub/Article-Display/Article/4616296/post-quantum-cryptography-a-digital-armor/) · [BIP 360의 공개키 노출 분석](https://bitcoin.org/bip/360/)

## 3. 격자 연구가 바꾼 것은 어떤 가정인가

격자는 여러 방향으로 정수만큼 움직여 도달할 수 있는 점들의 집합이다. 바둑판은 2차원 예다. 격자 암호에서 쓰는 문제를 직관적으로 보면, 고차원에서 규칙적으로 정해진 값에 작은 오차가 섞여 있을 때 관측값으로부터 비밀을 추론하는 일에 가깝다. 바둑판에서 가장 가까운 교차점을 찾는 비유는 오차의 역할을 보여 준다. 실제 표준은 고차원 다항식과 모듈러 연산을 사용한다. [NIST FIPS 203](https://csrc.nist.gov/pubs/fips/203/final) · [NIST FIPS 204](https://csrc.nist.gov/pubs/fips/204/final)

| 표준 | 역할 | 수학적 기반 |
|---|---|---|
| ML-KEM, FIPS 203 | 공개 채널에서 통신용 공유 비밀 설정 | 모듈 격자 |
| ML-DSA, FIPS 204 | 메시지, 소프트웨어 등의 전자서명 | 모듈 격자 |
| SLH-DSA, FIPS 205 | 상태를 저장할 필요가 없는 해시 기반 전자서명 | 해시 함수 |

모듈 격자의 대수 구조는 키 표현과 계산에 필요한 비용을 줄인다. 그래서 비교적 작은 키와 실용적인 처리 성능을 함께 얻을 수 있다. 같은 구조는 암호분석에서 활용될 수 있으므로, 표준을 평가할 때는 일반 격자뿐 아니라 표준이 택한 구체적인 구조와 매개변수를 확인한다. [NIST PQC FIPS 승인 발표](https://csrc.nist.gov/News/2024/postquantum-cryptography-fips-approved/) · [CIRG 초기 평가](https://cirg.org/statements/1/)

Anthropic이 미국시간 11월 30일 공개한 네 편 가운데 첫 논문은 일부 구조화된 격자 문제를 푸는 양자 알고리즘을 제시했다. 나머지 세 편은 짧은 벡터 문제와 오차가 있는 학습 문제 등의 관계를 다룬다. 회사는 내부 Claude 연구 모델이 결과를 찾았고 AI 모델로 Lean 4 형식화를 작성했다고 밝혔다. 형식 검증의 대상은 명시된 정리와 계산 모형이다. 현장 위험을 판단하려면 그 모형과 실제 암호 매개변수의 관계, 회로의 연산 수와 하드웨어 요구량을 따로 검토해야 한다. [Anthropic 네 편의 논문과 Lean 4 형식화](https://raw.githubusercontent.com/anthropics/formal-math/main/lattices/README.md)

### 3.1 점근적으로 빨라지는 조건과 표준의 크기

모듈 격자를 여러 묶음으로 보면 모듈 랭크는 묶음의 수다. 각 묶음의 원소는 공통 다항식 환에서 계산한다. 이 환을 정의하는 다항식의 차수를 $n$으로 두면, 원소 하나는 차수가 $n$ 미만인 다항식으로 나타낼 수 있다. 새 알고리즘의 이점은 랭크가 고정된 상태에서 $n$이 매우 커질 때 나타난다. ML-KEM은 $n=256$을 고정하고 ML-KEM-512, ML-KEM-768, ML-KEM-1024에서 랭크를 각각 2, 3, 4로 높인다. 실제 연산 비용은 이처럼 표준에 지정된 매개변수로 평가해야 한다. [NIST FIPS 203](https://csrc.nist.gov/pubs/fips/203/final) · [CIRG 초기 평가](https://cirg.org/statements/1/)

독립 암호학자들이 참여한 암호사고 검토그룹(CIRG)은 가장 작은 ML-KEM과 ML-DSA 매개변수에 대해서도 이 방법에 필요한 양자 연산이 $2^{1000}$회를 훨씬 웃돈다고 추산했다. 이 수치는 **새 방법의 비용 규모를 설명하는 예시**다. CIRG는 이 방법이 기존 최선의 공격보다 훨씬 많은 연산을 요구한다고 평가했다. 영국 NCSC 역시 공개된 결과를 검토하고 현재 배포된 ML-KEM과 ML-DSA에 대한 전환 권고를 유지했다. [CIRG 초기 평가](https://cirg.org/statements/1/) · [영국 NCSC 평가](https://www.ncsc.gov.uk/news/ncsc-statement-on-recent-post-quantum-cryptography-research)

## 4. 비트코인에서 공개키가 보이는 시점

비트코인의 UTXO는 이전 거래에서 만들어졌으며 아직 쓰이지 않은 출력이다. 각 출력에는 자금을 쓸 수 있는 조건이 붙는다. 공격 가능성을 평가할 때는 사용한 주소 형식뿐 아니라, 그 조건에 쓰이는 공개키가 이미 원장이나 다른 경로에 드러났는지도 확인해야 한다.

| 출력 유형 | 공개키 노출의 예 | 전환 시 검토할 지점 |
|---|---|---|
| P2PK, 공개키로 직접 지불 | 출력 자체에 공개키가 들어 있다 | 자금을 옮기기 전까지 그 공개키가 지속적으로 노출된다 |
| P2PKH·P2WPKH, 공개키 해시로 지불 | 이전 거래에서 같은 키를 사용한 적이 없다면, 지출할 때까지 원장에는 해당 공개키의 해시가 표시된다 | 주소 재사용, 공개키의 별도 노출, 승인 전 대기 구간을 고려해야 한다 |
| P2TR, Taproot 출력 | 생성 시 32바이트 타원곡선 출력 키가 원장에 기록된다 | 지출 경로를 고를 때의 편의와 출력 키의 장기 노출을 함께 고려해야 한다 |

Bitcoin 노드는 정해진 지출 조건을 만족하는지를 확인한다. 미래에 공개키로부터 대응하는 개인키를 복원할 수 있게 되면, 기존 규칙으로는 원래 소유자의 서명과 같은 개인키로 만든 위조 서명을 구별할 근거가 없다. 반면 비트코인 거래 서명에 쓰이는 문제는 타원곡선 이산로그이며, Anthropic의 이번 격자 결과가 겨냥하는 문제와 수학적 기반이 다르다. [BIP 340](https://github.com/bitcoin/bips/blob/master/bip-0340.mediawiki) · [BIP 360](https://bitcoin.org/bip/360/) · [Coinbase의 기술 검토](https://www.coinbase.com/blog/what-antropics-quantum-research-means-for-crypto)

```mermaid
flowchart LR
    A["거래 출력이 만들어짐"] --> B{"지출에 쓰일 공개키가 이미 알려졌는가"}
    B -->|공개키 노출| C["미사용 출력이 남아 있는 동안 장기 노출"]
    B -->|해시만 공개| D["지출 거래가 전파될 때 공개키가 드러날 수 있음"]
    C --> E["양자내성 출력과 안전한 이전 경로 검토"]
    D --> E
```

## 5. 새 서명을 합의 규칙에 넣기까지

12월 4일 기준 BIP 360과 BIP 361은 모두 초안이다. BIP 360은 지출 조건을 묶은 머클 트리의 루트에 커밋하는 출력 유형(P2MR)을 제안한다. 이 출력은 스크립트 경로로 지출한다. 지출 규칙에 기존 공개키가 포함된다면 승인 전에 노출될 수 있으므로, 짧은 노출까지 보호하려면 별도의 양자내성 서명 검증이 필요하다. BIP 361은 양자내성 출력이 먼저 도입되었다는 조건에서, 기존 서명 사용을 단계적으로 제한하고 구형 출력에 대한 자금 이전을 설계하려는 제안이다. [BIP 360 원문](https://github.com/bitcoin/bips/blob/master/bip-0360.mediawiki) · [BIP 361 원문](https://github.com/bitcoin/bips/blob/master/bip-0361.mediawiki)

전환을 검토하는 주체는 어떤 서명이 안전한지와 함께 다음 비용을 평가해야 한다.

| 전환 항목 | 검토할 비용과 실패 조건 |
|---|---|
| 서명 검증 | 서명·공개키가 커질 때 블록에 들어가는 거래 수, 검증 시간, 노드의 CPU·메모리 부담 |
| 지갑과 수탁 | 서명 장치 및 키 백업 형식, 다중서명 정책, 주소 인식, 출금 승인 절차의 동시 지원 |
| 기존 출력 | 오프라인 보관, 분실, 오래된 지갑 등으로 제때 이전할 수 없는 자금의 처리 |
| 활성화와 이전 | 새 규칙의 활성화 시점, 지갑·거래소의 준비, 이전 거래가 집중될 때의 수수료와 블록 공간 |
| 향후 교체 | 새로 도입한 서명에 약점이 발견될 경우 출력과 지갑을 다시 이전할 수 있는지 |

NIST의 서명 표준은 기술 검토의 출발점이 될 수 있다. 합의 규칙에는 서명 크기, 검증 비용, 기존 UTXO와의 호환성에 맞는 설계가 추가로 필요하다. 거래소가 자체 TLS나 수탁 키 관리 도구를 바꾸는 작업과 네트워크가 새 서명을 허용하는 작업은 의사결정 주체와 배포 경로가 다르다. [Coinbase 비트코인 전환 제안](https://www.coinbase.com/blog/working-together-on-btc-post-quantum-readiness) · [Coinbase 양자내성 출력 및 서명 검토](https://www.coinbase.com/blog/bitcoins-progress-towards-post-quantum-security)

## 6. NSA 권고와 AI 연구 공개가 맞물린 지점

| 공개 시점과 기준 | 확인된 내용 |
|---|---|
| 2026년 11월 16일, CIRG 기록 | Anthropic이 외부 암호학자 여러 명에게 격자 연구 결과를 사전 공유했다 |
| 2026년 11월 30일, 미국시간 | Anthropic 연구와 CIRG 초기 검토가 공개됐다. 초점은 구조화된 격자와 양자 알고리즘이다 |
| 2026년 12월 2일, 미국시간 | NSA는 국가안보시스템 운영·공급 주체에 전환 가속을 요청했고, 미국 정부 합동 성명은 최근 AI 성과가 당장 광범위한 암호 위협을 일으킨다는 평가를 내리지 않았다 |
| 2026년 12월 2일, 공동 성명 표기일 | Amazon, Anthropic, Apple, Google 등 참여 기업이 NIST 표준으로의 전환 가속을 지지했다 |

미국 정부는 관련 발견을 알린 기업이나 구체적인 암호 기술을 합동 성명에서 특정하지 않았다. Anthropic의 공개 논문과 NSA가 언급한 발견의 연결은 공개된 문서만으로 확인할 수 없다. 주말에 퍼진 RSA-2048 소문 역시 독립적인 실증이 필요한 별개 주장이다. [CIRG 초기 평가](https://cirg.org/statements/1/) · [미국 정부 합동 성명](https://www.whitehouse.gov/wp-content/uploads/2026/12/Encryption-Statement.pdf#page=1) · [기술 기업 합동 성명](https://www.anthropic.com/news/joint-statement-post-quantum-cryptography) · [Coinbase의 RSA 소문 평가](https://www.coinbase.com/en-ca/blog/ai-and-cryptography-what-we-know-and-how-we-protect-client-assets)

NSA는 국가안보시스템(NSS)의 공개키 암호 의존성 목록을 만들고, 장기 기밀을 처리하거나 교체에 시간이 걸리는 시스템에 우선순위를 두라고 권고한다. 특히 장비가 켜질 때 펌웨어에 찍힌 서명을 검증하는 **신뢰의 뿌리**는 하드웨어에 고정된 경우가 있어 구매 단계부터 확인해야 한다. CNSA 2.0의 격자 기반 기본 조합은 키 설정의 ML-KEM-1024와 범용 서명의 ML-DSA-87이다. 해당 정책은 2027년 1월 1일부터 신규 NSS 조달에 CNSA 2.0을 요구한다. 지원할 수 없는 기존 장비와 서비스는 별도의 예외를 승인받은 경우를 제외하고 2030년 12월 31일까지 퇴출하는 일정이다. [NSA 보도자료](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/) · [NSA CNSA 2.0 FAQ, 알고리즘](https://media.defense.gov/2022/Sep/07/2003071836/-1/-1/0/CSI_CNSA_2.0_FAQ_.PDF#page=7) · [NSA CNSA 2.0 FAQ, 전환 일정](https://media.defense.gov/2022/Sep/07/2003071836/-1/-1/1/CSI_CNSA_2.0_FAQ_.PDF#page=17)

민간 통신의 적용 사례는 점진적이다. Chrome은 표준 ML-KEM을 X25519와 결합한 하이브리드 TLS 키 설정을 도입했고, Signal은 ML-KEM을 활용해 메시지 대화의 공유 비밀을 갱신하는 프로토콜을 공개했다. 전환을 설계할 때는 프로토콜 호환성, 어떤 알고리즘이 실제로 협상됐는지, 키와 서명의 크기, 공급업체의 업데이트 수명을 함께 살펴야 한다. [Chrome 팀의 ML-KEM 도입 설명](https://security.googleblog.com/2024/09/a-new-path-for-kyber-on-web.html) · [Signal의 SPQR 설명](https://signal.org/blog/spqr/)

사전 공유는 독립 검토자가 수학적 주장과 실사용 위험을 구분할 시간을 준다. 이번 사례에서 CIRG는 공개 평가에 실제 표준을 대상으로 한 비용 추정과 권고를 함께 제시했다. 이후 판단을 바꿀 증거는 현재 매개변수에서 기존 공격보다 낮아진 비용, 이를 독립적으로 재현한 검증, 실제 하드웨어 요구량의 변화다. 비트코인에서는 이 연구 지표와 별개로 출력 형식, 서명 검증, 자금 이전 경로의 합의와 실제 배포 진행을 관찰할 수 있다. [CIRG 초기 평가](https://cirg.org/statements/1/) · [비트코인 개선 제안 목록](https://github.com/bitcoin/bips)

## 참고 링크

- [안될과학 Unrealscience, 비트코인 급락과 NSA의 양자내성암호 전환 권고](https://www.youtube.com/watch?v=Tw7eQmrOQlE)
- [Anthropic, 격자 암호 논문 네 편과 Lean 4 형식화](https://raw.githubusercontent.com/anthropics/formal-math/main/lattices/README.md)
- [CIRG, Anthropic 격자 연구의 독립 초기 평가](https://cirg.org/statements/1/)
- [미국 정부, 암호 및 사이버 보안 역량에 관한 합동 성명](https://www.whitehouse.gov/wp-content/uploads/2026/12/Encryption-Statement.pdf#page=1)
- [NIST, 양자내성암호 표준 모음](https://csrc.nist.gov/Projects/Post-Quantum-Cryptography)
- [NSA, 양자내성암호 기술 권고와 CNSA 2.0 자료 허브](https://www.nsa.gov/Cybersecurity/Post-Quantum-Cryptography-Resource-Hub/)
- [Bitcoin BIP 360, Pay-to-Merkle-Root](https://github.com/bitcoin/bips/blob/master/bip-0360.mediawiki)
- [Bitcoin BIP 361, Post Quantum Migration and Legacy Signature Sunset](https://github.com/bitcoin/bips/blob/master/bip-0361.mediawiki)
