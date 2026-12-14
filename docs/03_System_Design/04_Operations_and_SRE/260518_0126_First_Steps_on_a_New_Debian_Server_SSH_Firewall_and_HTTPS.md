# 새 서버의 첫날, SSH 접속부터 HTTPS 갱신까지 확인하는 순서

### Debian 초기 설정은 패키지 설치 목록보다 의존 관계를 이해하는 일이 중요하다. 일반 계정과 SSH 키를 먼저 검증하고, 관리 포트를 허용한 뒤 방화벽을 켜며, HTTP 도달성을 확인한 다음 인증서를 발급한다. 자동 업데이트와 인증서 갱신도 실제 동작을 확인해야 초기 구성이 끝난다.

새 서버를 받으면 설치할 도구부터 떠올리기 쉽다. 그러나 가장 먼저 확보해야 할 것은 설정이 바뀐 뒤에도 돌아올 수 있는 관리 경로다. 방화벽을 켜기 전에 SSH를 허용했는지, 비밀번호 인증을 끄기 전에 다른 터미널에서 키 로그인을 시험했는지가 명령 몇 개를 빨리 실행하는 것보다 중요하다.

David Álvarez Rosa의 [First Steps on a New Server](https://david.alvarezrosa.com/posts/first-steps-on-a-new-server/)는 여러 공급자의 서버를 다루며 다듬은 개인 초기 설정 절차다. 운영체제와 DNS, 일반 계정, 셸 설정, SSH 키, 시간·로케일, 방화벽, 자동 업데이트, fail2ban, nginx와 HTTPS를 차례로 다룬다. GeekNews의 [토픽 38916](https://news.hada.io/topic?id=38916)이 연결한 원문도 이 글이다. 괄호에 제시된 `david.alvarezrosa.com`은 별도 두 번째 주제가 아니라 원문 사이트에 해당한다.

이 보고서는 그 흐름을 바탕으로 각 설정의 목적과 확인 방법을 설명하고, 공식 문서로 적용 조건을 보강한다. **예제는 새로 설치한 Debian 계열 서버를 가정하며, 기존 운영 서버의 설정을 통째로 덮어쓰는 자동화 스크립트가 아니다.** 문서 작성 과정에서 사용자 서버의 SSH·방화벽·패키지 설정을 변경하거나 실제 인증서를 발급하지 않았다.

## 1. 초기 설정을 세 경로로 나눠 본다

첫째는 사람이 접속하는 **관리 경로**, 둘째는 방문자가 접속하는 **서비스 경로**, 셋째는 시간이 지나도 상태를 유지하는 **유지 경로**다.

| 경로 | 구성요소 | 성공을 확인하는 방법 |
|---|---|---|
| 관리 | 계정, sudo, SSH 키, 관리 포트 | 별도 터미널의 새 접속과 권한 상승 성공 |
| 서비스 | DNS, 외부·호스트 방화벽, nginx, TLS | 서버 바깥에서 실제 도메인으로 응답 확인 |
| 유지 | 자동 업데이트, 로그, 인증서 갱신, 복구 수단 | 스케줄·로그·갱신 시험·복구 절차 확인 |

```mermaid
flowchart TD
    A["OS·복구 콘솔·네트워크 확인"] --> B["일반 계정과 sudo 확인"]
    B --> C["새 SSH 키 접속 성공"]
    C --> D["SSH 정책 검증 후 적용"]
    D --> E["관리 포트 허용 후 방화벽 활성화"]
    E --> F["DNS와 HTTP 외부 접근 확인"]
    F --> G["TLS 발급과 HTTPS 확인"]
    G --> H["업데이트·인증서 갱신·복구 확인"]
```

다음 단계로 이동할 근거를 명령의 종료 코드 하나에만 두지 않는다. `systemctl`이 서비스를 실행 중이라고 표시해도 방화벽 때문에 외부 접속은 막혀 있을 수 있다. 인증서 발급에 성공해도 몇 달 뒤의 자동 갱신 경로는 다르게 실패할 수 있다.

## 2. 운영체제와 저장 공간: 개인의 선택과 일반 원칙을 구분한다

원문 저자는 데스크톱에서는 Arch를 쓰지만 서버에는 Debian을 선호하며, 파티션별 미래 사용량을 예측하기 어려워 큰 루트 파일시스템 하나와 swap을 두는 구성을 선택한다. 이는 운영을 단순하게 하는 개인 기준이다. 모든 서버에서 같은 디스크 구성이 정답이라는 의미는 아니다. [원문의 설치 선택](https://david.alvarezrosa.com/posts/first-steps-on-a-new-server/)

2026년 12월 14일 확인 기준 Debian의 stable은 **13, trixie**다. 실제 운영에서는 이미지의 릴리스와 보안 저장소 구성을 확인한다. “Debian을 설치했다”는 사실과 지원되는 패키지 저장소에서 업데이트를 받는 상태는 구분한다. [Debian 공식 릴리스 정보](https://www.debian.org/releases/)

```bash
# 서버: 설치된 환경과 저장 공간 확인
cat /etc/os-release
lsblk -f
df -h
swapon --show
```

루트를 하나로 모으면 어떤 디렉터리에 공간을 얼마나 나눌지 고민이 줄지만 로그·업로드·컨테이너 데이터가 루트 공간을 함께 소진할 수 있다. 별도 볼륨은 사용량을 격리할 수 있지만 크기 관리가 추가된다. swap도 부족한 메모리를 무제한 보완하는 장치가 아니다. 메모리 압박과 디스크 지연을 같이 관찰하고 용도에 맞춰 정한다.

장비를 받는 시점에는 공급자의 콘솔·시리얼·복구 모드가 실제로 있는지도 확인한다. 이후 SSH나 방화벽 설정이 잘못되면 이 경로가 복구 수단이 된다.

## 3. DNS는 주소를 알려 주고, 방화벽은 통과 여부를 결정한다

`A` 레코드는 IPv4 주소를, `AAAA`는 IPv6 주소를 도메인 이름에 연결한다. 둘 중 하나를 등록했다고 다른 주소 계열이 자동으로 준비되는 것은 아니다. 아래에서는 실제 도메인 대신 문서용 `example.com`을 사용한다.

```bash
# 로컬 PC 또는 외부 점검 호스트
dig example.com A +short
dig example.com AAAA +short
```

응답이 기대와 다르면 DNS 공급자의 권한 있는 설정과 캐시를 구분해 본다. 변경 내용은 레코드와 리졸버의 캐시에 따라 일정 시간 남을 수 있다. 반대로 올바른 IP가 보이더라도 TCP 포트, 클라우드 보안 그룹, 서버의 수신 주소는 아직 확인되지 않은 상태다.

특히 IPv4만 시험한 뒤 정상이라고 판단하면 IPv6의 오류를 놓친다. Let's Encrypt는 A와 AAAA가 모두 있으면 최초 도메인 검증 연결에서 IPv6를 우선한다. 잘못된 IPv6 서버가 응답하면 올바른 IPv4 서버가 있어도 검증이 실패할 수 있다. IPv6를 제공하지 않을 계획이라면 잘못 남아 있는 AAAA도 정리해야 한다. [Let's Encrypt의 IPv6 검증 설명](https://letsencrypt.org/docs/ipv6-support/)

집에서 운영할 때는 한 단계가 더 있다. CGNAT 환경에서는 도메인을 공인 IP에 연결해도 집의 포트 포워딩만으로 외부 요청이 서버에 도달하지 않을 수 있다. 저자의 별도 글은 VPS와 WireGuard를 사용하는 구성을 설명한다. 이 보고서는 공인 접근 경로가 이미 준비된 서버를 기본 사례로 삼는다. [Self-Hosting Behind CGNAT](https://david.alvarezrosa.com/posts/self-hosting-behind-cgnat/)

## 4. 첫 로그인: 일반 계정과 sudo를 시험하고 이동한다

첫 접속 방식은 공급자의 이미지에 따라 다르다. root 비밀번호가 제공될 수도 있고 일반 계정과 공개키가 이미 설치돼 있을 수도 있다. 원문의 root 첫 로그인은 한 가지 사례이며, 기존에 금지된 root 로그인을 새로 열어야 한다는 뜻은 아니다.

처음부터 주어진 관리자 계정에서 시스템을 갱신한다. `apt update`는 패키지 목록을 갱신하고, `full-upgrade`는 의존성 해결을 위해 설치된 패키지를 제거할 수도 있다. 제거 목록과 설정 파일 변경 질문을 읽어야 한다. [Debian apt 매뉴얼](https://manpages.debian.org/trixie/apt/apt.8.en.html)

```bash
# 서버: 이미 제공된 관리자 계정에서 수행
sudo apt update
sudo apt full-upgrade
sudo apt install sudo
```

root로 들어온 환경에서는 위 명령의 `sudo`를 생략한다. 비밀번호가 발급된 계정은 초기 비밀번호를 변경한다. 다음은 새 일반 관리자 이름으로 `admin`을 사용하는 예다.

```bash
# 서버: root 또는 sudo 가능한 기존 관리자
sudo adduser admin
sudo usermod -aG sudo admin
```

기존 세션을 유지한 채 다른 터미널에서 새 계정 접속과 권한을 확인한다.

```bash
# 로컬 PC
ssh admin@example.com
```

```bash
# 새로 연 서버 세션
id
sudo -v
```

계정 생성 성공, SSH 로그인 성공, sudo 사용 성공은 세 가지 다른 확인이다. 그룹 변경도 이미 로그인한 세션에는 즉시 반영되지 않을 수 있으므로 새 세션에서 검증한다.

## 5. Dotfiles: 익숙한 환경을 만들되 Git의 표시와 제외를 혼동하지 않는다

셸과 프롬프트 설정은 작업 실수를 줄이는 데 도움이 된다. 원문은 홈 디렉터리를 Git 저장소로 관리하고 zsh와 Starship을 설치하는 방식을 사용한다. 서버 운영에 특정 셸 프레임워크가 필수인 것은 아니다. [원문의 dotfiles 구성](https://david.alvarezrosa.com/posts/first-steps-on-a-new-server/)

홈 전체를 저장소로 삼으면 셸 설정과 함께 개인키·토큰·캐시도 같은 디렉터리 아래에 놓인다. 따라서 무심코 `git add .`를 실행하지 않도록 관리 범위를 명확하게 정해야 한다. 기존 설정 파일과 충돌하면 먼저 내용을 비교하고 백업한다. 남의 dotfiles를 가져온 뒤 로그인 셸이 그 안의 코드를 실행한다는 점도 이해해야 한다.

원문에서 사용하는 `status.showUntrackedFiles no`는 새 파일을 **상태 출력에서 숨기는 옵션**이다. `.gitignore`처럼 추가 대상을 제외하는 규칙이 아니다. [Git 설정 문서](https://git-scm.com/docs/git-config#Documentation/git-config.txt-statusshowUntrackedFiles), [gitignore 문서](https://git-scm.com/docs/gitignore)

```bash
# 홈을 Git 저장소로 관리하는 경우, 숨겨진 미추적 파일까지 확인
git -C "$HOME" status --untracked-files=all

# 공개해도 되는 설정 파일만 개별 지정하는 예
git -C "$HOME" add -- .zshrc .config/starship.toml
```

익숙한 셸이 꼭 필요하다면 패키지 제공 여부를 먼저 확인한다.

```bash
# 서버: 패키지가 제공되는지 확인한 후 설치
apt-cache policy zsh starship
sudo apt install zsh starship
chsh --shell "$(command -v zsh)"
```

새 세션을 열어 셸이 정상적으로 시작하는지 확인한다. 프롬프트 꾸미기보다 새 로그인과 복구가 우선이다. 배포판 저장소에 패키지가 없다면 설치 방법을 별도로 확인하며, 웹에서 찾은 설치 스크립트를 이해하지 않고 바로 실행하는 단계로 대체하지 않는다.

## 6. SSH 키: 접속 성공을 확인한 뒤 인증 정책을 바꾼다

### 6.1 공개키를 서버에 등록한다

로컬 PC에 관리용 키가 없다면 새 키를 만든다. 아래 경로에 파일이 이미 있으면 덮어쓰지 않고 기존 키를 확인하거나 다른 파일명을 선택한다.

```bash
# 로컬 PC
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519_server_admin
ssh-copy-id -i ~/.ssh/id_ed25519_server_admin.pub admin@example.com
ssh -i ~/.ssh/id_ed25519_server_admin \
  -o IdentitiesOnly=yes \
  -o PreferredAuthentications=publickey \
  -o PasswordAuthentication=no \
  -o KbdInteractiveAuthentication=no \
  admin@example.com
```

마지막 명령은 비밀번호 인증으로 조용히 우회하지 않고 키 접속이 되는지 확인하려는 예다. 키 파일 암호를 묻는 프롬프트는 서버 계정의 비밀번호 입력과 다르다. 개인키는 로컬에 남고 서버에는 공개키만 등록한다. [OpenSSH의 인증 설정](https://manpages.debian.org/trixie/openssh-server/sshd_config.5.en.html)

원문에는 필요할 때 일반 계정의 `authorized_keys`를 root 계정에 복사하는 선택지도 있다. 이는 그 파일의 **모든 공개키에 root 로그인 권한을 줄 수 있고 기존 root 파일을 덮어쓸 수 있는 작업**이다. 일반 계정과 sudo로 관리할 수 있다면 필수 단계가 아니다. root 접근이 필요한 환경은 허용할 키를 개별 검토하고 기존 키 목록도 보존한다.

### 6.2 설정 파일보다 실제 적용값을 확인한다

다음은 일반 계정의 공개키 로그인만 허용하고 원격 root 로그인을 막는 정책의 예다. 비밀번호·PAM 기반 추가 인증을 사용하는 환경은 동일하게 적용하지 않는다.

```text
PubkeyAuthentication yes
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
```

`PermitRootLogin prohibit-password`는 root의 비밀번호·키보드 대화형 인증을 막는 정책이며 `no`와는 다르다. 또한 SSH 비밀번호 인증을 끄더라도 sudo에서 로컬 계정 비밀번호를 사용할 수 있다.

Debian은 `/etc/ssh/sshd_config.d/*.conf`를 주 설정 앞에서 읽는다. OpenSSH는 특별히 정한 예외가 없으면 먼저 얻은 값을 사용한다. 따라서 `99-hardening.conf`처럼 번호가 큰 파일을 추가했다고 모든 기존 설정이 덮이는 것은 아니다. cloud 이미지의 파일과 `Match` 조건까지 포함한 결과를 확인한다. [Debian sshd_config 매뉴얼](https://manpages.debian.org/trixie/openssh-server/sshd_config.5.en.html)

```bash
# 서버: 문법·키 파일 유효성 확인
sudo /usr/sbin/sshd -t

# 서버: 실제 관리 접속 조건을 넣어 결과 확인
# 아래 IP와 호스트는 문서용 값이며 실제 접속 주소로 바꾼다.
sudo /usr/sbin/sshd -T \
  -C user=admin,host=client.example,addr=203.0.113.10,laddr=192.0.2.10,lport=22 \
  | grep -E '^(pubkeyauthentication|permitrootlogin|passwordauthentication|kbdinteractiveauthentication) '

# 앞의 검사에 성공한 경우, Debian의 ssh 서비스에 설정 재적용
sudo systemctl reload ssh
```

`-t`는 설정 검사이고, `-T -C`는 연결 조건을 반영한 설정 확인이다. 재적용 후에는 기존 터미널을 닫지 않은 상태에서 새 터미널로 다시 들어가 본다. 서비스 이름과 실행 옵션은 설치 방식에 따라 확인한다. [sshd의 검사 옵션](https://manpages.debian.org/trixie/openssh-server/sshd.8.en.html)

## 7. 시간대·로케일·호스트명은 장애 분석의 공통 언어다

시간대는 시간을 표현하는 방식이고 시간 동기화는 시계가 실제 시각과 맞는지를 관리하는 기능이다. 시간대를 바꿨다고 NTP 동기화까지 확인한 것은 아니다. [timedatectl 매뉴얼](https://www.freedesktop.org/software/systemd/man/latest/timedatectl.html)

```bash
# 서버: 한국시간 표시를 선택하는 예. 여러 지역을 운영하면 UTC도 선택할 수 있다.
sudo timedatectl set-timezone Asia/Seoul
timedatectl status
date --iso-8601=seconds
```

서비스 로그에 시간대 오프셋을 함께 남기면 공급자 콘솔, 애플리케이션, 인증서 로그를 비교하기 쉽다. 동기화 상태가 정상인지도 별도로 확인한다.

로케일은 문자 인코딩과 언어, 정렬·숫자·날짜 표현 등에 영향을 준다. 원문처럼 `en_US.UTF-8`을 쓸 수도 있고 필요에 따라 다른 UTF-8 로케일을 선택할 수도 있다.

```bash
# 서버: /etc/locale.gen에서 원하는 항목을 활성화한 뒤 실행
sudo apt install locales
sudoedit /etc/locale.gen
sudo locale-gen
sudo update-locale LANG=en_US.UTF-8
```

새 로그인에서 `locale`과 `locale -a`를 확인한다. Debian 버전에 따라 기본 로케일 파일 경로가 달라질 수 있으므로 특정 파일을 직접 덮기보다 설치된 `update-locale`의 동작을 확인한다. [Debian update-locale](https://manpages.debian.org/trixie/locales/update-locale.8.en.html)

호스트명은 장비를 식별할 이름이며 공개 DNS 레코드를 자동으로 등록하는 기능이 아니다.

```bash
sudo hostnamectl set-hostname web-01
hostnamectl status
cat /etc/hosts
```

`/etc/hosts`에는 기존 IPv4·IPv6·공급자 항목을 보존하면서 필요한 이름을 맞춘다. Debian에서 `127.0.1.1`에 호스트명을 적는 관례가 있지만, 기존 파일 전체를 세 줄짜리 예제로 교체해야 하는 것은 아니다.

## 8. 방화벽: 관리 통로를 허용한 뒤 닫는다

UFW는 Linux의 패킷 필터 규칙을 관리하기 쉽게 해 주는 도구다. 새 서버에서 기본 인바운드 정책을 거부로 정하고 필요한 포트만 허용하는 구성이 출발점이 될 수 있다. **실제 SSH 포트가 허용된 것을 먼저 확인한 뒤 활성화한다.** [UFW 매뉴얼](https://manpages.debian.org/trixie/ufw/ufw.8.en.html)

```bash
# 서버: 아래 예제는 SSH가 TCP 22를 사용하는 새 서버 기준
sudo apt install ufw
sudo ufw default deny incoming
sudo ufw allow 22/tcp
sudo ufw status numbered
sudo ufw enable
sudo ufw status verbose
```

SSH 포트를 바꾼 환경이나 VPN 경유 접속에는 실제 경로에 필요한 규칙을 사용한다. 관리 대역만 허용하는 정책도 가능하지만 그 대역이 현재 접속과 복구 경로를 포함하는지 먼저 확인한다. 활성화 후 별도 터미널에서 새 접속을 시험한다. 명령의 확인 질문을 건너뛰는 강제 옵션을 기본 예제에 넣을 이유는 없다.

방화벽은 서버 안에만 있지 않다.

```mermaid
flowchart LR
    C["외부 클라이언트"] --> D["DNS: A·AAAA"]
    D --> P["공급자 보안 그룹·라우터"]
    P --> F["호스트 방화벽"]
    F --> L["서비스 수신 주소·포트"]
    L --> N["nginx 사이트 선택"]
    N --> A["정적 파일·애플리케이션"]
```

각 계층에서 주소 계열과 포트가 맞아야 한다. IPv6 방화벽 적용 여부도 확인한다. UFW 매뉴얼은 IPv6 필터링에 `/etc/default/ufw`의 설정이 관계한다고 설명한다. 도메인에 AAAA를 추가했다면 IPv6도 관리 범위에 포함한다. [UFW의 IPv6 규칙](https://manpages.debian.org/trixie/ufw/ufw.8.en.html)

Docker를 나중에 설치한다면 `ufw status`만 보고 노출 포트를 판단하지 않는다. Docker 공식 문서는 공개한 컨테이너 포트의 트래픽이 UFW가 주로 사용하는 체인보다 앞서 우회될 수 있다고 설명한다. 호스트에 직접 설치한 nginx와 컨테이너의 포트 공개는 같은 경로라고 가정하지 않는다. [Docker와 UFW의 상호작용](https://docs.docker.com/engine/network/packet-filtering-firewalls/#docker-and-ufw)

## 9. 자동 보안 업데이트: 설치·실행 일정·설치 결과를 따로 본다

보안 패치는 사람이 며칠마다 기억해서 접속하는 일에만 의존하지 않는 편이 좋다. `unattended-upgrades`는 설정된 APT 출처에서 허용한 업데이트를 자동 적용한다. 어떤 저장소와 패키지를 대상으로 하는지 확인해야 “자동 보안 업데이트”라는 말의 실제 범위가 정해진다. [Debian unattended-upgrade](https://manpages.debian.org/trixie/unattended-upgrades/unattended-upgrade.8.en.html)

```bash
# 서버
sudo apt install unattended-upgrades apt-listchanges
sudo dpkg-reconfigure --priority=low unattended-upgrades

# 자동 실행 일정과 적용 대상 확인
systemctl list-timers --all apt-daily.timer apt-daily-upgrade.timer
sudo unattended-upgrade --dry-run --debug
```

설정은 `/etc/apt/apt.conf.d/` 아래에서 확인한다. 로그는 `/var/log/unattended-upgrades/`에 남고 dpkg 출력 로그도 별도로 존재한다. 타이머가 등록됐다는 사실, 최근 실행이 성공했다는 사실, 새 패키지의 코드가 실제로 실행되고 있다는 사실을 구분한다.

커널 교체나 일부 서비스 업데이트는 재부팅·프로세스 재시작 계획이 필요하다. 자동 재부팅의 허용 여부와 시간은 서비스 성격에 맞춰 정한다. 무조건 자동화하는 것과 자동화를 전혀 하지 않는 것 사이에, 보안 업데이트의 적용 범위와 점검·복구 시간을 명시하는 운영 방식이 있다.

## 10. fail2ban: 서비스가 켜진 것보다 jail이 로그를 읽는지가 중요하다

fail2ban은 인증 실패 같은 로그 패턴을 찾아 일정 조건을 넘긴 주소에 차단 작업을 적용한다. 로그를 읽는 백엔드, 실패를 찾는 필터, 차단을 수행하는 액션을 묶는 설정 단위가 **jail**이다. 패키지 설치와 SSH jail의 실제 감시는 다를 수 있다. [Fail2Ban 설정 매뉴얼](https://manpages.debian.org/trixie/fail2ban/jail.conf.5.en.html)

systemd journal을 사용하는 Debian 서버에서는 다음과 같은 별도 파일을 검토할 수 있다. 기존 배포판 기본값은 보존하고 변경분을 `.local`에 둔다.

```bash
sudo apt install fail2ban python3-systemd
sudoedit /etc/fail2ban/jail.d/sshd.local
```

```ini
[sshd]
enabled = true
backend = systemd
port = 22
maxretry = 5
findtime = 10m
bantime = 1h
```

포트와 차단 조건은 예시다. systemd 백엔드는 Python systemd 라이브러리를 사용하며 `logpath` 대신 필터의 `journalmatch`를 사용한다. `/var/log/auth.log`가 없는 호스트에 파일 경로만 설정하고 동작한다고 생각하면 실제 실패 기록을 놓칠 수 있다. [Fail2Ban의 systemd 백엔드](https://manpages.debian.org/trixie/fail2ban/jail.conf.5.en.html#Backends)

```bash
sudo fail2ban-client -t
sudo systemctl enable --now fail2ban
sudo systemctl restart fail2ban
sudo fail2ban-client status
sudo fail2ban-client status sshd
sudo journalctl -u fail2ban --since today
```

설정 검사가 실패하면 먼저 고친다. 정상 시작 뒤에도 SSH jail이 존재하고 로그를 읽는지 확인한다. 공유 NAT나 회사 네트워크에서는 여러 사용자가 같은 주소로 보일 수 있어 차단 정책이 정상 사용자를 함께 막을 수도 있다. [fail2ban-client 매뉴얼](https://manpages.debian.org/trixie/fail2ban/fail2ban-client.1.en.html)

fail2ban은 비밀번호 추측 시도와 잡음을 줄이는 보완 장치다. 공개키 관리, 접근 대역 제한, 취약점 패치, 애플리케이션 권한 분리를 대신하지 않는다.

## 11. nginx: 기본 페이지 다음에는 도메인에 맞는 응답을 확인한다

웹서버는 DNS부터 네트워크와 서비스까지 한 경로를 이어서 시험하기 좋다. 원문 저자는 nginx를 선택한다. 어떤 웹서버가 더 적합한지는 정적 파일·프록시·모듈·운영 경험에 따라 판단하고, 특정 구현이 모든 상황에서 더 가볍고 빠르다고 일반화하지 않는다.

```bash
# 서버
sudo apt install nginx
sudo systemctl enable --now nginx
sudo ufw allow 80/tcp
sudo nginx -t

# 외부 PC: 실제 도메인으로 확인
curl -I http://example.com/
```

기본 페이지가 보이면 HTTP 경로를 확인한 것이다. 다음에는 해당 도메인을 명시한 사이트를 만든다. Debian 패키지의 `sites-available`·`sites-enabled` 구조를 사용하는 예이며, 다른 배포 방식에서는 설정 포함 경로부터 확인한다.

```bash
# 서버: 새 사이트를 위한 경로를 준비한다.
sudo install -d -m 0755 /var/www/example.com
echo 'server setup ok' | sudo tee /var/www/example.com/index.html
sudoedit /etc/nginx/sites-available/example.com
```

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name example.com;

    root /var/www/example.com;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }
}
```

IPv6를 사용하지 않는 호스트는 IPv6 리스너의 사용 여부도 환경에 맞춰 정한다. 동일 이름의 설정이나 링크가 이미 있으면 내용을 먼저 비교한다.

```bash
# 서버: 이 이름의 활성화 링크가 없는 새 사이트 기준
sudo ln -s /etc/nginx/sites-available/example.com \
  /etc/nginx/sites-enabled/example.com
sudo nginx -t && sudo systemctl reload nginx
```

nginx는 주소·포트와 요청의 호스트 이름에 따라 사이트를 고른다. IP로 접속했을 때 나오는 기본 페이지와 도메인에 맞는 사이트 응답은 다른 확인이다. 문법 검사 후 재로드하고 도메인으로 실제 파일이 보이는지 확인한다. [nginx 공식 입문 문서](https://nginx.org/en/docs/beginners_guide.html)

## 12. HTTPS: 인증서 발급보다 갱신 경로가 오래 남는다

TLS 인증서를 받으려면 인증기관이 도메인을 제어하는지 검증해야 한다. HTTP-01은 `http://도메인/.well-known/acme-challenge/...`에 있는 응답으로 검증하며 외부의 **TCP 80** 접근이 필요하다. 로컬에서 다른 수신 포트를 고른다고 인증기관도 그 포트로 접속하는 것은 아니다. [Let's Encrypt의 challenge 유형](https://letsencrypt.org/docs/challenge-types/)

```bash
# 서버: DNS와 외부 HTTP 접근이 확인된 뒤
sudo ufw allow 443/tcp
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d example.com
```

Certbot의 nginx 플러그인은 인증서 발급과 웹서버 설정 적용을 함께 도울 수 있다. 발급 대상 이름을 명시하고 변경된 설정을 확인한다. 기존 nginx 설정이 복잡하다면 적용 전 백업과 차이 확인이 필요하다. [Certbot 사용자 가이드](https://eff-certbot.readthedocs.io/en/stable/using.html)

```bash
# 서버
sudo nginx -t
sudo certbot certificates
systemctl list-timers --all | grep -i certbot
sudo certbot renew --dry-run

# 외부 PC
curl -I https://example.com/
```

`renew --dry-run`은 일반적인 기본 설정에서 staging 서버를 사용해 갱신을 시험한다. 단순히 로컬 파일만 검사하는 명령은 아니며 플러그인에 따른 검증 작업을 수행한다. 별도 ACME 서버나 훅을 설정한 환경은 해당 동작도 확인한다. 또한 cron이나 다른 설치 방식으로 갱신할 수 있으므로, `certbot`이라는 systemd 타이머가 안 보인다는 이유만으로 미설정이라고 단정하지 않는다. [Certbot 자동 갱신 안내](https://eff-certbot.readthedocs.io/en/stable/using.html#automated-renewals)

```mermaid
flowchart LR
    D["DNS·HTTP 검증 경로"] --> I["인증서 발급"]
    I --> C["nginx에 적용"]
    C --> U["외부 HTTPS 확인"]
    U --> S["타이머·cron으로 갱신"]
    S --> D
    S --> R["필요한 서비스 재로드와 실패 알림"]
```

HTTP-01을 계속 사용할 계획이라면 최초 발급 후 80번 포트를 무조건 닫는 방식으로 갱신 경로를 끊지 않는다. 80번을 열 수 없는 환경은 DNS-01 같은 별도 검증 방식을 검토한다. DNS API 인증 정보를 쓴다면 그 권한과 보관 위치도 운영 대상이다. 와일드카드 인증서는 HTTP-01이 아닌 방식이 필요하다. [Let's Encrypt의 검증 방식 비교](https://letsencrypt.org/docs/challenge-types/)

인증서의 유효기간을 고정한 수동 달력보다 설치한 ACME 클라이언트의 갱신 정책과 실패 알림을 확인하는 편이 낫다. 암호화가 켜졌다는 사실은 애플리케이션의 접근 통제나 백업까지 완료됐다는 뜻은 아니다.

## 13. 접속이 안 될 때 계층별로 좁혀 간다

| 현상 | 먼저 확인할 것 | 구분하려는 원인 |
|---|---|---|
| 도메인이 다른 주소를 반환 | DNS 공급자 설정과 A·AAAA 조회 | 잘못된 레코드, 오래된 캐시 |
| IP 접속도 시간 초과 | 공급자 방화벽, 라우터, 호스트 방화벽 | 서비스보다 앞선 네트워크 차단 |
| SSH 키를 등록해도 로그인 실패 | 사용자명, 공개키, 권한, 최종 sshd 설정 | 다른 계정·키·인증 정책 적용 |
| 기존 SSH는 되는데 새 접속 실패 | 새 연결 경로와 적용한 규칙 | 유지 중인 세션이 숨기는 신규 차단 |
| nginx 실행 중인데 외부 HTTP 실패 | 수신 주소, 80번 규칙, 도메인별 사이트 | 로컬 실행 상태와 외부 도달성 차이 |
| 기본 페이지는 보이나 내 파일은 안 보임 | `server_name`, 활성화 링크, root 경로 | 다른 server 블록 선택 |
| 인증서 발급만 실패 | 80번 외부 접근, A·AAAA, 검증 응답 | ACME 검증 경로 오류 |
| 나중에 HTTPS가 만료됨 | 갱신 일정·로그·검증 경로·재로드 | 자동화 중단 또는 새 인증서 미적용 |

추가 관찰에는 다음 명령을 사용할 수 있다.

```bash
# 서버
sudo ss -lntp
sudo systemctl --failed
sudo journalctl -u ssh -u nginx --since today
sudo ufw status verbose

# 외부 PC: IPv6 경로가 있는 환경에서만 -6 결과를 평가한다.
curl -4 -I http://example.com/
curl -6 -I http://example.com/
```

외부 PC 자체에 IPv6 연결이 없으면 `curl -6` 실패를 서버 장애의 증거로 쓸 수 없다. CDN이나 리버스 프록시가 앞에 있다면 응답이 어디에서 생성됐는지도 구분한다. 여러 설정을 한 번에 바꾼 뒤 결과만 비교하기보다, 한 계층의 예상과 실제 관측을 맞춰 가는 편이 원인을 찾기 쉽다.

## 14. 초기 설정 다음에 남는 운영 과제

이 안내의 끝은 공개 HTTPS 응답을 가진 기본 서버다. 실제 서비스에는 데이터 백업·복원, 자원 사용량 감시, 로그 보존, 비밀 관리, 배포 권한, 변경 이력과 장애 대응이 더 필요하다.

| 남길 항목 | 필요한 이유 | 완료의 근거 |
|---|---|---|
| 복구 경로 | SSH·방화벽 변경 실패에서 복구 | 공급자 콘솔이나 별도 접속 수단 사용 가능 |
| 업데이트 정책 | 자동화 범위와 재시작 시점을 결정 | 적용 대상·일정·최근 성공 기록 |
| 인증서 갱신 정책 | 최초 발급 후에도 HTTPS 유지 | 갱신 시험과 실패 알림 경로 |
| 백업과 복원 절차 | 삭제·디스크·배포 실패에 대비 | 별도 보관본에서 실제 복원 확인 |
| 키·설정 인벤토리 | 권한 회수와 장비 이전에 사용 | 누가 어떤 키·계정·도메인을 관리하는지 기록 |
| 접근 권한 분리 | 운영자·배포 도구·서비스의 권한 구분 | 필요한 경로만 접근하는 계정과 파일 권한 |

초기 설정을 반복한다면 검증된 부분부터 cloud-init이나 구성 관리 도구로 옮길 수 있다. 다만 명령 목록을 자동 실행하는 것만으로 재실행 가능성이 생기지는 않는다. 계정·파일·링크가 이미 있을 때, 패키지 설정이 기존과 다를 때, 검증이 실패했을 때의 동작을 정해야 한다.

## 15. 발행 시각과 이 보고서의 검증 범위

원문 HTML의 `article:published_time`, 본문의 `time` 요소와 RSS의 `pubDate`는 같은 시각을 가리킨다.

| 기준 | 확인한 값 |
|---|---|
| 원문 발행 시각 | `2026-05-17T17:26:00+01:00` |
| RSS 발행 시각 | `Sun, 17 May 2026 17:26:00 +0100` |
| UTC 환산 | 2026년 5월 17일 16:26 |
| 한국시간 환산 | **2026년 5월 18일 01:26** |
| 파일명 접두사 | **`260518_0126`** |
| 원문 수정 메타데이터 | `2026-06-26T21:50:05+01:00` |

GeekNews에서 12월에 소개됐다는 사실과 원문이 5월에 발행됐다는 사실을 구분했다. 시간대 변환 때문에 한국시간 파일명은 원문 화면의 날짜보다 하루 뒤다. 근거는 원문 HTML과 [RSS](https://david.alvarezrosa.com/index.xml)이며, 함께 제공한 `260518_0126_New_Server_Source_Metadata.json`에 조회 값을 보존했다.

한국어 GeekNews 페이지는 이번 조사 도구에서 직접 열리지 않아 동일 토픽의 독일어 페이지로 원문 연결과 요약을 확인했다. 기술 설명은 David의 원문 전체 본문·각주와 Debian·OpenSSH·Git·UFW·nginx·Certbot 등의 공식 자료를 기준으로 작성했다. [동일 토픽의 열람 가능한 페이지](https://de.news.hada.io/topic?id=38916)

코드 블록은 적용 위치를 로컬 PC와 서버로 나눠 재구성했다. 셸 문법과 설정 예제의 구조는 점검했지만 Debian 실서버에서 패키지를 설치하거나 설정을 변경하는 통합 실행은 하지 않았다. 문서의 `example.com`과 예시 IP를 실제 운영 주소로 오인하지 않아야 한다. 필요하지 않은 장식 이미지는 넣지 않고 도식과 표로 경로를 설명했다.

## 참고

- [David Álvarez Rosa — First Steps on a New Server](https://david.alvarezrosa.com/posts/first-steps-on-a-new-server/), [원문 RSS](https://david.alvarezrosa.com/index.xml): 초기 설정 흐름, 개인 선택과 발행 시각.
- [GeekNews 토픽 38916](https://news.hada.io/topic?id=38916), [동일 토픽 독일어 페이지](https://de.news.hada.io/topic?id=38916): 최초 탐색 링크와 원문 연결.
- [Debian 릴리스 정보](https://www.debian.org/releases/), [apt 매뉴얼](https://manpages.debian.org/trixie/apt/apt.8.en.html): 지원 릴리스와 패키지 갱신.
- [Debian sshd_config](https://manpages.debian.org/trixie/openssh-server/sshd_config.5.en.html), [sshd](https://manpages.debian.org/trixie/openssh-server/sshd.8.en.html): 인증 정책, 설정 우선순위와 검사 모드.
- [Git의 status.showUntrackedFiles](https://git-scm.com/docs/git-config#Documentation/git-config.txt-statusshowUntrackedFiles), [gitignore](https://git-scm.com/docs/gitignore): 상태 표시와 제외 규칙의 차이.
- [timedatectl](https://www.freedesktop.org/software/systemd/man/latest/timedatectl.html), [Debian update-locale](https://manpages.debian.org/trixie/locales/update-locale.8.en.html): 시간·로케일 관리.
- [UFW 매뉴얼](https://manpages.debian.org/trixie/ufw/ufw.8.en.html), [Docker의 방화벽 문서](https://docs.docker.com/engine/network/packet-filtering-firewalls/): 인바운드 정책·IPv6와 컨테이너 공개 경로.
- [unattended-upgrade](https://manpages.debian.org/trixie/unattended-upgrades/unattended-upgrade.8.en.html): 허용한 업데이트 출처, 실행과 로그.
- [Fail2Ban jail 설정](https://manpages.debian.org/trixie/fail2ban/jail.conf.5.en.html), [fail2ban-client](https://manpages.debian.org/trixie/fail2ban/fail2ban-client.1.en.html): 로그 백엔드, jail과 점검 명령.
- [nginx 공식 입문](https://nginx.org/en/docs/beginners_guide.html): 정적 파일, 서버 설정과 재로드.
- [Certbot 사용자 가이드](https://eff-certbot.readthedocs.io/en/stable/using.html), [Let's Encrypt 검증 유형](https://letsencrypt.org/docs/challenge-types/), [IPv6 안내](https://letsencrypt.org/docs/ipv6-support/): 인증서 발급·갱신과 네트워크 조건.
- [Self-Hosting Behind CGNAT](https://david.alvarezrosa.com/posts/self-hosting-behind-cgnat/): 공인 인바운드 연결이 준비되지 않은 환경의 별도 구성.
