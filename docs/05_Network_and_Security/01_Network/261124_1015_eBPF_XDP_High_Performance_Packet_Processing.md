# 10GbE에서 패킷당 67나노초, Linux는 어디에서 시간을 줄이는가

### 10GbE 링크에는 최소 크기 이더넷 프레임이 초당 약 1,488만 개 들어온다. 트래픽이 한 CPU 코어에 집중되면 프레임 사이 간격은 67.2ns다. 네이티브 XDP는 드라이버의 수신 경로에서 eBPF를 실행해, 커널이 일반 패킷 자료구조를 만들기 전에 폐기·전송·통과를 결정한다. CoNEXT 2018 실험에서는 단일 코어 폐기가 24 Mpps에 도달했다. Cilium은 이 위치에서 원격 노드로 서비스 패킷을 넘기고, Quilkin은 게임용 UDP만 골라 AF_XDP 소켓의 사용자 공간 프록시로 보낸다

같은 10Gbps라도 작은 패킷이 몰리면 서버가 처리할 패킷 수가 크게 늘어난다. 웹 서버가 요청을 읽기도 전에 NIC 수신 큐와 커널 네트워크 처리에 CPU가 소진될 수 있다. 특히 폐기할 패킷까지 범용 스택 앞부분을 거치면, 애플리케이션에 남겨야 할 연산 시간을 수신 처리에 쓰게 된다.

