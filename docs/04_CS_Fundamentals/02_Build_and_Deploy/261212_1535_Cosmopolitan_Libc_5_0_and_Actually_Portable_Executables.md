# Cosmopolitan Libc 5.0은 C 실행 파일 하나로 운영체제의 차이를 어떻게 흡수하나

### Cosmopolitan은 한 번의 빌드 명령으로 x86-64와 Arm64 코드를 만들고, C 표준 라이브러리와 함께 하나의 실행 파일에 넣는다. 5.0에서는 오류 번호와 파일 플래그가 컴파일 시점 상수가 됐고, C11 스레드와 메모리 스트림을 지원한다. 메모리 할당과 Windows 파일 잠금의 변경을 따라가면 같은 파일을 배포한 뒤에도 운영체제별 검증이 필요한 이유가 드러난다.

작은 C 프로그램도 파일을 열거나 메모리를 요청할 때는 현재 운영체제의 규칙을 따른다. 컴파일한 결과를 실행하기 전에는 운영체제가 파일 헤더를 해석하고 기계어를 메모리에 올릴 수 있어야 한다. Cosmopolitan이 묶는 것은 이 두 경계다. **APE(Actually Portable Executable)**가 실행을 시작할 길을 만들고, 정적으로 링크된 **Cosmopolitan Libc**가 실행 이후 파일·메모리·프로세스 동작을 호스트에 연결한다. [APE 설계 소개](https://justine.lol/ape.html) · [Cosmopolitan 소스 5.0.0](https://github.com/jart/cosmopolitan/tree/5.0.0)

공식 5.0.0 릴리스는 2026년 12월 11일 08:29 KST에 공개됐다. GeekNews 토픽의 게시 시각은 12월 12일 15:35 KST다. 구현은 릴리스 태그가 가리키는 `a520dc7`에서 확인했다. [공식 릴리스](https://github.com/jart/cosmopolitan/releases/tag/5.0.0) · [GeekNews 토픽 38844](https://news.hada.io/topic?id=38844) · [검토한 커밋](https://github.com/jart/cosmopolitan/commit/a520dc7b7eab5cda8fbd7eb6245d66cf59005b13)

![Cosmopolitan Libc 공식 저장소의 허니배저 일러스트](https://raw.githubusercontent.com/jart/cosmopolitan/a520dc7b7eab5cda8fbd7eb6245d66cf59005b13/usr/share/img/honeybadger.png)

### 먼저 알아둘 말

| 용어 | 쉬운 설명 |
| --- | --- |
| libc | 파일 열기, 메모리 요청처럼 C 프로그램이 늘 쓰는 기본 기능 모음 |
| PE, ELF, Mach-O | 각각 Windows, Linux, macOS가 읽는 실행 파일 형식 |
| 정적 링크 | 필요한 라이브러리를 실행 파일 안에 함께 넣는 방식 |
| ABI | 이미 만들어진 기계어끼리 주고받는 약속. 값을 어느 자리에 두고 부를지 정한다 |
| 파일 잠금 | 여러 프로그램이 같은 파일을 동시에 고치지 않도록 순서를 정하는 표시 |

여행용 멀티 어댑터를 떠올리면 쉽다. 플러그 모양을 맞춰 주는 부분이 APE이고, 나라마다 다른 전압을 맞춰 주는 부분이 Cosmopolitan Libc다. 플러그가 꽂혀도 전압이 맞는지는 따로 확인해야 한다.

## 1. 빌드 한 번에 CPU별 기계어를 묶는다

`cosmocc`는 C/C++ 코드에서 x86-64와 Arm64 결과를 따로 링크한다. `apelink`가 두 결과와 로더에 필요한 정보를 하나의 APE로 조립한다. 툴체인은 각 CPU의 ELF 결과도 함께 남겨 디버깅에 쓸 수 있게 한다. 배포 단위는 APE 파일 한 개다. `cosmocc` 호출이 한 번이어도 내부에는 CPU별 컴파일과 링크가 각각 있다. 같은 파일을 받은 두 CPU는 자신의 명령어를 실행한다. [cosmocc 툴체인 문서](https://github.com/jart/cosmopolitan/blob/5.0.0/tool/cosmocc/README.md) · [양쪽을 링크하고 합치는 빌드 래퍼](https://github.com/jart/cosmopolitan/blob/5.0.0/tool/cosmocc/bin/cosmocc#L668-L744)

```mermaid
flowchart LR
    Source["C/C++ 소스"] --> X86["x86-64 코드와 libc"]
    Source --> ARM["Arm64 코드와 libc"]
    X86 --> Link["apelink"]
    ARM --> Link
    Link --> APE["APE 실행 파일 한 개"]
    APE --> Win["Windows PE 실행 경로"]
    APE --> Unix["Unix 계열 셸 또는 APE 로더 경로"]
    Win --> Run["지원되는 CPU 코드 실행"]
    Unix --> Run
```

APE의 파일 첫 부분은 Windows의 PE 실행 파일 규칙과 Unix 셸이 받아들일 수 있는 형식을 함께 만족한다. APE 로더가 사용하는 내장 ELF 헤더에는 지원하는 CPU와 해당 코드의 위치가 들어 있다. Arm64 macOS에서도 APE 로더가 내장 Arm64 ELF의 정보를 사용한다. 선택한 기계어가 실행된 뒤에는 libc가 호스트에 맞는 호출 규약과 OS 기능을 연결한다. 이 덕분에 프로그램은 C 라이브러리의 `open()` 같은 인터페이스로 파일을 열면서 플랫폼별 호출을 한곳에서 처리할 수 있다. [APE 명세의 내장 ELF와 Mach-O 헤더](https://github.com/jart/cosmopolitan/blob/5.0.0/ape/specification.md#embedded-elf-header) · [파일 열기 구현](https://github.com/jart/cosmopolitan/blob/5.0.0/libc/calls/openat.c)

| 실행 환경 | 5.0.0의 기본 범위를 읽는 방법 |
|---|---|
| x86-64 | APE 명세에 Linux, macOS, Windows, FreeBSD, OpenBSD, NetBSD, BIOS가 열거돼 있다. 5.0 툴체인 문서가 OpenBSD에서 명시한 버전은 7.3이다. |
| Arm64 | 명세와 libc 기본 설정은 Linux, macOS, FreeBSD의 네이티브 경로를 명시한다. |
| Windows on Arm | APE 명세에서 비네이티브 실행으로 구분한다. 예를 들어 Windows 11 on Arm은 x64 응용 프로그램 에뮬레이션을 제공한다. |
| NetBSD evbarm | `apelink`가 NetBSD Arm의 머신 이름인 `evbarm`을 인식하게 됐다. 5.0.0의 기본 Arm64 libc 지원 비트는 Linux·macOS·FreeBSD다. NetBSD Arm에서 쓸 빌드의 지원 설정과 동작은 별도로 확인해야 한다. |

지원 설정에 따라 빌드가 포함하는 OS별 코드가 달라지고, 타깃의 CPU 명령어 지원과 셸의 실행 방식도 결과에 영향을 준다. BSD에서 읽는 ELF 노트는 로더가 이 바이너리의 ABI를 해석하는 데 쓰는 메타데이터다. 5.0은 이 영역을 손보며 FreeBSD용 ABI 태그를 추가했다. 같은 파일의 ZIP 영역에는 설정과 정적 리소스를 포함할 수 있다. 프로그램은 Cosmopolitan이 제공하는 가상 `/zip` 경로에서 그 리소스를 읽는다. [APE 지원 매트릭스](https://github.com/jart/cosmopolitan/blob/5.0.0/ape/specification.md#supported-oses-and-architectures) · [아키텍처별 기본 지원 비트](https://github.com/jart/cosmopolitan/blob/5.0.0/libc/dce.h#L8-L26) · [Windows on Arm 에뮬레이션](https://learn.microsoft.com/en-us/windows/arm/apps-on-arm-x86-emulation) · [NetBSD evbarm 변경](https://github.com/jart/cosmopolitan/pull/1384) · [FreeBSD ABI 노트](https://github.com/jart/cosmopolitan/blob/5.0.0/ape/start.S#L56-L77) · [ZIP 영역 사용법](https://github.com/jart/cosmopolitan/blob/5.0.0/tool/cosmocc/README.md#binary-archive-format)

## 2. `case EINVAL`을 표준 문법에서 처리할 수 있게 됐다

프로그램이 여러 OS에서 같은 이름의 오류를 다루려면 libc가 공개하는 번호에 일관성이 있어야 한다. 이전 Cosmopolitan은 일부 값을 링크되는 심볼로 노출했다. 런타임 비교는 가능해도 C의 `case`와 열거형 초기값 같은 위치에는 컴파일 시점 상수식이 필요하다. 프로젝트는 심볼을 `case`에 쓸 수 있게 전용 컴파일러 확장을 제공해 왔다. 5.0에서 `EINVAL`, `O_CREAT`, `SIGINT` 등의 헤더 정의가 정수 상수로 바뀌었다. 릴리스 노트는 이전 `case symbol:` 확장을 이후 릴리스에서 제거할 계획이라고 밝혔다. [5.0 릴리스 노트](https://github.com/jart/cosmopolitan/releases/tag/5.0.0) · [오류 번호](https://github.com/jart/cosmopolitan/blob/5.0.0/libc/errno.h) · [파일 열기 플래그](https://github.com/jart/cosmopolitan/blob/5.0.0/libc/sysv/consts/o.h) · [시그널 번호](https://github.com/jart/cosmopolitan/blob/5.0.0/libc/sysv/consts/sig.h)

```c
#include <errno.h>
#include <fcntl.h>
#include <signal.h>

enum {
    invalid_argument = EINVAL,
    create_file = O_CREAT,
    interrupt_signal = SIGINT,
};

int is_invalid_argument(int result) {
    switch (result) {
    case EINVAL:
        return 1;
    default:
        return 0;
    }
}
```

`EINVAL`은 **오류의 이름에 대응하는 값**이고 `errno`는 스레드별 가변 상태다. 오류를 처리하는 C 코드는 함수가 실패를 보고하면 `errno`를 읽고 해당 상수와 비교한다. 이전 바이너리와 링크할 때는 ABI 호환성을, 다른 libc에서 정수 값을 저장하거나 전달할 때는 상수값의 대응 관계를 따로 확인해야 한다. [errno 헤더의 상수와 스레드별 접근](https://github.com/jart/cosmopolitan/blob/5.0.0/libc/errno.h#L121-L139)

## 3. 메모리 스트림과 스레드가 표준 API를 채운다

| 변경 | 응용 코드에서 확인할 동작 |
|---|---|
| `open_memstream()` | `fprintf()` 같은 스트림 출력을 파일 없이 버퍼에 쓸 수 있다. 버퍼가 커질 수 있으므로 `fflush()`나 `fclose()` 뒤에 포인터와 길이를 읽고, 닫은 뒤 호출자가 `free()`한다. 보고 길이는 문자열 끝의 NUL 앞까지다. |
| `fscanf()` 문자 집합 변환 | `%15[a-z]`는 지정한 집합의 문자만 최대 15개 읽는다. 16바이트 배열에 저장하면 끝에 붙는 NUL 자리도 확보된다. 읽은 항목 수와 다음 미소비 문자는 별도로 검사할 수 있다. |
| C11 `<threads.h>` | `thrd_create()`에 `int`를 반환하는 작업 함수를 넘기고, `thrd_join()`에서 결과를 받는다. 5.0 구현은 기존 pthread 층을 사용하며 C11 결과 코드로 바꿔 돌려준다. |

TLS(Thread-Local Storage)는 스레드마다 따로 두는 변수 저장 영역이다. `_Thread_local`로 선언한 변수는 이름이 같아도 각 스레드가 자신의 값을 읽는다. 운영체제에 따라 이 영역을 찾는 ABI가 다르다. 5.0의 x86-64 빌드 경로에서는 `tlscc`가 생성된 어셈블리의 TLS 접근 패턴을 libc 헬퍼 호출로 바꾼다. 코드는 실행 중 현재 스레드의 주소를 얻는다. Arm64 명세는 다중 OS 실행을 위해 `x28`을 스레드 정보 포인터로 사용하는 규약을 설명한다. C11 스레드 API가 제공된다는 사실과 ABI가 스레드별 주소를 찾는 방법은 각각 소스 호환성과 실행 호환성에 해당한다. [open_memstream 구현](https://github.com/jart/cosmopolitan/blob/5.0.0/libc/stdio/open_memstream.c) · [문자 집합 파서](https://github.com/jart/cosmopolitan/blob/5.0.0/libc/stdio/vcscanf.c#L411) · [C11 스레드 생성](https://github.com/jart/cosmopolitan/blob/5.0.0/libc/thread/thrd_create.c) · [tlscc 변환](https://github.com/jart/cosmopolitan/blob/5.0.0/tool/build/tlscc.c#L447-L459) · [APE의 TLS 규약](https://github.com/jart/cosmopolitan/blob/5.0.0/ape/specification.md#thread-local-storage)

## 4. 작은 할당의 경합과 큰 버퍼의 복사 비용을 줄인다

여러 스레드가 작업 큐에서 메시지를 꺼낸다고 하자. 각 메시지의 짧은 레코드를 할당할 때 모든 작업자가 한 힙에 몰리면, 실제 메시지 처리 전부터 같은 메모리 관리 상태를 기다릴 수 있다. Cosmopolitan은 dlmalloc 위에서 여러 힙을 운용한다. `cosmo_shard()`는 필요한 경우 고정 개수의 힙 중 하나를 선택하는 데 쓰인다. 리눅스에서 `rseq`를 사용할 수 있으면 여기에 CPU별 여유 블록 목록을 덧댄다. 커널이 관리하는 재시작 가능 시퀀스를 이용해 짧은 갱신 도중 스레드가 중단됐을 때 미완료 갱신을 재시도할 수 있다. [다중 힙 구현](https://github.com/jart/cosmopolitan/blob/5.0.0/third_party/dlmalloc/threaded.inc) · [할당기 초기화](https://github.com/jart/cosmopolitan/blob/5.0.0/third_party/dlmalloc/init.inc#L59-L70) · [Linux 커널 rseq 문서](https://docs.kernel.org/7.1/userspace-api/rseq.html)

태그 구현에서 `rseq`가 활성화된 `malloc()`의 크기 분기점은 **256바이트**다. 그보다 큰 요청은 다중 힙 경로로 넘어간다. 빈 여유 목록을 채울 때는 페이지를 확보하고 별도의 공유 상태를 갱신한다. 따라서 작은 블록을 반복적으로 얻는 빠른 경로와 초기 할당의 비용이 다르다. CPU별 여유 블록 관리는 락 경합을 줄이는 대신 메모리를 보유할 수 있고, 페이지 배치에 따라 단편화가 커질 수 있다. 스레드 수별 처리량 외에도 크기 분포, 다른 스레드에서 해제하는 비율, 메모리 사용량에 따라 효과가 달라진다. [rseq 할당 범위와 트레이드오프](https://github.com/jart/cosmopolitan/blob/5.0.0/third_party/dlmalloc/rseq.inc#L1-L48) · [요청 크기에 따른 분기](https://github.com/jart/cosmopolitan/blob/5.0.0/third_party/dlmalloc/rseq.inc#L320-L350)

큰 버퍼의 `realloc()`은 이미 저장한 데이터가 유지돼야 한다. 성공한 크기 변경에서 보존할 앞부분의 길이는 기존 요청 크기 $s_{\mathrm{old}}$와 새 크기 $s_{\mathrm{new}}$로 결정된다.

$$
B_{\mathrm{preserved}} = \min(s_{\mathrm{old}}, s_{\mathrm{new}})
$$

이 바이트들이 보존되는 방식은 매핑 상태에 달려 있다. Linux와 NetBSD에서는 커널의 `mremap` 경로로 매핑 위치를 옮기면서 내용 복사를 피할 수 있다. 다른 운영체제에서는 기존 영역 뒤에 빈 주소 공간이 있으면 그 자리에 매핑을 늘리는 방식이 가능하다. 그 시도가 실패하면 일반 `realloc()`의 새 버퍼 할당과 복사 경로로 돌아간다. 포인터가 바뀌었다는 관측만으로 복사량을 판단하기 어렵고, 주소가 유지돼도 페이지를 처음 만질 때의 비용은 남는다. 릴리스가 강조한 큰 버퍼의 최적화는 이 조건 안에서 읽어야 한다. [cosmo_mremap의 운영체제별 동작](https://github.com/jart/cosmopolitan/blob/5.0.0/libc/intrin/mmap.c#L1191-L1213) · [재할당의 복사 경로](https://github.com/jart/cosmopolitan/blob/5.0.0/third_party/dlmalloc/dlmalloc.c#L1047-L1075)

## 5. Windows 파일 잠금에서 SQLite가 요구하는 계약

파일 잠금은 두 프로그램이 같은 파일의 지정 범위를 동시에 수정하지 않도록 조율하는 기능이다. SQLite의 VFS는 운영체제의 파일 기능을 추상화한다. 예를 들어 rollback journal 모드에서는 여러 읽기 연결을 허용하되, 쓰기 과정의 특정 시점에는 배타 잠금이 필요하다. WAL은 `-wal`, `-shm` 파일과 별도의 동시성 규칙을 갖는다. 같은 SQLite SQL 문장이 처리되더라도 파일 시스템과 VFS가 잠금·동기화 요청을 어떤 의미로 구현하는지가 여러 프로세스가 접근하는 배포에서 중요하다. [SQLite의 rollback journal 잠금](https://www.sqlite.org/lockingv3.html) · [SQLite의 WAL 동시성](https://www.sqlite.org/wal.html#concurrency)

Cosmopolitan 5.0은 Windows의 `LockFileEx()`와 `UnlockFileEx()`를 바탕으로 `fcntl()` 범위 잠금을 구현한다. `F_SETLK`로 시도하고 즉시 돌아가는 요청과 `F_SETLKW`로 기다릴 수 있는 요청을 구분한다. 프로세스가 파일에 소유한 잠금은 파일 식별자로 추적한다. POSIX 레코드 잠금 규칙에 맞춰 같은 파일의 디스크립터를 닫을 때 그 프로세스의 잠금을 해제하는 경로도 처리한다. 대상 Windows 파일 시스템에서 별도 프로세스들이 읽기·쓰기 잠금을 얻는 순서와 해제 시점을 확인하면, 한 프로세스에서 데이터베이스를 열어 보는 테스트보다 더 많은 동작을 검증할 수 있다. [fcntl의 Windows 분기](https://github.com/jart/cosmopolitan/blob/5.0.0/libc/calls/fcntl_lock.c#L33-L63) · [Windows 잠금과 닫기 처리](https://github.com/jart/cosmopolitan/blob/5.0.0/libc/calls/flocks.c#L189-L259)

```mermaid
sequenceDiagram
    participant A as 프로세스 A
    participant F as 파일의 같은 바이트 범위
    participant B as 프로세스 B
    A->>F: 배타 잠금 획득
    B->>F: 비대기 배타 잠금 요청
    F-->>B: 잠금 충돌
    A->>F: 잠금 해제
    B->>F: 다시 배타 잠금 요청
    F-->>B: 잠금 획득
```

### POSIX 잠금에는 뜻밖의 해제 규칙이 있다

앞에서 "같은 파일의 디스크립터를 닫을 때 그 프로세스의 잠금을 해제한다"고 적은 규칙은 실제 버그의 원인이 된다. 다음은 macOS에서 실행한 Python 예제다. Cosmopolitan을 쓰지 않으며, 그 라이브러리가 Windows에서 재현하려는 POSIX 쪽 동작을 보여 준다.

```python
import fcntl, os, subprocess, sys, tempfile

TRY = """
import fcntl, sys
f = open(sys.argv[1], "r+b")
try:
    fcntl.lockf(f, fcntl.LOCK_EX | fcntl.LOCK_NB, 1)
    print("얻음")
except OSError:
    print("거절")
"""

def other_process(path):
    return subprocess.run([sys.executable, "-c", TRY, path],
                          capture_output=True, text=True).stdout.strip()

with tempfile.TemporaryDirectory() as folder:
    path = os.path.join(folder, "app.db")
    open(path, "wb").write(b"0")

    owner = open(path, "r+b")
    fcntl.lockf(owner, fcntl.LOCK_EX | fcntl.LOCK_NB, 1)
    print("잠근 뒤 다른 프로세스:", other_process(path))

    open(path, "rb").close()        # 같은 프로세스가 같은 파일을 한 번 열었다 닫음
    print("무관해 보이는 close() 뒤:", other_process(path))
    owner.close()
```

```text
잠근 뒤 다른 프로세스: 거절
무관해 보이는 close() 뒤: 얻음
```

잠금을 쥔 파일은 그대로 열려 있는데, 같은 파일을 한 번 읽고 닫은 것만으로 잠금이 풀렸다. 백업 함수나 로그 코드가 데이터베이스 파일을 잠깐 열었다 닫아도 같은 일이 생길 수 있다. **데이터베이스 파일은 라이브러리를 거치지 않고 같은 프로세스에서 직접 열지 않는 편이 안전하다.** SQLite도 이 문제를 별도로 설명한다. [SQLite의 POSIX 잠금 주의점](https://www.sqlite.org/howtocorrupt.html)

Windows의 `vfork()` 변경도 POSIX 프로그램이 기대하는 흐름을 재현하는 작업이다. Cosmopolitan은 호출 스레드에 임시 자식 상태를 붙이고 자식용 파일 디스크립터 테이블을 준비한다. 자식 경로에서 `exec` 또는 `_exit`에 도달하면 필요한 상태를 정리하고 부모 호출을 계속한다. 릴리스 노트의 “true `vfork()`”는 이 라이브러리의 실행 계약을 가리킨다. 배포 대상에서 실제 실행 파일 교체, 디스크립터 상속, 자식 종료 상태까지 연결해 보는 것이 기능 유무보다 구체적인 검증이 된다. [Windows vfork 구현](https://github.com/jart/cosmopolitan/blob/5.0.0/libc/proc/vfork-nt.c#L61-L117) · [Windows exec 구현](https://github.com/jart/cosmopolitan/blob/5.0.0/libc/proc/execve-nt.c)

경로와 파일 실행도 같은 문제를 공유한다. 5.0은 여러 구성 요소를 가진 심볼릭 링크의 해석을 개선하고, Windows에서 `COSMOSDRIVE`로 사용할 드라이브를 설정할 수 있게 했다. `fexecve()`는 파일 이름 대신 이미 열어 둔 디스크립터로 새 프로그램을 실행한다. 새 구현은 Linux에서 `execveat()`을 먼저 시도하고, FreeBSD·NetBSD에서는 해당 시스템 호출을 사용한다. Windows와 ZIP에 들어 있는 실행 파일은 별도 처리를 거친다. 배포 파일 하나에 도우미를 묶는 데는 적재·호출 경로의 지원이 함께 필요하다. [Windows 경로 변경과 fexecve 관련 릴리스 항목](https://github.com/jart/cosmopolitan/releases/tag/5.0.0) · [fexecve 구현](https://github.com/jart/cosmopolitan/blob/5.0.0/libc/proc/fexecve.c)

## 6. 배포 파일 하나가 줄이는 일과 남기는 검증

가장 직접적인 사용처는 여러 개발 환경에 나눠 줄 CLI, 빌드 보조 도구, 내장 리소스가 필요한 서버 도구다. 프로그램이 POSIX에 가까운 인터페이스를 사용하고 의존성을 함께 빌드할 수 있으면 배포 파일의 종류와 호스트에 미리 설치해야 할 구성 요소를 줄일 수 있다. 운영체제가 제공하는 GUI, 네이티브 플러그인, 파일 시스템 동시성 규칙과 깊게 결합할수록 대상별 통합 테스트의 비중이 커진다. 릴리스에서 지원하는 기본 타깃, 실제 빌드에 넣은 타깃, 사용자가 실행할 파일의 형식을 각각 확인해야 판단할 수 있다. [cosmocc 툴체인 문서](https://github.com/jart/cosmopolitan/blob/5.0.0/tool/cosmocc/README.md) · [APE 명세](https://github.com/jart/cosmopolitan/blob/5.0.0/ape/specification.md)

5.0 도구 모음에는 GCC 16.2와 Clang 23이 들어 있고 `cosmocc`의 기본 C 모드는 GNU17이다. 도구 모음과 빌드 옵션을 고정하면 같은 테스트를 여러 환경에서 비교하기 쉽다. **빌드 재현성**은 두 곳에서 빌드한 파일의 바이트가 같은지를 묻고, **실행 이식성**은 배포한 한 파일이 각 환경에서 기대한 동작을 하는지를 묻는다. 타임스탬프를 참조하는 전처리기 매크로, 링크한 의존성, 대상별 실행 테스트를 구분해서 기록해야 두 결과를 해석할 수 있다. [툴체인 구성과 결정적 출력 설명](https://github.com/jart/cosmopolitan/blob/5.0.0/tool/cosmocc/README.md#overview) · [GNU17 기본값 변경](https://github.com/jart/cosmopolitan/commit/dee2527)

| 확인할 경계 | 실제 배포에서 비교할 항목 |
|---|---|
| 설치와 실행 | 배포 파일의 동일성, 지원 CPU에서 시작한 경로, 표준 출력과 종료 코드 |
| 소스 호환성 | 표준 C/C++ 모드에서 컴파일되는지, 메모리 스트림과 스레드 API의 반환값 및 오류 처리 |
| 파일과 프로세스 | 공백·비ASCII 경로, 심볼릭 링크, 파일 잠금 충돌과 해제, 서브프로세스 인수·종료 동작 |
| 성능 | 같은 입력을 쓰는 대상별 콜드 시작, 스레드 수별 처리량, 메모리 피크와 큰 버퍼 재할당 |

## 7. 로컬 실행에서 확인한 범위

전체 소스를 `5.0.0` 태그에 고정하고, 공식 릴리스의 **440,852,161바이트** 툴체인 압축 파일은 릴리스 메타데이터의 SHA-256과 대조했다. 합성 입력 `alpha-42`를 쓰는 C 프로그램과 컴파일 시점 상수를 검사하는 C++ 프로그램을 빌드했다. C에서 만든 `cosmo_probe.com`은 **818,217바이트**였고, APE 헤더와 ZIP 디렉터리 안의 양쪽 아키텍처 심볼 테이블을 확인했다. Arm64 직접 실행과 x86-64 변환 실행에 같은 파일을 넣었고 실행 전후의 SHA-256이 일치했다. [실험에 사용한 공식 릴리스 자산](https://github.com/jart/cosmopolitan/releases/tag/5.0.0)

| 확인 항목 | 실제 결과 |
|---|---|
| C 정수 상수와 `switch` | 열거형과 `case EINVAL`이 컴파일됐고 `EINVAL`, `O_CREAT`, `SIGINT`가 순서대로 `22`, `64`, `2`로 출력됐다. |
| 메모리 스트림과 입력 파싱 | `alpha-42`를 쓴 뒤 길이 8과 끝의 NUL을 검사했다. `%15[a-z]%c%d`로 `alpha`, `-`, `42`를 읽었다. |
| Arm64 직접 실행 | `architecture AArch64`가 출력됐고, 스레드에 값을 설정한 뒤 주 스레드 변수 `7`과 작업 스레드 결과 `41`을 확인했다. |
| x86-64 변환 실행 | 공식 APE 로더에서 `--io`를 실행해 `architecture x86-64`와 동일한 상수·스트림 출력을 확인했다. 인수 없이 전체 검사를 수행한 별도 실행은 해당 세 줄을 출력한 뒤 5초 제한에 도달했다. 스레드 결과와 제한에 도달한 원인은 확인 범위 밖이다. |
| C++ 정수 상수 | 상수를 템플릿의 정수 인수로 넣고 `static_assert`로도 검사했다. 출력은 `constexpr 22 64 2`였다. |
| 프로세스 간 파일 잠금 | 임시 파일의 같은 1바이트에 `F_SETLK` 쓰기 잠금을 요청했다. 소유 프로세스가 잠금을 잡은 동안 다른 프로세스의 요청이 거절됐고, 잠금 해제 후 요청은 성공했다. |

같은 결과물을 사용한 CPU 경로 확인은 로컬 실행 세션에서 수행했다. x86-64는 CPU 변환을 거쳤고, 파일 잠금은 테스트에 사용한 로컬 파일 시스템에서 검증했다. Windows의 SQLite VFS·`vfork()`, Linux의 `rseq`, BSD의 APE 실행은 소스와 문서에서 대조한 범위다.

### 7.1 작은 버퍼의 반복 할당

Arm64의 별도 검사에서 작업 스레드마다 `malloc()`으로 32~95바이트를 잡고, 패턴을 쓴 뒤 `realloc()`으로 64바이트씩 늘렸다. 기존 앞부분의 모든 바이트를 비교하고 `free()`하는 순서를 스레드당 12만 번 반복했다. 각 스레드 수를 다섯 번씩 측정했고, 시간은 스레드 생성 직전부터 모두 합류한 뒤까지의 중앙값이다.

| 스레드 수 | 실행당 검증한 할당·확장·해제 반복 | 중앙값 |
|---:|---:|---:|
| 1 | 120,000회 | 3.515 ms |
| 2 | 240,000회 | 3.551 ms |
| 4 | 480,000회 | 3.679 ms |

이 수치는 짧고 균일한 합성 입력에서 반복 검사를 끝낸 시간이다. 스레드를 늘릴 때 총 작업량도 늘렸으므로 각 행의 경과 시간은 서로 다른 작업량에 대응한다. 기존 버전을 대상으로 한 대조군과 Linux `rseq`의 실행 측정은 이번 검증 범위 밖이다. 서버의 실제 메모리 사용량이나 큰 매핑에서 복사 비용을 해석하려면 각각 다른 입력과 계측이 필요하다.

### 7.2 같은 입력으로 재현하기

아래 두 소스를 `libc_probe.c`, `constants.cc`로 저장하고 공식 툴체인 ZIP을 `toolchain` 폴더에 푼 뒤 빌드한다. 로더 실행 방식을 따로 지정해야 하는 환경은 같은 APE 파일을 대상으로 툴체인 문서의 해당 경로를 사용한다. [툴체인 5.0.0 다운로드](https://github.com/jart/cosmopolitan/releases/tag/5.0.0) · [APE 실행 안내](https://github.com/jart/cosmopolitan/blob/5.0.0/tool/cosmocc/README.md#installation)

```sh
mkdir -p build
./toolchain/bin/cosmocc -std=gnu17 -O2 -Wall -Wextra -Werror \
  -o build/cosmo_probe.com libc_probe.c
./toolchain/bin/cosmoc++ -std=gnu++17 -O2 -Wall -Wextra -Werror \
  -o build/constants.com constants.cc
sh ./build/cosmo_probe.com
sh ./build/cosmo_probe.com --io
sh ./build/constants.com
```

파일 잠금 실험은 임시 작업 디렉터리의 동일한 `fixture.lock`을 사용한다. 한 터미널에서 `hold fixture.lock`을 인수로 실행하고, 잠금이 잡힌 상태에서 다른 프로세스에 `contend fixture.lock`을 실행한다. 소유 프로세스에 줄바꿈을 보내 종료한 뒤 `acquire fixture.lock`을 실행하면 잠금을 다시 검사할 수 있다.

```c
#define _POSIX_C_SOURCE 200809L
#include <errno.h>
#include <fcntl.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <threads.h>
#include <unistd.h>

static _Thread_local int counter = 7;
enum { invalid_argument = EINVAL, create_flag = O_CREAT, interrupt_signal = SIGINT };

static int error_label(int error) {
    switch (error) {
    case EINVAL: return 1;
    default: return 0;
    }
}

static int worker(void *arg) {
    (void)arg;
    if (counter != 7) return -1;
    counter = 41;
    return counter;
}

static void check(int ok, const char *label) {
    if (!ok) {
        fputs(label, stderr);
        fputc('\n', stderr);
        exit(1);
    }
}

static void lock_probe(const char *mode, const char *path) {
    int fd = open(path, O_CREAT | O_RDWR, 0600);
    check(fd >= 0, "open lock fixture");
    struct flock request = {.l_type = F_WRLCK, .l_whence = SEEK_SET, .l_len = 1};
    int status = fcntl(fd, F_SETLK, &request);
    if (!strcmp(mode, "contend")) {
        check(status == -1 && (errno == EACCES || errno == EAGAIN), "expected conflict");
        puts("lock blocked");
    } else {
        check(status == 0, "expected lock acquisition");
        puts("lock acquired");
        if (!strcmp(mode, "hold")) {
            check(fflush(stdout) == 0, "flush lock state");
            check(getchar() == '\n', "release on newline");
        }
    }
    check(close(fd) == 0, "close lock fixture");
}

int main(int argc, char **argv) {
    if (argc == 3) {
        check(!strcmp(argv[1], "hold") || !strcmp(argv[1], "contend") ||
              !strcmp(argv[1], "acquire"), "invalid lock mode");
        lock_probe(argv[1], argv[2]);
        return 0;
    }

    int io_only = argc == 2 && !strcmp(argv[1], "--io");
    check(argc == 1 || io_only, "expected --io or a lock command");
    check(error_label(invalid_argument) == 1, "EINVAL case");
    printf("constants %d %d %d\n", invalid_argument, create_flag, interrupt_signal);

    char *buffer = NULL;
    size_t length = 0;
    FILE *out = open_memstream(&buffer, &length);
    check(out != NULL, "open_memstream");
    check(fputs("alpha-42", out) != EOF && fflush(out) == 0, "write and flush stream");
    check(length == 8 && buffer[8] == '\0', "flushed stream length and NUL");
    check(fclose(out) == 0, "close memory stream");
    FILE *in = fmemopen(buffer, length, "r");
    check(in != NULL, "fmemopen");
    char word[16];
    char separator = '\0';
    int number = 0;
    check(fscanf(in, "%15[a-z]%c%d", word, &separator, &number) == 3, "scan three fields");
    check(!strcmp(word, "alpha") && separator == '-' && number == 42, "scan values");
    check(fclose(in) == 0, "close input stream");
    printf("stream %zu %s %c %d\n", length, word, separator, number);
    free(buffer);

#if defined(__aarch64__)
    puts("architecture AArch64");
#elif defined(__x86_64__)
    puts("architecture x86-64");
#else
    puts("architecture other");
#endif
    check(fflush(stdout) == 0, "flush input-output results");
    if (!io_only) {
        thrd_t thread;
        int result;
        check(thrd_create(&thread, worker, NULL) == thrd_success, "create C11 thread");
        check(thrd_join(thread, &result) == thrd_success, "join C11 thread");
        check(counter == 7 && result == 41, "thread-local values");
        printf("thread %d %d\n", counter, result);
    }
    return 0;
}
```

```cpp
#include <cerrno>
#include <csignal>
#include <cstdio>
#include <fcntl.h>

template<int N> struct constant { static constexpr int value = N; };
constexpr int classify(int e) { return e == EINVAL ? 1 : 0; }
static_assert(classify(EINVAL) == 1);

int main() {
    std::printf("constexpr %d %d %d\n", constant<EINVAL>::value,
                constant<O_CREAT>::value, constant<SIGINT>::value);
}
```

이 실험이 보여준 이식성의 단위는 **동일한 APE에서 지원 코드 경로가 시작되는지**, 그리고 **그 경로에서 필요한 libc 동작이 완료되는지**다. 상수와 스트림은 두 실행 경로에서 확인했고, 스레드 검증의 관찰 범위는 Arm64 직접 실행까지다. 하나의 파일에서 시작하는 편의는 운영체제의 파일·메모리·프로세스 계약이 맞는지까지 확인할 때 배포상의 이점이 된다.

## 참고 링크

- [GeekNews — Cosmopolitan Libc 5.0 출시](https://news.hada.io/topic?id=38844)
- [Cosmopolitan — 5.0.0 릴리스와 공식 도구 모음](https://github.com/jart/cosmopolitan/releases/tag/5.0.0)
- [Cosmopolitan — 5.0.0 소스와 테스트](https://github.com/jart/cosmopolitan/tree/5.0.0)
- [Actually Portable Executable — 포맷 소개](https://justine.lol/ape.html)
- [Linux 커널 — Restartable Sequences](https://docs.kernel.org/7.1/userspace-api/rseq.html)
- [SQLite — 파일 잠금과 동시성](https://www.sqlite.org/lockingv3.html)
