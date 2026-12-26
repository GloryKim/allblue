# ARTEX와 Decepticon 검토 보고서

2026년 12월 19일

두 프로젝트의 공개 저장소와 이 Mac의 기본 개발 환경을 확인했다. 두 도구는 자율 침투 테스트를 목적으로 하므로 이번 검토에서는 포크, 설치, 실행을 진행하지 않았다. 로컬 호환성과 정상 동작 여부는 미검증 상태다.

| 날짜 (KST) | 일어난 일 |
| --- | --- |
| 2025-06-06 | Decepticon 저장소 생성 |
| 2026-10-09 | ARTEX 후속 저장소 생성 |
| 2026-12-16 | Decepticon이 GitHub Trending 스냅샷에서 1위 |
| 2026-12-19 07:59 | 검토에 쓴 ARTEX 커밋 `5265fc1` |
| 2026-12-19 10:18 | 검토에 쓴 Decepticon 커밋 `474de1e` |

## 먼저 알아둘 말

| 용어 | 쉬운 설명 |
| --- | --- |
| 침투 테스트 | 주인의 허락을 받고 시스템의 약한 곳을 찾는 점검. 허락과 범위가 없으면 점검이 아니라 침입이다 |
| 정적 검토 | 프로그램을 실행하지 않고 소스와 설정만 읽는 검토. 설계 의도는 알 수 있지만 실제 동작은 확인하지 못한다 |
| 신뢰 경계 | 믿을 수 있는 영역과 그렇지 않은 영역이 만나는 선. 건물의 출입문에 해당한다 |
| 컨테이너 엔진 소켓 | 컨테이너를 만들고 지우는 관리자 창구. 여기에 접근하는 프로그램은 호스트에 큰 영향을 줄 수 있다 |
| 루프백 주소 | 같은 컴퓨터 안에서만 접속되는 주소 |
| 미들웨어 | 요청과 실행 사이에 끼어 검사하거나 내용을 고치는 중간 단계 |

## 프로젝트

