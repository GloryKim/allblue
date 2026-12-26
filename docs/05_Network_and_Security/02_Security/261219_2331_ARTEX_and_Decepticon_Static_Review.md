# ARTEX와 Decepticon 검토 보고서

2026년 12월 19일

두 프로젝트의 공개 저장소와 이 Mac의 기본 개발 환경을 확인했다. 두 도구는 자율 침투 테스트를 목적으로 하므로 이번 검토에서는 포크, 설치, 실행을 진행하지 않았다. 로컬 호환성과 정상 동작 여부는 미검증 상태다.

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
