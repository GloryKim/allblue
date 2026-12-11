# NixOS 26.11 ‘Zokor’ 출시, 시스템을 올리기 전에 확인할 세 가지 버전

### NixOS 26.11은 GNOME 51, GCC 16, Nix 2.35를 도입했다. 새로 설치한 시스템에서 PostgreSQL 서비스를 켜면 기본 메이저 버전은 18이다. 기존 시스템을 올릴 때는 Nixpkgs 입력, 서비스의 호환성 기준인 system.stateVersion, 실제 데이터 형식을 따로 확인해야 한다. 26.05의 지원은 2026년 12월 31일에 끝나며, Nixpkgs 26.11은 Intel Mac용 패키지 지원을 종료했다.

NixOS 26.11 ‘Zokor’가 2026년 12월 3일 공개됐다. 릴리스 팀에 따르면 버그 수정과 보안 업데이트는 2027년 6월 30일까지 제공된다. 이전 안정판 26.05 ‘Yarara’는 2026년 12월 31일까지 지원된다. 기존 사용자가 결정할 일은 언제 새 세대를 배포할지, 그리고 데이터와 오래된 설정을 어떤 순서로 옮길지다. Mac에서 Nix만 쓰더라도 CPU 아키텍처에 따라 26.11 패키지를 사용할 수 있는지가 달라진다. [NixOS 26.11 공식 발표](https://nixos.org/blog/announcements/2026/nixos-2611/)

![NixOS 26.11 Zokor 공식 릴리스 아트워크](https://nixos.org/_astro/nixos-logo-26.11-zokor-lores.CZ-A0I0S_ZQ2Ya0.webp)

*아트워크: Sigmanificient, CC BY-SA 4.0. [공식 발표의 이미지 출처](https://nixos.org/blog/announcements/2026/nixos-2611/)*

## 1. 한눈에 보기

| 대상 | 26.11 변경 | 사용자에게 생기는 일 |
|---|---|---|
| 지원 일정 | 26.11은 2027-06-30까지, 26.05는 2026-12-31까지 지원 | 26.05 운영 호스트의 전환 일정을 정할 기준 |
| 데스크톱 | GNOME 51 ‘A Coruña’ | 화면 합성·녹화 개선과 함께 확장, 원격 화면 공유, 구형 GPU 환경 확인 |
| 빌드 도구 | GCC 15 → 16, LLVM 21 유지 | C/C++ 빌드의 표준 모드, 경고, 외부 모듈을 다시 검증 |
| 패키지 관리자 | Nix 2.35 계열 | Flake 소스의 지연 복사, 평가와 파일 전송 개선 |
| DB 기본값 | `system.stateVersion`이 26.11 이상이면 기본 PostgreSQL 18 | 신규 호스트 설정과 기존 DB 마이그레이션을 구분 |
| 초기 부팅 | 스크립트 기반 stage 1 제거 | 커스텀 initrd, 멀티패스, 초기 iSCSI를 실제 부팅에서 확인 |
| Mac 플랫폼 | Nixpkgs에서 `x86_64-darwin` 지원 종료 | Intel Mac의 네이티브 개발 셸과 CI 입력에 영향 |
| 패키지 소스 | `nixexprs.tar.xz`의 종료 일정 공지 | URL을 직접 쓰는 Flake와 CI는 `.tar.zst`로 변경 준비 |

공식 집계에서 기여자는 **3,348명**, 이전 릴리스 이후 커밋은 **73,910개**였다. Nixpkgs는 패키지 **8,486개 추가**, **23,965개 갱신**, **3,098개 제거**를 기록했다. NixOS는 모듈 **135개**와 옵션 **2,276개**를 추가했고, 모듈 **36개**와 옵션 **759개**를 제거했다. 패키지는 설치할 프로그램을, 모듈과 옵션은 서비스·부팅·네트워크처럼 운영체제 설정에 쓰는 규칙을 뜻한다. 기존 사용자에게는 자신이 설정에서 참조하는 모듈과 패키지의 변경이 특히 중요하다. [공식 발표의 집계](https://nixos.org/blog/announcements/2026/nixos-2611/), [NixOS 26.11 릴리스 노트](https://nixos.org/manual/nixos/stable/release-notes#sec-release-26.11), [Nixpkgs 26.11 릴리스 노트](https://nixos.org/manual/nixpkgs/stable/release-notes#sec-nixpkgs-release-26.11)

## 2. Nix, Nixpkgs, NixOS는 무엇이 다른가

| 이름 | 하는 일 | 예 |
|---|---|---|
| **Nix** | 선언을 평가하고 소프트웨어를 빌드하거나 캐시에서 가져오는 도구 | `nix build`, `nix develop` |
| **Nixpkgs** | 소프트웨어를 어떻게 빌드할지 정의하는 패키지 모음. NixOS 모듈도 이 저장소에서 관리한다 | GCC, PostgreSQL, NixOS 모듈 정의 |
| **NixOS** | Nix와 Nixpkgs의 모듈을 사용해 운영체제를 구성하는 Linux 배포판 | 사용자, SSH, 부트로더를 호스트 설정에 선언 |

Nix를 macOS나 다른 Linux 배포판에 설치한 개발자는 Nixpkgs로 프로젝트 도구를 맞출 수 있다. NixOS에서는 이 방식이 데스크톱, 커널, 시스템 서비스까지 이어진다. `configuration.nix`에 서비스를 켜고 옵션을 선언하면 평가된 설정에서 시스템 빌드 결과가 만들어진다. 이전 세대가 보존돼 있으면 부트 메뉴에서 다시 선택할 수 있다. [NixOS 매뉴얼의 구성 변경 안내](https://nixos.org/manual/nixos/stable/#sec-changing-config), [nixos-rebuild 공식 위키](https://wiki.nixos.org/wiki/Nixos-rebuild)

```mermaid
flowchart LR
  CFG["호스트 설정<br/>configuration.nix"] --> EVAL["Nix 평가와 빌드"]
  PKG["Nixpkgs 리비전<br/>flake.lock 또는 채널"] --> EVAL
  STATE["system.stateVersion<br/>일부 모듈의 기본값 결정"] --> EVAL
  EVAL --> GEN["새 시스템 세대"]
  GEN --> RUN["서비스 기동"]
  RUN --> DATA[("기존 DB·업로드 파일<br/>별도의 영구 데이터")]
```

시스템 세대가 가리키는 실행 파일과 구성은 돌아갈 수 있다. PostgreSQL 데이터 디렉터리나 애플리케이션이 수정한 파일은 별도의 저장 경로에 남는다. 새 버전으로 바꾼 DB 스키마가 이전 바이너리와 맞지 않을 수 있으므로 시스템 복구와 데이터 복구에 각각 필요한 시간을 계산한다.

## 3. 데스크톱과 빌드 도구의 변화

### 3.1 GNOME 51은 화면을 그리는 경로를 다듬었다

GNOME 51에서 Mutter는 화면 프레임을 전달하는 시점을 개선했다. 화면 녹화는 중복 작업과 버퍼 복사를 줄였고, 디스플레이 밝기는 재부팅이나 HDR 전환 후에도 기억한다. GNOME이 제거한 구형 NVIDIA 인터페이스의 영향을 받는 시스템이라면 드라이버 조합부터 확인한다. 사용자 환경에서는 GNOME Shell 확장, 외부 모니터, 절전 복귀, 화면 공유를 자주 쓰는 순서대로 시험할 수 있다. [GNOME 51 공식 릴리스 노트](https://release.gnome.org/51/)

### 3.2 GCC 16에서는 기존 소스도 빌드 결과가 달라질 수 있다

Nixpkgs는 GCC를 15에서 16으로 올렸고, 공식 발표가 명시한 LLVM 계열은 21이다. GCC 16은 명시적인 표준 옵션이 없을 때 C++20을 기본으로 사용한다. 예를 들어 구형 C++ 코드가 `concept`를 변수명으로 썼다면 C++20에서 예약어와 충돌할 수 있다. 경고 옵션의 기본 동작도 바뀌어 `-Werror`를 사용하는 CI에서는 이전에 통과하던 소스가 실패할 수 있다. 프로젝트가 지원하는 C++ 표준을 빌드 설정에 명시한 다음, 자체 코드와 외부 의존성의 오류를 나눠 본다. [Nixpkgs 26.11 하이라이트](https://nixos.org/manual/nixpkgs/stable/release-notes#sec-nixpkgs-release-26.11-highlights), [GCC 16 이식 가이드](https://gcc.gnu.org/gcc-16/porting_to.html)

Nixpkgs 위에 자체 패키지를 올리는 팀에는 컴파일러 외의 변화도 있다. `buildPythonPackage`와 `buildPythonApplication`은 구조화된 속성 표현을 기본 사용한다. `rustPlatform.cargoSetupHook`은 일부 네이티브 라이브러리에서 함께 들어온 소스 대신 Nixpkgs가 제공하는 라이브러리를 연결한다. OpenSSL이나 SQLite에 의존하는 Rust 패키지라면 빌드 성공과 함께 실제로 연결된 라이브러리와 런타임 테스트를 본다. [Nixpkgs 26.11 호환성 변경](https://nixos.org/manual/nixpkgs/stable/release-notes#sec-nixpkgs-release-26.11-incompatibilities)

### 3.3 Nix 2.35는 평가와 다운로드를 개선했다

Flake는 프로젝트의 입력과 출력에 이름을 붙이고, `flake.lock`에 해석한 입력을 기록한다. Nix 2.35는 소스 트리를 Nix 스토어로 복사하는 시점을 더 늦췄다. 패키지 집합을 읽기만 하는 경우처럼 빌드 입력으로 소스 전체를 복사할 필요가 없을 때 작업을 아낄 수 있다. Nix 상위 프로젝트는 mimalloc 적용으로 일부 평가 작업에서 5~12% 개선을 보고했다. 이 범위는 해당 평가 실험의 결과이고 전체 빌드나 배포 시간은 별도로 잰다. HTTP/3 전송은 기본으로 꺼져 있고, 사용하는 libcurl에 HTTP/3 지원이 있어야 적용된다. [Nix 2.35 릴리스 노트](https://nix.dev/manual/nix/2.35/release-notes/rl-2.35)

## 4. PostgreSQL 18과 system.stateVersion을 함께 읽는 법

`system.stateVersion`은 일부 서비스의 기존 데이터와 설정을 계속 사용할 수 있도록 기본값을 정하는 기준이다. **현재 배포판에 들어가는 패키지**는 Nixpkgs 입력에서 결정한다. 예를 들어 26.05에서 시작한 호스트의 Nixpkgs를 26.11로 올리면서 `system.stateVersion = "26.05";`를 유지할 수 있다. 26.11 신규 설치에서 PostgreSQL 서비스를 활성화하면 모듈은 18을 기본으로 선택한다. PostgreSQL 14처럼 새 Nixpkgs에서 제거된 패키지를 쓰고 있다면 이전 기준을 유지하더라도 별도의 DB 이전 계획이 필요하다. [NixOS 26.11 릴리스 노트](https://nixos.org/manual/nixos/stable/release-notes#sec-release-26.11), [NixOS 매뉴얼의 PostgreSQL 업그레이드](https://nixos.org/manual/nixos/stable/#module-services-postgres-upgrading)

| 확인할 값 | 어디에서 읽나 | 의미 |
|---|---|---|
| 시스템 패키지 집합 | Flake 입력 이름과 `flake.lock`, 또는 root의 Nix 채널 | 새 빌드가 가져올 Nixpkgs 리비전 |
| 기존 상태의 호환성 기준 | 호스트 설정의 `system.stateVersion` | 일부 서비스가 예전 기본값을 유지할지 |
| 모듈이 선택할 DB 패키지 | `services.postgresql.package`의 평가 결과 | 새 세대에서 실행할 PostgreSQL 바이너리 |
| 실제 서버와 파일의 버전 | DB 접속의 `SHOW server_version`과 데이터 디렉터리의 `PG_VERSION` | 현재 서버와 기존 데이터가 요구하는 메이저 버전 |

PostgreSQL 메이저 이전에는 확장 모듈과 백업 복원을 확인하고, 덤프 후 복원 또는 `pg_upgrade`를 고른다. `pg_upgrade --check`는 운영 전 사전 확인에 쓸 수 있다. 데이터 형식 전환이 끝난 뒤에는 애플리케이션 재연결, 권한, 쓰기와 읽기를 검증한다. 시스템 세대와 DB를 각각 어떻게 복구할지 결정하고 이전 데이터를 보존한다. [PostgreSQL 18의 pg_upgrade](https://www.postgresql.org/docs/18/pgupgrade.html), [PostgreSQL 18 릴리스 노트](https://www.postgresql.org/docs/release/18.0/)

## 5. 운영 호스트에서 먼저 찾아볼 호환성 변경

### 5.1 초기 부팅을 건드렸다면 실제 재부팅을 검증한다

부팅 초기에 커널은 initrd를 사용해 필요한 드라이버를 띄우고 루트 파일시스템을 찾는다. 26.05는 systemd를 쓰는 stage 1을 기본으로 바꿨고, 26.11은 기존의 스크립트 기반 구현을 제거했다. `boot.initrd.systemd.enable = false`로 이전 방식에 머물던 호스트, 초기 부팅 훅을 직접 넣은 시스템, 멀티패스나 iSCSI로 루트 디스크를 연결하는 시스템은 기존 구성을 점검해야 한다. 암호화 루트 볼륨을 쓰는 경우에는 새 세대로 실제 부팅해 암호 입력부터 마운트까지 검증한다. 실행 중인 시스템에서 서비스만 재시작하는 검증은 initrd를 지나지 않는다. [26.05의 stage 1 전환 안내](https://nixos.org/manual/nixos/stable/release-notes#stage-1-26.05), [26.11 호환성 변경](https://nixos.org/manual/nixos/stable/release-notes#sec-release-26.11-incompatibilities)

### 5.2 웹과 데이터 서비스는 구성 변경과 데이터 변경을 구분한다

| 사용 중인 기능 | 확인된 변경 | 업그레이드 전에 확인할 일 |
|---|---|---|
| Nginx 모듈 | 기본 워커 수가 `1`에서 `auto`로 바뀌었고 모듈이 지시어를 생성한다 | `appendConfig` 등에 직접 쓴 `worker_processes`를 찾아 중복 정의 제거 |
| Keycloak의 내장 DB 프로비저닝 | 모듈이 직접 만든 DB에 Unix 소켓 인증으로 접속한다 | 외부·별도 관리 DB라면 `services.keycloak.database.createLocally = false`를 검토하고 로그인까지 시험 |
| GitLab | GitLab 19 계열이 PostgreSQL 17 이상을 요구한다 | GitLab 버전과 DB 버전을 따로 확인하고 각 메이저 버전의 이전 순서를 정함 |
| Kafka | 패키지와 모듈에서 ZooKeeper 방식이 제거됐다 | 기존 클러스터의 KRaft 이전이 완료됐는지 확인 |
| MinIO | `services.minio` 모듈이 제거됐다 | S3 호환 API를 쓰는 앱·백업 도구를 목록으로 만들고 객체와 접근 정책의 이전 계획을 작성 |
| RKE2 1.36 계열 | 번들 기본 인그레스가 Traefik으로 전환됐다 | IngressClass, TLS, 폐쇄망에서 필요한 이미지 목록을 확인 |

Keycloak은 지난 Kubernetes 아키텍처에서 다룬 신원 공급자다. NixOS에 Keycloak을 직접 올린 팀이라면 클러스터 쪽 OIDC 설정을 그대로 두고도 호스트 이전 후 로그인이 실패할 수 있다. 이 경우는 게이트웨이나 토큰부터 바꾸기 전에 Keycloak이 기존 DB에 접속하는지 확인하는 편이 빠르다. Nginx의 중복 지시어는 구성 생성 단계에서, DB에 연결할 수 있는지와 기존 계정의 로그인은 서비스가 기동한 뒤에 확인한다. [NixOS 26.11 호환성 변경](https://nixos.org/manual/nixos/stable/release-notes#sec-release-26.11-incompatibilities), [Nixpkgs 26.11 호환성 변경](https://nixos.org/manual/nixpkgs/stable/release-notes#sec-nixpkgs-release-26.11-incompatibilities)

### 5.3 새 모듈과 보안 관련 기본값

새 모듈 가운데 Falco는 런타임 이벤트 탐지, OpenBao Agent는 인증받은 시크릿을 템플릿으로 파일에 전달하는 역할을 맡는다. `programs.devenv`는 선언형 개발 환경 도구를 시스템 구성에 넣을 때 사용할 수 있다. 기존 OpenSSH 모듈은 기본으로 ML-DSA-44와 Ed25519를 결합한 호스트 키 파일도 생성한다. 이 키는 서버 신원을 확인하는 데 쓰이며, 접속에서 어떤 키를 협상하는지는 클라이언트의 지원과 설정에 따른다. [NixOS 26.11 새 모듈](https://nixos.org/manual/nixos/stable/release-notes#sec-release-26.11-new-modules), [NixOS 26.11 기타 변경](https://nixos.org/manual/nixos/stable/release-notes#sec-release-26.11-notable-changes)

## 6. Intel Mac 지원과 채널 압축 형식은 다른 문제다

### 6.1 Intel Mac에서 Nixpkgs를 쓰는 경우

`x86_64-darwin`은 **Intel CPU에서 macOS용으로 빌드하는 플랫폼**이다. Nixpkgs 26.11은 이 플랫폼의 공식 바이너리 빌드와 소스 빌드 지원을 종료했다. 26.05 안정 브랜치는 2026년 말 지원 종료까지 마지막으로 Intel Mac용 빌드를 제공할 예정이다. Apple Silicon Mac의 네이티브 환경은 `aarch64-darwin`이고, Intel 머신에 설치한 NixOS는 `x86_64-linux`에 해당한다. 같은 x86 CPU를 써도 빌드 대상 운영체제가 다르다. [Nixpkgs의 x86_64-darwin 지원 종료 안내](https://nixos.org/manual/nixpkgs/stable/release-notes#x86_64-darwin-26.11)

프로젝트의 Flake가 여러 플랫폼에서 개발 환경을 생성한다면 `x86_64-darwin` 전용 출력, CI 매트릭스, 배포할 바이너리의 대상을 확인한다. Intel Mac에서 26.05 입력을 고정하면 전환 기간에는 도움이 되지만, 고정한 버전의 보안 업데이트 일정은 그대로 끝난다. macOS용 바이너리를 계속 만들어야 하는지, Linux 환경으로 개발·검증 작업을 옮길 수 있는지에 따라 계획이 달라진다.

Apple Silicon에서는 `darwin.linux-builder-vz`가 추가됐다. Apple Virtualization.framework로 Linux 빌더를 실행하고, 지원 환경에서는 Rosetta로 `x86_64-linux` 빌드 작업을 처리하는 구성이다. 이 빌더의 적용 범위는 **Linux 빌드**이므로 Intel macOS를 타깃으로 하는 기존 CI의 대체로 간주하기 전 출력 플랫폼을 확인해야 한다. [NixOS 26.11 기타 변경](https://nixos.org/manual/nixos/stable/release-notes#sec-release-26.11-notable-changes)

### 6.2 .tar.xz는 즉시 제거되는 항목이 아니다

NixOS와 Nixpkgs 노트는 `nixexprs.tar.xz` 제공을 **2027년 12월 31일 이후**에 종료할 계획이라고 안내한다. 패키지 소스 URL을 직접 입력하는 Flake, CI, 사내 미러에서 `nixexprs.tar.zst`로 바꿀 수 있다. 아래 예는 버전을 26.11로 유지하고 압축 형식만 전환한다. `github:NixOS/nixpkgs/nixos-26.11`처럼 GitHub 입력을 이미 쓰는 구성은 이 파일 URL을 직접 가져오는 곳이 있는지 확인하면 된다. [Nixpkgs 26.11 하이라이트](https://nixos.org/manual/nixpkgs/stable/release-notes#sec-nixpkgs-release-26.11-highlights)

```diff
-inputs.nixpkgs.url = "https://channels.nixos.org/nixos-26.11/nixexprs.tar.xz";
+inputs.nixpkgs.url = "https://channels.nixos.org/nixos-26.11/nixexprs.tar.zst";
```

## 7. 업그레이드 순서와 명령 예시

업그레이드 전에는 호스트 설정과 잠금 파일을 버전 관리하고 DB와 영구 데이터의 복구 절차를 확인한다. 부트 메뉴에 기존 세대가 남아 있는지, 원격 호스트에서는 관리 콘솔로 접근할 수 있는지도 살핀다. 호스트 하나를 먼저 전환해 부팅, 외부 접속, 기본 서비스 동작을 확인한 다음 나머지를 진행할 수 있다.

### 7.1 Flake를 쓰는 호스트

`flake.nix`에서 `inputs.nixpkgs.url`을 `github:NixOS/nixpkgs/nixos-26.11`로 바꾼 뒤, 기존 호스트 이름과 `system.stateVersion`을 확인한다. 아래 `workstation`은 `nixosConfigurations`에 선언한 실제 이름으로 바꾼다. PostgreSQL 평가 명령은 이 서비스를 운영하는 호스트에서 새로 고를 패키지를 미리 보는 용도다. [Nix flake update 매뉴얼](https://nix.dev/manual/nix/2.35/command-ref/new-cli/nix3-flake-update), [nixos-rebuild의 Flake 사용법](https://wiki.nixos.org/wiki/Nixos-rebuild)

```bash
nix flake update nixpkgs
git diff -- flake.nix flake.lock

nix eval --raw \
  '.#nixosConfigurations.workstation.config.services.postgresql.package.version'

nixos-rebuild build --flake .#workstation
```

`build`를 통과한 뒤 검증용 호스트에 `test`로 적용해 서비스 동작을 본다. `test`도 시스템을 실제로 활성화하므로 DB 마이그레이션이나 서비스 재시작이 일어날 수 있다. 원격 접속·부팅 경로와 애플리케이션의 복구가 확인된 뒤 운영 세대를 `switch`로 전환한다. 커널·initrd를 바꾼 시스템은 재부팅 후 기대한 세대로 시작되는지 확인한다. [nixos-rebuild 동작별 설명](https://wiki.nixos.org/wiki/Nixos-rebuild#Usage)

### 7.2 채널을 쓰는 호스트

아래는 root의 `nixos` 채널을 안정판 26.11로 변경하는 예다. 첫 단계에서는 채널을 갱신하고 빌드 결과를 평가한다. 실제 시스템 활성화는 검증 환경과 운영 일정에 맞춰 진행한다. [NixOS 공식 업그레이드 안내](https://nixos.org/manual/nixos/stable/#sec-upgrading)

```bash
sudo nix-channel --list
sudo nix-channel --add https://channels.nixos.org/nixos-26.11 nixos
sudo nix-channel --update nixos
sudo nixos-rebuild build
```

### 7.3 전환 후 확인

```bash
nixos-version
nix --version
systemctl --failed
```

사용자 로그인과 부팅, 실제 서비스의 읽기·쓰기 요청까지 확인한다. DB를 별도로 이전했다면 애플리케이션이 새 서버에 연결됐는지 확인하고, 보관한 이전 시스템 세대와 데이터 백업의 복구 시점을 맞춘다. 앞의 명령은 환경별 명령 형식과 점검 순서를 설명한 예다.

## 8. 환경별로 먼저 볼 항목

| 환경 | 먼저 확인할 것 | 테스트 통과 기준 |
|---|---|---|
| GNOME 데스크톱 | 디스플레이, 셸 확장, 화면 공유 | 로그인, 절전 복귀, 기본 작업이 기존에 쓰던 장비에서 작동 |
| NixOS 서버 | initrd, 웹과 DB 모듈의 제거·변경 | 재부팅과 원격 접속 성공, 서비스가 기존 데이터를 정상적으로 사용 |
| 자체 Nix 패키지와 CI | GCC 16, Python 빌더, Rust 네이티브 라이브러리 | 빌드 후 유닛 테스트와 실행 의존성 확인 |
| Intel Mac | Flake 출력과 CI가 `x86_64-darwin`을 사용하는지 | 26.05 유지 기간과 이후 네이티브 또는 Linux 빌드 경로를 결정 |

## 참고

- [NixOS 26.11 공식 발표](https://nixos.org/blog/announcements/2026/nixos-2611/), [공식 발표 소스의 게시 시각](https://github.com/NixOS/nixos-homepage/blob/main/core/src/content/blog/announcements/2026-12-03_nixos-26.11.md).
- [NixOS 26.11 태그의 릴리스 노트](https://github.com/NixOS/nixpkgs/blob/26.11/nixos/doc/manual/release-notes/rl-2611.section.md), [Nixpkgs 26.11 태그의 릴리스 노트](https://github.com/NixOS/nixpkgs/blob/26.11/doc/release-notes/rl-2611.section.md).
- [NixOS 업그레이드 매뉴얼](https://nixos.org/manual/nixos/stable/#sec-upgrading), [NixOS PostgreSQL 이전 가이드](https://nixos.org/manual/nixos/stable/#module-services-postgres-upgrading).
- [GNOME 51 릴리스 노트](https://release.gnome.org/51/), [GCC 16 이식 가이드](https://gcc.gnu.org/gcc-16/porting_to.html), [Nix 2.35 릴리스 노트](https://nix.dev/manual/nix/2.35/release-notes/rl-2.35).
