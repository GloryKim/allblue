# Tailcat은 제어 서버 없이 어떻게 두 프로그램을 연결하나

### Tailcat은 주소 문자열로 상대의 연결 정보를 넘기고 DERP 중계 서버에서 첫 접점을 만든다. 그 뒤 WireGuard 터널로 바이트를 주고받으며, 조건이 맞는 네이티브 피어는 직접 UDP 경로로 옮겨간다. 연결 설정을 줄인 만큼 주소 보관과 접속 권한의 관리는 리스너를 운영하는 쪽이 맡는다. Go 라이브러리와 CLI, 브라우저 WebAssembly 구현이 이 설계를 어디까지 공유하는지 소스와 로컬 테스트로 따라갔다.

두 대의 장비에서 테스트 결과를 받을 일이 있다고 하자. 한쪽은 집 공유기 뒤에 있고, 다른 쪽은 실험이 끝나면 사라지는 가상 머신이다. Tailcat에서는 수신 과정이 발급한 `tc…` 주소를 송신 과정에 전달한다. 양쪽은 주소에 지정된 중계 서버로 나가는 연결을 열고, 수신 쪽이 받아들인 피어와 암호화된 통로를 만든다. CLI로 보면 표준 입력의 바이트가 상대의 표준 출력에 나타난다. 이 단순한 사용법 아래에서 **발견, 피어 승인, 암호화, 데이터 경로 선택**이 따로 일어난다. [Tailcat 공개 발표](https://tailscale.com/blog/tailcat), [Tailcat 저장소](https://github.com/tailscale/tailcat)

![공식 Tailcat 저장소의 고양이 픽셀 아트](https://raw.githubusercontent.com/tailscale/tailcat/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/tailcat.png)

GitHub API에 기록된 저장소 생성 시각은 **2024년 10월 30일 02시 21분 12초 KST**다. 개발자가 남긴 역사에는 2023년 9월의 초기 구현이 등장하고, 공식 공개 글은 2026년 8월 31일에 게시됐다. 여기서 코드와 실행 결과의 기준은 이 세 시점과 별도로 고정한 커밋 `4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2`다. [GitHub 저장소 메타데이터](https://api.github.com/repos/tailscale/tailcat), [프로젝트 역사](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/README.md#history), [검토 커밋](https://github.com/tailscale/tailcat/commit/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2)

| 시각 (KST) | 일어난 일 |
| --- | --- |
| 2023-09 | 개발 기록에 등장하는 초기 구현 |
| 2024-10-30 02:21 | GitHub 저장소 생성 |
| 2026-08-31 | Tailscale의 공식 공개 글 |

### 먼저 알아둘 말

| 용어 | 쉬운 설명 |
| --- | --- |
| NAT | 아파트 대표 번호와 비슷하다. 밖에서는 대표 번호만 보이므로 안쪽 집에 바로 전화할 수 없다 |
| 중계 서버(DERP) | 두 사람이 모두 찾아갈 수 있는 만남의 장소. 암호화된 짐을 전달하지만 열어 보지는 못한다 |
| WireGuard | 두 끝에서 데이터를 암호화하는 터널 방식 |
| 사전 공유 키(PSK) | 두 쪽이 미리 나눠 갖는 비밀 값 |
| 피어 | 연결된 상대 프로그램 |

## 1. 계정 대신 주소로 시작하는 연결

보통 Tailscale에서 **제어 평면**은 사용자가 누구인지 확인하고, 어떤 장치가 서로 통신할 수 있는지 정하며, 피어가 연결에 필요한 정보를 받도록 조율한다. **데이터 평면**은 이 정보를 바탕으로 각 장치에서 패킷을 암호화하고 전송한다. Tailcat의 단위는 Go 라이브러리나 CLI가 연 리스너와 그 주소를 전달받은 클라이언트다. 서버와 클라이언트가 직접 접속 정보를 준비하며, 서버의 프로세스가 연결 요청을 받은 피어를 자신의 네트워크 맵에 등록한다. [Tailscale의 제어 평면과 데이터 평면](https://tailscale.com/docs/concepts/control-data-planes), [Tailcat 공개 발표](https://tailscale.com/blog/tailcat)

| 구성요소 | 연결에서 맡는 일 | 사용자가 확인할 지점 |
|---|---|---|
| `tc…` 연결 주소 | 수신 피어의 신원, 경로 탐색 정보, 중계 위치, 기본 사전 공유 키를 전달한다 | 주소를 받은 사람과 주소의 유효 기간 |
| DERP | 첫 발견 메시지를 전달하고, 필요하면 터널 패킷도 중계한다 | 사용할 중계 지역과 서비스의 가용성 |
| `magicsock` | 중계와 직접 UDP 경로 사이에서 WireGuard 패킷을 보낸다 | 현재 통신 경로와 경로 전환 여부 |
| WireGuard | 양 끝에서 피어를 인증하고 터널 트래픽을 암호화한다 | 피어의 키와 주소를 공유하는 범위 |
| gVisor netstack | 터널 안쪽에서 TCP 연결과 UDP 데이터그램을 처리한다 | 리스너가 관리하는 서비스와 포트 |

**NAT**는 공유기 같은 장치가 내부 주소와 포트를 외부에서 보이는 주소·포트에 대응시키는 동작이다. 양쪽이 각각 NAT 뒤에 있으면 처음부터 상대의 내부 주소로 연결할 수 있는 경우가 드물다. Tailcat은 양쪽이 먼저 접근할 수 있는 DERP에 접속해 신호를 교환한다. 이후 `magicsock`이 직접 연결 후보를 시험하므로, 중계 서버에서 만나더라도 데이터가 계속 그곳을 거치는지는 경로 조건에 달려 있다. [Tailscale의 NAT 통과 원리](https://tailscale.com/blog/how-nat-traversal-works), [DERP 서버 문서](https://tailscale.com/docs/reference/derp-servers), [Tailcat 네트워크 스택](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/README.md#network-stack)

## 2. 주소 한 줄에 들어가는 것과 그 수명

`tc` 접두어 뒤에는 구조화된 데이터를 표현하는 이진 형식 **CBOR**를 URL에 넣을 수 있는 Base64 문자열로 바꾼 값이 붙는다. 일반적으로 서버의 WireGuard 공개키, 별도 경로 탐색 공개키, 사전 공유 키(PSK), DERP 정보를 담는다. 짧은 형태는 DERP 지역 번호를 싣고, 자체 완결 주소는 중계 노드의 세부 정보도 싣는다. Go의 `Server.TailcatAddr()`는 후자를 돌려주므로, 이 주소를 받은 클라이언트는 주소에 지정된 중계에 바로 접속할 수 있다. [CBOR 표준](https://www.rfc-editor.org/rfc/rfc8949), [주소 생성과 직렬화 코드](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/tailcat.go#L1065-L1159)

Base64는 복사해 옮길 수 있게 바이트를 문자로 표현한다. 기본 주소에는 실제 터널 접속에 사용하는 PSK도 포함되므로 **주소 전체를 접속 자격으로 보관**해야 한다. 공유한 주소를 오래 살려 둘수록 키 허용 목록과 회수 절차가 중요해진다. 별도 저장 키를 선택하지 않은 실행은 임시 키를 만들고 프로세스 종료로 그 주소의 수명도 끝난다. CLI에서 `default`라는 저장 키가 존재하면 일반 실행이 이를 재사용할 수 있으므로, 일회용 실행을 검증한 테스트는 양 끝에 `--key=new`를 명시한다. [Tailcat 키 관리 문서](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/README.md#key-management), [로컬 CLI 테스트의 키 선택](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/cmd/tailcat/pipe_test.go#L25-L49)

## 3. 발견에서 TCP 스트림까지

수신 리스너는 DERP 중계 지역을 정하고 연결 주소를 만든다. 주소를 받은 클라이언트는 지정된 DERP에 접속해 **Meow**라는 발견 메시지를 보낸다. 서버는 중계가 전달한 발신 노드 키를 기준으로 피어를 확인한다. 처음 본 키에 대한 승인 정책을 통과하면 서버의 로컬 네트워크 맵에 피어가 추가되고 **Meowed** 응답이 돌아온다. 클라이언트는 이 응답을 기다린 뒤 TCP 연결을 열 수 있다. [발견 메시지 수신과 응답](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/tailcat.go#L718-L739), [클라이언트의 응답 대기](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/tailcat.go#L2352-L2420)

```mermaid
sequenceDiagram
    participant S as 수신 리스너
    participant R as DERP 중계
    participant C as 송신 클라이언트
    S->>R: 중계에 연결
    S-->>C: 별도 채널에서 연결 주소 전달
    C->>R: 중계에 연결하고 Meow 전송
    R->>S: 발견 메시지 전달
    S->>S: 키 승인과 네트워크 맵 반영
    S->>R: Meowed 응답
    R->>C: 응답 전달
    Note over S,C: 처음에는 DERP를 경유해 WireGuard 터널 수립
    Note over S,C: 네이티브 피어는 UDP 후보 경로도 점검
    alt 직접 경로 확보
        C->>S: 직접 UDP로 암호화 패킷 전송
    else 중계 사용
        C->>R: 암호화 패킷 전송
        R->>S: 암호화 패킷 전달
    end
    S->>S: netstack이 스트림을 서비스에 전달
```

검토한 커밋에서는 피어가 추가될 때 서버가 `setNetworkMapLocked()`로 새 피어 목록을 `magicsock`과 netstack에 알린다. WireGuard 엔진에는 시작할 때 `SetPeerConfigFunc`를 등록해 두고, 해당 피어의 핸드셰이크가 들어오면 구성을 지연해서 공급한다. 주소로 찾은 **상대가 누구인지**와 물리 네트워크에서 **어느 경로로 갈지**가 각기 별도의 상태라는 점이 코드에 드러난다. 같은 클라이언트 키를 쓴 새 프로세스가 나타나면 인스턴스 식별자 변화를 감지하고 예전 직접 경로를 다시 점검한다. [엔진의 피어 구성 공급자](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/tailcat.go#L1786-L1801), [피어 추가와 네트워크 맵 갱신](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/tailcat.go#L1823-L1925)

터널에서 사용하는 IPv6 주소는 피어 키를 바탕으로 프로세스 내부에서 정한다. 소켓 API의 `DialTCPPort()`는 이 내부 주소와 서비스 포트를 붙여 접속한다. 수신 쪽에는 활성 `Server.Listen()` 리스너가 우선권을 갖고, 애플리케이션은 일반 Go 리스너처럼 연결을 받아 처리할 수 있다. 따라서 겉에서는 표준 입력과 출력으로 바이트를 넘겨도, 내부에서는 사용자 공간 TCP 스택이 순서와 연결 종료를 처리한다. 호스트 운영체제는 바깥쪽 네트워크 연결을 맡고, Tailcat의 가상 주소와 라우팅은 프로세스 안에 머문다. [Tailcat의 내부 주소](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/README.md#addressing), [포트 접속 코드](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/tailcat.go#L2485-L2492), [리스너 계약](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/listen.go#L15-L36), [gVisor netstack](https://gvisor.dev/docs/architecture_guide/networking/#netstack-architecture)

## 4. 리스너가 피어 승인과 회수를 맡는 방식

공유 주소가 연결의 출발점이고 **피어 승인**은 리스너의 정책이다. Go 라이브러리는 새 노드 키가 들어올 때 `Server.AllowClient`를 호출한다. 훅을 지정하지 않은 서버는 새 키를 이 단계에서 모두 허용한다. 거절된 키에는 발견 응답을 보내지 않으며, 재시도에는 정책을 다시 적용한다. 콜백은 서버 내부 잠금을 해제한 상태에서 실행되고, 같은 키의 승인 판단이 겹치지 않도록 대기 상태를 둔다. 콜백에 외부 조회를 붙인다면 조회 지연과 재시도 비용을 함께 고려할 수 있다. [서버의 AllowClient 계약](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/tailcat.go#L500-L523), [승인 콜백 호출 코드](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/tailcat.go#L1823-L1863)

| 상황 | 소스에서 확인한 동작 |
|---|---|
| 허용된 키의 첫 접속 | 승인 콜백을 통과한 뒤 서버 맵에 등록되고 응답을 받는다 |
| 등록된 키의 재요청 | 현재 등록 상태를 사용해 응답한다 |
| 승인 목록에서 키를 삭제 | 정책을 새로 평가할 때 삭제를 반영하며, 등록된 피어는 `DisconnectClient()`로 제거할 때까지 등록 상태를 유지한다 |
| 이미 연결된 키의 권한 회수 | 허용 목록에서 지우고 `DisconnectClient()`로 등록된 피어를 제거해야 재접속까지 통제할 수 있다 |
| 제거된 피어의 기존 TCP 세션 | 패킷이 폐기되고 상대에서 타임아웃을 기다릴 수 있다 |

피어를 허용한다는 판단과 그 피어가 요청한 서비스 동작을 허용한다는 판단은 각각 관리할 수 있다. 팀 단위로 운영하면 주소 공유 채널, 허용 키의 소유자, 실제 제공하는 서비스 범위가 운영 기록에 남아야 한다. 공식 위협 모델은 Tailcat을 동일 사용자가 양쪽 끝을 운영하는 용도에서 출발한 실험 도구로 설명한다. 도구의 암호화 구현과 제공 서비스의 안전성은 각자의 근거로 평가할 일이다. [권한 회수 계약](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/tailcat.go#L1047-L1063), [허용과 회수 테스트](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/tailcat_test.go#L469-L638), [공식 위협 모델](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/SECURITY.md#threat-model)

### 주소의 성질과 회수 순서를 모형으로 보기

두 가지를 짧은 Python 모형으로 확인할 수 있다. 하나는 Base64가 암호가 아니라는 점, 다른 하나는 허용 목록에서 지우는 것만으로는 접속이 끊기지 않는다는 점이다. Tailcat의 코드가 아니며 네트워크도 쓰지 않는다. 형식은 CBOR 대신 JSON으로 바꿨다.

```python
import base64, json, secrets

def encode(info):
    raw = json.dumps(info).encode()              # 실제 Tailcat은 CBOR를 쓴다
    return "demo" + base64.urlsafe_b64encode(raw).decode().rstrip("=")

def decode(address):
    body = address[len("demo"):]
    return json.loads(base64.urlsafe_b64decode(body + "=" * (-len(body) % 4)))

address = encode({"region": 1, "server_key": "public-demo", "psk": secrets.token_hex(8)})
print("주소만으로 읽은 항목:", sorted(decode(address)))
print("사전 공유 키가 그대로 나오는가:", len(decode(address)["psk"]) == 16)

class Listener:
    def __init__(self, allowed):
        self.allowed, self.peers = set(allowed), set()

    def meow(self, key):                          # 발견 메시지를 받았을 때
        if key in self.peers or key in self.allowed:
            self.peers.add(key)
            return "연결"
        return "응답 없음"

    def disconnect(self, key):
        self.peers.discard(key)

server = Listener({"laptop"})
print("첫 접속:", server.meow("laptop"))
server.allowed.discard("laptop")
print("목록에서만 삭제:", server.meow("laptop"))
server.disconnect("laptop")
print("연결도 끊은 뒤:", server.meow("laptop"))
```

```text
주소만으로 읽은 항목: ['psk', 'region', 'server_key']
사전 공유 키가 그대로 나오는가: True
첫 접속: 연결
목록에서만 삭제: 연결
연결도 끊은 뒤: 응답 없음
```

주소를 받은 사람은 별도의 열쇠 없이 안의 비밀 값을 읽는다. 주소를 메신저 단체방이나 이슈 게시판에 붙이면 비밀번호를 붙인 것과 같다. 회수할 때는 **허용 목록에서 먼저 지우고, 그다음 연결을 끊는다.** 순서를 바꾸면 끊긴 상대가 그 사이에 다시 들어올 수 있다.

## 5. 직접 경로와 브라우저 중계로 보는 성능 차이

네이티브 피어는 DERP에서 연결을 시작하고, 연결 후보의 UDP 주소를 광고한다. 후보에는 장치의 인터페이스 주소와 STUN으로 알아낸 외부 관측 주소가 들어갈 수 있다. 각 피어에서 보낸 패킷으로 NAT에 생긴 임시 대응 관계를 이용해 직접 경로가 열리면 이후 터널 패킷을 그쪽으로 보낼 수 있다. 직접 연결 성립 여부는 양쪽 NAT의 포트 매핑과 필터링, 방화벽, 연결 상태에 달려 있다. 중계 경로가 선택되면 DERP 접속이 통신 경로에 계속 들어간다. 공개 Tailcat DERP의 속도 제한과 서비스 보장 범위도 이 경로에서 고려할 요소다. [경로 후보 광고 코드](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/tailcat.go#L1664-L1698), [공개 중계와 서비스 안정성 안내](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/README.md#stability)

| 경로 | WireGuard 패킷이 지나가는 곳 | 의미 |
|---|---|---|
| 네이티브 사이의 직접 연결 | 송신 피어와 수신 피어 사이의 UDP | 중계 경유에 따른 거리와 대기열 비용이 빠진다 |
| 네이티브 사이의 중계 연결 | 두 피어에 연결된 DERP | 직접 UDP가 성립하지 않는 곳에서도 데이터를 전달할 수 있다 |
| 브라우저가 포함된 연결 | 브라우저가 WebSocket으로 연결한 DERP | 웹 앱과 네이티브 쪽이 같은 터널 데이터로 상호 운용된다 |

검토한 브라우저 빌드에선 Go의 `js/wasm` 환경이 네이티브 UDP 소켓을 열 수 없다. 이에 따라 코드가 UDP 후보 광고를 생략하고, DERP에 WebSocket으로 연결한다. 네이티브 DERP 클라이언트에도 중계의 WebSocket 업그레이드를 별도로 사용하는 구현이 들어 있다. 브라우저에 직접 경로를 추가하는 WebRTC 작업은 공개 이슈에 추적되어 있다. [브라우저 예외 처리](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/tailcat.go#L1671-L1679), [DERP의 WebSocket 호환 경로](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/derpwebsocket.go), [브라우저 직접 연결 이슈](https://github.com/tailscale/tailcat/issues/4)

앱에서 읽는 전송률은 **실제로 받은 데이터의 양**과 전송 시작부터 수신 검증까지의 시간으로 정의할 수 있다.

$$
R_{\mathrm{app}} = \frac{8B_{\mathrm{received}}}{t_{\mathrm{verified}}-t_{\mathrm{send}}}
\quad[\mathrm{bit/s}]
$$

짧은 메시지는 연결 수립 시간에 크게 좌우되고, 큰 데이터는 전송 경로의 대역폭과 수신 처리 속도의 영향을 더 많이 받는다. 경로를 비교하려면 같은 크기의 데이터를 보내고 직접·중계 여부, 연결 준비 상태, 수신 바이트 범위를 함께 기록해야 한다. Tailcat의 `Client.Ping()`은 DERP를 통한 발견 메시지의 왕복을 재며, 승인 콜백이나 재시도 대기가 그 시간에 포함될 수 있다. `Client.DiscoPing()`은 경로 탐색을 촉발하며 직접 경로의 엔드포인트나 응답을 전달한 DERP 지역을 결과에 담는다. [Ping과 DiscoPing의 계약 및 구현](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/tailcat.go#L2352-L2456)

## 6. 로컬에서 CLI와 브라우저로 주고받은 결과

Apple Silicon Mac에서 Go 1.27.4로 고정한 소스를 빌드했다. 브라우저 동작은 헤드리스 Chrome에서 검증했다. 통합 테스트는 `127.0.0.1`에서 새 중계를 올리고 합성 데이터와 일회용 키를 만든다. 로컬 소켓을 여는 데 권한이 필요한 실행 환경에서는 루프백 바인딩 권한을 가진 실행 세션을 사용했다. [CLI 테스트](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/cmd/tailcat/pipe_test.go#L17-L69), [브라우저 테스트](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/web/wasm_test.go#L400-L543),

| 통과한 테스트 | 실제로 확인한 결과 | 테스트 소요 |
|---|---|---:|
| `TestLocalDERPMode` | CLI 수신 프로세스의 표준 출력에서 합성 문자열 20바이트가 일치하고 양 끝이 정상 종료 | 2.21초 |
| `TestAllowClient` | 새 키의 승인과 거절, 키 하나에 대한 승인 호출의 중복 방지 | 1.64초 |
| `TestDisconnectClient` | 선택한 피어의 통신과 재접속을 막고 다른 피어가 응답을 계속 받음 | 2.15초 |
| `TestBrowserSendsTextUI` | 브라우저의 28바이트 UTF-8 문자열을 네이티브 Go 수신 서비스에서 대조 | 11.02초 |
| `TestBrowserReceivesTextUI` | 네이티브 송신 쪽의 19바이트 UTF-8 문자열을 브라우저 UI에서 대조 | 1.61초 |

표의 시간에는 테스트 준비 작업과 기능 검사가 들어간다. 브라우저 두 테스트를 같은 프로세스에서 실행할 때는 WebAssembly 빌드 결과를 공유하므로 실행 순서와 캐시 상태도 각 행의 시간에 영향을 준다. 이 환경은 앱의 로컬 상호 운용성을 확인한다. 별도 장비 사이 NAT 통과율, 공개 DERP 처리량, 대용량 전송 지연은 추가 실험 항목이다. [브라우저 테스트의 WebAssembly 빌드 캐시](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/web/wasm_test.go#L95-L117)

재현은 확인한 커밋의 복제본에서 실행한다. Go는 `go.mod`의 도구 체인 요구 사항을 충족해야 하며 브라우저 테스트에는 Chrome이나 Chromium이 필요하다. 테스트 실행 전 최초 빌드에는 Go 모듈 다운로드가 필요할 수 있다. [소스 빌드 안내](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/INSTALL.md#go-toolchain), [Go 버전 선언](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/go.mod#L1-L3)

```sh
git rev-parse HEAD
go version
demo_dir=$(mktemp -d)
go build -o "$demo_dir/tailcat" ./cmd/tailcat
"$demo_dir/tailcat" --version

go test -count=1 -run '^TestLocalDERPMode$' ./cmd/tailcat
go test -count=1 -run '^Test(AllowClient|DisconnectClient)$' .
go test -count=1 -run '^TestBrowser(Sends|Receives)TextUI$' ./web --run-headless-browser-tests
```

## 7. 어떤 제약이 사용처를 결정하나

짧게 살아 있는 실행 환경에서 통제된 데이터 한 건을 전달하거나, 프로그램 두 개를 연결해 동작을 확인할 때는 계정 구성과 호스트 네트워크 변경이 적다는 점이 실용적이다. 반복 운영부터는 키를 누구에게 발급하고 언제 회수하는지가 결정의 중심이다. 장치 목록, 조직의 일괄 정책, 감사 요구가 있다면 관리 제어 평면을 쓰는 구성에서 그 기능을 확인할 수 있다. Tailcat을 라이브러리로 사용하는 경우에는 리스너와 권한 정책에 더해 **Go API와 주소·프로토콜 형식의 변경 가능성**, **중계의 서비스 수준**, **네이티브와 웹의 경로 차이**까지 배포 단위에 포함된다. [공식 위협 모델](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/SECURITY.md#threat-model), [안정성 정책](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/README.md#stability), [Tailscale 제어·데이터 평면 문서](https://tailscale.com/docs/concepts/control-data-planes)

## 참고 링크

- 공개 초기의 설계 목표와 등장 배경. [Tailscale의 Tailcat 발표](https://tailscale.com/blog/tailcat)
- 연결 주소와 네트워크 경로, 공개 중계의 운영 조건. [검토한 커밋의 Tailcat README](https://github.com/tailscale/tailcat/blob/4b79d11c8ee9ea1010007a5b50a8dd6ad04f20b2/README.md)
- 네이티브 경로의 직접 연결과 DERP 중계에 관한 배경. [Tailscale 연결 유형](https://tailscale.com/docs/reference/connection-types), [DERP 서버](https://tailscale.com/docs/reference/derp-servers)
- Go 애플리케이션이 사용할 수 있는 리스너와 클라이언트 API. [Tailcat Go 패키지 문서](https://pkg.go.dev/github.com/tailscale/tailcat)
