# 코딩 에이전트가 .env를 읽은 뒤: OpenAI 키 유출 사고와 로컬 보안 점검

### 한 개발자의 OpenAI 키가 도용됐다. 가장 의심스러운 경로는 코딩 에이전트가 평문 `.env` 파일을 읽은 기록이었다. 글쓴이는 비밀을 디스크에서 치우고, 에이전트의 접근을 제한하고, 새 패키지 설치를 늦췄다. 각 조치를 공식 문서와 대조해 보니 방향은 옳지만, 대부분은 벽이 아니라 문턱이었다.

코딩 에이전트는 내 계정의 권한으로 실행된다. 내가 열 수 있는 파일은 에이전트도 열 수 있고, 에이전트가 읽은 내용은 모델 요청에 실려 밖으로 나갈 수 있다. SSH 키의 파일 권한을 `600`으로 맞춰도 같은 사용자로 실행되는 프로그램은 막지 못한다.

이 글은 Andrei Sviridov가 2026년 11월 19일 03시 43분(KST)에 공개한 [How I got hacked and now treat local security with more care](https://mrlokans.work/posts/towards-a-more-secure-local-environment/)를 읽고 정리한 것이다. 국내에는 [GeekNews](https://news.hada.io/topic?id=39013)에 2026년 12월 15일 소개됐다.

![OpenAI가 API 키에서 의심스러운 활동을 감지했다고 알리는 이메일](https://mrlokans.work/posts/towards-a-more-secure-local-environment/images/worrying-notification.png)

*글쓴이가 받은 알림 메일. 출처: [원문](https://mrlokans.work/posts/towards-a-more-secure-local-environment/).*

## 0. 먼저 결론

| 조치 | 막아 주는 것 | 남는 구멍 |
| --- | --- | --- |
| 지출 하드 한도 | 유출된 키의 요금이 끝없이 늘어나는 것 | 적용이 즉시가 아니라 조금 넘을 수 있다 |
| 1Password로 비밀 이동 | 디스크에 남은 평문을 읽는 것 | 실행 중인 프로세스의 환경변수는 읽힐 수 있다 |
| Claude Code 거부 규칙 | 흔한 방식의 파일 읽기와 명령 | 다른 명령이나 스크립트로 돌아갈 수 있다 |
| Pi를 샌드박스에서 실행 | 허용하지 않은 파일 쓰기와 통신 | 읽기 금지 목록에 빠진 파일은 읽힌다 |
| 새 패키지 7일 유예 | 며칠 안에 발각되는 악성 배포 | 오래 숨어 있는 악성 코드 |
| 버전·해시 고정 | 모르는 사이에 내용이 바뀌는 것 | 고정한 버전이 안전하다는 뜻은 아니다 |

**가장 먼저 할 일 하나를 고른다면** API 지출의 하드 한도를 켜는 것이다. 몇 분이면 되고, 나머지 방어가 모두 뚫려도 피해 금액을 묶는다.

## 1. 무슨 일이 있었나

어느 날 OpenAI에서 계정에 의심스러운 활동이 있다는 메일이 왔다. 확인해 보니 프로젝트의 지출이 한도를 넘어 있었다. 한도는 걸려 있었지만 **강제되지 않는** 한도였다.

![프로젝트 지출 한도 30달러에 69.25달러가 쓰였고 한도가 강제되지 않는다는 표시가 있는 화면](https://mrlokans.work/posts/towards-a-more-secure-local-environment/images/the-bill.png)

*30달러 한도에 69.25달러가 청구된 화면. "이 한도에 닿아도 요청은 멈추지 않는다"는 안내가 붙어 있다. 출처: [원문](https://mrlokans.work/posts/towards-a-more-secure-local-environment/).*

화면의 차액은 39.25달러다. 글쓴이가 말한 "40달러"는 이 초과분으로 보인다.

글쓴이는 Claude Code 외에 Pi라는 코딩 에이전트도 썼고, DeepSeek 모델은 LLM 라우터를 거쳐 호출했다. 사고 약 한 달 전, Pi 세션에서 DeepSeek 모델이 `.env` 파일을 읽은 기록이 있었다. 그 파일에는 평가용으로 만든 OpenAI 키가 평문으로 들어 있었고, 만료 기간이 길며 하드 한도가 없었다.

```mermaid
flowchart LR
    A[".env의 평문 API 키"] --> B["Pi 세션에서<br/>모델이 파일을 읽음"]
    B --> C["LLM 라우터"]
    C --> D["모델 제공업체"]
    C -.->|"추정"| E["누군가의 손"]
    D -.->|"추정"| E
    E --> F["내 키로 API 호출<br/>요금 발생"]
```

**점선은 증명되지 않은 구간이다.** 글쓴이도 이 경로를 입증할 수 없다고 밝혔다. 노트북 기록에서 찾은 유일한 노출 지점이었을 뿐이다. 라우터나 특정 업체가 키를 빼냈다고 읽으면 안 된다. 다만 확실한 사실이 하나 있다. 에이전트가 파일을 읽는 순간 그 내용은 내 컴퓨터 밖의 여러 서버를 지난다.

글쓴이가 돌아본 당시 습관은 이랬다.

- 에이전트를 확인 없이 실행하는 모드로 돌렸다.
- 여러 프로젝트에 `.env`가 흩어져 있었다.
- SSH 개인키가 파일로 있었고, 일부는 암호 문구도 없었다.
- 에이전트가 `curl ... | bash`를 실행할 수 있었다.
- 확인하지 않은 스킬과 패키지를 설치했다.

## 2. 먼저 알아둘 말

| 용어 | 쉬운 설명 |
| --- | --- |
| API 키 | 서비스를 내 이름으로 쓰게 해 주는 긴 암호. 가진 사람이 곧 나로 취급된다 |
| `.env` | 프로그램 설정과 비밀을 `이름=값`으로 적어 두는 텍스트 파일 |
| 환경변수 | 프로그램을 실행할 때 함께 건네주는 값. 자식 프로그램에도 복사된다 |
| 샌드박스 | 프로그램이 만질 수 있는 파일과 통신 대상을 운영체제가 제한하는 울타리 |
| 공급망 공격 | 내가 설치하는 패키지나 도구에 악성 코드를 섞는 공격 |
| MCP 서버 | 에이전트에게 도구를 더해 주는 별도 프로그램 |

## 3. 피해를 먼저 묶기

글쓴이가 가장 먼저 한 일이다.

- 모든 컴퓨터와 에이전트 대화 기록에 있던 OpenAI 키를 폐기했다.
- 조직과 모든 프로젝트에 지출 하드 한도를 켰다.
- 쓸 수 있는 모델을 허용 목록으로 좁혔다.
- 라우터 키에는 제공업체 허용 목록, 데이터 무보관 조건, 예산을 걸었다.
- Claude Code를 모든 곳에서 로그아웃한 뒤 다시 로그인했다. 점검 중에, 메뉴 막대 사용량 표시 도구가 OAuth 토큰을 평문으로 저장한 것을 발견했다.

OpenAI 지원팀은 유출을 확인했지만 환불은 거절했다고 한다.

OpenAI에서 **한도를 적어 두는 것과 강제하는 것은 다른 설정**이다. 지출 한도만 두면 추적하고 알려 줄 뿐이고, "Enforce a hard limit"를 켜야 요청이 멈춘다. 강제 적용도 즉시 이뤄지지 않아 약간의 초과는 생길 수 있다. 키 단위의 월 하드 한도도 있다. [OpenAI 프로젝트 관리 안내](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform)

## 4. 디스크에 비밀을 두지 않기

### 4.1 참조만 적고 실행할 때 주입하기

글쓴이는 `.env`를 `.env.tpl`로 바꿨다. 실제 값 대신 1Password 안의 위치만 적는다.

```bash
# .env.tpl: 저장소에 올려도 되는 참조 파일
OPENAI_API_KEY="op://Dev/openai-eval/credential"
```

```bash
# 실행할 때만 실제 값이 환경변수로 들어간다
op run --env-file=".env.tpl" -- python run_eval.py
```

설정 파일 자체가 필요하면 `op inject`를 쓴다. 이때 만들어진 결과 파일은 평문이므로 쓰고 나면 지워야 한다. [op run](https://www.1password.dev/cli/reference/commands/run) · [설정 파일에 주입하기](https://www.1password.dev/cli/secrets-config-files)

### 4.2 환경변수는 금고가 아니다

파일에서 비밀이 사라져도, 실행 중인 프로그램에는 값이 있다. 환경변수는 자식의 자식에게도 그대로 복사된다. 가짜 값으로 확인할 수 있다.

```bash
DEMO_TOKEN=not-a-real-key sh -c 'sh -c "echo 손자 프로세스가 읽음: \$DEMO_TOKEN"'
```

```text
손자 프로세스가 읽음: not-a-real-key
```

에이전트가 그 프로그램을 직접 실행했다면 값을 출력할 수 있다. `op run`이 표준 출력에서 비밀을 가려 주지만, 파일에 쓰거나 형태를 바꿔 내보내는 것까지 막지는 않는다. `op` 인증이 열려 있는 터미널에서 에이전트가 `op read`를 실행할 가능성도 있다. 실제 운영 키와 실험용 키를 나누고, 실험용 키의 한도를 낮게 두는 이유다. [1Password CLI의 인증 방식](https://www.1password.dev/cli/app-integration-security)

### 4.3 SSH 키와 암호화 키

- **SSH 키**는 1Password SSH 에이전트가 보관한다. 개인키가 파일로 남지 않는다. 다만 원문의 "세션당 한 번 Touch ID"는 생각보다 넓을 수 있다. 현재 문서의 새 설치 기본값은 키와 앱 단위로 승인하고 하위 프로세스까지 포함해 8시간 유지한다. 터미널 세션마다, 또는 요청마다 묻도록 좁힐 수 있다. [SSH 에이전트 보안](https://www.1password.dev/ssh/agent/security)
- **SOPS와 age**를 쓰는 인프라 저장소의 개인키도 1Password로 옮겼다.
- 평문으로 있던 봇 토큰, SaaS 키, SSH 키는 모두 새로 발급했다.

## 5. 에이전트에 목줄 달기

### 5.1 Claude Code의 거부 규칙

글쓴이는 `.env`, SSH 키, 대화 기록, 인증 파일 읽기와 `op`, `sops`, `security find-generic-password` 명령을 거부 규칙에 넣었다. 아래는 공식 문서의 문법으로 다시 쓴 예이며 글쓴이의 설정 원본은 아니다.

```json
{
  "permissions": {
    "deny": [
      "Read(.env)",
      "Read(.env.*)",
      "Read(~/.ssh/**)",
      "Bash(op *)",
      "Bash(sops *)",
      "Bash(security find-generic-password *)"
    ]
  }
}
```

거부 규칙은 허용보다 먼저 적용된다. 그러나 [공식 문서](https://code.claude.com/docs/en/permissions)는 Bash 규칙이 보안 경계가 아니라고 밝힌다. 명령을 전체 경로로 부르거나 다른 셸로 감싸면 빠져나갈 수 있고, Python 스크립트가 파일을 직접 열 수도 있다.

글쓴이는 Claude Code를 **일부러 샌드박스에 넣지 않았다.** 디스크에서 비밀을 치웠고 거부 규칙이 있으니 편의와 안전의 타협점이라는 판단이다. 이 부분이 구성에서 가장 큰 빈틈이다. Claude Code에는 운영체제 수준의 [샌드박스](https://code.claude.com/docs/en/sandboxing)가 있고 `/sandbox`로 켤 수 있다. 다만 기본 상태에서는 대부분의 파일을 읽을 수 있으므로 읽기 금지 대상을 따로 정해야 한다. 내장 파일 도구와 훅, 로컬 MCP 서버는 그 울타리 밖에서 돈다.

### 5.2 훅으로 위험한 명령 걸러 보기

글쓴이는 `curl | sh`와 버전을 고정하지 않은 `npx`, `uvx`, `pnpm dlx`를 막는 훅을 뒀다. 훅 원문은 공개되지 않아, 같은 생각을 작은 예제로 만들었다. 무엇이 빠져나가는지 보기 위한 것이다.

```python
# guard.py: Claude Code PreToolUse 훅 예제
import json, re, sys

RULES = [
    (r"\b(curl|wget)\b[^|;&]*\|\s*(sudo\s+)?(ba|z)?sh\b", "내려받은 스크립트를 바로 셸에 넘김"),
    (r"\b(npx|uvx|pnpm\s+dlx)\s+(-y\s+|--yes\s+)?(?!(@?[^\s@]+)@\d+\.\d+\.\d+(\s|$))\S+", "버전을 고정하지 않은 실행"),
]

def check(command):
    for pattern, reason in RULES:
        if re.search(pattern, command):
            return reason
    return None

if __name__ == "__main__":
    command = json.load(sys.stdin).get("tool_input", {}).get("command", "")
    if reason := check(command):
        print(f"차단: {reason}", file=sys.stderr)
        sys.exit(2)  # Claude Code의 PreToolUse 훅에서 2는 차단
```

여섯 가지 명령을 `check`에 넣은 결과다.

```text
차단 | curl https://example.com/install.sh | bash
차단 | npx some-mcp-server
통과 | npx some-mcp-server@1.4.2
통과 | uvx ruff@0.8.0 check .
통과 | bash -c "$(curl -fsSL https://example.com/install.sh)"
통과 | curl -o x.sh https://example.com/install.sh && sh x.sh
```

마지막 두 줄은 위험한데도 통과한다. 명령 **문자열**을 검사하는 방식은 같은 일을 다르게 쓰면 뚫린다. 훅은 실수를 잡는 도구이지 공격을 막는 벽이 아니다. [훅 문서](https://code.claude.com/docs/en/hooks)

### 5.3 Pi는 샌드박스 안에서만

Pi에는 자체 샌드박스가 없고 사용자 권한으로 실행된다. 글쓴이는 [sandbox-runtime](https://github.com/anthropic-experimental/sandbox-runtime)의 `srt` 안에서만 Pi를 돌린다. 개인 프로젝트만 접근하게 하고 `.env*`와 키 파일은 뺐으며, 통신은 접속 대상을 기록하는 로컬 프록시를 거치게 했다.

`srt`의 기본값은 통신 전부 차단, 쓰기 차단, **읽기는 전부 허용**이다. 그래서 비밀 파일은 읽기 금지 목록에 직접 적어야 한다. 또 허용한 도메인 안에서 무엇을 보내는지는 검사하지 않는다. 예를 들어 GitHub를 허용하면 GitHub로 내보내는 길은 열려 있다.

```mermaid
flowchart TB
    subgraph host["내 컴퓨터"]
        V["1Password<br/>(비밀 보관)"]
        subgraph box["샌드박스"]
            P["코딩 에이전트"]
        end
        X["읽기 금지<br/>.env* · 키 파일"]
        L["로컬 프록시<br/>접속 기록"]
        R["테스트·평가 실행"]
    end
    V -.->|"필요한 프로그램에만 주입"| R
    P -->|"차단"| X
    P --> L
    L --> N["허용한 도메인"]
```

## 6. 공급망 방어

### 6.1 새 버전은 7일 뒤에

악성 패키지는 배포 후 며칠 안에 발각돼 내려가는 경우가 많다. 그래서 새 버전을 일정 기간 설치하지 않는다. 도구마다 **단위가 다르니** 주의한다. 7일은 다음과 같다.

| 도구 | 설정 | 7일의 값 | 근거 |
| --- | --- | --- | --- |
| npm | `.npmrc`의 `min-release-age` | `7` (일) | [npm 설정](https://docs.npmjs.com/cli/v11/using-npm/config) |
| pnpm | `pnpm-workspace.yaml`의 `minimumReleaseAge` | `10080` (분) | [pnpm](https://pnpm.io/settings/dependency-resolution#minimumreleaseage) |
| Bun | `bunfig.toml`의 `minimumReleaseAge` | `604800` (초) | [Bun](https://bun.com/docs/runtime/bunfig) |
| uv | `uv.toml`의 `exclude-newer` | `"7 days"` | [uv](https://docs.astral.sh/uv/reference/settings/#exclude-newer) |

원문은 npm, pnpm, uv를 다뤘고 Bun은 여기서 덧붙였다. npm에서는 `strict-allow-scripts=true`도 켰다. 검토하지 않은 설치 스크립트가 있으면 설치가 실패한다.

유예 기간 $T$의 효과는 간단히 적을 수 있다. 악성 버전이 배포된 뒤 발각되기까지 걸리는 시간을 $D$라 하면, 새 버전을 곧바로 받는 대신 $T$만큼 기다렸을 때 그 악성 버전을 설치할 수 있는 경우는

$$
D > T
$$

뿐이다. 발각이 유예보다 빠르면 피하고, 몇 주 동안 들키지 않으면 유예는 소용이 없다. 급한 보안 패치도 같이 늦어지므로 예외를 두는 방법을 알아 둬야 한다.

### 6.2 고정하고 점검하기

- MCP 서버는 `uvx tool@1.2.3`, `npx pkg@1.2.3`처럼 정확한 버전으로 고정한다.
- 컨테이너 이미지는 `image@sha256:<다이제스트>`로 고정한다.
- GitHub Actions는 태그 대신 전체 커밋 SHA로 고정한다. `uses: owner/action@<40자리 SHA> # v1.2.3` 형태다. [GitHub 보안 안내](https://docs.github.com/en/actions/reference/security/secure-use)
- Homebrew에서 설명할 수 없는 패키지와 탭을 지우고 남은 것은 `Brewfile`에 적었다.

고정은 "바뀌지 않는다"를 보장할 뿐 "안전하다"를 보장하지 않는다. 고정한 도구가 실행 중에 다른 코드를 내려받을 수도 있다.

글쓴이는 노트북, 개발 장비, 서버의 설치 패키지 버전 약 3만 개를 지난 1년의 공급망 사고 144건과 대조했고, 정확히 일치하는 것은 없었다고 한다. 이 수치는 글쓴이의 점검 결과이며 따로 검증할 수 없다.

## 7. 다음번의 나를 위한 장치

- **커밋 전 비밀 검사.** 모든 저장소에 [gitleaks](https://github.com/gitleaks/gitleaks) pre-commit 훅을 걸었다. Git의 설정 기반 훅을 쓰면 저장소별 훅과 함께 동작한다. `--no-verify`로 건너뛸 수 있다는 한계가 있다.
- **과거 기록 검사.** 2018년에 공개 저장소에 올린 Docker Hub 비밀번호를 찾았다. 이미 못 쓰는 값이었다. 지금 파일을 지워도 Git 기록에는 남는다.
- **설정의 백업.** 셸 설정, 샌드박스 정책, 유예 설정, 훅을 [chezmoi](https://www.chezmoi.io/) 비공개 저장소에 뒀다.
- **기록 삭제.** 비밀이 담긴 에이전트 대화 기록을 지웠다.

참고로 gitleaks 저장소는 현재 보안 수정만 하는 상태를 알리고 있다. 새로 도입한다면 유지보수 상황을 확인하는 편이 좋다.

## 8. 이 글에 덧붙일 것

원문이 깊게 다루지 않은 지점이다.

- **탐지.** 사용량 알림을 낮게 걸고, 쓰지 않는 가짜 키(카나리 토큰)를 두면 유출을 더 빨리 알 수 있다.
- **키를 작게.** 프로젝트마다 다른 키를 만들고 만료를 짧게 두면 하나가 새도 범위가 좁다.
- **격리를 더 강하게.** 가상 머신이나 컨테이너 안에서 에이전트를 돌리고, 실제 키는 바깥의 프록시만 갖게 하는 방법이 있다. Pi 문서도 컨테이너나 VM 격리를 권한다.
- **라우터.** 에이전트가 읽은 내용은 프롬프트가 된다. "데이터 무보관"은 정책 약속이지 기술적 차단이 아니다.

글쓴이도 충분하다고 말하지 않는다. 1Password가 뚫릴 수 있고, 운영체제와 샌드박스에도 취약점이 있을 수 있으며, 사람은 실수한다. 마지막 조언은 에이전트를 무작정 믿지 말라는 것이다.

## 9. 오늘 바로 해 볼 점검

1. API 서비스의 지출 한도가 **강제** 상태인지 확인한다.
2. 프로젝트 폴더에서 `.env` 파일이 어디 있는지 세어 본다.
3. 그 안의 키 중 쓰지 않는 것은 폐기한다.
4. 에이전트의 승인 없이 실행 모드와 거부 규칙, 샌드박스 설정을 확인한다.
5. 패키지 관리자에 새 버전 유예를 건다.
6. 저장소의 Git 기록을 비밀 검사 도구로 한 번 훑는다.

## 검토 범위

원문과 GeekNews 게시물, 위에 연결한 공식 문서를 읽었다. 글쓴이의 사고 경로, 청구 내역, 점검 수치는 글쓴이의 설명과 화면을 옮긴 것이며 독립적으로 확인하지 못했다. 환경변수 예제와 훅 예제는 가짜 값으로 실행해 출력을 확인했다. 1Password, Claude Code 설정, `srt`, 패키지 관리자 설정 예시는 공식 문서를 바탕으로 쓴 것으로 실행하지 않았다.

## 참고

- [How I got hacked and now treat local security with more care](https://mrlokans.work/posts/towards-a-more-secure-local-environment/)
- [GeekNews · 해킹을 당한 뒤 로컬 보안에 더 신경 쓰게 됐다](https://news.hada.io/topic?id=39013)
- [1Password CLI: 환경변수에 비밀 주입](https://www.1password.dev/cli/secrets-environment-variables)
- [Claude Code 권한](https://code.claude.com/docs/en/permissions) · [샌드박스](https://code.claude.com/docs/en/sandboxing) · [훅](https://code.claude.com/docs/en/hooks)
- [Pi](https://pi.dev/)
- [sandbox-runtime](https://github.com/anthropic-experimental/sandbox-runtime)
- [OpenAI 프로젝트 관리](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform)
- [pnpm 의존성 설정](https://pnpm.io/settings/dependency-resolution) · [uv 설정](https://docs.astral.sh/uv/reference/settings/) · [npm 설정](https://docs.npmjs.com/cli/v11/using-npm/config)
