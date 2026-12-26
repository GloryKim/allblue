# 두 유선 PC 사이의 ROS 2 카메라·라이다 전송

2026년 12월 21일 KST

수집 PC에서 발행하는 `sensor_msgs/msg/Image`와 `sensor_msgs/msg/PointCloud2`를 처리 PC에서 `rmw_zenoh_cpp`로 구독한다. 예시는 Ubuntu 24.04와 ROS 2 Jazzy 기준이다. 카메라와 라이다의 캡처 시각은 하드웨어 트리거로 맞춰져 있다고 가정한다.

## 적용 판단

1 Gb/s로 제한한 가상 링크에서 720p·20 Hz를 두 번씩 짧게 시험했다. Cyclone DDS와 Zenoh 라우터가 각각 1,020쌍을 모두 전달했다. 실행별 쌍 준비 p99의 중앙값은 각각 38.04 ms와 61.51 ms였다. Zenoh 직접 피어는 38.82 ms와 960/1,020쌍, Dora 네이티브는 49.68 ms와 979/1,020쌍, Dora ROS 중계는 163.77 ms와 999/1,020쌍을 기록했다.

지연을 줄이는 게 목표라면 같은 두 물리 PC에서 `rmw_cyclonedds_cpp`를 먼저 비교한다. DDS를 교체해야 하면 아래의 `rmw_zenoh_cpp` 라우터 구성으로 시작한다. Dora의 머신별 노드 배치가 필요하면 센서 SDK와 직접 연결한 네이티브 데이터플로부터 평가한다. 중계 방식은 기존 ROS 2 노드와의 연결에 사용할 수 있으며, 현장 적용 전에 프레임 쌍의 누락과 준비 p99를 확인한다.

### 먼저 알아둘 말

| 용어 | 쉬운 설명 |
| --- | --- |
| ROS 2 토픽 | 이름이 붙은 방송 채널. 카메라가 보내면 필요한 프로그램이 받아 본다 |
| RMW | ROS 2가 실제 통신 방식을 갈아 끼우는 자리. DDS나 Zenoh를 선택한다 |
| QoS | 놓친 데이터를 다시 보낼지, 몇 개까지 쌓아 둘지 정하는 약속 |
| 쌍 준비 시간 | 같은 순간의 사진과 라이다 점이 모두 도착할 때까지 걸린 시간 |
| p99 | 100번 가운데 99번은 이 시간 안에 끝난다는 값. 평균보다 드문 지연을 잘 보여 준다 |

## 두 PC에서 실행할 명령

