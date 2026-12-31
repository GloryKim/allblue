# 터미널 작업의 첫걸음, micro·git·tmux

> **설치부터 기본 사용법까지 한 번에 정리했습니다.**

## 1. 설치하기

새 컴퓨터나 서버를 받았다면 이 세 가지부터 설치해 보세요.

| 도구 | 하는 일 |
| --- | --- |
| micro | 단축키가 익숙한 터미널 편집기 |
| git | 파일의 변경 이력 관리 |
| tmux | 접속이 끊겨도 작업 유지, 화면 분할 |

### Ubuntu · Debian

```bash
sudo apt update
sudo apt install -y micro git tmux
```

하나씩 설치해도 됩니다.

```bash
sudo apt install micro
sudo apt install git
sudo apt install tmux
```

### 다른 운영체제

| 운영체제 | 명령어 |
| --- | --- |
| macOS (Homebrew) | `brew install micro git tmux` |
| Fedora | `sudo dnf install micro git tmux` |
| Rocky · AlmaLinux | `sudo dnf install epel-release` 후 `sudo dnf install micro git tmux` |
| Arch | `sudo pacman -S micro git tmux` |
| openSUSE | `sudo zypper install micro-editor git tmux` |
| Alpine (root) | `apk add micro git tmux` |
| FreeBSD (root) | `pkg install micro git tmux` |
| Termux | `pkg install micro git tmux` |

Windows는 PowerShell에서 설치합니다.

```powershell
winget install --id zyedidia.micro
winget install --id Git.Git
```

tmux는 Windows를 공식 지원하지 않습니다. `wsl --install`로 WSL을 설치한 뒤 Ubuntu 안에서 `apt`로 설치하세요.

### 설치 확인

```bash
micro -version
git --version
tmux -V
```

## 2. micro: nano도 vim도 어렵다면

> **`Ctrl+S`로 저장하고 `Ctrl+Q`로 나가는 터미널 편집기입니다.**

### 시작하기

```bash
micro hello.txt
```

글을 입력하고 `Ctrl+S`, `Ctrl+Q`를 차례로 누르면 끝입니다. 마우스로 커서를 옮기거나 글자를 선택할 수도 있습니다.

### 단축키

| 키 | 기능 |
| --- | --- |
| `Ctrl+C` · `Ctrl+X` · `Ctrl+V` | 복사 · 잘라내기 · 붙여넣기 |
| `Ctrl+Z` · `Ctrl+Y` | 실행 취소 · 다시 실행 |
| `Ctrl+F` | 찾기 |
| `Ctrl+N` · `Ctrl+P` | 다음 · 이전 검색 결과 |
| `Ctrl+D` | 줄 복제 |
| `Ctrl+K` | 줄 잘라내기 |
| `Ctrl+L` | 줄 번호로 이동 |
| `Ctrl+E` | 명령 입력창 |
| `Ctrl+G` | 도움말 |

### 한 번에 바꾸기

`Ctrl+E`를 누르고 아래처럼 입력합니다.

```text
replace 이전단어 새단어
```

### 팁

Linux 데스크톱에서 다른 프로그램과 복사·붙여넣기가 안 되면 `xclip`(Wayland는 `wl-clipboard`)을 설치하세요.

```bash
sudo apt install xclip
```

## 3. git: 저장 버튼보다 든든한 기록

> **`add`로 담고, `commit`으로 기록하고, `push`로 올립니다.**

```mermaid
flowchart LR
    A[작업 폴더] -->|git add| B[스테이징]
    B -->|git commit| C[로컬 저장소]
    C -->|git push| D[원격 저장소]
    D -->|git pull| A
```

### 처음 한 번만

```bash
git config --global user.name "내이름"
git config --global user.email "you@example.com"
git config --global core.editor micro
git config --global init.defaultBranch main
```

### 첫 커밋

```bash
mkdir my-project
cd my-project
git init
echo "# my-project" > README.md
git add README.md
git commit -m "first commit"
```

### 매일 쓰는 명령어

| 명령어 | 기능 |
| --- | --- |
| `git status` | 지금 상태 |
| `git diff` | 아직 담지 않은 변경 |
| `git log --oneline` | 기록 한 줄씩 보기 |
| `git pull` | 원격 변경 가져오기 |
| `git push` | 원격에 올리기 |
| `git switch -c 이름` | 새 브랜치 |
| `git switch 이름` | 브랜치 이동 |

### 주의

`git restore 파일`은 담지 않은 수정을 버립니다. 버린 내용은 git으로 되돌릴 수 없으니 먼저 `git diff`로 확인하세요.

## 4. tmux: SSH가 끊겨도 작업은 계속

> **터미널 안에 '떠나도 남는 작업실'을 만듭니다.**

### 3단계로 끝내기

```bash
tmux new -s work
```

1. 위 명령으로 세션을 만들고 작업을 실행합니다.
2. `Ctrl+b`를 눌렀다 뗀 뒤 `d`를 눌러 빠져나옵니다.
3. 다시 접속해서 이어갑니다.

```bash
tmux attach -t work
```

서버가 재부팅되면 세션은 사라집니다.

### 단축키

모두 `Ctrl+b`를 먼저 누릅니다.

| 키 | 기능 |
| --- | --- |
| `c` | 새 창 |
| `n` · `p` | 다음 · 이전 창 |
| `%` | 좌우 분할 |
| `"` | 상하 분할 |
| 방향키 | 분할 화면 이동 |
| `z` | 확대 · 원래대로 |
| `x` | 분할 화면 닫기 |
| `[` | 스크롤 모드 (`q`로 종료) |

### 세션 관리

```bash
tmux ls
tmux kill-session -t work
```

### 추천 설정

`~/.tmux.conf`에 저장합니다.

```text
set -g mouse on
set -g history-limit 10000
set -g base-index 1
```

실행 중인 tmux에는 `tmux source-file ~/.tmux.conf`로 반영합니다.
