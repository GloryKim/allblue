# 2027년 쿠버네티스 아키텍처, 웹 서비스와 AI 작업을 한 플랫폼에서 운영하려면

### 웹 요청은 게이트웨이와 서비스를 거쳐 Pod로 향하고, GPU 학습 작업은 할당량을 확보한 뒤 노드에 배치된다. 2027년 참조 설계는 외부 트래픽에 Gateway API를 적용하고, AI 작업에 필요한 GPU 준비·작업 승인·실행 격리를 각각 다룬다. Cilium, Istio, Kueue 같은 도구를 검토할 때는 각 도구가 어느 시점에 무슨 결정을 내리는지부터 확인해야 한다.

웹 API의 사용자는 요청을 보낸 뒤 바로 응답을 기대한다. 반면 모델을 학습하는 배치 작업은 실행 전에 기다릴 수 있지만, GPU 여러 장을 같은 시간에 확보하지 못하면 시작부터 지연될 수 있다. AI 에이전트가 생성한 코드를 실행하는 경우에는 작업에 허용할 파일, 네트워크, 권한을 먼저 정해야 한다. 같은 Kubernetes 위에서도 준비해야 할 운영 조건이 달라지는 이유다.

국내 엔지니어들이 공개한 2027년 참조 설계는 Kubernetes 구성과 AI 구성의 관계를 두 장으로 그렸다. 구성 요소 선정에는 공개 도입 사례, 성숙도, 지속성, 시장 적합성에 대한 저자들의 판단이 들어 있다. 이 글은 그 구성을 운영 관점에서 읽고, 각 구성 요소가 책임지는 범위와 도입 조건을 설명한다. [요즘IT의 2027년 쿠버네티스 표준 아키텍처](https://yozm.wishket.com/magazine/detail/4066/)

## 1. 한눈에 보기

| 운영 범위 | 구성 요소 | 해결하는 문제 | 확인할 조건 |
|---|---|---|---|
| 노드 실행 | containerd | 이미지 가져오기, 컨테이너 시작과 종료 | 노드 이미지와 CRI 호환성 |
| Pod 네트워크 | Calico 또는 Cilium | Pod 연결과 네트워크 정책 적용 | 데이터 경로와 장애 시 패킷 관측 |
| 서비스 간 통신 | Istio 앰비언트 모드 | 워크로드 간 mTLS, 전송 계층 정책, 필요 시 HTTP 정책 | 메시 편입 범위, ztunnel과 waypoint 용량 |
| 데이터 보관 | Rook-Ceph | Kubernetes에서 Ceph 스토리지 구축과 운영 | 디스크, 장애 도메인, 복구 시간 |
| 배포와 이미지 | Helm, Argo CD, Harbor | 매니페스트 생성, Git 기준 동기화, 이미지 보관 | 변경 승인, 재배포, 이미지 출처 |
| 관측과 확장 | Prometheus, Grafana, KEDA | 지표 수집과 조회, 대시보드, 이벤트 기반 복제본 조절 | 지표 품질, 경보, 최소·최대 복제본 |
| 시크릿·인증서·탐지 | Vault, cert-manager, Falco | 비밀 관리, 인증서 발급 및 갱신, 런타임 탐지 | 비밀의 전달 경로, 갱신 검증, 탐지 대응 |
| 외부 요청 | Gateway API와 Cilium 또는 Istio 구현체 | 리스너와 서비스 라우트 관리 | 구현체 적합성, TLS와 기존 라우트의 동작 |
| 사용자·운영자 접근 | Keycloak, Teleport, Kubernetes RBAC | 사용자 신원 확인과 운영 접근 통제 | 신원 매핑, 권한 범위, 감사 기록 |
| GPU 준비 | NVIDIA GPU Operator | 드라이버와 장치 할당 구성 관리 | GPU·노드 OS·런타임·드라이버 호환성 |
| 배치 승인 | Kueue | 팀별 할당량과 배치 작업 승인 | 대기 정책, 자원 종류와 물리 배치 조건 |
| 실행 격리 | gVisor 또는 Kata Containers | 신뢰하기 어려운 코드를 별도 경계에서 실행 | Linux 기능, 장치 지원, 시작 지연 |

```mermaid
flowchart LR
  CLIENT["사용자 요청"] --> GATEWAY["Gateway 구현체<br/>리스너와 라우트"]
  GATEWAY --> SVC["Service"] --> WEB["웹 또는 추론 Pod"]
  WEB --> MESH["서비스 간 통신<br/>ztunnel · 필요 시 waypoint"]
  OPERATOR["운영자"] --> ACCESS["접근 정책과 감사<br/>Teleport · Kubernetes RBAC"]
  IDP["기업 IdP 또는 Keycloak"] -.-> ACCESS
  ACCESS --> API["Kubernetes API"]
  GIT["Git의 배포 선언"] --> ARGO["Argo CD · Helm 렌더링"] --> API
  JOB["학습 Job"] --> QUEUE["Kueue<br/>할당량 예약 및 승인"]
  QUEUE --> SCHED["배치 스케줄러<br/>노드 선택"] --> TRAIN["GPU 학습 Pod"]
  GPUOP["GPU Operator<br/>노드의 GPU 준비"] --> TRAIN
  AGENT["격리가 필요한 작업"] --> SANDBOX["RuntimeClass<br/>gVisor 또는 Kata"]
```

그림은 웹·학습·샌드박스 경로에 관여하는 구성 요소를 보여 준다. GPU를 쓰는 샌드박스나 Gateway를 쓰는 추론 서비스처럼 경로가 겹칠 때는 각 도구의 지원 여부와 함께 **조합한 환경에서의 동작**을 확인해야 한다.

## 2. 기반 계층은 Pod가 실제로 쓸 수 있는 환경을 만든다

### 2.1 containerd, CNI, 스토리지는 나눠서 본다

Pod는 Kubernetes가 배치하는 단위다. 노드가 선택되면 kubelet이 CRI(Container Runtime Interface)를 통해 containerd 같은 런타임에 컨테이너 실행을 요청한다. CNI(Container Network Interface) 연동은 Pod의 네트워크 인터페이스와 연결 경로를 구성한다. Calico와 Cilium은 이 역할을 맡을 수 있는 구현이다. Cilium의 데이터 경로는 Linux eBPF를 활용한다. [Kubernetes CRI](https://kubernetes.io/docs/concepts/containers/cri/), [containerd](https://containerd.io/), [Calico 개요](https://docs.tigera.io/calico/latest/about/), [Cilium 개요](https://docs.cilium.io/en/stable/overview/intro/)

Pod가 다른 노드에서 다시 떠도 남아야 하는 데이터는 영구 볼륨이나 외부 저장소에 둔다. Rook은 Ceph 클러스터를 Kubernetes 리소스로 관리하는 오퍼레이터이고, Ceph가 실제 데이터를 저장한다. 구성에 따라 블록, 파일, 오브젝트 인터페이스를 운영할 수 있다. 자체 스토리지를 운영하면 노드·랙 장애의 영향, 복제와 복구 트래픽, 실제 백업과 복원 시간까지 팀의 책임에 들어온다. 이미 관리형 스토리지를 쓰는 환경은 애플리케이션의 복구 목표와 운영 부담을 기준으로 비교할 수 있다. [Rook-Ceph 개요](https://rook.io/docs/rook/latest-release/Getting-Started/intro/)

### 2.2 Istio 앰비언트는 Pod마다 두던 프록시를 재배치한다

서비스 메시는 서비스 간 통신의 암호화, 권한 확인, 트래픽 정책을 다룬다. 앰비언트 모드에서는 메시로 편입한 워크로드의 트래픽을 노드의 `ztunnel`이 맡아 워크로드 신원에 따른 mTLS와 L4(전송 계층) 처리를 제공한다. HTTP 경로 같은 L7(애플리케이션 계층) 정보가 필요하면 **waypoint** 프록시를 구성한다. A 서비스에서 B 서비스로 연결할 수 있는지는 L4 정책으로 판단할 수 있지만, `GET /orders`만 허용하려면 HTTP 정보를 해석할 지점이 필요하다. [Istio 앰비언트 개요](https://istio.io/latest/docs/ambient/overview/), [앰비언트 데이터 평면](https://istio.io/latest/docs/ambient/architecture/data-plane/)

프록시 배치 단위가 바뀌면 장애를 추적하는 위치도 바뀐다. ztunnel 문제는 해당 노드의 메시 워크로드 여러 개에 영향을 줄 수 있고, waypoint 문제는 그 프록시가 담당하는 서비스의 L7 처리에 영향을 줄 수 있다. 기존 CNI를 같이 쓰는 환경에서는 CNI의 네트워크 정책, Istio 트래픽 캡처, 정책 적용 범위를 함께 검증한다.

## 3. Ingress NGINX 이후, 외부 트래픽을 누가 관리하는가

Kubernetes 커뮤니티가 유지보수하던 **Ingress NGINX 컨트롤러**는 2026년 3월에 유지보수를 종료했고, 프로젝트 저장소는 3월 24일 아카이브됐다. 기존 배포는 계속 작동할 수 있지만 프로젝트의 새 릴리스와 보안 패치는 종료됐다. 이 일정이 적용되는 대상은 `kubernetes/ingress-nginx`다. Kubernetes `Ingress` 리소스는 다른 지원 컨트롤러에서도 사용할 수 있으므로 실제 설치된 컨트롤러부터 확인한다. [Kubernetes 종료 공지](https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/), [Ingress NGINX 저장소](https://github.com/kubernetes/ingress-nginx)

### 3.1 Gateway API는 진입점과 서비스 경로의 관리 권한을 나눈다

`GatewayClass`가 어떤 컨트롤러가 처리할지 지정한다. 플랫폼 팀은 `Gateway`에서 프로토콜, 포트, TLS, 라우트를 연결할 수 있는 네임스페이스를 관리한다. 앱 팀은 `HTTPRoute`에 호스트명, 경로, 대상 `Service`를 적는다. 실제 트래픽을 받는 주소와 프록시는 Cilium, Istio 같은 선택한 구현체가 준비한다. 이미 쓰는 구성의 운용 방식과 구현체가 제공하는 기능을 기준으로 고른다. [Gateway API 시작하기](https://gateway-api.sigs.k8s.io/guides/getting-started/introduction/), [구현체 및 적합성 목록](https://gateway-api.sigs.k8s.io/docs/implementations/list/), [Cilium의 Gateway API](https://docs.cilium.io/en/stable/network/servicemesh/gateway-api/gateway-api/), [Istio 인그레스 게이트웨이](https://istio.io/latest/docs/tasks/traffic-management/ingress/ingress-control/)

아래는 플랫폼 팀의 `edge` 네임스페이스에 게이트웨이를 두고 앱 팀의 `apps`가 `/api` 요청을 받는 예다. `platform-gateway`를 실제 GatewayClass 이름으로 바꾸고 `apps` 네임스페이스에 `public-gateway: "true"` 라벨을 붙인 상태를 가정한다. `edge`에는 TLS Secret `api-example-com-tls`, `apps`에는 Service `orders-api`의 8080 포트가 필요하다.

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: public
  namespace: edge
spec:
  gatewayClassName: platform-gateway
  listeners:
    - name: https
      hostname: api.example.com
      protocol: HTTPS
      port: 443
      tls:
        mode: Terminate
        certificateRefs:
          - kind: Secret
            name: api-example-com-tls
      allowedRoutes:
        namespaces:
          from: Selector
          selector:
            matchLabels:
              public-gateway: "true"
---
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: orders
  namespace: apps
spec:
  parentRefs:
    - name: public
      namespace: edge
      sectionName: https
  hostnames: ["api.example.com"]
  rules:
    - matches:
        - path:
            type: PathPrefix
            value: /api
      backendRefs:
        - name: orders-api
          port: 8080
```

라우트가 다른 네임스페이스의 Gateway에 연결할 때는 리스너의 `allowedRoutes`를 확인한다. 라우트가 자신의 네임스페이스 밖에 있는 백엔드를 참조하는 경우에는 그 백엔드가 있는 네임스페이스의 `ReferenceGrant`도 필요하다. 이 예의 백엔드는 라우트와 같은 `apps`에 있다. Gateway가 외부 HTTPS를 종료한 뒤 백엔드로 보내는 연결의 TLS나 메시 mTLS는 별도로 구성한다. [Gateway API의 Ingress 전환 가이드](https://gateway-api.sigs.k8s.io/guides/getting-started/migrating-from-ingress/), [cert-manager의 Gateway 연동](https://cert-manager.io/docs/usage/gateway/)

### 3.2 마이그레이션에서는 YAML과 실제 응답을 함께 비교한다

1. 현재 호스트·경로·TLS Secret과 구현체 전용 애너테이션을 목록으로 만든다. 경로 재작성, 외부 인증, 요청 크기 제한, WebSocket, 클라이언트 IP 보존도 포함한다.
2. 각 기능이 Gateway API의 필드로 표현되는지, 선택한 구현체에서 별도 정책이 필요한지 대조한다. 적합성 결과의 Core와 Extended 항목을 나눠 본다.
3. 새 진입점에 테스트 요청을 보내 인증서, 상태 코드, 헤더, 경로, 연결 유지가 기대대로 작동하는지 확인한다. 라우트의 `Accepted` 및 `ResolvedRefs` 상태와 Gateway의 `Programmed` 상태도 확인한다.
4. 트래픽을 소량부터 옮겨 오류율과 지연을 본다. 규모를 늘리기 전에 이전 진입점으로 돌아갈 조건을 정하고, 지원이 종료된 컨트롤러의 제거 일정도 잡는다. [Gateway API 마이그레이션 가이드](https://gateway-api.sigs.k8s.io/guides/getting-started/migrating-from-ingress/)

## 4. Keycloak과 Teleport는 사용자 신원과 운영 접근을 맡는다

**Keycloak**은 OIDC나 SAML로 로그인과 SSO를 제공하는 신원 공급자로 쓸 수 있다. Kubernetes API와 직접 OIDC를 연동한다면 API 서버가 토큰 발급자를 신뢰하도록 설정하고, 클레임을 사용자·그룹에 매핑한다. 이어서 Kubernetes RBAC이 그 사용자가 Pod를 조회하거나 Deployment를 바꿀 수 있는지 판단한다. 로그인 결과와 리소스 수정 권한의 관리 지점이 이렇게 나뉜다. [Keycloak 공식 가이드](https://www.keycloak.org/guides), [Kubernetes 인증](https://kubernetes.io/docs/reference/access-authn-authz/authentication/), [Kubernetes RBAC](https://kubernetes.io/docs/reference/access-authn-authz/rbac/)

**Teleport**는 운영자가 Kubernetes 같은 인프라에 접근하는 중앙 접점으로 쓸 수 있다. 연결한 신원 공급자와 역할 정책으로 접근을 제한하고, 구성한 감사 기능에 따라 접근과 작업 정보를 남긴다. Keycloak 연동과 승인 기능 등은 배포 버전과 에디션의 지원 범위를 확인한다. 앱 트래픽용 Gateway와 운영자의 API 서버 접근 경로를 분리하면 운영자 정책을 바꿀 때 고객 요청에 미치는 영향을 줄일 수 있다. [Teleport의 Kubernetes 접근 가이드](https://goteleport.com/docs/enroll-resources/kubernetes-access/getting-started/)

## 5. 운영 도구를 배포와 장애 대응의 흐름으로 연결한다

| 도구 | 하는 일 | 연결 지점 |
|---|---|---|
| Helm | 값과 템플릿을 조합해 Kubernetes 리소스를 생성 | 환경별 설정을 재사용하고 생성된 리소스 차이를 검토한다. [Helm Charts](https://helm.sh/docs/topics/charts/) |
| Argo CD | 선언한 리소스와 클러스터 실제 상태를 비교하고 동기화 | Argo CD가 Helm을 쓰는 구성에서는 Helm이 매니페스트를 렌더링하고 애플리케이션 수명주기는 Argo CD가 맡는다. [Argo CD의 Helm 연동](https://argo-cd.readthedocs.io/en/stable/user-guide/helm/) |
| Harbor | OCI 컨테이너 이미지를 보관하고 권한을 관리 | 배포가 참조하는 레지스트리와 이미지의 출처를 관리한다. [Harbor 문서](https://goharbor.io/docs/) |
| Prometheus | 시계열 메트릭을 수집하고 쿼리와 규칙을 실행 | HTTP 오류율, 큐 대기, GPU 상태를 관측한다. 알림 전달은 Alertmanager와 연동할 수 있다. [Prometheus 개요](https://prometheus.io/docs/introduction/overview/) |
| Grafana | 여러 데이터 소스를 대시보드로 시각화 | 배포 전후에 웹 지연과 학습 대기를 같이 본다. [Grafana 개요](https://grafana.com/docs/grafana/latest/fundamentals/) |
| KEDA | 메시지 큐 길이 등 이벤트나 외부 지표에 따라 워크로드를 확장 | 메시지가 쌓이면 이를 처리할 워커 수를 늘릴 수 있다. [KEDA 개념](https://keda.sh/docs/latest/concepts/) |
| Vault | 시크릿과 자격 증명의 접근, 수명, 발급을 관리 | 앱에 줄 DB 자격 증명에 수명과 접근 정책을 둔다. [Vault 개요](https://developer.hashicorp.com/vault/docs/about-vault/what-is-vault) |
| cert-manager | 발급자와 연동해 인증서를 발급하고 갱신 | Gateway가 쓸 TLS Secret을 관리한다. 갱신이 실제 리스너에 반영됐는지 확인한다. [cert-manager 문서](https://cert-manager.io/docs/) |
| Falco | 런타임 이벤트를 규칙과 비교해 의심스러운 동작을 탐지 | 경보에 컨테이너와 네임스페이스 정보를 붙이고 대응 절차와 연결한다. [Falco 문서](https://falco.org/docs/) |

CI가 테스트한 이미지를 Harbor에 올리고 Git에 배포 버전을 기록한다고 하자. Argo CD가 Helm을 사용해 리소스를 생성하고 클러스터 상태를 맞춘다. 배포 후에는 Prometheus와 Grafana로 오류율을 보고, 이미지 식별자와 Git 변경을 연결해 이상이 생긴 버전을 찾는다. 이 흐름은 배포 승인, 경보 확인, 복구 결정을 각각 누가 맡는지 정해져 있을 때 작동한다.

KEDA와 Kueue는 둘 다 대기 중인 일에 관여할 수 있다. KEDA 쪽 질문은 **처리할 메시지가 늘었을 때 워커를 몇 개 띄울까**다. Kueue 쪽 질문은 **공용 GPU 예산에서 어느 작업을 언제 실행하도록 승인할까**다. 워커 증설과 장치 확보 사이에 시차가 있으므로 두 기능을 같이 쓰는 환경에서는 장치 확보까지 걸리는 시간을 본다. [KEDA 개념](https://keda.sh/docs/latest/concepts/), [Kueue 승인](https://kueue.sigs.k8s.io/docs/concepts/admission/)

## 6. AI 작업에는 GPU 준비, 작업 승인, Pod 배치가 모두 필요하다

### 6.1 GPU Operator는 노드의 GPU를 Kubernetes가 쓸 수 있게 만든다

서버에 GPU를 꽂고도 컨테이너에서 사용하려면 노드 드라이버와 컨테이너 툴킷, Kubernetes에 장치를 노출하는 구성 등이 필요하다. NVIDIA GPU Operator는 이 구성과 필요한 경우 DCGM Exporter 같은 모니터링 구성 요소를 관리한다. 장치 플러그인 방식에서 Pod는 `nvidia.com/gpu` 같은 확장 리소스를 요청한다. DRA(Dynamic Resource Allocation)는 장치 특성과 할당 요청을 별도 객체로 표현하는 Kubernetes의 장치 관리 경로다. 어떤 방식을 쓸지는 배포 환경과 드라이버·플러그인 지원에 맞춘다. [NVIDIA GPU Operator](https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/overview.html), [Kubernetes GPU 스케줄링](https://kubernetes.io/docs/tasks/manage-gpus/scheduling-gpus/), [Kubernetes DRA](https://kubernetes.io/docs/concepts/resource-management/dynamic-resource-allocation/)

GPU를 추가할 때는 노드가 해당 자원을 광고하는지 확인한다. 이어서 최소 GPU 작업을 실행해 장치 접근, 드라이버와 컨테이너 이미지 호환성, 메트릭 수집을 확인한다. 노드 이미지나 드라이버를 갱신하는 날에는 학습 작업을 중단했다가 체크포인트에서 복구하는 과정도 검증한다.

### 6.2 Kueue는 팀별 자원 예산과 작업 순서를 관리한다

여러 팀이 같은 GPU 노드를 쓰는데 한 팀이 먼저 요청한 작업만 계속 실행되면 다른 팀은 오래 기다릴 수 있다. Kueue는 Job과 연결된 `Workload`를 보고, 팀이 제출하는 네임스페이스의 `LocalQueue`와 자원 예산을 관리하는 `ClusterQueue`를 연결한다. `ResourceFlavor`는 GPU 종류나 노드 특성이 다른 자원 묶음을 표현한다. 쿼터의 공유·차용과 작업 우선순위는 클러스터 정책에 따른다. 일반적인 통합에서는 Kueue가 작업을 승인하고 Kubernetes 스케줄러가 승인된 Pod의 노드를 선택한다. [Kueue 개요](https://kueue.sigs.k8s.io/docs/overview/), [ClusterQueue](https://kueue.sigs.k8s.io/docs/concepts/cluster_queue/), [ResourceFlavor](https://kueue.sigs.k8s.io/docs/concepts/resource_flavor/)

```mermaid
sequenceDiagram
  participant U as 연구팀
  participant J as Kubernetes Job
  participant Q as Kueue
  participant S as kube-scheduler
  participant N as GPU 노드
  U->>J: LocalQueue를 지정하고 GPU 작업 제출
  J->>Q: 통합 컨트롤러가 Workload로 관리
  Q->>Q: 자원 종류와 할당량 확인
  Q-->>J: 승인 후 Job 정지 상태 해제
  J->>S: Job 컨트롤러가 생성한 Pod의 배치 요청
  S-->>N: 조건을 충족하는 노드 선택
  N-->>U: 컨테이너 시작과 학습 초기화
```

다음 Job은 Kueue의 Job 통합이 설정됐고 `research`에 `training` LocalQueue가 있다고 가정한 예다. GPU 1개를 받아 작업 하나를 실행한다. `trainer` 이미지는 실제 학습 이미지 주소와 검증된 태그로 교체해야 한다. 멀티 노드 학습에는 작업별 실행기와 통신 구성이 추가로 필요하다. [Kueue로 Kubernetes Job 실행](https://kueue.sigs.k8s.io/docs/tasks/run/jobs/)

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: train-smoke
  namespace: research
  labels:
    kueue.x-k8s.io/queue-name: training
spec:
  suspend: true
  template:
    spec:
      restartPolicy: Never
      containers:
        - name: trainer
          image: ghcr.io/example/trainer:replace-me
          resources:
            requests:
              cpu: "2"
              memory: 4Gi
            limits:
              nvidia.com/gpu: "1"
```

### 6.3 쿼터 확보 후에도 Pod는 대기할 수 있다

노드 두 대에 각각 4개의 빈 GPU가 있고, 단일 학습 Pod가 한 노드에서 GPU 8개를 요구한다고 하자. 큐의 GPU 할당량이 8 이상이고 클러스터 전체에도 여유 장치가 8개 있지만, 노드 한 대가 제공할 수 있는 최대량은 4개다.

$$
\sum_i g_i = 4+4=8,\qquad \max_i g_i=4<8.
$$

여기서 $g_i$는 노드 $i$의 사용 가능한 GPU 수다. 같은 노드나 랙에 올려야 하는 작업은 필요한 자원량과 **어느 위치에 모일 수 있는가**를 함께 봐야 한다. Kueue의 토폴로지 인식 기능은 이 조건을 승인 단계에 반영할 수 있다. 여러 Pod가 준비돼야 진도가 나는 작업은 일부 Pod만 떠서 자원을 잡고 있는 시간을 줄여야 한다. 구성에 따라 `waitForPodsReady`로 준비되지 않은 작업을 시간 제한 뒤 퇴거해 다시 대기시키거나, 배포 버전과 통합 모드에서 지원하는 그룹 스케줄링 기능을 검토한다. [Kueue 토폴로지 인식 스케줄링](https://kueue.sigs.k8s.io/docs/concepts/topology_aware_scheduling/), [Pod 준비 상태에 따른 운영](https://kueue.sigs.k8s.io/docs/tasks/manage/setup_wait_for_pods_ready/), [Workload-Aware Scheduling 통합](https://kueue.sigs.k8s.io/docs/concepts/workload_aware_scheduling/)

대기 지표를 **제출→승인**, **승인→Pod 준비**, **Pod 준비→첫 학습 스텝**으로 나누면 병목의 위치를 좁힐 수 있다. 첫 구간이 길면 큐 정책과 할당량을, 둘째가 길면 노드 배치·이미지·장치 접근을, 셋째가 길면 데이터 로딩·체크포인트·작업 초기화를 살핀다.

## 7. gVisor와 Kata Containers는 서로 다른 경계에서 코드를 격리한다

일반 Linux 컨테이너 프로세스는 호스트 커널을 공유한다. 파일과 프로세스의 가시성을 제한해도 프로그램의 시스템 호출은 커널과 상호작용한다. 사용자 제출 코드나 에이전트가 만든 프로그램을 허용하는 경우, 플랫폼은 어떤 수준의 추가 격리가 필요한지 판단해야 한다. [gVisor 보안 아키텍처](https://gvisor.dev/docs/architecture_guide/intro/)

| 선택 | 격리 방식 | 배포 전에 확인할 항목 |
|---|---|---|
| 일반 컨테이너 | 호스트 커널 위에서 네임스페이스, cgroup 등으로 자원과 가시성을 나눔 | 작업 권한, 마운트, 네트워크 정책, 신뢰하는 이미지 |
| gVisor | 사용자 공간의 Sentry가 애플리케이션의 Linux 시스템 호출에 대응하고 호스트 커널과의 직접 접점을 줄임 | 사용할 시스템 호출과 파일·네트워크 성능, 지원 장치 |
| Kata Containers | 경량 VM의 별도 게스트 커널 안에서 Pod의 컨테이너를 실행 | 하드웨어 가상화, VM 시작 지연과 메모리, GPU 연결과 스토리지 |

Kubernetes의 `RuntimeClass`를 사용하면 대상 Pod에 `runtimeClassName`을 지정해 노드의 런타임 핸들러를 선택할 수 있다. 클러스터마다 핸들러 이름과 지원 노드가 다르므로 운영자는 노드 선택 정책과 런타임 오버헤드를 실제 설정과 맞춘다. GPU가 필요한 샌드박스는 gVisor의 GPU 지원 조건이나 Kata에서 가상머신에 GPU를 연결하는 조건을 별도로 확인한다. [Kubernetes RuntimeClass](https://kubernetes.io/docs/concepts/containers/runtime-class/), [gVisor GPU 지원](https://gvisor.dev/docs/user_guide/gpu/), [Kata Containers](https://katacontainers.io/), [NVIDIA GPU Operator와 Kata 연동](https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/gpu-operator-kata.html)

실행 경계와 함께 접근 권한을 설계한다. 사내 분석용 스크립트에는 해당 데이터의 읽기 권한만 주고, 사용자 제출 코드는 전용 네임스페이스와 제한된 네트워크 정책 아래에서 실행할 수 있다. 클라우드 메타데이터, 운영 시크릿, 공유 볼륨으로 이어지는 접근 경로는 따로 검토하고, CPU·메모리·실행 시간 한도를 작업 종류에 맞춘다.

## 8. 클러스터를 점검하는 순서

| 현재 상황 | 먼저 바꿀 것 | 완료 여부를 볼 기준 |
|---|---|---|
| 웹 서비스 위주, 기존 Ingress NGINX 사용 | 현재 트래픽 동작을 목록화하고 지원되는 진입점으로 이전 | TLS, 인증, WebSocket, 리다이렉트가 이전 전후에 기대대로 동작 |
| 관리형 Kubernetes에서 일반 서비스 운영 | 제공 중인 네트워크·볼륨·게이트웨이와 팀의 책임 영역을 확인 | 운영자, 변경 절차, 복원 방법을 명확히 지정 |
| 팀 하나에서 GPU 실험 시작 | GPU 노드의 할당 가능 자원과 최소 학습 작업을 검증 | 장치가 보이고, 컨테이너가 시작되며, GPU 상태가 관측됨 |
| 여러 팀이 GPU를 공유 | 팀별 큐와 쿼터, 선점 규칙, 토폴로지를 검토 | 큐별 대기와 승인 후 기동 시간이 보이고, 목표 시간 안에 동작 |
| 사용자가 제출한 코드나 에이전트 작업 실행 | 별도 런타임과 권한·네트워크·수명 경계를 시험 | 정상 작업은 실행되고, 금지한 데이터·네트워크에는 접근이 제한됨 |

인그레스가 당면 과제라면 라우팅과 인증서 전환부터 검증한다. GPU 사용자가 늘었다면 먼저 노드 준비와 작업 대기를 분리해 계측한다. 그래야 큐의 할당량, 물리 장치의 위치, 실행 초기화 가운데 어느 부분에 투자할지 결정할 수 있다.

## 참고

- 조훈·심근우·문성주·이성민, [2027년 쿠버네티스 표준 아키텍처](https://yozm.wishket.com/magazine/detail/4066/)
- [Ingress NGINX 종료 공지](https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/), [Gateway API 마이그레이션](https://gateway-api.sigs.k8s.io/guides/getting-started/migrating-from-ingress/)
- [Kueue 공식 문서](https://kueue.sigs.k8s.io/docs/overview/), [NVIDIA GPU Operator 공식 문서](https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/overview.html), [Kubernetes RuntimeClass](https://kubernetes.io/docs/concepts/containers/runtime-class/)
- [2027 쿠버네티스 표준 아키텍처 ☸️](https://www.youtube.com/shorts/qvK9p58xdWc)