예시에서 수집 PC의 유선 IP는 `192.168.0.10`이고 ROS 도메인은 `42`다. 실제 수집 PC의 유선 IP로 바꾸고 양쪽 ROS 노드에 같은 도메인 값을 사용한다. 기존 장치 드라이버와 처리 노드의 작업공간은 평소 실행할 때처럼 활성화한다. [ROS 2용 Zenoh 설치·연결 문서](https://github.com/ros2/rmw_zenoh/blob/jazzy/README.md#installation)

```mermaid
flowchart LR
  subgraph cap["수집 PC · 192.168.0.10 · ROS_DOMAIN_ID 42"]
    cam["카메라 드라이버<br/>Image"]
    lid["라이다 드라이버<br/>PointCloud2"]
    rt["rmw_zenohd 라우터<br/>TCP 7447 · 루프백과 유선 IP"]
  end
  subgraph prc["처리 PC · Zenoh 클라이언트 모드"]
    node["처리 노드<br/>쌍 판정과 처리"]
  end
  cam -->|"connect 127.0.0.1:7447"| rt
  lid -->|"connect 127.0.0.1:7447"| rt
  node -->|"connect tcp/192.168.0.10:7447"| rt
  rt ==>|"유선 링크로 Image·PointCloud2 전달"| node
```

수집 PC의 드라이버는 같은 PC의 라우터에 붙고, 처리 PC는 클라이언트로 그 라우터에 접속한다. 두 토픽의 짝은 하드웨어 캡처 타임스탬프나 공통 트리거 ID로 맞춘다.

**양쪽 PC에서 한 번씩 설치한다.**

```bash
sudo apt update
sudo apt install ros-jazzy-rmw-zenoh-cpp
```

**수집 PC의 첫 번째 터미널에서 Zenoh 라우터를 시작한다.** 로컬 센서 노드와 원격 처리 PC를 위해 루프백과 유선 IP에서 TCP 7447을 수신한다.

```bash
source /opt/ros/jazzy/setup.bash
ZENOH_CONFIG_OVERRIDE='listen/endpoints=["tcp/127.0.0.1:7447","tcp/192.168.0.10:7447"]' \
  ros2 run rmw_zenoh_cpp rmw_zenohd
```

**수집 PC의 드라이버 터미널에서 카메라와 라이다를 실행한다.** 두 드라이버를 다른 터미널에서 실행한다면 두 터미널에 아래 환경을 적용한다.

```bash
source /opt/ros/jazzy/setup.bash
# 장치 드라이버 작업공간을 사용한다면 해당 install/setup.bash도 source한다.
export ROS_DOMAIN_ID=42
export RMW_IMPLEMENTATION=rmw_zenoh_cpp
export ZENOH_CONFIG_OVERRIDE='connect/endpoints=["tcp/127.0.0.1:7447"]'

# 여기서 기존 카메라와 라이다의 ros2 launch 또는 ros2 run 명령을 실행한다.
```

**처리 PC에서 Zenoh 클라이언트를 시작한다.** `192.168.0.10`은 위 라우터를 실행한 수집 PC의 주소다. 이 터미널에서 실제 처리 노드도 시작한다. [원격 Zenoh 라우터에 클라이언트 연결](https://github.com/ros2/rmw_zenoh/blob/jazzy/README.md#connecting-to-the-zenoh-router-on-another-host)

```bash
source /opt/ros/jazzy/setup.bash
# 처리 노드 작업공간을 사용한다면 해당 install/setup.bash도 source한다.
export ROS_DOMAIN_ID=42
export RMW_IMPLEMENTATION=rmw_zenoh_cpp
export ZENOH_CONFIG_OVERRIDE='mode="client";connect/endpoints=["tcp/192.168.0.10:7447"]'

ros2 topic list --no-daemon -t
ros2 topic echo /camera/image_raw --once --field header --qos-reliability best_effort
ros2 topic echo /lidar/points --once --field header --qos-reliability best_effort
```

예시 토픽 이름은 장치 드라이버의 토픽 목록에 맞게 바꾼다. `echo`의 `best_effort`는 연결 확인용이다. 실제 처리 노드의 QoS는 발행자와 호환되어야 하며, 프레임 손실 허용 여부에 맞춰 결정한다. 두 토픽의 짝은 하드웨어 캡처 타임스탬프 또는 공통 트리거 ID로 판정한다. [ROS 2 QoS 호환성](https://repo.test.ros2.org/en/jazzy/Concepts/Intermediate/About-Quality-of-Service-Settings.html)

별도 프로세스 두 개가 수집 컨테이너에서 각각 `Image`와 `PointCloud2`를 발행하는 상태로 위 `list`와 `echo`를 실행했다. 처리 컨테이너에서 두 타입과 `header.stamp` 수신을 확인했다.

## Dora-rs 1.2.0으로 연결하는 방법

Dora는 머신별 데몬과 YAML 데이터플로를 제공한다. 두 머신의 Dora 데몬은 **Zenoh**로 서로 연결한다. 센서 SDK에서 Dora Arrow 채널로 직접 발행하는 방식과 양쪽 애플리케이션이 ROS 2를 계속 쓰는 중계 방식을 모두 실험했다. [Dora의 분산 데이터 경로](https://github.com/dora-rs/dora/blob/v1.2.0/docs/architecture.md#distributed-deployment)

```mermaid
flowchart LR
  subgraph cap["수집 PC · ROS 도메인 42"]
    drv["카메라·라이다<br/>ROS 2 노드"]
    rel1["Dora 중계 노드<br/>직렬화된 ROS 바이트를 Arrow에 담음"]
    d1["Dora 데몬 capture"]
    co["Dora 코디네이터<br/>192.168.0.10:6013"]
  end
  subgraph prc["처리 PC · ROS 도메인 43"]
    d2["Dora 데몬 processing"]
    rel2["Dora 중계 노드<br/>ROS 메시지로 재발행"]
    node["처리 노드"]
  end
  drv --> rel1 --> d1
  d1 <==>|"Zenoh · 포트 5456"| d2
  d2 --> rel2 --> node
  co -.->|"그래프 시작과 관리"| d1
  co -.-> d2
```

기존 토픽을 중계할 때는 양쪽 PC에 [Dora 1.2.0 CLI](https://github.com/dora-rs/dora/releases/tag/v1.2.0)를 설치한다. Jazzy의 `rclpy`를 쓸 수 있는 환경에서 아래처럼 Dora Python 의존성을 설치한다. 컨테이너 실험에는 Ubuntu 24.04의 NumPy 1.26과 함께 로드되는 PyArrow 20.0.0을 사용했다.

```bash
source /opt/ros/jazzy/setup.bash
python3 -m venv --system-site-packages .dora-relay
source .dora-relay/bin/activate
python -m pip install dora-rs==1.2.0 pyarrow==20.0.0
dora --version
```

중계 구성은 두 노드로 이뤄진다. 수집 PC의 노드는 ROS 2 토픽을 구독해 Dora 채널로 넘기고, 처리 PC의 노드는 받은 데이터를 다시 ROS 2 토픽으로 발행한다. 토픽명은 장치에 맞추며, 실험에서는 QoS `reliable`과 큐 깊이 5를 사용했다.

**수집 PC의 코디네이터 터미널**에서 실행한다. 아래 예시의 수집 PC와 처리 PC 주소는 각각 `192.168.0.10`과 `192.168.0.20`이다.

```bash
dora coordinator --interface 192.168.0.10 --port 6013
```

**수집 PC의 드라이버·데몬 터미널**에서 ROS 환경과 Dora 가상환경을 활성화하고 아래 설정을 적용한다. 기존 드라이버는 같은 ROS 환경에서 별도 터미널로 실행한다.

```bash
export ROS_DOMAIN_ID=42
export RMW_IMPLEMENTATION=rmw_fastrtps_cpp
export ROS_AUTOMATIC_DISCOVERY_RANGE=LOCALHOST
dora daemon --coordinator-addr 192.168.0.10 --machine-id capture \
  --zenoh-listen 192.168.0.10:5456 --zenoh-no-multicast
```

**처리 PC의 처리 노드·데몬 터미널**에서도 ROS 환경과 Dora 가상환경을 활성화하고 아래 설정을 적용한다. 실제 처리 노드는 이 PC의 `ROS_DOMAIN_ID=43`에서 구독한다.

```bash
export ROS_DOMAIN_ID=43
export RMW_IMPLEMENTATION=rmw_fastrtps_cpp
export ROS_AUTOMATIC_DISCOVERY_RANGE=LOCALHOST
dora daemon --coordinator-addr 192.168.0.10 --machine-id processing \
  --zenoh-listen 192.168.0.20:5456 --zenoh-connect tcp/192.168.0.10:5456 \
  --zenoh-no-multicast
```

두 데몬이 연결되면 수집 PC의 새 터미널에서 그래프를 시작한다. `dataflow.yml`은 위 두 중계 노드를 각 machine-id에 배치해 직접 작성한 데이터플로 파일이다.

```bash
dora start --coordinator-addr 192.168.0.10 ./dataflow.yml --attach
```

이 실험의 ROS 중계는 수집 PC에서 직렬화된 ROS 메시지 바이트를 Arrow 바이트 배열에 담고, 처리 PC에서 그 바이트를 ROS로 재발행한다. 수집·처리 PC에 서로 다른 ROS 도메인을 부여했으므로 실제 PC 간 전달은 Dora 데몬이 담당한다. 현장에서는 다른 ROS 노드와 도메인 및 QoS를 맞춘다. Dora의 공식 YAML ROS 2 브리지는 타입 정보를 이용해 CDR과 Arrow 구조체 사이를 변환하는 별도 구성이다. [Dora ROS 2 브리지](https://github.com/dora-rs/dora/blob/v1.2.0/docs/ros2-bridge.md)

## 카메라와 라이다를 짝짓는 코드

두 센서의 메시지는 도착 순서가 섞일 수 있다. 도착한 순서가 아니라 촬영 시각으로 짝지어야 한다. 다음은 ROS 없이 원리만 확인하는 Python 예제다.

```python
from collections import OrderedDict

class PairMatcher:
    """촬영 시각(ns)이 같은 카메라와 라이다 메시지를 짝짓는다"""

    def __init__(self, tolerance_ns=0, keep=5):
        self.tolerance, self.keep = tolerance_ns, keep
        self.waiting = {"camera": OrderedDict(), "lidar": OrderedDict()}
        self.dropped = 0

    def add(self, kind, stamp, message):
        other = self.waiting["lidar" if kind == "camera" else "camera"]
        near = min(other, key=lambda s: abs(s - stamp), default=None)
        if near is not None and abs(near - stamp) <= self.tolerance:
            return stamp, {kind: message, "other": other.pop(near)}
        mine = self.waiting[kind]
        mine[stamp] = message
        while len(mine) > self.keep:      # 짝을 못 만난 오래된 것부터 버린다
            mine.popitem(last=False)
            self.dropped += 1
        return None

m = PairMatcher(keep=2)
events = [("camera", 100), ("lidar", 100), ("camera", 150), ("camera", 200),
          ("lidar", 200), ("camera", 250), ("camera", 300), ("lidar", 300)]
done = [r[0] for kind, t in events if (r := m.add(kind, t, f"{kind}@{t}"))]
print("완성된 쌍:", done, "버린 메시지:", m.dropped, "대기 중:", list(m.waiting["camera"]))
```

```text
완성된 쌍: [100, 200, 300] 버린 메시지: 1 대기 중: [250]
```

150번 카메라 프레임은 라이다가 오지 않아 버려졌다. `keep`이 크면 늦게 온 짝을 더 기다릴 수 있지만 메모리와 지연이 늘어난다. 하드웨어 트리거로 시각이 정확히 같다면 허용 오차를 0으로 두고, 시각이 조금씩 다르다면 프레임 간격의 절반보다 작게 잡아야 옆 프레임과 잘못 짝지어지지 않는다. ROS 2에서는 `message_filters`가 이 역할을 한다. [ROS 2 message_filters](https://github.com/ros2/message_filters)

## 실험 환경

Apple Silicon Mac의 Rancher Desktop Linux VM에서 수집·처리 역할을 서로 다른 IP와 네트워크 네임스페이스의 컨테이너로 실행했다. 양쪽의 Linux 커널과 단조 시계 오프셋은 같다. 서로 다른 물리 PC에서 같은 방식으로 편도 지연을 측정할 때는 두 호스트의 시간 기준도 맞춘다. 실물 센서와 실제 스위치의 성능은 현장 측정 항목이다.

각 트리거에 같은 획득 시각을 부여한 합성 카메라 프레임과 포인트클라우드를 한 쌍씩 보낸다. 수신 데이터의 길이와 처음·마지막 바이트를 검사한다. `쌍 준비 p99`는 첫 발행 전에 기록한 생성 시각부터 두 콜백 모두 도착하기까지 걸린 시간의 99백분위값이다. 합성 네이티브 Dora는 Python으로 Arrow 배열을 발행한다. 나머지 경로의 시작점과 끝점은 같은 C++ ROS 2 노드다.

ROS RMW 경로와 Dora 중계에서 DDS를 쓰는 로컬 구간의 기본 실험 QoS는 `RELIABLE`, 깊이 5다. Dora 데이터플로 입력 큐 깊이도 5다.

완성률과 함께 실제 발행률을 확인한다. 전송이 밀리면 합성 발행 루프의 실제 속도가 낮아질 수 있다. 예를 들어 1080p·20만 점 입력은 30 Hz에서 초당 2.261 Gb의 원본 페이로드를 만든다. 1 Gb/s 제한의 첫 Cyclone DDS 실행은 330쌍을 모두 전달했고 실제 발행률은 12.305 Hz였다. 현장에서는 고정 하드웨어 트리거 주기에서 카메라와 라이다 드라이버의 큐 및 입력 누락까지 측정한다.

## 표를 읽기 전에: 회선이 정하는 하한

어떤 통신 방식을 쓰더라도 데이터를 회선에 싣는 시간보다 빨라질 수는 없다. 한 쌍의 크기를 $S$바이트, 회선 속도를 $R$비트/초, 발행 주기를 $f$라 하면 다음과 같다.

$$
t_{\text{전송}} = \frac{8S}{R}, \qquad \text{사용률} = \frac{8Sf}{R}
$$

```python
def frame(width, height, points):
    return width * height * 3 + points * 16   # RGB8 3바이트, XYZI 16바이트

cases = [("720p·12만 점·20Hz", frame(1280, 720, 120_000), 20),
         ("1080p·20만 점·30Hz", frame(1920, 1080, 200_000), 30)]

for name, size, hz in cases:
    print(f"{name}: 한 쌍 {size:,}바이트, 초당 {size * 8 * hz / 1e9:.3f} Gb")
    for link in (1.0, 2.5):
        ms = size * 8 / (link * 1e9) * 1000
        print(f"  {link} Gb/s 전송만 {ms:5.1f} ms, 주기 {1000 / hz:.1f} ms, 사용률 {ms * hz / 1000:.0%}")
```

| 조건 | 1 Gb/s 전송 시간 | 1 Gb/s 사용률 | 2.5 Gb/s 전송 시간 | 2.5 Gb/s 사용률 |
| --- | ---: | ---: | ---: | ---: |
| 720p, 12만 점, 20 Hz | 37.5 ms | 75% | 15.0 ms | 30% |
| 1080p, 20만 점, 30 Hz | 75.4 ms | **226%** | 30.1 ms | 90% |

헤더와 순간적인 몰아 보내기를 뺀 근사값이다. 이 표로 아래 측정을 읽으면 두 가지가 보인다.

- 1 Gb/s의 720p에서 Cyclone DDS의 p99 38.04 ms는 **전송 시간 37.5 ms와 거의 같다.** 소프트웨어를 더 바꿔도 줄일 여지가 작다. 더 빠르게 하려면 데이터 크기를 줄이거나 회선을 바꿔야 한다.
- 1080p·30 Hz는 1 Gb/s의 두 배가 넘는 데이터를 만든다. 이 조건에서 완성률 100%가 나왔더라도 30 Hz로 보냈다는 뜻이 아니다. 앞에서 적은 것처럼 실제 발행률이 12.305 Hz로 내려갔다. 압축, 해상도 축소, 2.5 Gb/s 이상의 회선 중 하나가 필요하다.

## 첫 측정

720p RGB8, XYZI 120,000점, 20 Hz 조건에서 트리거당 4,684,800바이트를 발행했다. 각 모드의 처음 30쌍을 예열로 제외했다. 가상 브리지에 속도 제한을 두지 않은 1회 예비 측정이다. `LARGE_DATA`는 Fast DDS의 TCP 전송 모드다. [Fast DDS 대용량 데이터 설정](https://github.com/ros2/rmw_fastrtps#large-data-transfer-over-lossy-network)

| 전송 방식 | 유효 쌍 | 쌍 준비 p50 | 쌍 준비 p99 |
| --- | ---: | ---: | ---: |
| Zenoh 라우터·원격 클라이언트 | 210/210 | 13.939 ms | 37.920 ms |
| Zenoh 직접 피어 | 210/210 | 7.285 ms | 21.135 ms |
| Fast DDS 기본 | 210/210 | 14.192 ms | 45.403 ms |
| Fast DDS `LARGE_DATA` | 210/210 | 7.250 ms | 17.214 ms |
| Cyclone DDS 기본 | 210/210 | 5.691 ms | 7.865 ms |
| Dora ROS 중계 | 210/210 | 38.931 ms | 112.789 ms |

640×480 RGB8, 20,000점, 10 Hz의 작은 입력에서는 네이티브 Dora와 Dora ROS 중계가 각각 70/70쌍을 전달했다. 쌍 준비 p99는 각각 9.980 ms와 40.107 ms였다. 같은 크기의 Zenoh 라우터 시험에서는 카메라 70개와 라이다 69개가 도착해 69/70쌍이 완성됐다.

720p 입력에 1 Gb/s 송신 속도 제한을 걸자 Zenoh 직접 피어가 180쌍 중 173쌍을 전달했다. 완성된 쌍의 준비 p99는 39.289 ms였다. 송신 `tbf`는 패킷 폐기 0건을 기록했으며 수신 콜백에서는 라이다 7개가 빠졌다. 같은 조건을 반복해 전송 모드와 큐 정책에 따른 차이를 확인한다.

## 반복 측정

02:53:33 KST 기준 중간 집계다. 완료한 실행 98회와 실행 오류 2회를 기록했다.
완성률은 모든 발행 쌍을 분모로 계산한다. 지연 열은 각 실행에서 완성된 쌍의 p99를 구해 실행별 중앙값과 범위를 표시한다.
Dora 네이티브는 Arrow 발행·수신, Dora ROS 중계는 C++ ROS 2 발행·수신 노드를 포함한 전체 경로다.

| 가상 링크·부하 | 전송 | 횟수 | 완성 쌍 | 실행별 p99 중앙값 | 실행별 p99 범위 |
| --- | --- | ---: | ---: | ---: | ---: |
| bridge-720p | Zenoh 라우터 | 2 | 872/900 (96.89%) | 78.20 ms | 45.84–110.56 ms |
| bridge-720p | Zenoh 직접 피어 | 2 | 900/900 (100.00%) | 24.36 ms | 24.31–24.41 ms |
| bridge-720p | Fast DDS 기본 | 2 | 900/900 (100.00%) | 45.81 ms | 39.43–52.19 ms |
| bridge-720p | Fast DDS TCP | 2 | 900/900 (100.00%) | 19.09 ms | 18.28–19.91 ms |
| bridge-720p | Cyclone DDS | 2 | 900/900 (100.00%) | 8.99 ms | 8.00–9.98 ms |
| bridge-720p | Dora 네이티브 | 2 | 900/900 (100.00%) | 33.27 ms | 32.74–33.79 ms |
| bridge-720p | Dora ROS 중계 | 2 | 900/900 (100.00%) | 125.08 ms | 101.15–149.01 ms |
| 1g-720p | Zenoh 라우터 | 3 | 11748/11790 (99.64%) | 66.70 ms | 56.32–77.25 ms |
| 1g-720p | Zenoh 직접 피어 | 2 | 960/1020 (94.12%) | 38.82 ms | 38.63–39.01 ms |
| 1g-720p | Fast DDS 기본 | 3 | 11788/11790 (99.98%) | 121.92 ms | 66.48–232.25 ms |
| 1g-720p | Fast DDS TCP | 2 | 1020/1020 (100.00%) | 63.92 ms | 63.41–64.43 ms |
| 1g-720p | Cyclone DDS | 2 | 1020/1020 (100.00%) | 38.04 ms | 37.97–38.10 ms |
| 1g-720p | Dora 네이티브 | 2 | 979/1020 (95.98%) | 49.68 ms | 48.36–51.00 ms |
| 1g-720p | Dora ROS 중계 | 2 | 999/1020 (97.94%) | 163.77 ms | 142.35–185.18 ms |
| 2.5g-1080p | Zenoh 라우터 | 2 | 1437/1440 (99.79%) | 89.13 ms | 84.63–93.62 ms |
| 2.5g-1080p | Zenoh 직접 피어 | 2 | 1419/1440 (98.54%) | 48.84 ms | 45.87–51.82 ms |
| 2.5g-1080p | Fast DDS 기본 | 2 | 1014/1440 (70.42%) | 458.71 ms | 230.45–686.98 ms |
| 2.5g-1080p | Fast DDS TCP | 2 | 1440/1440 (100.00%) | 68.24 ms | 52.44–84.03 ms |
| 2.5g-1080p | Cyclone DDS | 2 | 1440/1440 (100.00%) | 34.37 ms | 32.89–35.86 ms |
| 2.5g-1080p | Dora 네이티브 | 2 | 1266/1440 (87.92%) | 383.59 ms | 328.14–439.04 ms |
| 2.5g-1080p | Dora ROS 중계 | 2 | 996/1440 (69.17%) | 453.05 ms | 422.18–483.92 ms |
| 1g-1080p-overload | Zenoh 라우터 | 2 | 304/660 (46.06%) | 341.04 ms | 319.26–362.82 ms |
| 1g-1080p-overload | Zenoh 직접 피어 | 2 | 274/660 (41.52%) | 102.50 ms | 101.59–103.41 ms |
| 1g-1080p-overload | Fast DDS 기본 | 2 | 627/660 (95.00%) | 472.66 ms | 218.80–726.51 ms |
| 1g-1080p-overload | Cyclone DDS | 2 | 660/660 (100.00%) | 96.43 ms | 79.40–113.46 ms |
| 1g-1080p-overload | Dora 네이티브 | 2 | 110/660 (16.67%) | 138.07 ms | 104.27–171.86 ms |
| 1g-1080p-overload | Dora ROS 중계 | 2 | 53/660 (8.03%) | 172.89 ms | 160.37–185.42 ms |
| 1g-720p-best-effort | Zenoh 라우터 | 2 | 700/700 (100.00%) | 57.05 ms | 56.62–57.49 ms |
| 1g-720p-best-effort | Zenoh 직접 피어 | 2 | 581/700 (83.00%) | 47.38 ms | 38.84–55.92 ms |
| 1g-720p-best-effort | Fast DDS 기본 | 2 | 580/700 (82.86%) | 37.97 ms | 37.62–38.33 ms |
| 1g-720p-best-effort | Fast DDS TCP | 2 | 700/700 (100.00%) | 38.27 ms | 38.16–38.37 ms |
| 1g-720p-best-effort | Cyclone DDS | 2 | 690/700 (98.57%) | 51.14 ms | 37.59–64.69 ms |
| 1g-720p-best-effort | Dora 네이티브 | 2 | 682/700 (97.43%) | 50.67 ms | 49.89–51.45 ms |
| 1g-720p-best-effort | Dora ROS 중계 | 2 | 5/700 (0.71%) | 50.37 ms | 50.37–50.37 ms |
| 1g-720p-deeper-queue | Zenoh 라우터 | 2 | 700/700 (100.00%) | 57.45 ms | 55.89–59.01 ms |
| 1g-720p-deeper-queue | Zenoh 직접 피어 | 2 | 677/700 (96.71%) | 39.23 ms | 38.84–39.61 ms |
| 1g-720p-deeper-queue | Fast DDS 기본 | 2 | 700/700 (100.00%) | 140.38 ms | 64.44–216.32 ms |
| 1g-720p-deeper-queue | Fast DDS TCP | 2 | 700/700 (100.00%) | 66.07 ms | 65.63–66.51 ms |
| 1g-720p-deeper-queue | Cyclone DDS | 2 | 700/700 (100.00%) | 38.11 ms | 38.10–38.13 ms |
| 1g-720p-deeper-queue | Dora 네이티브 | 2 | 662/700 (94.57%) | 51.32 ms | 49.80–52.85 ms |
| 1g-720p-deeper-queue | Dora ROS 중계 | 2 | 677/700 (96.71%) | 211.66 ms | 164.34–258.98 ms |
| 1g-720p-15hz | Zenoh 라우터 | 2 | 626/630 (99.37%) | 57.70 ms | 54.50–60.90 ms |
| 1g-720p-15hz | Zenoh 직접 피어 | 2 | 606/630 (96.19%) | 38.82 ms | 38.40–39.25 ms |
| 1g-720p-15hz | Fast DDS 기본 | 2 | 630/630 (100.00%) | 53.95 ms | 51.17–56.73 ms |
| 1g-720p-15hz | Fast DDS TCP | 2 | 630/630 (100.00%) | 54.05 ms | 53.93–54.16 ms |
| 1g-720p-15hz | Cyclone DDS | 2 | 630/630 (100.00%) | 37.99 ms | 37.79–38.20 ms |
| 1g-720p-15hz | Dora 네이티브 | 2 | 623/630 (98.89%) | 49.42 ms | 48.66–50.19 ms |
| 1g-720p-15hz | Dora ROS 중계 | 2 | 629/630 (99.84%) | 137.12 ms | 135.56–138.68 ms |

가상 송신 링크의 `iperf3` 교정 결과는 설정 1000 Mb/s에서 TCP 수신 957 Mb/s, 설정 2500 Mb/s에서 TCP 수신 2390 Mb/s다.

반복 횟수는 대부분 조건당 2회다. 비슷한 값의 순위를 가리기에는 적으므로 큰 차이와 누락 여부를 중심으로 읽어야 한다. 전송 시간 계산과 짝짓기 예제는 이번에 따로 실행한 Python 코드이며 실물 센서 시험이 아니다.

## 참고

- [rmw_zenoh Jazzy 문서](https://github.com/ros2/rmw_zenoh/blob/jazzy/README.md)
- [ROS 2 QoS 설정](https://repo.test.ros2.org/en/jazzy/Concepts/Intermediate/About-Quality-of-Service-Settings.html)
- [Fast DDS 대용량 데이터 설정](https://github.com/ros2/rmw_fastrtps#large-data-transfer-over-lossy-network)
- [Dora 1.2.0 구조 문서](https://github.com/dora-rs/dora/blob/v1.2.0/docs/architecture.md)
- [ROS 2 message_filters](https://github.com/ros2/message_filters)