XDP(eXpress Data Path)는 Linux의 수신 경로에 짧은 프로그램을 붙여 이 비용을 줄인다. 서버 개발자가 볼 부분은 패킷의 크기와 빈도, 판정에 필요한 정보, 판정 후 패킷이 도착해야 할 위치다. CoNEXT 2018의 같은 호스트에서 얻은 비교 수치와 Linux·Cilium·Quilkin의 문서를 바탕으로 각각을 살펴본다. [CoNEXT 2018 XDP 논문](https://doi.org/10.1145/3281411.3281443), [Linux AF_XDP 문서](https://docs.kernel.org/networking/af_xdp.html)

## 1. 한눈에 보기

| 항목 | 하는 일 | 서버가 얻는 것 | 확인할 조건 |
|---|---|---|---|
| 일반 Linux 소켓 | 커널이 IP·TCP/UDP를 처리하고 앱에 데이터를 전달 | 기존 앱과 방화벽, 라우팅, 관측 도구를 함께 사용 | 병목이 수신 경로에 있는지 |
| eBPF | 커널이 제공하는 훅에서 검증된 프로그램 실행 | 커널 소스 변경 없이 패킷 처리·관측 로직 확장 | 훅마다 쓸 수 있는 컨텍스트와 헬퍼 |
| 네이티브 XDP | RX 드라이버에서 패킷의 다음 경로 결정 | 폐기·전달할 패킷의 일반 스택 처리 비용 절감 | 드라이버 지원과 실제로 빠른 경로를 타는 비율 |
| AF_XDP | 선택한 프레임을 사용자 공간 소켓과 공유 버퍼로 전달 | 사용자 공간 로직을 유지하며 패킷 I/O 비용 절감 | 수신 큐와 소켓 매핑, 실제 zero-copy 여부 |
| DPDK | 전형적인 PMD 구성에서 사용자 공간이 장치 큐를 직접 폴링 | 높은 패킷 처리율과 짧은 응답 지연을 목표로 설계 가능 | 전용 CPU 예산과 기존 네트워크 기능의 통합 비용 |

## 2. 10GbE가 코어 하나에 남기는 67.2ns

10GbE의 10Gbps는 초당 전송 비트 수다. CPU 입장에서는 **초당 몇 개의 패킷에 손을 대야 하는가**도 중요하다. 주소를 확인하고, 큐에서 꺼내고, 다음 처리 단계에 넘기는 작업은 작은 패킷에도 따라온다. Ethernet 최소 프레임 64바이트에는 프레임 검사 시퀀스(FCS)가 포함된다. 전송 시간에는 프리앰블과 SFD 8바이트, 프레임 사이 간격(IFG) 12바이트 시간도 더해진다. 따라서 한 방향 링크에서 프레임 하나가 차지하는 최소 전송 간격은 84바이트 시간이다. [IETF RFC 5180 부록 A.1](https://datatracker.ietf.org/doc/html/rfc5180#appendix-A.1), [Cisco의 Ethernet 처리율 계산](https://sec.cloudapps.cisco.com/security/center/resources/network_performance_metrics.html)

$$
R_{\mathrm{pps}} = \frac{10^{10}}{8(64+8+12)}
  \approx 14.88 \times 10^6\ \mathrm{frames/s},
\qquad
t_{\mathrm{frame}} = \frac{1}{R_{\mathrm{pps}}} = 67.2\ \mathrm{ns}.
$$

| Ethernet 프레임 크기 | 링크에서 차지하는 전송 간격 | 10GbE 한 방향의 이론 처리율 | 프레임 간격 |
|---:|---:|---:|---:|
| 64 B | 84 바이트 시간 | 14.881 Mpps | 67.2 ns |
| 512 B | 532 바이트 시간 | 2.350 Mpps | 425.6 ns |
| 1,518 B | 1,538 바이트 시간 | 0.813 Mpps | 1,230.4 ns |

Mpps는 초당 백만 패킷을 의미한다. 표의 1,518바이트는 VLAN 태그가 없는 Ethernet 프레임에서 1,500바이트 페이로드를 담는 경우다. 같은 링크를 채운 상태에서 64바이트 프레임은 1,518바이트 프레임보다 초당 약 18.3배 많이 도착한다.

67.2ns는 한 코어가 전체 수신을 맡는다고 가정할 때의 **평균 처리 예산**이다. 드라이버는 여러 프레임을 한 번에 꺼낼 수 있고, 실제 프레임의 종단 간 지연에는 큐 대기와 이후 처리도 들어간다. 3.6GHz 코어라면 평균 예산은 약 242사이클이다. NIC의 RSS(Receive Side Scaling)는 흐름을 수신 큐로 분산해 코어를 여럿 쓸 수 있게 하지만, 하나의 흐름이나 일부 큐에 부하가 몰리면 그 큐가 먼저 포화된다. [Linux 네트워크 수신 분산 문서](https://docs.kernel.org/networking/scaling.html)

## 3. 패킷이 애플리케이션에 도착하기까지

일반적인 Linux 수신에서는 NIC가 DMA로 수신 버퍼에 데이터를 쓰고, 드라이버가 RX 큐에서 처리할 프레임을 가져온다. Linux의 NAPI는 보통 인터럽트를 계기로 수신 작업을 예약하고, 한 번의 poll에서 정해진 예산만큼 프레임을 처리한다. 범용 스택을 타는 경로에서는 패킷의 길이, 데이터 위치, 프로토콜 등 메타데이터를 담는 `struct sk_buff`(줄여서 `skb`)를 준비한다. `skb`가 기존 버퍼를 참조할 수 있으므로, 구조체를 준비하는 비용과 패킷의 모든 바이트를 다시 복사하는 비용은 구분해야 한다. [Linux NAPI 문서](https://docs.kernel.org/networking/napi.html), [Linux sk_buff 문서](https://docs.kernel.org/networking/skbuff.html)

동일 흐름의 프레임은 조건이 맞으면 GRO(Generic Receive Offload)에서 합쳐져 상위 계층의 처리를 줄인다. 이후 방화벽과 연결 추적(conntrack), 라우팅 등을 거쳐 로컬 소켓 또는 포워딩으로 이어진다. 통과하는 훅은 패킷의 목적지와 호스트 설정에 따라 다르다. 로컬 TCP 서버라면 커널이 순서가 있는 바이트 스트림을 구성하고, 일반 소켓을 읽을 때 데이터가 애플리케이션 버퍼로 복사되는 경로가 흔하다.

`iptables`의 `raw` 경로는 연결 추적보다 이른 위치에서 패킷을 폐기할 수 있다. 그래도 해당 패킷의 `skb`는 이미 만들어져 있다. 네이티브 XDP는 드라이버에서 `skb`를 만들기 전에 판정한다. 일찍 폐기하면 일반 스택의 객체 준비와 후속 처리 비용을 아낄 수 있고, 통과시키면 기존 TCP·UDP 소켓과 방화벽이 계속 처리한다. [XDP 원 논문 3·4장](https://github.com/tohojo/xdp-paper/blob/master/xdp-the-express-data-path.pdf), [XDP 프로그램 타입 문서](https://docs.ebpf.io/linux/program-type/BPF_PROG_TYPE_XDP/)

```mermaid
flowchart LR
  NIC["NIC<br/>DMA로 RX 버퍼에 기록"] --> RX["드라이버 RX 큐<br/>NAPI poll"]
  RX --> XDP["네이티브 XDP<br/>프레임마다 eBPF 실행"]
  XDP -->|"PASS"| SKB["skb 준비"]
  SKB --> STACK["일반 스택<br/>GRO · 방화벽 · 라우팅 · TCP/UDP"]
  STACK --> SOCK["일반 소켓 또는 커널 포워딩"]
  XDP -->|"DROP"| DROP["프레임 폐기"]
  XDP -->|"TX"| TX["수신한 인터페이스에서 송신"]
  XDP -->|"REDIRECT"| REDIR["다른 인터페이스 · CPU · AF_XDP 소켓"]
  XDP -->|"ABORTED"| ERR["폐기 · 예외 트레이스"]
```

## 4. eBPF는 실행 방식이고 XDP는 수신 훅이다

eBPF는 커널에 로드할 작은 프로그램을 작성하고 실행하는 방식이다. 시스템 호출 관련 추적 지점이나 소켓, 네트워크 장치처럼 목적에 맞는 훅에 붙인다. C 등으로 만든 프로그램은 eBPF 바이트코드가 되고, Linux는 로드 시 **verifier**로 레지스터의 타입, 메모리 접근 범위, 루프의 종료 가능성 등을 분석한다. 커널과 아키텍처가 지원하는 곳에서는 JIT로 기계어로 바꿔 실행한다. 검증에 통과해도 방화벽 규칙이 서비스의 의도대로 동작하는지는 별도로 확인해야 한다. [Linux eBPF verifier 문서](https://docs.kernel.org/bpf/verifier.html), [libbpf의 프로그램 수명주기](https://docs.kernel.org/bpf/libbpf/libbpf_overview.html)

XDP 프로그램은 `xdp_md` 컨텍스트에서 프레임의 시작과 끝(`data`, `data_end`), 수신 인터페이스와 큐 번호 등을 받는다. 헤더를 읽기 전에 그 길이가 버퍼에 들어 있는지 확인해야 한다. **BPF 맵**에는 사용자 공간에서 갱신할 정책, 로드 밸런서의 백엔드 목록, 프로그램이 늘리는 카운터를 담는다. 이렇게 하면 패킷마다 실행되는 데이터 평면을 짧게 유지하고, 정책과 설정 변경은 제어 평면에서 처리할 수 있다. [Linux BPF 맵 문서](https://docs.kernel.org/bpf/maps.html), [XDP 컨텍스트와 동작](https://docs.ebpf.io/linux/program-type/BPF_PROG_TYPE_XDP/)

| 반환값 | 의미 | 적용 예 |
|---|---|---|
| `XDP_PASS` | 일반 Linux 스택으로 계속 전달 | 정상 서비스 패킷, XDP에서 판단하기 어려운 형식 |
| `XDP_DROP` | 현재 위치에서 폐기 | 헤더만으로 확실히 거를 수 있는 트래픽 |
| `XDP_TX` | 수신한 인터페이스에서 내보냄 | 헤더를 갱신한 뒤 같은 포트로 전달하는 경로 |
| `XDP_REDIRECT` | 지정한 인터페이스·CPU·AF_XDP 소켓으로 보냄 | 네트워크 포워딩 또는 사용자 공간 프록시 |
| `XDP_ABORTED` | 처리 오류를 나타내고 프레임을 폐기 | 예외를 추적할 때. 정상적인 정책 폐기에는 `XDP_DROP` 사용 |

`XDP_REDIRECT`에서는 헬퍼가 목적지를 지정하고, 드라이버가 프레임을 큐에 담아 NAPI poll 안에서 묶어 전달한다. 반환값은 전달 요청을 나타내므로 성공 여부는 목적지 큐와 오류 카운터까지 확인해야 한다. [Linux XDP redirect 문서](https://docs.kernel.org/bpf/redirect.html)

| XDP 모드 | 어디서 실행하나 | 운영상 차이 |
|---|---|---|
| Native(`XDP_DRV`) | NIC 드라이버 수신 경로 | 일반 수신용 `skb`를 만들기 전에 실행. NIC와 드라이버 조합이 지원해야 한다 |
| Generic(`XDP_SKB`) | `skb`가 준비된 뒤 범용 수신 경로 | 네이티브 지원이 없는 환경에서도 기능을 확인할 수 있다. `skb` 준비 비용은 남는다 |
| Hardware offload(`XDP_HW`) | 지원되는 NIC 하드웨어 | 호스트 CPU에 도달하기 전에 처리할 수 있다. 사용할 수 있는 헬퍼·맵·동작은 하드웨어 구현에 따른다 |

### 4.1 코드로 보는 수신 판정

아래 교육용 프로그램은 Ethernet 헤더 전체가 수신 버퍼에 들어 있는지만 확인한다. 짧아서 헤더를 읽을 수 없는 프레임은 폐기하고 나머지는 Linux 스택으로 넘긴다. 드라이버와 장비가 이미 짧은 프레임을 거르면 이 분기가 드물게 실행된다. C 소스가 eBPF 오브젝트로 바뀐 뒤 로더를 통해 네트워크 인터페이스에 붙고, 실제 동작을 결정하는 값은 함수의 반환값이다.

```c
#include <linux/bpf.h>
#include <linux/if_ether.h>
#include <bpf/bpf_helpers.h>

SEC("xdp")
int check_ethernet_header(struct xdp_md *ctx)
{
    void *data = (void *)(long)ctx->data;
    void *data_end = (void *)(long)ctx->data_end;
    struct ethhdr *ethernet = data;

    if ((void *)(ethernet + 1) > data_end)
        return XDP_DROP;

    return XDP_PASS;
}

char LICENSE[] SEC("license") = "GPL";
```

IPv4나 UDP 헤더까지 파싱하려면 VLAN 태그, IPv4의 가변 헤더 길이, IP 단편을 고려해야 한다. 가령 첫 조각이 아닌 IP 단편에는 목적지 포트가 없을 수 있다. 운영 프로그램은 지원 범위를 먼저 정하고, 판단할 수 없는 패킷의 처리 방식을 정책에 명시한다. [XDP 프로젝트의 패킷 파싱 실습](https://github.com/xdp-project/xdp-tutorial/tree/main/packet01-parsing)

## 5. 단일 코어 24 Mpps가 가리키는 것

CoNEXT 2018 논문의 폐기 실험은 64바이트 프레임을 보내고 각 방식이 단일 코어에서 얼마나 많이 버릴 수 있는지 측정했다. 논문 환경은 100GbE급 실험 장비에서 RSS, 수신 큐, 커널 설정 등을 조정했다. 논문 `4.1의 처리율과 그 역수를 나란히 놓으면 다음과 같다. [CoNEXT 2018 논문 4.1절](https://github.com/tohojo/xdp-paper/blob/master/xdp-the-express-data-path.pdf), [저자의 벤치마크 자료](https://github.com/tohojo/xdp-paper/tree/master/benchmarks)

| 같은 호스트에서 비교한 단일 코어 폐기 | 처리율 | 포화 처리율의 역수 |
|---|---:|---:|
| Linux, conntrack 경유 | 1.8 Mpps | 555.6 ns/패킷 |
| Linux, iptables raw | 4.8 Mpps | 208.3 ns/패킷 |
| 네이티브 XDP | 24.0 Mpps | 41.7 ns/패킷 |
| DPDK(testpmd) | 43.5 Mpps | 23.0 ns/패킷 |

24 Mpps는 같은 실험의 raw 경로보다 5배 높다. 이 폐기 성능을 10GbE의 14.88 Mpps와 비교하면 실험 환경의 단순 폐기 용량이 해당 링크의 이론 수신율을 넘는다. 41.7ns는 처리율을 역산한 값으로, 패킷 하나의 왕복 지연이나 애플리케이션 응답시간은 별도 지표다. 논문의 다른 실험에서 Katran L4 로드 밸런서는 1코어 5.2 Mpps, 비교 대상 IPVS는 1.2 Mpps였다. 백엔드 선택·헤더 수정·송신을 하는 서비스의 용량은 폐기만 하는 실험과 따로 잡아야 한다. [CoNEXT 2018 논문 4·5장](https://doi.org/10.1145/3281411.3281443)

### 5.1 통과 비율이 높을수록 비용 구조가 바뀐다

논문에서 XDP가 카운터만 늘리고 모든 패킷을 기존 raw 경로로 통과시키자, 단일 코어 처리율은 4.8 Mpps에서 4.5 Mpps로 내려갔다. 패킷당 XDP 판정 비용을 $c_x$, 뒤에서 생략할 수 있는 작업 비용을 $c_s$, XDP에서 폐기하는 비율을 $d$라고 두면, 모든 패킷이 기존 경로에서 $c_s$를 치르는 비교 모델은 다음과 같다. 두 경로에 공통으로 드는 드라이버 수신 비용은 계산에서 상쇄한다.

$$
C_{\mathrm{base}} = c_s,\qquad
C_{\mathrm{XDP}} = c_x + (1-d)c_s,\qquad
C_{\mathrm{base}}-C_{\mathrm{XDP}} = d c_s - c_x.
$$

예를 들어 $c_x=15\ \mathrm{ns}$, $c_s=150\ \mathrm{ns}$라고 가정하면 조기 폐기 비율이 10%를 넘을 때 평균 비용이 줄어든다. 실제 수치는 맵 조회, 캐시 적중률, 패킷 크기와 CPU에 따라 달라진다. 포워딩이나 AF_XDP를 비교할 때는 조기 처리 경로에 남는 헤더 변경·송신·링 관리 비용까지 넣어야 한다. [원 논문 4.1절의 PASS 및 카운터 실험](https://github.com/tohojo/xdp-paper/blob/master/xdp-the-express-data-path.pdf)

### 5.2 DPDK와 비교할 때는 CPU 예산과 지연도 본다

DPDK의 전형적인 Poll Mode Driver(PMD)는 사용자 공간에서 NIC의 수신·송신 디스크립터를 반복해서 읽는다. 별도 패킷 처리 코어를 두기 때문에 논문의 DPDK 실험에서는 유입량이 낮아도 해당 코어가 계속 바빴다. 같은 실험에서 XDP의 CPU 사용률은 유입량과 함께 증가했다. DPDK 쪽이 유리한 지표도 있다. 논문의 다른 NIC로 전달하는 실험에서 100 pps일 때 평균 지연은 XDP 82µs, DPDK 2µs였다. 1 Mpps에서는 각각 7µs, 3µs였다. 인터럽트 처리 시간과 지속 폴링의 차이가 낮은 부하의 지연에 드러난 사례다. [DPDK PMD 문서](https://doc.dpdk.org/guides/prog_guide/ethdev/ethdev.html), [CoNEXT 2018 논문 4.2–4.3절](https://github.com/tohojo/xdp-paper/blob/master/xdp-the-express-data-path.pdf)

Linux의 일반 소켓·라우팅·방화벽은 XDP에서 통과시킨 트래픽에 그대로 적용할 수 있다. 전형적인 DPDK 우회 경로에서는 이 기능들이 필요할 때 애플리케이션이나 별도 구성 요소와 연동해야 한다. 그래서 유휴 CPU 여유와 기존 Linux 운영 방식이 중요한 호스트, 수신 큐를 전용 코어로 맡기는 패킷 처리 장비는 다른 선택을 할 수 있다.

## 6. AF_XDP는 선택한 프레임을 사용자 공간에 넘긴다

XDP에서 처리 결정을 끝낼 수 없는 경우도 있다. 게임 프록시는 세션 정보와 서비스 설정을 읽고 여러 필터를 적용해야 한다. 이 로직은 사용자 공간에서 실행하면서, 해당 게임 프레임만 드라이버에서 골라 **AF_XDP 소켓(XSK)**으로 보낼 수 있다.

AF_XDP 소켓은 네트워크 인터페이스와 RX 큐에 바인딩된다. 패킷을 받을 XSK를 `XSKMAP`에 등록하고, XDP 프로그램은 그 맵을 조회해 대상 소켓을 지정한다. 실제 패킷 데이터는 **UMEM**이라는 등록된 메모리 영역에 놓인다. 링에는 패킷 내용 전체 대신 UMEM 내 주소와 길이 같은 디스크립터가 오간다. [Linux AF_XDP 문서의 UMEM과 XSKMAP](https://docs.kernel.org/networking/af_xdp.html#concepts)

| 링 | 방향 | 전달하는 것 |
|---|---|---|
| FILL | 사용자 공간 → 커널 | RX에 사용할 수 있는 빈 UMEM 프레임의 주소 |
| RX | 커널 → 사용자 공간 | 수신 패킷의 위치와 길이 |
| TX | 사용자 공간 → 커널 | 송신할 패킷의 위치와 길이 |
| COMPLETION | 커널 → 사용자 공간 | TX 처리가 끝나 다시 사용할 수 있는 프레임 주소 |

드라이버가 **zero-copy**를 지원하면 NIC DMA가 UMEM의 수신 버퍼를 직접 채울 수 있다. copy 모드에서도 동일한 소켓·링 모델을 사용하지만 패킷을 UMEM으로 복사한다. `XDP_ZEROCOPY`를 지정해 바인딩하면 지원 여부를 실패로 확인할 수 있고, 모드를 강제하지 않으면 커널이 copy 모드로 전환할 수 있다. Zero-copy를 쓰더라도 사용자 공간 필터가 별도 버퍼를 만드는 비용은 따로 남는다. FILL이 비거나 RX 소비가 늦어지면 버퍼 부족과 손실로 이어질 수 있으므로 큐별 수치로 확인한다. [Linux AF_XDP 문서의 바인딩 옵션](https://docs.kernel.org/networking/af_xdp.html#xdp-copy-and-xdp-zerocopy-bind-flags)

## 7. Cilium과 Quilkin은 각각 어디까지 처리하는가

### 7.1 Cilium의 Kubernetes 서비스 전달

Kubernetes Service는 고정된 주소나 포트 뒤에서 여러 Pod를 백엔드로 제공한다. Cilium의 `kubeProxyReplacement`는 소켓 수준 로드 밸런싱을 포함해 eBPF로 서비스 전달 기능을 구현한다. 여기에 `loadBalancer.acceleration=native`를 켜면, 해당 기능을 지원하는 드라이버에서 외부로부터 들어온 NodePort·LoadBalancer·ExternalIP 트래픽 중 원격 노드의 백엔드로 보낼 요청을 XDP에서 가속할 수 있다. 서비스 대체 기능과 드라이버 가속은 서로 다른 설정이다. 관측도 빨라진 경로에 맞춰 Cilium 카운터 등을 함께 본다. [Cilium의 LoadBalancer 및 NodePort XDP 가속 문서](https://docs.cilium.io/en/stable/network/kubernetes/kubeproxy-free/#loadbalancer-nodeport-xdp-acceleration)

### 7.2 Quilkin의 게임 서버 앞단 UDP 프록시

Quilkin은 Embark Studios와 Google Cloud가 공동 개발한 오픈소스 UDP 프록시다. 게임 서버 앞에서 플레이어의 데이터그램을 받아 구성된 필터를 적용하고, 선택한 게임 서버로 전달한다. [Google Cloud의 Quilkin 소개](https://cloud.google.com/blog/products/gaming/introducing-quilkin), [Quilkin UDP 서비스 문서](https://embarkstudios.github.io/quilkin/main/book/services/udp.html)

Linux에서 XDP I/O 경로를 사용하면 드라이버의 eBPF 프로그램이 UDP 목적지 포트를 읽는다. 공개 구현은 외부 서비스 포트, 프록시 세션에 쓰는 임시 포트 범위, QCMP 측정용 포트를 분류 대상으로 삼는다. 해당 패킷은 AF_XDP 소켓으로 리다이렉트하고, 분류 조건에 해당하지 않는 트래픽은 `XDP_PASS`로 기존 Linux 경로에 맡긴다. 사용자 공간의 Quilkin이 패킷 필터와 백엔드 선택을 맡는다. 인터페이스 선택과 zero-copy 요구 여부는 배포 설정에서 각각 지정할 수 있다. [Quilkin eBPF 분류 코드](https://github.com/EmbarkStudios/quilkin/blob/main/crates/ebpf/src/ebpf-main.rs), [Quilkin XDP 변경 기록](https://github.com/EmbarkStudios/quilkin/blob/main/CHANGELOG.md)

```mermaid
flowchart LR
  PLAYER["플레이어 UDP"] --> NIC["프록시 서버 NIC"]
  OTHER["일반 호스트 트래픽"] --> NIC
  NIC --> XDP["XDP<br/>프록시 대상인지 판정"]
  XDP -->|"프록시 UDP"| XSK["AF_XDP 소켓<br/>RX 큐 · UMEM"]
  XDP -->|"일반 트래픽"| OS["Linux 네트워크 스택"]
  XSK --> QUILKIN["Quilkin 사용자 공간<br/>세션 · 필터 · 목적지 선택"]
  QUILKIN --> GAME["게임 서버"]
```

두 사례의 차이는 XDP가 넘겨주는 목적지에서 드러난다. Cilium의 가속 대상은 원격 백엔드 쪽으로 전달할 서비스 패킷이다. Quilkin은 사용자 공간의 프록시로 옮기고 그곳에서 게임별 처리를 이어간다. 같은 수신 훅에서 시작해도 필요한 기능과 관측 지점은 달라진다.

## 8. 서버에서 평가할 때 볼 지표

| 확인 순서 | 함께 볼 지표 | 결과를 읽는 방법 |
|---|---|---|
| 1. 기준선 측정 | Gbps, pps, 프레임 크기 분포, RX 큐별 수신·손실 | 링크가 여유로워도 작은 패킷 부하로 한 코어와 큐가 포화될 수 있다 |
| 2. CPU 병목 확인 | 큐별 인터럽트, 코어별 softirq·CPU 점유, 애플리케이션 p99 | 평균 CPU 점유율로 가려지는 수신 편중을 찾는다 |
| 3. 훅과 모드 확인 | 드라이버의 실제 native 지원, 프로그램 부착 상태, AF_XDP의 copy 모드 | 개발 환경에서 동작한 경로와 운영 장비에서 실제로 쓰는 경로를 맞춘다 |
| 4. 같은 트래픽으로 비교 | XDP 없음, PASS 기준선, 실제 판정 정책의 pps·CPU·p99 | 프로그램 부착 비용과 실제로 생략한 스택 비용을 가른다 |
| 5. 손실 위치 확인 | NIC/RX 큐 드롭, XDP 판정별 카운터, redirect 오류, AF_XDP 링 손실, 앱 수신량 | 정책에 따른 폐기와 자원 고갈을 구분한다 |

`tcpdump`는 Linux 수신 경로의 뒤쪽에서 보는 도구다. 드라이버에서 바로 폐기하거나 송신한 프레임까지 추적하려면 XDP 카운터와 redirect 트레이스포인트를 함께 봐야 한다. 패킷마다 로그를 남기면 관측 자체가 처리 비용이 되므로, 운영에서는 코어별 집계 카운터와 필요할 때의 샘플링이 적합하다. 배포 후에는 큐별 부하, 정상 연결 성공률, 경로 변경 전후의 p99를 한 화면에서 비교하면 성능 이득과 잘못된 분류를 함께 발견할 수 있다. [Linux XDP redirect 진단 문서](https://docs.kernel.org/bpf/redirect.html#debugging-packet-drops), [Cilium의 XDP 관측 유의사항](https://docs.cilium.io/en/stable/network/kubernetes/kubeproxy-free/#loadbalancer-nodeport-xdp-acceleration)

HTTP 서버가 TLS나 DB에서 대부분의 시간을 쓴다면 XDP가 줄일 수 있는 시간은 수신 경로의 몫에 한정된다. 반면 작은 프레임이 많이 들어오는 서버에서 헤더만으로 폐기하거나 다음 전달 위치를 결정할 수 있다면, 같은 애플리케이션에 더 많은 CPU 시간을 남길 수 있다. 호스트에 도달하기 전에 이미 외부 회선이 포화되는 상황은 상위 네트워크에서 트래픽을 흡수해야 한다.

## 참고

- [서버개발자라면 알면 좋을 eBPF/XDP 고속 네트워크 처리](https://www.youtube.com/shorts/sscbn_kryNo)
- Høiland-Jørgensen 외, CoNEXT 2018 [The eXpress Data Path](https://doi.org/10.1145/3281411.3281443), [논문과 실험 자료](https://github.com/tohojo/xdp-paper)
- [Linux AF_XDP](https://docs.kernel.org/networking/af_xdp.html), [XDP redirect](https://docs.kernel.org/bpf/redirect.html), [eBPF verifier](https://docs.kernel.org/bpf/verifier.html)
- [Cilium의 kube-proxy 대체와 XDP 가속](https://docs.cilium.io/en/stable/network/kubernetes/kubeproxy-free/), [Quilkin UDP 서비스](https://embarkstudios.github.io/quilkin/main/book/services/udp.html)
- 같은 카테고리 [smoltcp·DPDK·AF_XDP와 VM 한 대의 웹 서버 실험](261121_2217_15_Million_Web_Servers_on_One_VM_smoltcp_DPDK_AF_XDP.md)
