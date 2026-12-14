# allblue AWS 구축·운영 통합 보고서

최종 확인일은 **2026-12-14 17:18 KST**입니다. 크롬의 공개 사이트와 AWS Settings를 확인하고, 시드니·서울 콘솔에서 AWS 리소스 및 배포 상태를 다시 조회했습니다.

## 운영 요약

| 항목 | 확인한 상태 |
| --- | --- |
| 공개 홈페이지 | [allblue 문서 사이트](https://d5g8xqucumtpg.cloudfront.net/) |
| 운영 환경 | 시드니 `ap-southeast-2`의 AWS 프로젝트 `New Project` |
| 서버 | EC2 `t3a.nano` 1대, 암호화된 `gp3` 8 GiB, 스왑 1.5 GiB |
| 공개 콘텐츠 | `GloryKim/allblue`의 `main/docs`를 비공개 `GloryKim/typeboard` 앱으로 렌더링·검색 |
| 배포 | CodePipeline `allblue`의 첫 실행 성공. `allblue/main`의 `docs/**` 변경에 맞춰 후속 배포하도록 설정 |
| 요금 | 프로젝트 월 세전 상한 **$20**. 하루 방문 50회와 하루 배포 1회 기준 월 **약 $10.50~$10.60** 예상 |
| 서울 리전 | 이 서비스의 준비 스택과 연결을 제거했고, 조회 시 VPC·게이트웨이·서브넷·EBS·공인 IPv4가 모두 0개 |
| 키 노출 점검 | 확인 범위에서 실제 운영용 장기 AWS 키 노출 증거 0건. 저장소와 감사 로그의 점검 범위는 보안 보고서에 기재 |

## 목차

1. [AWS 운영 구성](#aws-운영-구성)
2. [자동 배포와 운영 절차](#자동-배포와-운영-절차)
3. [요금과 지출 상한](#요금과-지출-상한)
4. [보안 점검](#보안-점검)
5. [최종 검증과 작업 기록](#최종-검증과-작업-기록)

요금 현황은 [AWS Settings의 Billing](https://settings.aws.com/billing)에서 `Cost by project`의 `New Project` 행을 확인할 수 있습니다.

## AWS 운영 구성

확인 기준일은 **2026-12-14 KST**입니다. 공개 사이트는 [allblue CloudFront 주소](https://d5g8xqucumtpg.cloudfront.net/)에서 운영합니다.

### 계정 및 리전

| 위치 | 역할과 상태 |
| --- | --- |
| 시드니 `ap-southeast-2` | AWS 프로젝트 `New Project`의 운영 리전. EC2, EBS, 아티팩트 버킷, CodeBuild, CodePipeline, CodeConnections를 배치했습니다. |
| CloudFront | 전 세계 엣지에서 공개 HTTPS를 처리합니다. 배포 구성은 시드니 프로젝트의 `allblue-edge` 스택에서 관리합니다. |
| 서울 `ap-northeast-2` | 초기 준비에 사용한 별도 AWS 계정의 리전입니다. 미실행 스택과 해당 계정의 GitHub 연결을 삭제했고, 연결된 운영 리소스가 비어 있던 기본 VPC 구성 요소를 정리했습니다. |

| CloudFormation 스택 | 담당 리소스 | 확인 결과 |
| --- | --- | --- |
| `allblue-typeboard` | EC2 런치 템플릿·인스턴스·보안 그룹·IPv4, 배포 역할과 파이프라인 | `UPDATE_COMPLETE` |
| `allblue-edge` | 공개 CloudFront 배포 | `CREATE_COMPLETE` |

### 방문자 요청 흐름

```mermaid
flowchart LR
    Viewer[방문자] -->|HTTPS| Edge[CloudFront]
    Edge -->|HTTP 3000| Proxy[시드니 EC2의 Nginx]
    Proxy -->|127.0.0.1:3001| App[Typeboard]
    App --> Docs[배포된 allblue Markdown 및 검색 색인]
```

CloudFront는 기본 `cloudfront.net` 인증서를 사용하고 HTTP 요청을 HTTPS로 이동시킵니다. IPv6와 HTTP/2·HTTP/3가 켜져 있습니다. CloudFront에서 EC2까지의 오리진 구간은 HTTP 3000이며, EC2 보안 그룹은 CloudFront 오리진용 AWS 관리형 IP 접두사 목록에서 오는 요청을 받습니다. Nginx는 같은 인스턴스의 루프백에서 대기하는 Typeboard로 연결합니다.

`Managed-CachingDisabled` 정책을 사용합니다. 정상 배포 이후 새 문서를 제공하기 위한 CloudFront 캐시 무효화 작업이 따로 필요 없는 구성입니다. 방문자 요청이 오리진에 도달하는 비중이 높으므로, 문서나 방문량이 늘면 EC2의 CPU와 메모리 여유를 함께 확인하는 편이 정확합니다. [CloudFront 오리진 요청과 캐싱 동작](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/RequestAndResponseBehaviorCustomOrigin.html)

### EC2와 애플리케이션

| 항목 | 적용값 |
| --- | --- |
| 실행 환경 | Amazon Linux 2023, x86-64 `t3a.nano` 1대, 실행 중 |
| CPU 크레딧 | `standard` |
| 루트 볼륨 | EBS `gp3` 8 GiB, 암호화 활성 |
| 스왑 | 같은 암호화 볼륨의 `/var/swap.allblue` 1.5 GiB. `/etc/fstab`을 통해 재시작 후 활성화하도록 했습니다. |
| 오리진 주소 | Elastic IP 1개를 EC2에 연결 |
| 운영 접속 | AWS Systems Manager 관리 노드 `Online`, IMDSv2 토큰 필수 |
| 서비스 | `nginx.service`, `typeboard.service` |
| Typeboard 실행 파일 | `/opt/typeboard/current/bun-report` |
| 앱 문서 루트 | `/opt/typeboard/current/docs` |
| 현재 배포 | `/opt/typeboard/current` 심볼릭 링크가 `/opt/typeboard/releases/`의 릴리스를 가리킵니다. |

Typeboard는 Rust와 Topcoat 기반으로 Markdown을 렌더링하고, 시작할 때 문서 검색 색인을 만듭니다. 첫 운영 색인에는 문서 **189개**가 포함됐습니다. 공개 사이트는 홈, 주제별 문서 탐색, 한국어 문서 본문, 검색 UI, 검색 API를 제공합니다.

운영 인스턴스는 한 대입니다. 인스턴스 중지, 앱 재시작 또는 프로젝트 지출 상한 도달 시 공개 응답이 잠시 중단될 수 있습니다. 관리 경로와 작업 흐름은 [자동 배포와 운영 절차](#자동-배포와-운영-절차)에 정리했습니다.

## 자동 배포와 운영 절차

시드니 `ap-southeast-2`의 CodePipeline `allblue`는 **V2 · QUEUED**로 설정했습니다. 여러 실행이 들어오면 차례대로 처리합니다.

### GitHub 연결과 실행 조건

| 소스 액션 | 저장소 | 브랜치 | 실행을 시작하는 변경 |
| --- | --- | --- | --- |
| `TypeboardSource` | `GloryKim/typeboard` | `main` | 파일 경로에 관계없이 `main` 푸시 |
| `AllblueSource` | `GloryKim/allblue` | `main` | `main`에 푸시된 `docs/**` 변경 |

AWS Connector for GitHub의 저장소 접근 범위는 이 두 저장소입니다. 시드니 프로젝트의 AWS CodeConnections를 사용합니다. `AllblueSource`에서 가져온 소스의 `docs/`를 릴리스의 문서 디렉터리에 복사하며, `typeboard`는 앱 빌드 입력으로 사용합니다. `allblue`의 `docs/` 안에서 심볼릭 링크나 특수 파일이 발견되면 빌드를 중단하도록 구성했습니다. [CodePipeline 브랜치·경로 필터](https://docs.aws.amazon.com/codepipeline/latest/userguide/pipelines-triggers.html)

2026-12-14 17:18 KST에 두 트리거가 AWS에 등록된 것을 확인했습니다. 조회된 첫 실행의 시작 사유는 `CreatePipeline`이었으며 성공 상태입니다. 설정 후 실제 `allblue/main`의 `docs/**` 푸시로 시작된 실행은 아직 관찰되지 않았습니다.

### 배포 단계

1. **소스 가져오기**. CodeConnections가 두 소스를 ZIP으로 넘깁니다. 각 소스 커밋 ID를 빌드에 함께 전달합니다.
2. **빌드 및 테스트**. CodeBuild `allblue-typeboard`는 Amazon Linux 2023의 `BUILD_GENERAL1_SMALL`을 사용합니다. Rust 릴리스 빌드와 테스트를 실행하고 Topcoat 0.10.0 CLI로 에셋을 생성합니다. 임시 앱을 실행해 홈과 검색 API가 응답하는지 확인합니다. 빌드 제한 시간은 30분입니다.
3. **릴리스 패키징**. 빌드 결과에 `bun-report`, `assets/`, `allblue/docs/` 및 커밋 기록을 담습니다. 배포용 아티팩트에 설치 스크립트, `deployspec.yaml`, 서비스 설정, Nginx 설정을 포함합니다.
4. **EC2 설치**. CodePipeline의 EC2 액션 `InstallOnTypeboard`가 Systems Manager를 통해 `Application=allblue-typeboard` 인스턴스에 설치합니다. 설치 스크립트는 새 릴리스 디렉터리를 만들고, Nginx 설정을 검사한 다음 `current` 링크를 전환하고 Typeboard를 재시작합니다. [CodePipeline EC2 배포 액션](https://docs.aws.amazon.com/codepipeline/latest/userguide/action-reference-EC2Deploy.html)
5. **설치 확인 및 복구**. 설치 스크립트가 로컬 HTTP 응답을 확인합니다. 새 릴리스가 응답하지 않으면 이전 릴리스가 있는 경우 링크를 되돌리고 서비스를 재시작합니다. 성공한 설치는 현재 릴리스와 직전 릴리스만 서버에 보존합니다.

### 다음 문서 반영을 확인하는 순서

1. GitHub에서 `allblue/main`에 반영된 문서 경로와 커밋을 확인합니다.
2. 시드니 콘솔에서 **CodePipeline → allblue → History**를 열어 실행이 시작됐는지 확인합니다. 소스 리비전 중 `AllblueSource`가 문서 커밋과 일치해야 합니다.
3. 상태가 `Succeeded`가 되면 [공개 사이트](https://d5g8xqucumtpg.cloudfront.net/)에서 변경 문서와 검색 결과를 확인합니다.

AWS 콘솔에서 확인하기 어려울 때 시드니 프로젝트 CloudShell에서 다음 조회 명령을 사용할 수 있습니다.

```bash
aws codepipeline list-pipeline-executions \
  --region ap-southeast-2 --pipeline-name allblue --max-results 5 \
  --query 'pipelineExecutionSummaries[].[status,trigger.triggerType,lastUpdateTime]' \
  --output table

aws codepipeline list-action-executions \
  --region ap-southeast-2 --pipeline-name allblue --max-results 8 \
  --query 'actionExecutionDetails[].[stageName,actionName,status]' \
  --output table
```

### 실패 지점에 따른 운영 경로

| 상황 | 우선 확인할 곳 |
| --- | --- |
| 문서 푸시 후 실행 기록이 비어 있음 | `main` 및 `docs/**`에 해당하는지 확인하고, CodeConnections 연결이 `Available`인지 확인합니다. |
| 빌드 실패 | CodeBuild `allblue-typeboard`와 CloudWatch `/aws/codebuild/allblue-typeboard`에서 테스트·빌드·에셋 패키징 결과를 확인합니다. |
| 설치 실패 | CloudWatch `/aws/codepipeline/allblue`와 Systems Manager 명령 상태를 확인합니다. 빌드가 성공한 경우 원인을 해결하고 실패한 `Deploy` 액션을 재시도할 수 있습니다. [실패 단계 재시도](https://docs.aws.amazon.com/codepipeline/latest/userguide/stage-retry.html) |
| 공개 주소에서 `502` 또는 `504` | Systems Manager에서 인스턴스 `Online` 여부를 확인하고 `nginx` 및 `typeboard` 서비스 상태와 로컬 HTTP 응답을 확인합니다. |
| 공개 주소에서 `429` | Nginx의 IP별 요청 속도 제한이 적용된 상태입니다. 검증 IP에서 요청 속도를 낮추고 다시 확인합니다. |

S3 배포 아티팩트와 CodeBuild·CodePipeline CloudWatch 로그의 보존 기간은 **14일**입니다. 이전 릴리스 또는 오래된 실행을 확인할 때 이 기간을 기준으로 삼습니다.

## 요금과 지출 상한

통화는 **미국 달러(USD)**입니다. 2026-12-14 17:18 KST 전후에 AWS Settings의 Billing을 새로고침해 프로젝트 상태를 확인했습니다. 월 요금표는 시드니 단가를 적용한 **세전·크레딧 적용 전 추정치**입니다.

### Billing 화면에서 확인한 값

| 항목 | 화면 표시 |
| --- | ---: |
| 프로젝트 | `New Project` |
| `Spend limit` | 월 **$20.00** |
| `Spend progress` | **$0.00 / $20.00** |
| `Month-to-date` | **$0.00** |
| 사용 가능 크레딧 | **$120.00** |

[AWS Settings Billing](https://settings.aws.com/billing)에서 **Cost by project → New Project** 행을 보면 됩니다. 서비스별 비용은 같은 행의 **Inspect costs → View**를 열어 확인합니다. 요금 화면은 일정 주기로 갱신되므로, 위의 `$0.00`은 해당 조회 시점에 화면에 반영된 숫자입니다. [AWS 프로젝트 요금 조회 안내](https://docs.aws.amazon.com/accounts/latest/reference/view-billing-information.html)

### 시드니 예상 월 요금

가정은 **서버 월 730시간 가동, 하루 방문 50회, 하루 배포 1회, 월 배포 30회**입니다. 첫 성공 실행의 CodeBuild는 약 10분, CodePipeline은 소스 두 액션 1분씩·빌드 액션 11분·성공한 설치 액션 3분으로 분 단위 올림을 적용하면 합계 16분이었습니다. 초기 복구에 따른 실패 실행과 임시 CPU 크레딧 사용은 월 반복 가정에서 제외했습니다.

| 항목 | 계산 | 월 예상 |
| --- | --- | ---: |
| EC2 `t3a.nano` | $0.0059/시간 × 730시간 | $4.31 |
| EBS `gp3` 8 GiB | $0.096/GB·월 × 8 | $0.77 |
| Elastic IP 1개 | $0.005/시간 × 730시간 | $3.65 |
| **계속 가동 시 고정비** | EC2 + EBS + IPv4 | **$8.73** |
| CodeBuild `general1.small` | (10분 × 30회 − 월 무료 100분) × $0.005 | $1.00 |
| CodePipeline V2 | (16 액션·분 × 30회 − 월 무료 100 액션·분) × $0.002 | $0.76 |
| CloudFront | 월 약 1,500회 방문을 적용하고 사용량형 무료 제공량 이내로 가정 | $0.00 |
| S3·CloudWatch | 빌드 파일 S3 보관 14일과 배포 로그 14일을 반영한 소액 추정 | 약 $0.01~$0.10 |
| **예상 합계** | **세전, 크레딧 적용 전** | **약 $10.50~$10.60** |

EC2·EBS·CodeBuild 단가는 AWS Price List에서 `ap-southeast-2` 기준으로 조회했습니다. CodeBuild와 CodePipeline의 월 무료 제공량은 각 서비스에 별도로 적용되며, 같은 계정의 다른 해당 사용량과 공유됩니다. CloudFront의 사용량 기반 요금제는 월 1 TB 인터넷 전송과 1,000만 HTTP·HTTPS 요청까지 무료 제공량이 있습니다. 전송량이나 크롤링이 가정을 크게 넘으면 사용량 항목이 커질 수 있습니다. [AWS Price List 조회](https://docs.aws.amazon.com/cli/latest/reference/pricing/get-products.html) · [공인 IPv4 가격](https://aws.amazon.com/vpc/pricing/) · [CodeBuild 가격](https://aws.amazon.com/codebuild/pricing/) · [CodePipeline 가격](https://aws.amazon.com/codepipeline/pricing/) · [CloudFront 사용량 요금 FAQ](https://aws.amazon.com/cloudfront/faqs/)

이 가정에서 월 $20 상한까지 약 **$9.40~$9.50**의 여유가 있습니다. 배포 횟수와 빌드 시간이 늘어나면 CodeBuild·CodePipeline 비용이 증가합니다. 서비스에 연결해 둔 IPv4는 AWS가 점유하는 시간으로 청구되므로, EC2를 멈춘 상황에서도 주소 보유량을 비용 확인에 포함해야 합니다. [AWS 공인 IPv4 요금](https://aws.amazon.com/vpc/pricing/)

### $20 상한과 실제 결제

- AWS Settings의 프로젝트 지출 상한은 **월 세전 비용의 상한**입니다. 해당 월의 세전 사용료가 $12이고 적용할 크레딧이 없으면 세전 청구액은 $12입니다. 결제액에는 적용 가능한 크레딧과 세금이 반영됩니다. [AWS 프로젝트 지출 상한 안내](https://docs.aws.amazon.com/accounts/latest/reference/create-spend-limit.html)
- AWS에 집계된 지출이 한도에 도달하면 AWS가 **프로젝트를 일시 중지하고 리소스를 정지**합니다. 이 경우 사이트와 배포가 중단될 수 있습니다. 요청 단위 제어는 사이트의 Nginx 속도 제한이 담당합니다. [AWS 한도 도달 시 동작](https://docs.aws.amazon.com/accounts/latest/reference/create-spend-limit.html#what-happens-if-you-reach-your-limit)
- 초기 설정 때 조기 비용 제어는 건너뛰고 프로젝트 지출 상한을 적용했습니다. AWS 안내에 따르면 프로젝트를 재활성화한 뒤 일부 리소스는 수동 재시작이 필요할 수 있습니다. 중지 후 90일 동안 조치가 없으면 프로젝트 데이터가 영구 삭제될 수 있습니다. [AWS 프로젝트 중지 및 재활성화](https://docs.aws.amazon.com/accounts/latest/reference/create-spend-limit.html#what-happens-if-you-reach-your-limit)

## 보안 점검

2026-12-14에 운영 키 노출과 실제 배포 구성의 공개 범위를 점검했습니다. **검사한 범위에서 운영에 쓰이는 장기 AWS 키의 노출 증거는 0건**입니다.

### 검사 범위와 결과

| 검사 범위 | 확인 결과 |
| --- | --- |
| 시드니 IAM | IAM 사용자 0명, 활성·비활성 사용자 액세스 키 각 0개, 루트 액세스 키 0개 |
| CloudTrail 관리 이벤트 | `ap-southeast-2`와 `us-east-1`에서 조회 가능한 최근 이력에 `CreateAccessKey`, `UpdateAccessKey`, `DeleteAccessKey` 각각 0건 |
| 배포 자격증명 | CodePipeline 및 CodeBuild는 IAM 서비스 역할, EC2는 인스턴스 프로파일을 사용합니다. GitHub 소스는 AWS CodeConnections로 가져옵니다. |
| EC2 접속 | SSH 키 페어 연결 0개. IMDSv2 토큰 필수. Systems Manager 관리 노드 `Online`. |
| S3 아티팩트 | 퍼블릭 액세스 차단 설정 4개 활성. 공개 버킷 정책 0개. |
| 공개 `allblue` Git 이력 | 접근 가능한 Git 이력 33개 커밋을 Gitleaks로 검사하고, 탐지 후보의 문맥과 인증서를 대조했습니다. |
| 비공개 `typeboard` | 실제 첫 배포에 사용된 App ZIP 및 확보한 소스 스냅샷을 검사했습니다. |
| 운영 산출물 | 실제 `Release` ZIP 안의 앱과 `release.tar.gz`를 검사했습니다. |
| AWS 로그 | CodeBuild·CodePipeline 로그에서 Gitleaks 탐지 0건 |

CloudTrail 이벤트 기록은 리전별로 최근 90일의 관리 이벤트를 조회할 수 있습니다. 이 점검은 두 리전에서 확인한 키 관리 이벤트에 해당합니다. [IAM 루트 자격증명 점검](https://docs.aws.amazon.com/IAM/latest/UserGuide/id_root-enable-root-access.html) · [CloudTrail 이벤트 기록 범위](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/view-cloudtrail-events.html)

### 공개 이력에서 발견한 항목

- PEM 형식 개인키 **2종**은 짝이 되는 인증서가 모두 `localhost`용이었습니다. 한 종의 인증서는 점검 시점에 만료된 상태였습니다. 이 블록은 공개 이력의 `allblue.ts`와 과거 Bun 실습 문서에서 확인했습니다. 공개 HTTPS는 CloudFront 기본 인증서를 사용하고, 운영 사이트의 `/files/allblue.ts`는 테스트 시 HTTP `404`였습니다.
- 일반 비밀값 후보 3종은 Bun 비밀번호 해시 실습, Rust HTTP 클라이언트의 `httpbin.org/bearer` 예제, 개인정보 가이드의 하드코딩 예제에 해당했습니다. DB 접속 문자열 후보도 로컬 주소나 실습용 서비스 이름을 가리켰습니다.
- 운영 패키지의 JavaScript에서 탐지된 후보 1종은 Mermaid 12.2.0 파일에 있었습니다. 배포 파일과 공식 npm 패키지 파일의 SHA-256이 일치했고, 같은 코드 조각이 원본에도 있음을 확인했습니다. [Mermaid npm 패키지](https://www.npmjs.com/package/mermaid/v/12.2.0) · [Gitleaks](https://github.com/gitleaks/gitleaks)

### 외부 요청과 공개 범위

| 층 | 구성 |
| --- | --- |
| 방문자 측 HTTPS | CloudFront 기본 인증서와 HTTP → HTTPS 이동 정책 |
| EC2 오리진 | HTTP 3000. EC2 인바운드는 CloudFront 오리진용 AWS 관리형 IP 접두사 목록으로 허용합니다. |
| 앱 | Nginx가 `127.0.0.1:3001`으로 전달. Typeboard 서비스는 `DynamicUser`, `NoNewPrivileges` 및 읽기 중심의 systemd 보호 설정을 사용합니다. |
| 요청 속도 | 오리진 Nginx가 방문 IP당 분당 40개, 버스트 30으로 제한하고 초과분에 HTTP `429`를 반환합니다. 40건의 앞선 테스트에서는 `200` 31건, `429` 9건이었습니다. |
| 크롤러 정책 | `/robots.txt`의 `GPTBot`, `ClaudeBot`, `Google-Extended`에 `Disallow: /`를 지정했습니다. `robots.txt`는 크롤러가 준수하는 수집 정책입니다. |
| AWS WAF | 연결 0개. 운영 요청 제한 설정 위치는 Nginx입니다. |

### 점검 범위의 한계

비공개 `typeboard`에서 GitHub의 Secret scanning 경보 화면을 조회할 수 없었습니다. 실제 운영 빌드 입력은 검사했으며, GitHub에 표시된 과거 **167개 커밋 전체는 미검사**입니다. 공개 이력 검사는 조회 가능한 Git 참조, AWS 로그 검사는 당시 보존된 레코드를 대상으로 했습니다. 현재 운영 설정과 공개 이력의 예제 키는 위의 근거에 따라 분류했으며, 이 보고서에는 자격증명 원문을 담지 않았습니다. [GitHub Secret scanning 경보 안내](https://docs.github.com/en/code-security/concepts/secret-security/about-alerts)

## 최종 검증과 작업 기록

최종 점검은 **2026-12-14 17:18 KST** 시드니 CloudShell 조회를 기준으로 하고, 크롬의 공개 URL·Billing·서울 콘솔 점검을 함께 반영했습니다.

### 최종 확인표

| 항목 | 확인 방법 | 결과 |
| --- | --- | --- |
| 공개 홈페이지 | 크롬에서 [allblue 홈](https://d5g8xqucumtpg.cloudfront.net/) 열기 및 HTTPS 조회 | 제목·탐색 메뉴 표시, HTTP `200` |
| 한국어 검색 | 크롬의 `문서 검색`에 `Bun이란?` 입력 후 결과 선택 | 결과 1건, `1. Bun 소개` 문서로 이동 |
| 문서 페이지 | [Bun 소개](https://d5g8xqucumtpg.cloudfront.net/docs/Bun/Guide/01_Introduction_to_Bun) 열기 | 문서 제목과 한국어 본문 표시, HTTP `200` |
| 검색 API | `/api/search`에 같은 문구로 요청 | HTTP `200`, 결과 1건 |
| 크롤러 정책 | [robots.txt](https://d5g8xqucumtpg.cloudfront.net/robots.txt) 조회 | HTTP `200`, 세 크롤러에 `Disallow: /` |
| 운영 서버 | 시드니 EC2·Systems Manager 조회 | `running`, `t3a.nano`, `Online`, CPU `standard`, 암호화된 `gp3` 8 GiB |
| 운영 스택 | 시드니 CloudFormation 조회 | `allblue-typeboard` `UPDATE_COMPLETE`, `allblue-edge` `CREATE_COMPLETE` |
| CI/CD | 시드니 CodePipeline History 및 트리거 조회 | 첫 실행 `Succeeded`. `allblue/main:docs/**`와 `typeboard/main` 트리거 확인 |
| 프로젝트 요금 | AWS Settings에서 Billing 새로고침 | 프로젝트 `New Project`의 월 상한 `$20.00`, 당시 사용 표시 `$0.00`, 사용 가능 크레딧 `$120.00` |
| 서울 정리 | 서울 리전 콘솔 및 CLI 재조회 | VPC·인터넷 게이트웨이·서브넷·EBS·공인 IPv4 및 이 사이트의 스택·연결 모두 0개 |

### 최초 배포 기록

| 기록 | 값 |
| --- | --- |
| 실행 시작 | 2026-12-14 **15:56:25 KST**, `CreatePipeline` |
| 최종 성공 | 2026-12-14 **16:25:21 KST**, `Succeeded` |
| 앱 소스 | `TypeboardSource` 커밋 `3a69a1bb6526` |
| 문서 소스 | `AllblueSource` 커밋 `0a712f66a83f` |
| 첫 색인 결과 | 문서 189개, 검색 구역 5,385개 |

첫 빌드는 통과했지만, EC2에서 Nginx 패키지를 설치하는 중 메모리가 고갈됐습니다. 이때 공개 도메인이 일시적으로 `504`를 반환했고 EC2 콘솔의 커널 로그에서 메모리 부족을 확인했습니다.

1. 첫 설치를 취소하고 시드니 인스턴스를 재기동했습니다. 인스턴스 유형은 `t3a.nano`로 유지했습니다.
2. 암호화된 기존 EBS에 스왑 1.5 GiB를 추가하고 재기동 시에도 활성화하도록 설정했습니다. 패키지 설치 중 CPU 크레딧 모드를 잠시 높였고 완료 후 `standard`를 재확인했습니다.
3. 성공한 빌드를 재사용해 실패한 `Deploy` 액션만 다시 실행했습니다. EC2의 Nginx와 Typeboard가 실행 중이고 CloudFront에서 홈·검색·문서가 응답하는 것을 확인했습니다.
4. 후속 빌드가 생성하는 설치 스크립트에도 스왑 준비를 반영했습니다. 변경을 적용한 시드니 CloudFormation 스택은 `UPDATE_COMPLETE`이고, 현재 EC2는 계속 실행 중입니다.

### 서울 정리 기록

1. 리소스 0개 상태의 미실행 `allblue-typeboard` 스택과 초기 변경 세트를 정리했습니다. 서울 전용 AWS CodeConnections도 삭제했습니다.
2. 서울 기본 VPC에서 네트워크 인터페이스, 엔드포인트, VPC 피어링, VPC를 참조하는 Lambda, Flow Logs가 모두 0개임을 확인했습니다.
3. 기본 서브넷 4개와 인터넷 게이트웨이를 제거하고 기본 VPC를 삭제했습니다. VPC에 기본으로 딸린 보안 그룹·네트워크 ACL·라우팅 테이블도 함께 정리됐습니다. [AWS VPC 삭제 동작](https://docs.aws.amazon.com/vpc/latest/userguide/delete-vpc.html)
4. 정리 후 시드니 CodeConnections가 `Available`이고, 공개 사이트가 HTTP `200`으로 응답하는 것을 재확인했습니다.

### 다음 실배포에서 확인할 점

`allblue/main`의 실제 `docs/**` 변경 뒤 CodePipeline에 자동 실행이 생기는지, 실행의 `AllblueSource` 리비전이 변경 커밋과 일치하는지 확인하면 됩니다. 이번 최종 점검에서 확인한 항목은 등록된 파일 경로 필터와 첫 실행의 성공 상태입니다. [자동 배포 확인 순서](#다음-문서-반영을-확인하는-순서)