| 프로젝트 | 공개 저장소에서 확인한 내용 |
| --- | --- |
| ARTEX | 자체 호스팅형 AI 자율 침투 테스트 시스템. 기존 ARTEX의 커뮤니티 후속 프로젝트이며 라이선스는 AGPL-3.0이다. [ARTEX GitHub](https://github.com/BaaRai/ARTEX) |
| Decepticon | 자율 레드팀 에이전트. 라이선스는 Apache-2.0이다. Trends MCP가 보관한 2026년 12월 16일 GitHub Trending 스냅샷에서 1위로 확인됐다. [Decepticon GitHub](https://github.com/BitterSecurity/Decepticon) · [12월 16일 트렌딩 기록](https://www.trendsmcp.ai/trending/github-trending-december-16-2026) |

## 로컬 환경

| 항목 | 확인 결과 |
| --- | --- |
| 운영체제 | macOS 14 |
| CPU 아키텍처 | `arm64` |

## 공개 소스 정적 검토

GitHub의 공개 파일을 커밋에 고정해 읽었다. 검토 범위는 콘솔 인증, 비밀정보 저장, 컨테이너 권한, 에이전트 안전장치다. 전체 저장소는 로컬에 복제하지 않았으며, 아래 내용은 해당 커밋의 소스와 설정을 읽은 결과다. [ARTEX `5265fc1`](https://github.com/BaaRai/ARTEX/commit/5265fc1619dff6dcbe8ad6b77ba5f582534f7101) · [Decepticon `474de1e`](https://github.com/BitterSecurity/Decepticon/commit/474de1ecca1bc9fbd3a0e629cdc0e28cd2709f4b)

### ARTEX

- **콘솔 인증.** 보호된 API는 요청의 Bearer 토큰으로 인증한다. 토큰과 서버 측 세션 상태를 함께 확인하며, 비밀번호 버전이나 세션 조회에 실패하면 요청을 거부한다. 비밀번호 초기화 상태를 조회할 수 없는 경우에는 `503`을 반환해 DB 장애가 새 인스턴스 설정 화면으로 이어지는 것을 막는다. [세션 확인](https://github.com/BaaRai/ARTEX/blob/5265fc1619dff6dcbe8ad6b77ba5f582534f7101/server/auth.go#L266-L330) · [요청 인증과 초기화 상태](https://github.com/BaaRai/ARTEX/blob/5265fc1619dff6dcbe8ad6b77ba5f582534f7101/server/auth.go#L723-L835)
- **비밀정보 저장.** 지정된 DB 필드를 Go 표준 라이브러리의 AES-GCM으로 암호화한다. 값마다 무작위 nonce를 쓰고, 필드가 속한 테이블·컬럼 또는 설정 키를 인증 데이터에 포함한다. 암호화된 값의 인증에 실패하면 오류를 반환한다. 이전 버전의 평문 데이터는 호환 경로에서 읽을 수 있으므로 기존 DB의 전환 여부는 별도 확인 항목이다. [암호화와 읽기 호환 코드](https://github.com/BaaRai/ARTEX/blob/5265fc1619dff6dcbe8ad6b77ba5f582534f7101/db/secrets.go#L154-L274)
- **실행 격리.** 관리 서버에 키 디렉터리를 연결하고, 컨테이너 엔진 소켓은 내부 네트워크의 별도 runner에 연결한다. 기본 Compose 설정은 작업 컨테이너 격리를 요구한다. runner의 컨테이너 권한을 줄여도 엔진 소켓이 부여하는 권한은 남으므로 runner는 권한 경계에서 중요한 구성 요소다. [관리 서버와 runner 설정](https://github.com/BaaRai/ARTEX/blob/5265fc1619dff6dcbe8ad6b77ba5f582534f7101/docker-compose.yml#L128-L188)

#### 저장 위치까지 묶는 암호화가 막는 것

AES-GCM은 내용을 숨기는 동시에 바뀌었는지도 검사한다. 여기에 "어느 테이블의 어느 칸"인지를 인증 데이터로 넣으면, 암호문을 다른 칸에 복사해 붙이는 일도 막을 수 있다. 다음은 이 원리를 보여 주는 독립 예제이며 ARTEX의 코드가 아니다.

```js
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const key = randomBytes(32); // 예제용 임시 키

function seal(text, place) {
  const nonce = randomBytes(12); // 값마다 새로 만든다
  const c = createCipheriv("aes-256-gcm", key, nonce);
  c.setAAD(Buffer.from(place)); // 저장 위치를 인증 데이터로 묶는다
  const body = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return { nonce, body, tag: c.getAuthTag() };
}

function open({ nonce, body, tag }, place) {
  try {
    const d = createDecipheriv("aes-256-gcm", key, nonce, { authTagLength: 16 });
    d.setAAD(Buffer.from(place));
    d.setAuthTag(tag);
    return Buffer.concat([d.update(body), d.final()]).toString("utf8");
  } catch {
    return "거부";
  }
}

const saved = seal("example-value", "models.api_key");
const changed = { ...saved, body: Buffer.from(saved.body) };
changed.body[0] ^= 1;

console.log("같은 위치:", open(saved, "models.api_key"));
console.log("다른 칸으로 옮김:", open(saved, "users.nickname"));
console.log("1비트 변경:", open(changed, "models.api_key"));
```

```text
같은 위치: example-value
다른 칸으로 옮김: 거부
1비트 변경: 거부
```

이 방식은 DB만 유출되거나 변조된 경우에 도움이 된다. 키 디렉터리까지 읽을 수 있는 사람에게는 효과가 없으므로 **DB 백업과 키를 같은 곳에 보관하지 않는 것**이 중요하다.

### Decepticon

- **미들웨어 안전장치.** 역할별로 미들웨어를 조립하고, 공통 구성에서 도구 출력에 신뢰할 수 없는 데이터라는 표시를 붙인다. 기본 조립 경로는 플러그인이 안전 관련 미들웨어나 도구를 교체·제거하려는 경우 오류를 반환한다. 출력의 신뢰도 표시와 실제 실행 권한은 각각 다른 계층에서 처리한다. [공통 미들웨어](https://github.com/BitterSecurity/Decepticon/blob/474de1ecca1bc9fbd3a0e629cdc0e28cd2709f4b/packages/decepticon-core/decepticon_core/contracts/slots.py#L144-L175) · [안전장치 검사](https://github.com/BitterSecurity/Decepticon/blob/474de1ecca1bc9fbd3a0e629cdc0e28cd2709f4b/packages/decepticon/decepticon/agents/build.py#L311-L350)
- **운영자 승인.** 승인 미들웨어는 기본적으로 비활성 상태다. 활성 상태에서는 규칙에 해당하는 요청만 승인 대상으로 삼고, 응답 시간이 초과되면 해당 규칙에 정의된 처리를 따른다. 소스에 승인 기능이 있어도 실행 중 어떤 동작에 승인이 필요한지는 정책이 결정한다. [승인 기능 초기화](https://github.com/BitterSecurity/Decepticon/blob/474de1ecca1bc9fbd3a0e629cdc0e28cd2709f4b/packages/decepticon/decepticon/agents/middleware_slots.py#L469-L492) · [승인 처리](https://github.com/BitterSecurity/Decepticon/blob/474de1ecca1bc9fbd3a0e629cdc0e28cd2709f4b/packages/decepticon/decepticon/middleware/hitl.py#L390-L479)
- **서비스 경계와 자격증명.** Compose의 모델 프록시와 에이전트 API는 호스트의 루프백 주소에 바인딩된다. 명령 실행용 컨테이너에는 권한 상승 차단과 메모리 한도가 지정되어 있다. OAuth 파일은 설정된 경우 LangGraph 컨테이너에 읽기 전용으로 연결된다. 읽기 전용 연결은 파일 변경을 제한하며, 해당 컨테이너는 여전히 자격증명을 읽을 수 있는 신뢰 영역이다. [모델 프록시](https://github.com/BitterSecurity/Decepticon/blob/474de1ecca1bc9fbd3a0e629cdc0e28cd2709f4b/docker-compose.yml#L30-L38) · [컨테이너 권한](https://github.com/BitterSecurity/Decepticon/blob/474de1ecca1bc9fbd3a0e629cdc0e28cd2709f4b/docker-compose.yml#L227-L255) · [API와 OAuth 마운트](https://github.com/BitterSecurity/Decepticon/blob/474de1ecca1bc9fbd3a0e629cdc0e28cd2709f4b/docker-compose.yml#L454-L506)

```mermaid
flowchart LR
  subgraph artex["ARTEX"]
    u1["콘솔 사용자"] -->|"Bearer 토큰 + 서버 세션 확인"| adm["관리 서버"]
    adm --> db[("DB<br/>지정 필드 AES-GCM 암호화")]
    adm -->|"내부 네트워크"| run["runner"]
    run -->|"컨테이너 엔진 소켓"| job["작업 컨테이너"]
  end
  subgraph dec["Decepticon"]
    u2["운영자"] -.->|"승인 미들웨어<br/>기본 비활성"| api["에이전트 API<br/>루프백 바인딩"]
    api --> mw["미들웨어<br/>도구 출력에 신뢰 불가 표시"]
    mw --> exec["명령 실행 컨테이너<br/>권한 상승 차단 · 메모리 한도"]
    oauth["OAuth 파일"] -.->|"읽기 전용 연결"| lg["LangGraph 컨테이너"]
  end
```

두 프로젝트에서 확인한 통제를 한 그림으로 나타냈다. ARTEX는 runner가 쥔 컨테이너 엔진 소켓, Decepticon은 승인 정책과 OAuth 파일을 읽는 컨테이너가 권한 경계의 중심이다.

검토에서 확인한 주요 신뢰 경계는 ARTEX의 컨테이너 엔진 접근 권한과 Decepticon의 승인 정책 및 OAuth 파일 접근 권한이다. 이 Mac에서의 정책 강제, 컨테이너 격리, 실제 요청 인증 동작은 실행 검증을 하지 않았다.

## 도입을 검토하는 팀의 확인표

앞의 소스 검토에서 나온 신뢰 경계를 운영자가 확인할 질문으로 옮겼다.

| 확인할 것 | 이유 | 대상 |
| --- | --- | --- |
| 점검 대상의 소유자가 범위와 기간을 문서로 승인했는가 | 도구의 기능과 별개로 권한의 근거가 필요하다 | 둘 다 |
| 업무망과 분리된 전용 장비에서 실행하는가 | 컨테이너 격리가 실패했을 때의 피해를 줄인다 | 둘 다 |
| runner가 접근하는 컨테이너 엔진을 다른 서비스와 함께 쓰지 않는가 | 엔진 소켓의 권한은 runner의 권한을 줄여도 남는다 | ARTEX |
| 이전 버전에서 넘어온 평문 값이 DB에 남아 있지 않은가 | 호환 경로가 평문을 읽을 수 있다 | ARTEX |
| 승인 기능을 켰고, 시간 초과 때 거부하도록 정했는가 | 기본값은 비활성이며 시간 초과 처리는 규칙마다 다르다 | Decepticon |
| 연결한 OAuth 계정의 권한이 최소한인가 | 읽기 전용 연결도 자격증명을 읽는 일은 막지 못한다 | Decepticon |
| 기록을 도구 바깥에 따로 보관하는가 | 문제가 생겼을 때 도구의 자체 기록만 믿지 않기 위해서다 | 둘 다 |

도구 출력에 "신뢰할 수 없음" 표시를 붙이는 방식은 모델이 주의하도록 돕지만 실행을 막는 장치는 아니다. 점검 대상이 돌려준 글에 지시문이 섞여 있을 수 있으므로, 실제 차단은 권한과 네트워크 설정에서 이루어져야 한다. 승인 권한과 보고서 증거를 다루는 방법은 [ARTEX의 권한과 증거를 다룬 글](261009_0614_ARTEX_Defensive_Risk_and_Evidence_Review.md)에 이어진다.

## 검토의 한계

- 두 커밋 시점의 일부 파일만 읽었다. 이후 변경은 반영하지 않았다.
- 소스에 통제가 있다는 사실은 그 통제가 우회되지 않는다는 뜻이 아니다.
- 의존성의 취약점, 배포 이미지, 성능과 탐지 품질은 검토하지 않았다.
- 실행한 코드는 본문의 암호화 원리 예제뿐이다.

## 참고

- [ARTEX 저장소](https://github.com/BaaRai/ARTEX)
- [Decepticon 저장소](https://github.com/BitterSecurity/Decepticon)
- [OWASP LLM06:2025 Excessive Agency](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/)
- [NIST SP 800-38D, GCM 권고](https://csrc.nist.gov/pubs/sp/800/38/d/final)
- [Node.js Crypto 문서](https://nodejs.org/api/crypto.html)
