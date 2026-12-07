# Bun 내장 통신 실습 보고서

HTTP API, 폴링, HTTP 스트리밍, SSE, WebSocket, TCP, UDP, Unix 도메인 소켓, 프로세스 간 통신을 같은 기준으로 비교합니다. 예제에서는 JSON 명령, 상태 변경 이벤트, 바이너리 데이터를 전송합니다. TypeScript 예제는 Bun에서 바로 실행할 수 있으며 npm 패키지가 필요 없습니다. TLS 실습에서는 OpenSSL을, Redis 실습에서는 별도로 실행 중인 Redis를 사용합니다.

- 각 코드 블록을 제목에 적힌 파일명으로 저장합니다. 함께 실행하는 파일은 같은 실습 디렉터리에 둡니다.
- 서버는 기본적으로 로컬 루프백에 바인딩합니다. 서버를 실행한 터미널은 열어 두고, 다른 터미널에서 클라이언트 명령을 실행합니다.
- 로컬 설치 버전은 Bun 1.4.4입니다. HTTP/2·HTTP/3 설정은 Bun 1.4.5 공식 문서도 함께 확인했습니다. HTTP/2·HTTP/3는 `Bun.serve`에서 실험적 기능입니다. 공개 서비스에서는 보안 패치가 적용된 릴리스를 사용합니다. [Bun HTTP 서버](https://bun.com/docs/runtime/http/server), [Bun 1.4.5 릴리스](https://bun.com/blog/release-notes/bun-v1.4.5)

## 목차

- [1. 방식별 차이와 선택 기준](#1-방식별-차이와-선택-기준)
- [2. HTTP API와 파일 전송](#2-http-api와-파일-전송)
- [3. HTTP 스트리밍과 NDJSON](#3-http-스트리밍과-ndjson)
- [4. Short polling, long polling, SSE](#4-short-polling-long-polling-sse)
- [5. WebSocket 양방향 메시지와 Pub/Sub](#5-websocket-양방향-메시지와-pubsub)
- [6. TCP, TLS 소켓과 Unix 스트림 소켓](#6-tcp-tls-소켓과-unix-스트림-소켓)
- [7. UDP 데이터그램과 타임아웃](#7-udp-데이터그램과-타임아웃)
- [8. Unix 도메인 소켓 위의 HTTP](#8-unix-도메인-소켓-위의-http)
- [9. HTTPS, HTTP/2, HTTP/3와 TLS](#9-https-http2-http3와-tls)
- [10. 자식 프로세스 IPC와 Worker](#10-자식-프로세스-ipc와-worker)
- [11. 여러 서버에 이벤트 전달하기](#11-여러-서버에-이벤트-전달하기)
- [12. 관련 API와 프로토콜](#12-관련-api와-프로토콜)
- [13. 장애 상황별 설계 차이](#13-장애-상황별-설계-차이)

## 1. 방식별 차이와 선택 기준

| 방식 | Bun API / 상대편 | 통신 방향 | 데이터 경계와 전달 특성 | 주 용도 |
|---|---|---|---|---|
| HTTP/HTTPS API | `Bun.serve`, `fetch` | 클라이언트 요청 → 서버 응답 | 요청·응답마다 메서드, 헤더, 상태 코드, 본문이 있음 | CRUD, 명령, 업로드, 외부 서비스 호출 |
| Short polling | `fetch` + 주기적 GET | 클라이언트가 반복 조회 | 조회 사이의 값은 이력 API가 있어야 다시 읽을 수 있음 | 수 초 단위 상태 갱신 |
| Long polling | `Bun.serve`, `fetch` | 클라이언트 요청을 서버가 잠시 보류 | 변경이 생기거나 대기 시간이 끝나면 응답 후 재요청 | 요청·응답 기반 변경 알림 |
| HTTP 스트리밍 | `ReadableStream`, `Response.body`, `Request.body` | 응답 또는 요청 본문을 점진적으로 전송 | 읽을 때 받는 바이트 청크의 크기는 가변적임 | 파일, NDJSON, 긴 생성 결과 |
| SSE | `Bun.serve` + `text/event-stream`, 브라우저 `EventSource` | 서버 → 클라이언트. 클라이언트 명령은 별도 HTTP 요청 | 빈 줄로 이벤트 구분, 자동 재연결, 서버가 이벤트 이력을 보관하면 재생 가능 | 알림, 작업 진행률, 대시보드 |
| WebSocket | `server.upgrade`, `new WebSocket` | 연결 하나에서 양방향 | 텍스트·바이너리 메시지 단위. 재접속 후 재전송은 앱에서 설계 | 채팅, 협업, 실시간 제어 |
| TCP / TLS | `Bun.listen`, `Bun.connect` | 연결 하나에서 양방향 | 순서 있는 바이트 스트림. 앱에서 메시지 경계를 정의. `tls`로 암호화 가능 | 자체 프로토콜, 장비·서버 연동 |
| UDP | `Bun.udpSocket` | 양쪽이 데이터그램 송수신 | 데이터그램 경계 유지. 유실·중복·재정렬 가능 | 위치 샘플, 실시간 센서·음성 데이터 |
| QUIC | 실험적 `node:quic` | 세션 하나에서 여러 단방향·양방향 스트림 | TLS 1.3과 스트림별 순서 보장. 데이터그램 모드도 지원 | 다중화된 자체 프로토콜 |
| Unix 도메인 소켓 | `Bun.listen` / `Bun.connect` 또는 `Bun.serve` / `fetch`의 `unix` 옵션 | 같은 호스트의 프로세스 간 | 아래에서 다루는 스트림 소켓에서는 바이트 경계를 앱이나 HTTP가 처리 | 로컬 데몬, 리버스 프록시와 백엔드 연결 |
| 자식 프로세스 IPC | `Bun.spawn`, `.send()` | 부모 ↔ 자식 | 직렬화된 메시지 단위 | 별도 프로세스에서 작업 실행 |
| Worker 메시지 | `new Worker`, `postMessage` | 같은 프로세스의 스레드 간 | 구조화된 메시지 단위. 전송 목록을 쓰면 `ArrayBuffer` 소유권 이전 가능 | CPU 작업 분리 |
| 여러 서버 간 Pub/Sub | `Bun.RedisClient` + Redis | 발행자 → 브로커 → 구독자 | 메시지 단위. Redis Pub/Sub 자체에는 재생용 이력이 없음 | 여러 Bun 인스턴스에서 이벤트 공유 |

HTTP에서 `keep-alive`는 여러 요청이 연결을 재사용하는 기능입니다. SSE는 한 HTTP **응답 본문**이 계속 열려 있고, WebSocket은 연결이 맺어진 뒤 양쪽이 독립적으로 **메시지**를 보냅니다. TCP에서 `write()`가 성공했다는 것은 로컬 소켓에 바이트를 넘겼다는 의미입니다. 원격 앱의 작업 완료까지 확인하려면 HTTP 결과나 앱의 ACK가 필요합니다. 읽기·쓰기 방향, 메시지 경계, 재연결 이후의 상태 복원은 각각 따로 판단합니다. [Bun HTTP](https://bun.com/docs/runtime/http/server), [Bun WebSocket](https://bun.com/docs/runtime/http/websockets), [Bun TCP](https://bun.com/docs/runtime/networking/tcp), [Bun UDP](https://bun.com/docs/runtime/networking/udp)

```mermaid
flowchart TD
    Start["어디에서 데이터를 주고받나?"]
    Start -->|"브라우저 ↔ 서버"| Web{"서버가 먼저 알릴 필요가 있나?"}
    Start -->|"서버 ↔ 장비·서비스"| Net{"상대가 사용하는 프로토콜은?"}
    Start -->|"같은 머신에서 작업 분리"| Local{"실행 주체의 관계는?"}
    Web -->|"요청할 때만 필요"| HTTP["HTTP API 또는 주기적 폴링"]
    Web -->|"서버에서 지속적으로 알림"| SSE["SSE + 명령용 HTTP API"]
    Web -->|"양쪽이 수시로 메시지 전송"| WS["WebSocket"]
    Net -->|"HTTP·파일·NDJSON"| Stream["HTTP API 또는 본문 스트리밍"]
    Net -->|"순서 있는 자체 바이트 프로토콜"| TCP["TCP 또는 TLS"]
    Net -->|"데이터그램 프로토콜"| UDP["UDP"]
    Local -->|"독립 프로세스"| Unix["Unix 도메인 소켓"]
    Local -->|"부모와 자식 프로세스"| IPC["Bun.spawn IPC"]
    Local -->|"같은 프로세스의 스레드"| Worker["Worker 메시지"]
```

## 2. HTTP API와 파일 전송

### 요청이 처리되는 순서

```mermaid
sequenceDiagram
    participant C as fetch 또는 curl
    participant S as Bun.serve
    participant D as 메모리 저장소
    C->>S: POST /api/tasks + JSON 본문
    S->>S: Content-Type과 입력값 검사
    alt 본문 형식 또는 입력 오류
        S-->>C: 400 또는 415 + JSON 오류
    else 입력이 유효함
        S->>D: 새 ID를 만들어 저장
        S-->>C: 201 + Location + 생성된 JSON
        C->>S: PATCH /api/tasks/:id
        S->>D: 완료 여부를 변경
        S-->>C: 200 + 갱신된 JSON
    end
```

### 서버와 클라이언트 전체 코드

#### `http-api.ts`

```ts
type Task = { id: string; title: string; done: boolean };
const tasks = new Map<string, Task>();
const maxUploadBytes = 1024 * 1024;

function problem(status: number, error: string) {
  return Response.json({ error }, { status });
}

async function jsonObject(req: Request): Promise<Record<string, unknown> | Response> {
  const mediaType = req.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (mediaType !== "application/json") return problem(415, "application/json required");

  try {
    const value: unknown = await req.json();
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
      return problem(400, "JSON object required");
    }
    return value as Record<string, unknown>;
  } catch {
    return problem(400, "invalid JSON");
  }
}

const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 4101,
  // multipart 본문의 헤더와 경계 문자열에도 공간을 남깁니다.
  maxRequestBodySize: 2 * maxUploadBytes,
  routes: {
    "/api/tasks": {
      GET() {
        return Response.json([...tasks.values()], { headers: { "Cache-Control": "no-store" } });
      },
      async POST(req) {
        const input = await jsonObject(req);
        if (input instanceof Response) return input;
        const title = typeof input.title === "string" ? input.title.trim() : "";
        if (!title || title.length > 120) return problem(400, "title must be 1–120 characters");

        const task: Task = { id: crypto.randomUUID(), title, done: false };
        tasks.set(task.id, task);
        return Response.json(task, {
          status: 201,
          headers: { Location: "/api/tasks/" + task.id },
        });
      },
    },
    "/api/tasks/:id": {
      GET(req) {
        const task = tasks.get(req.params.id);
        return task
          ? Response.json(task, { headers: { "Cache-Control": "no-store" } })
          : problem(404, "task not found");
      },
      async PATCH(req) {
        const input = await jsonObject(req);
        if (input instanceof Response) return input;
        if (typeof input.done !== "boolean") return problem(400, "done must be boolean");

        // 비동기 본문 읽기 이후 조회해서, 그사이 삭제된 작업을 되살리지 않습니다.
        const current = tasks.get(req.params.id);
        if (!current) return problem(404, "task not found");
        const updated = { ...current, done: input.done };
        tasks.set(updated.id, updated);
        return Response.json(updated);
      },
      DELETE(req) {
        return tasks.delete(req.params.id)
          ? new Response(null, { status: 204 })
          : problem(404, "task not found");
      },
    },
    "/api/upload": {
      async POST(req) {
        const mediaType = req.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
        if (mediaType !== "multipart/form-data") return problem(415, "multipart/form-data required");
        let form: FormData;
        try {
          form = await req.formData();
        } catch {
          return problem(400, "invalid multipart body");
        }
        const file = form.get("file");
        if (!(file instanceof File) || file.size === 0) return problem(400, "file required");
        if (file.size > maxUploadBytes) return problem(413, "file exceeds 1 MiB");

        // 업로드된 이름은 응답 표시용으로만 사용합니다.
        const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
        return Response.json({
          name: file.name,
          bytes: file.size,
          sha256: Buffer.from(digest).toString("hex"),
        });
      },
    },
    "/api/download": {
      GET() {
        return new Response(new Uint8Array([0x42, 0x55, 0x4e, 0x0a]), {
          headers: {
            "Content-Type": "application/octet-stream",
            "Content-Disposition": 'attachment; filename="sample.bin"',
          },
        });
      },
    },
  },
  fetch() {
    return problem(404, "route not found");
  },
});

console.log(server.url.href);
```

#### `http-client.ts`

```ts
const base = "http://127.0.0.1:4101";

async function request(path: string, init?: RequestInit) {
  const response = await fetch(new URL(path, base), {
    ...init,
    signal: AbortSignal.timeout(3_000),
  });
  if (!response.ok) {
    throw new Error(`${init?.method ?? "GET"} ${path}: ${response.status} ${await response.text()}`);
  }
  return response;
}

const created = await request("/api/tasks", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ title: "Bun 통신 실습" }),
});
const location = created.headers.get("location");
if (!location) throw new Error("Location header missing");
console.log("create", created.status, await created.json());

const updated = await request(location, {
  method: "PATCH",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ done: true }),
});
console.log("update", await updated.json());
console.log("list", await (await request("/api/tasks")).json());
console.log("delete", (await request(location, { method: "DELETE" })).status);

const form = new FormData();
form.append("file", new File(["Bun\n"], "demo.txt", { type: "text/plain" }));
console.log("upload", await (await request("/api/upload", { method: "POST", body: form })).json());

const bytes = await (await request("/api/download")).arrayBuffer();
console.log("download", Buffer.from(bytes).toString("hex"));
```

```bash
# 터미널 A
bun http-api.ts

# 터미널 B
bun http-client.ts
curl -i http://127.0.0.1:4101/api/tasks
curl -i -H 'Content-Type: application/json' -d '{' http://127.0.0.1:4101/api/tasks
curl -i -d 'title=hello' http://127.0.0.1:4101/api/tasks
```

정상 클라이언트는 `201`, 갱신된 `done: true`, 삭제의 `204`, 다운로드의 `42554e0a`를 출력합니다. 마지막 두 curl은 각각 `400`, `415`를 재현합니다. `FormData`를 보낼 때는 런타임이 multipart 경계 문자열까지 포함해 `Content-Type`을 설정합니다. `204`에는 본문이 없으므로 `.json()`을 호출하지 않습니다.

`fetch()`는 HTTP 오류 응답도 `Response`로 반환하므로 `response.ok`를 검사합니다. 네트워크 오류와 타임아웃은 예외 경로에서 처리합니다. 응답을 받기 전에 타임아웃이 나도 서버가 요청을 이미 실행했을 수 있습니다. 중복 생성이 문제인 POST에는 영속 저장소에서 원자적으로 처리하는 멱등성 키나 클라이언트가 정한 리소스 ID를 사용합니다. PATCH는 변경할 필드를 보내며, PUT은 서버 계약에서 지정한 리소스 표현 전체를 대체할 때 씁니다.

이 예제는 파일 크기를 제한한 뒤 메모리에서 해시를 계산합니다. 큰 파일은 `req.body`에서 읽으면서 제한과 해시를 적용하고, 내려받기는 `new Response(Bun.file(path))`로 파일을 본문에 연결할 수 있습니다. 클라이언트가 보낸 파일명을 디스크 경로로 쓰지 않고, 저장이 필요하면 서버가 경로와 이름을 정합니다. [Bun 라우팅](https://bun.com/docs/runtime/http/routing), [Bun Fetch](https://bun.com/docs/runtime/networking/fetch), [Bun 파일 I/O](https://bun.com/docs/runtime/file-io)

## 3. HTTP 스트리밍과 NDJSON

NDJSON은 줄 하나당 JSON 하나를 담습니다. 아래 예제는 서버가 레코드를 하나씩 내려보내고 클라이언트가 받는 즉시 출력하는 흐름과, 클라이언트가 스트림으로 올린 레코드를 서버가 읽는 흐름을 함께 보여 줍니다. 네트워크가 한 줄을 여러 조각으로 나누거나 한꺼번에 여러 줄을 넘겨도 줄 단위로 복원합니다.

```mermaid
flowchart TD
    A["ReadableStream에서 바이트 청크 읽기"] --> B["TextDecoder로 이어서 UTF-8 디코딩"]
    B --> C{"줄바꿈 문자가 있나?"}
    C -->|"있음"| D["완성된 줄을 JSON으로 파싱"]
    D --> E["남은 문자열에서 다음 줄을 검사"]
    E --> C
    C -->|"없음"| F["불완전한 줄을 보관하고 다음 청크 읽기"]
    F --> A
```

#### `ndjson.ts`

```ts
export class InvalidNDJSON extends Error {}
export class NDJSONLimit extends Error {}

export async function* readNDJSON(body: ReadableStream<Uint8Array>) {
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const reader = body.getReader();
  let pending = "";
  let total = 0;
  let done = false;

  function parse(line: string): unknown {
    try {
      return JSON.parse(line);
    } catch {
      throw new InvalidNDJSON("invalid JSON line");
    }
  }

  function decode(chunk?: Uint8Array) {
    try {
      return chunk === undefined ? decoder.decode() : decoder.decode(chunk, { stream: true });
    } catch {
      throw new InvalidNDJSON("invalid UTF-8");
    }
  }

  try {
    while (true) {
      const next = await reader.read();
      if (next.done) {
        done = true;
        pending += decode();
        break;
      }

      total += next.value.byteLength;
      if (total > 512 * 1024) throw new NDJSONLimit("stream exceeds 512 KiB");
      pending += decode(next.value);

      let newline = pending.indexOf("\n");
      while (newline !== -1) {
        const line = pending.slice(0, newline).trim();
        pending = pending.slice(newline + 1);
        if (line) yield parse(line);
        newline = pending.indexOf("\n");
      }
    }

    // 마지막 줄바꿈이 빠진 입력도 허용합니다.
    if (pending.trim()) yield parse(pending.trim());
  } finally {
    if (!done) await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export function produceNDJSON(records: Iterable<unknown>, delayMs = 0) {
  const encoder = new TextEncoder();
  const iterator = records[Symbol.iterator]();
  let cancelled = false;

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (delayMs) await Bun.sleep(delayMs);
      if (cancelled) return;
      const next = iterator.next();
      if (next.done) {
        controller.close();
        return;
      }
      controller.enqueue(encoder.encode(JSON.stringify(next.value) + "\n"));
    },
    cancel() {
      cancelled = true;
      iterator.return?.();
    },
  });
}
```

#### `stream-server.ts`

```ts
import { InvalidNDJSON, NDJSONLimit, produceNDJSON, readNDJSON } from "./ndjson.ts";

const mediaType = "application/x-ndjson";

const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 4102,
  maxRequestBodySize: 512 * 1024,
  routes: {
    "/export": {
      GET() {
        const records = [
          { index: 1, value: 10, label: "시작" },
          { index: 2, value: 20, label: "진행" },
          { index: 3, value: 30, label: "완료" },
        ];
        return new Response(produceNDJSON(records, 300), {
          headers: { "Content-Type": mediaType + "; charset=utf-8", "Cache-Control": "no-store" },
        });
      },
    },
    "/import": {
      async POST(req) {
        const contentType = req.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
        if (contentType !== mediaType) return Response.json({ error: "NDJSON required" }, { status: 415 });
        if (!req.body) return Response.json({ error: "body required" }, { status: 400 });

        let count = 0;
        let sum = 0;
        try {
          for await (const record of readNDJSON(req.body)) {
            const value =
              record !== null && typeof record === "object" && "value" in record
                ? record.value
                : undefined;
            if (typeof value !== "number" || !Number.isSafeInteger(value) || !Number.isSafeInteger(sum + value)) {
              return Response.json({ error: "safe integer value required" }, { status: 400 });
            }
            count++;
            sum += value;
          }
        } catch (error) {
          if (error instanceof NDJSONLimit) return Response.json({ error: error.message }, { status: 413 });
          if (error instanceof InvalidNDJSON) return Response.json({ error: error.message }, { status: 400 });
          throw error;
        }
        return Response.json({ count, sum });
      },
    },
  },
});

console.log(server.url.href);
```

#### `stream-client.ts`

```ts
import { produceNDJSON, readNDJSON } from "./ndjson.ts";

const base = "http://127.0.0.1:4102";
const download = await fetch(base + "/export", { signal: AbortSignal.timeout(5_000) });
if (!download.ok || !download.body) throw new Error("export failed: " + download.status);
for await (const record of readNDJSON(download.body)) {
  console.log("received", record);
}

const upload = await fetch(base + "/import", {
  method: "POST",
  headers: { "Content-Type": "application/x-ndjson" },
  body: produceNDJSON([{ value: 7 }, { value: 8 }], 100),
  signal: AbortSignal.timeout(5_000),
});
if (!upload.ok) throw new Error(await upload.text());
console.log("import", await upload.json());
```

```bash
bun stream-server.ts
# 다른 터미널
bun stream-client.ts
curl -N http://127.0.0.1:4102/export
printf '%s\n' '{"value":1}' 'broken' |
  curl -i -H 'Content-Type: application/x-ndjson' --data-binary @- http://127.0.0.1:4102/import
```

다운로드에는 레코드 세 줄이 차례로 도착하고 업로드 결과는 `{"count":2,"sum":15}`입니다. 잘못된 JSON 줄을 보내면 `400`이 나옵니다. 서버가 응답 헤더를 보낸 뒤에는 다음 레코드의 오류를 HTTP 상태 코드로 바꿀 수 없습니다. 긴 스트림에서는 종료 레코드와 오류 레코드 형식을 정해 두거나 스트림 중단을 클라이언트에서 별도로 처리합니다. 브라우저의 스트리밍 요청은 환경에 따라 제약이 있고, 지원하는 환경의 Fetch에서는 `duplex: "half"`가 필요합니다. 실습의 업로드 클라이언트는 Bun에서 실행합니다. [Bun Streams](https://bun.com/docs/runtime/streams), [Bun Fetch](https://bun.com/docs/runtime/networking/fetch), [MDN Request.duplex](https://developer.mozilla.org/en-US/docs/Web/API/Request/duplex)

## 4. Short polling, long polling, SSE

같은 이벤트 저장소를 네 개의 엔드포인트에서 사용합니다.

| 엔드포인트 | 동작 |
|---|---|
| `POST /increment` | 값을 1 올리고 새 이벤트 ID를 발행 |
| `GET /poll?after=0` | ID 0 이후의 이벤트를 즉시 조회 |
| `GET /wait?after=0` | 변경이 없으면 최대 8초 대기 후 현재 상태 반환 |
| `GET /events` | SSE 연결을 열고 현재 상태나 누락된 이벤트를 전송 |

```mermaid
sequenceDiagram
    participant B as 브라우저
    participant S as 이벤트 서버
    participant P as 명령을 보내는 클라이언트
    B->>S: GET /events
    S-->>B: snapshot, id 0
    P->>S: POST /increment
    S-->>P: 201, id 1
    S-->>B: update, id 1
    Note over B,S: 연결이 잠시 끊김
    P->>S: POST /increment
    S-->>P: 201, id 2
    B->>S: GET /events + Last-Event-ID 1
    alt ID 2가 이력에 있음
        S-->>B: update, id 2 재생
    else 요청 ID와 이력 사이에 공백이 있음
        S-->>B: reset, 최신 스냅샷 전송
    end
```

#### `events-server.ts`

```ts
type Update = { id: number; value: number };

const historyLimit = 32;
const history: Update[] = [];
const listeners = new Set<() => void>();
let current: Update = { id: 0, value: 0 };

function readCursor(raw: string | null) {
  if (raw === null) return null;
  const id = Number(raw);
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(id)) {
    throw new Error("invalid event cursor");
  }
  return id;
}

function changesAfter(id: number) {
  const firstRetained = history[0]?.id ?? current.id + 1;
  const reset = id > current.id || id < firstRetained - 1;
  return {
    reset,
    latest: current,
    updates: reset ? [] : history.filter((update) => update.id > id),
  };
}

function waitForChange(id: number, timeoutMs: number, signal: AbortSignal) {
  if (current.id !== id || signal.aborted) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      listeners.delete(finish);
      signal.removeEventListener("abort", finish);
      resolve();
    };
    const timer = setTimeout(finish, timeoutMs);
    listeners.add(finish);
    signal.addEventListener("abort", finish, { once: true });
  });
}

function pollResponse(id: number) {
  return Response.json(changesAfter(id), { headers: { "Cache-Control": "no-store" } });
}

function eventStream(initialCursor: number | null, requestSignal: AbortSignal) {
  const encoder = new TextEncoder();
  const closed = new AbortController();
  const signal = AbortSignal.any([closed.signal, requestSignal]);
  let cursor = initialCursor ?? current.id;
  let needsSnapshot = initialCursor === null;

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const emit = (event: "snapshot" | "update" | "reset", data: Update) => {
        cursor = data.id;
        controller.enqueue(encoder.encode(
          `id: ${data.id}\nevent: ${event}\ndata: ${JSON.stringify(data)}\n\n`,
        ));
      };

      if (signal.aborted) return;
      if (needsSnapshot) {
        needsSnapshot = false;
        emit("snapshot", current);
        return;
      }

      // 한 번의 pull에서 한 이벤트만 보냅니다. 미전송 이력은 공유 배열에서 읽습니다.
      let changes = changesAfter(cursor);
      if (!changes.reset && changes.updates.length === 0) {
        await waitForChange(cursor, 5_000, signal);
        if (signal.aborted) return;
        changes = changesAfter(cursor);
      }
      if (changes.reset) emit("reset", changes.latest);
      else if (changes.updates[0]) emit("update", changes.updates[0]);
      else controller.enqueue(encoder.encode(": heartbeat\n\n"));
    },
    cancel() {
      closed.abort();
    },
  });
}

const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 4103,
  routes: {
    "/": {
      GET() {
        return new Response(Bun.file(new URL("./events.html", import.meta.url)));
      },
    },
    "/increment": {
      POST() {
        current = { id: current.id + 1, value: current.value + 1 };
        history.push(current);
        if (history.length > historyLimit) history.shift();
        for (const notify of listeners) notify();
        return Response.json(current, { status: 201 });
      },
    },
  },
  async fetch(req, server) {
    const url = new URL(req.url);
    if (!["/poll", "/wait", "/events"].includes(url.pathname)) {
      return new Response("not found", { status: 404 });
    }
    if (req.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });

    let cursor: number | null;
    try {
      const lastEventId = url.pathname === "/events" ? req.headers.get("last-event-id") : null;
      cursor = readCursor(lastEventId ?? url.searchParams.get("after"));
    } catch {
      return Response.json({ error: "invalid event cursor" }, { status: 400 });
    }

    if (url.pathname === "/events") {
      server.timeout(req, 0);
      return new Response(eventStream(cursor, req.signal), {
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          "X-Accel-Buffering": "no",
        },
      });
    }

    const id = cursor ?? current.id;
    if (url.pathname === "/wait" && id === current.id) {
      server.timeout(req, 15);
      await waitForChange(id, 8_000, req.signal);
    }
    return pollResponse(id);
  },
});

console.log(server.url.href);
```

#### `events.html`

```html
<!doctype html>
<html lang="ko">
  <meta charset="utf-8">
  <title>Bun SSE 실습</title>
  <button type="button" id="increment">값 올리기</button>
  <p id="status" role="status"></p>
  <pre id="output"></pre>
  <script type="module">
    const button = document.querySelector("#increment");
    const status = document.querySelector("#status");
    const output = document.querySelector("#output");
    const events = new EventSource("/events");

    function show(event) {
      const { id, value } = JSON.parse(event.data);
      output.textContent = `${event.type} / ID ${id} / 값 ${value}`;
    }

    for (const type of ["snapshot", "update", "reset"]) {
      events.addEventListener(type, show);
    }
    events.addEventListener("open", () => { status.textContent = "SSE 연결됨"; });
    events.addEventListener("error", () => { status.textContent = "SSE 연결 재시도 중"; });
    window.addEventListener("pagehide", () => events.close());
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) location.reload();
    });

    button.addEventListener("click", async () => {
      button.disabled = true;
      try {
        const response = await fetch("/increment", {
          method: "POST",
          signal: AbortSignal.timeout(3_000),
        });
        if (!response.ok) throw new Error("HTTP " + response.status);
      } catch (error) {
        status.textContent = error.message;
      } finally {
        button.disabled = false;
      }
    });
  </script>
</html>
```

#### `poll-client.ts`

```ts
const mode = Bun.argv[2] ?? "short";
if (mode !== "short" && mode !== "long") throw new Error("choose short or long");

type Update = { id: number; value: number };
type PollReply = { reset: boolean; latest: Update; updates: Update[] };

const url = new URL("http://127.0.0.1:4103/poll");
let cursor: number | undefined;
let failures = 0;

for (let request = 0; request < 5; request++) {
  url.pathname = cursor === undefined || mode === "short" ? "/poll" : "/wait";
  if (cursor !== undefined) url.searchParams.set("after", String(cursor));
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(mode === "short" ? 3_000 : 12_000),
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const { reset, latest, updates }: PollReply = await response.json();

    if (cursor === undefined || reset) {
      console.log("snapshot", latest);
    } else {
      for (const update of updates) console.log("update", update);
    }
    cursor = latest.id;
    failures = 0;
    if (mode === "short" && request < 4) await Bun.sleep(1_000);
  } catch (error) {
    console.error(error);
    failures++;
    if (request < 4) await Bun.sleep(Math.min(5_000, 500 * 2 ** (failures - 1)));
  }
}

if (failures > 0) process.exitCode = 1;
```

```bash
bun events-server.ts
# 브라우저에서 http://127.0.0.1:4103/ 을 열고 '값 올리기' 클릭

# 별도 터미널. SSE 응답을 계속 관찰
curl -N http://127.0.0.1:4103/events

# 별도 터미널. 이벤트 발행 후 이력을 확인
curl -X POST http://127.0.0.1:4103/increment
curl 'http://127.0.0.1:4103/poll?after=0'
curl -N -H 'Last-Event-ID: 0' http://127.0.0.1:4103/events
# 재생된 업데이트를 확인한 뒤 Ctrl+C

# 최신 ID가 1일 때 대기. 다른 터미널에서 POST 하면 즉시 응답
curl 'http://127.0.0.1:4103/wait?after=1'

# 각각 최대 5번 조회. long 모드는 이벤트가 없으면 요청마다 최대 8초 대기
bun poll-client.ts short
bun poll-client.ts long
```

브라우저에서 버튼을 누르면 POST 응답과 별개로 SSE 이벤트가 도착합니다. 같은 페이지를 두 탭에서 열면 양쪽에 같은 ID가 표시됩니다. short polling 클라이언트는 응답에서 `latest.id`를 읽어 다음 조회에 넘기고, 처리 중인 요청이 끝난 뒤 다음 타이머를 잡으면 요청이 쌓이는 것을 피할 수 있습니다. long polling 클라이언트는 매 응답 후 다시 요청하고, 연결 오류에는 지수 백오프를 적용합니다. 이력이 잘렸으면 `reset`을 받아 최신 상태를 다시 그립니다.

SSE 각 레코드는 빈 줄로 끝납니다. `id:`는 재연결 커서, `event:`는 이벤트 이름, `data:`는 데이터입니다. `: heartbeat`는 클라이언트 이벤트를 일으키지 않는 주석입니다. 예제는 Bun의 요청 타임아웃을 해제하고, 프록시의 버퍼링과 유휴 타임아웃은 배포 환경에서 별도로 설정합니다. 브라우저의 `EventSource`는 임의 헤더를 지정할 수 없으므로 같은 출처의 쿠키 인증을 쓰거나, 헤더가 필요하면 `fetch()`로 스트림을 받아 SSE를 파싱합니다. 이벤트 이력 32개와 카운터는 프로세스 메모리에 있으므로 서버 재시작까지 이어지는 재생에는 영속 커서나 실행 세대를 구분하는 ID가 필요합니다. [Bun 서버 타임아웃](https://bun.com/docs/runtime/http/server), [MDN SSE](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)

## 5. WebSocket 양방향 메시지와 Pub/Sub

```mermaid
sequenceDiagram
    participant A as 클라이언트 A
    participant S as Bun WebSocket
    participant B as 클라이언트 B
    A->>S: GET /ws + Upgrade
    S-->>A: 101 Switching Protocols
    B->>S: GET /ws + Upgrade
    S-->>B: 101 Switching Protocols
    Note over A,B: 서버가 두 연결을 room:demo에 구독시킴
    A->>S: JSON 메시지와 requestId
    S-->>A: ack와 requestId
    S-->>A: chat 이벤트
    S-->>B: chat 이벤트
    B->>S: 바이너리 메시지
    S-->>B: 바이너리 에코
```

#### `ws-server.ts`

```ts
type Peer = { id: string; topic: string };
const origin = "http://127.0.0.1:4104";

const server = Bun.serve<Peer>({
  hostname: "127.0.0.1",
  port: 4104,
  fetch(req, server) {
    const url = new URL(req.url);
    if (url.pathname === "/") {
      return new Response("Open /ws with a WebSocket client.");
    }
    if (url.pathname !== "/ws") return new Response("not found", { status: 404 });

    const requestOrigin = req.headers.get("origin");
    if (requestOrigin !== null && requestOrigin !== origin) {
      return new Response("origin denied", { status: 403 });
    }

    const upgraded = server.upgrade(req, {
      data: { id: crypto.randomUUID(), topic: "room:demo" },
    });
    if (upgraded) return;
    return new Response("WebSocket upgrade required", {
      status: 426,
      headers: { Upgrade: "websocket" },
    });
  },
  websocket: {
    maxPayloadLength: 8 * 1024,
    backpressureLimit: 64 * 1024,
    closeOnBackpressureLimit: true,
    idleTimeout: 60,
    open(ws) {
      ws.subscribe(ws.data.topic);
      ws.send(JSON.stringify({ type: "welcome", id: ws.data.id }));
    },
    message(ws, message) {
      if (typeof message !== "string") {
        if (message.byteLength > 0) ws.sendBinary(message);
        return;
      }

      let input: unknown;
      try {
        input = JSON.parse(message);
      } catch {
        ws.send(JSON.stringify({ type: "error", error: "invalid JSON" }));
        return;
      }

      if (
        input === null || typeof input !== "object" ||
        !("requestId" in input) || typeof input.requestId !== "string" ||
        !/^[\w-]{1,64}$/.test(input.requestId) ||
        !("text" in input) || typeof input.text !== "string" ||
        !input.text.trim() || input.text.length > 500
      ) {
        ws.send(JSON.stringify({ type: "error", error: "requestId and text required" }));
        return;
      }

      const result = ws.send(JSON.stringify({ type: "ack", requestId: input.requestId }));
      if (result === 0) return;
      server.publish(ws.data.topic, JSON.stringify({
        type: "chat",
        from: ws.data.id,
        text: input.text.trim(),
      }));
    },
    drain(ws) {
      console.log("drained", ws.data.id);
    },
    close(ws, code) {
      console.log("closed", ws.data.id, code);
    },
  },
});

console.log(server.url.href);
```

#### `ws-client.ts`

```ts
const socket = new WebSocket("ws://127.0.0.1:4104/ws");
socket.binaryType = "arraybuffer";
const requestId = crypto.randomUUID();
const pending = new Set(["welcome", "ack", "chat", "binary"]);
const timeout = setTimeout(() => {
  console.error("missing messages:", [...pending]);
  process.exitCode = 1;
  socket.close();
}, 5_000);

socket.addEventListener("open", () => {
  socket.send(JSON.stringify({ requestId, text: "Bun에서 보낸 채팅" }));
  socket.send(new Uint8Array([0x42, 0x55, 0x4e]));
});

socket.addEventListener("message", ({ data }) => {
  if (typeof data === "string") {
    const message = JSON.parse(data);
    console.log(message);
    if (message.type !== "ack" || message.requestId === requestId) pending.delete(message.type);
  } else if (data instanceof ArrayBuffer) {
    const hex = Buffer.from(data).toString("hex");
    console.log("binary", hex);
    if (hex === "42554e") pending.delete("binary");
  }
  if (pending.size === 0) socket.close(1000, "done");
});

socket.addEventListener("error", () => {
  process.exitCode = 1;
  console.error("WebSocket error");
  clearTimeout(timeout);
});

socket.addEventListener("close", () => {
  clearTimeout(timeout);
  if (pending.size > 0) process.exitCode = 1;
});
```

```bash
bun ws-server.ts
# 다른 터미널
bun ws-client.ts
```

클라이언트는 `welcome`, 자신이 보낸 ID를 담은 `ack`, 방에 발행된 `chat`, 바이너리 에코를 받습니다. 브라우저에서는 `http://127.0.0.1:4104/`을 두 탭에서 연 다음 각 탭의 개발자 콘솔에 아래 코드를 실행합니다. 같은 출처를 사용하면 예제의 Origin 검사를 통과합니다.

```js
const chat = new WebSocket("ws://127.0.0.1:4104/ws");
chat.addEventListener("message", ({ data }) => console.log(data));
```

두 탭 모두 `welcome`을 받은 뒤 한 탭에서 메시지를 보냅니다.

```js
chat.send(JSON.stringify({ requestId: crypto.randomUUID(), text: "양쪽 탭에 표시" }));
```

두 탭에서 같은 채팅 이벤트를 확인하고 각 탭에서 `chat.close(1000, "done")`을 실행합니다.

- `server.publish(topic, message)`는 해당 서버의 전체 구독자에게 보냅니다. 방에 구독된 발신자도 받습니다. `ws.publish()`는 기본 설정에서 호출한 소켓을 제외합니다.
- `ws.send()`가 양수를 반환하면 그 바이트를 보냈고, `-1`이면 현재 메시지는 큐에 들어갔으며, 비어 있지 않은 메시지에 `0`이 오면 전송되지 않았습니다. `-1`을 받자마자 같은 메시지를 다시 보내면 중복될 수 있습니다. 이 예제는 송신 한도를 적용하고 느린 연결이 한도를 넘으면 닫습니다.
- 브라우저는 WebSocket 연결 요청과 함께 해당 쿠키를 보낼 수 있습니다. 실제 서비스에서는 업그레이드 전에 세션과 Origin을 검증하고, 구독 가능한 방도 서버에서 판단합니다. HTTPS 페이지는 보통 `wss://`로 접속합니다.
- 이 예제의 ACK는 현재 프로세스에서 입력을 받아들였다는 뜻입니다. 재연결, 중복 억제, 작업 저장, 모든 구독자의 수신 확인은 각각 추가 설계가 필요합니다. 장애 이후에도 메시지를 다시 보내려면 저장된 메시지 ID와 커서를 사용합니다. [Bun WebSocket과 백프레셔](https://bun.com/docs/runtime/http/websockets)

## 6. TCP, TLS 소켓과 Unix 스트림 소켓

TCP는 연결 안에서 바이트를 순서대로 전달합니다. 서버의 `data` 콜백 한 번에 프레임 일부가 오거나 여러 프레임이 같이 올 수 있습니다. 아래 프로토콜은 **본문 길이 4바이트(unsigned, big-endian) + UTF-8 JSON 본문**으로 경계를 정합니다. 같은 프레이밍 코드를 TCP, TLS, Unix 스트림 소켓에 사용합니다.

```text
프레임 1 = [00 00 00 0B][{"ok":true}]
프레임 2 = [00 00 00 0E][{"text":"Bun"}]  ← 길이 필드는 실제 UTF-8 바이트 수
```

```mermaid
flowchart TD
    A["받은 바이트를 보관한 나머지와 합침"] --> B{"4바이트 헤더가 있나?"}
    B -->|"없음"| H["다음 읽기까지 보관"]
    B -->|"있음"| C{"본문 길이가 1~8192바이트인가?"}
    C -->|"아니오"| X["프로토콜 오류로 연결 종료"]
    C -->|"예"| D{"본문이 모두 도착했나?"}
    D -->|"아니오"| H
    D -->|"예"| E["UTF-8 디코딩 후 JSON 파싱"]
    E -->|"유효함"| F["한 프레임을 처리하고 다음 헤더 확인"]
    E -->|"오류"| X
    F --> B
```

#### `framing.ts`

```ts
const maxBody = 8 * 1024;
const maxQueued = 128 * 1024;
const decoder = new TextDecoder("utf-8", { fatal: true });

export function encodeFrame(value: unknown) {
  const body = Buffer.from(JSON.stringify(value), "utf8");
  if (body.byteLength < 1 || body.byteLength > maxBody) throw new Error("invalid frame size");

  const frame = Buffer.allocUnsafe(4 + body.byteLength);
  frame.writeUInt32BE(body.byteLength);
  body.copy(frame, 4);
  return frame;
}

export class FrameReader {
  private remaining = Buffer.alloc(0);

  push(chunk: Uint8Array, onFrame: (value: unknown) => void) {
    const bytes = Buffer.concat([this.remaining, chunk]);
    let offset = 0;
    while (bytes.length - offset >= 4) {
      const size = bytes.readUInt32BE(offset);
      if (size < 1 || size > maxBody) throw new Error("invalid frame size");
      const end = offset + 4 + size;
      if (bytes.length < end) break;

      onFrame(JSON.parse(decoder.decode(bytes.subarray(offset + 4, end))));
      offset = end;
    }
    // 작은 미완성 조각 때문에 큰 수신 버퍼 전체를 계속 유지하지 않습니다.
    this.remaining = Buffer.from(bytes.subarray(offset));
  }
}

export class FrameWriter {
  private queue: Uint8Array[] = [];
  private queuedBytes = 0;
  private blocked = false;

  constructor(private socket: { write(bytes: Uint8Array): number }) {}

  send(bytes: Uint8Array) {
    if (this.queuedBytes + bytes.byteLength > maxQueued) throw new Error("write queue limit exceeded");
    if (bytes.byteLength === 0) return;
    this.queue.push(bytes);
    this.queuedBytes += bytes.byteLength;
    if (!this.blocked) this.flush();
  }

  flush() {
    this.blocked = false;
    while (this.queue[0]) {
      const part = this.queue[0];
      const written = this.socket.write(part);
      if (written < 0) throw new Error("socket closed");
      this.queuedBytes -= written;
      if (written < part.byteLength) {
        this.queue[0] = part.subarray(written);
        this.blocked = true;
        return;
      }
      this.queue.shift();
    }
  }
}
```

#### `tcp-server.ts`

```ts
import type { SocketHandler } from "bun";
import { encodeFrame, FrameReader, FrameWriter } from "./framing.ts";

type Peer = { reader: FrameReader; writer: FrameWriter };
const handlers: SocketHandler<Peer> = {
  open(socket) {
    socket.data = { reader: new FrameReader(), writer: new FrameWriter(socket) };
    socket.timeout(15);
  },
  data(socket, bytes) {
    try {
      socket.data.reader.push(bytes, (message) => {
        if (
          message === null || typeof message !== "object" ||
          !("text" in message) || typeof message.text !== "string" || message.text.length > 500
        ) {
          socket.data.writer.send(encodeFrame({ error: "text required, maximum 500 characters" }));
          return;
        }
        socket.data.writer.send(encodeFrame({ echo: message.text }));
      });
    } catch (error) {
      console.error("invalid frame or write error", error);
      socket.terminate();
    }
  },
  drain(socket) {
    try {
      socket.data.writer.flush();
    } catch (error) {
      console.error("drain failed", error);
      socket.terminate();
    }
  },
  timeout(socket) {
    socket.terminate();
  },
  error(socket, error) {
    console.error(error.message);
    socket.terminate();
  },
};

const unix = Bun.argv[2];
const tls = process.env.DEMO_TLS === "1"
  ? { key: Bun.file("./demo-tls/server-key.pem"), cert: Bun.file("./demo-tls/server-cert.pem") }
  : undefined;

const listener = unix
  ? Bun.listen<Peer>({ unix, socket: handlers })
  : Bun.listen<Peer>({ hostname: "127.0.0.1", port: 4105, tls, socket: handlers });

console.log(unix ?? (tls ? "TLS 127.0.0.1:4105" : "TCP 127.0.0.1:4105"));
process.once("SIGINT", () => listener.stop(true));
```

#### `tcp-client.ts`

```ts
import type { SocketHandler } from "bun";
import { encodeFrame, FrameReader, FrameWriter } from "./framing.ts";

const expected = ["안녕하세요", "둘", "셋"];
const reader = new FrameReader();
let writer: FrameWriter;
let received = 0;
let secondWrite: ReturnType<typeof setTimeout> | undefined;

const handlers: SocketHandler<undefined> = {
  open(socket) {
    writer = new FrameWriter(socket);
    socket.timeout(5);

    // 첫 프레임의 길이 헤더를 나누고, 나머지 두 프레임을 한 번에 전송합니다.
    const first = encodeFrame({ text: expected[0] });
    writer.send(first.subarray(0, 2));
    secondWrite = setTimeout(() => {
      try {
        writer.send(Buffer.concat([
          first.subarray(2),
          encodeFrame({ text: expected[1] }),
          encodeFrame({ text: expected[2] }),
        ]));
      } catch (error) {
        console.error(error);
        process.exitCode = 1;
        socket.terminate();
      }
    }, 25);
  },
  data(socket, bytes) {
    try {
      reader.push(bytes, (message) => {
        if (
          message === null || typeof message !== "object" ||
          !("echo" in message) || message.echo !== expected[received]
        ) {
          throw new Error("unexpected echo");
        }
        received++;
        console.log(message);
      });
      if (received === expected.length) socket.end();
    } catch (error) {
      console.error(error);
      process.exitCode = 1;
      socket.terminate();
    }
  },
  drain(socket) {
    try {
      writer.flush();
    } catch (error) {
      console.error(error);
      process.exitCode = 1;
      socket.terminate();
    }
  },
  timeout(socket) {
    socket.terminate();
  },
  close() {
    clearTimeout(secondWrite);
    if (received !== expected.length) {
      console.error("incomplete response", received);
      process.exitCode = 1;
    }
  },
  error(socket, error) {
    console.error(error.message);
    process.exitCode = 1;
    socket.terminate();
  },
};

const unix = Bun.argv[2];
const tls = process.env.DEMO_TLS === "1"
  ? { ca: Bun.file("./demo-tls/ca-cert.pem"), serverName: "localhost" }
  : undefined;

if (unix) await Bun.connect({ unix, socket: handlers });
else await Bun.connect({ hostname: "127.0.0.1", port: 4105, tls, socket: handlers });
```

```bash
bun tcp-server.ts
# 다른 터미널
bun tcp-client.ts
```

클라이언트는 한글을 포함한 에코 세 건을 같은 순서로 출력합니다. 예제는 한번의 응답과 한 번의 읽기가 일치한다는 가정을 두지 않습니다. `socket.write()`가 부분적으로 성공하면 남은 바이트를 큐 앞에 남기고 `drain`에서 이어 씁니다. 반환값 `-1`은 닫히거나 종료 중인 소켓을 뜻합니다. 다음 프레임을 먼저 쓰면 스트림이 깨지므로 큐의 순서대로 처리합니다. 프레임 최대 크기, 쓰기 큐 상한, 유휴 타임아웃이 각자 다른 자원을 제한합니다. 여러 언어가 같은 프로토콜을 쓰면 바이트 순서, 최대 크기, 오류 처리, 버전 필드를 계약으로 정합니다. [Bun TCP](https://bun.com/docs/runtime/networking/tcp), [Socket.write 반환값](https://bun.com/reference/bun/Socket/write)

Unix 스트림 소켓은 포트 대신 파일시스템의 소켓 경로에 바인딩합니다. macOS나 Linux에서 아래처럼 같은 코드로 실행합니다. 두 번째 터미널에는 첫 번째 터미널에 출력된 절대 경로를 그대로 전달합니다.

```bash
socket_dir="$(mktemp -d /tmp/bun-raw.XXXXXX)"
bun tcp-server.ts "$socket_dir/echo.sock"

# 다른 터미널. 출력된 경로로 바꿉니다.
bun tcp-client.ts /tmp/bun-raw.XXXXXX/echo.sock
```

이전 서버가 비정상 종료되면 소켓 경로가 남을 수 있습니다. 위처럼 실행마다 전용 디렉터리를 만들면 이전 경로와 충돌하지 않습니다. 고정 경로를 운영할 때는 소유 프로세스가 종료된 것을 확인한 뒤 남은 소켓을 정리합니다. Unix 스트림 위에 HTTP를 사용하는 예제는 §8에, TLS 소켓 실행에 필요한 인증서 준비는 §9에 있습니다. [Bun.listen의 Unix 옵션](https://bun.com/reference/bun/listen), [Bun.connect의 Unix 옵션](https://bun.com/reference/bun/connect)

## 7. UDP 데이터그램과 타임아웃

아래 예제는 로컬 UDP 수신자와 발신자를 각각 엽니다. 수신자는 첫 요청의 ACK를 의도적으로 생략하고, 발신자는 같은 ID를 한 번 더 보냅니다. 실습에서는 응답이 유실될 수 있다는 상황을 재현합니다. 상태를 변경하는 명령이라면 서버에 처리한 ID와 결과를 보관해 재전송으로 인한 중복 실행을 막아야 합니다.

```mermaid
sequenceDiagram
    participant C as UDP 발신자
    participant S as UDP 수신자
    C->>S: 데이터그램 id=A, value=7
    Note over S: 실습에서 첫 응답을 의도적으로 생략
    Note over C: 300ms 응답 대기 시간 만료
    C->>S: 같은 id=A로 재전송
    S-->>C: 데이터그램 id=A, square=49
    Note over C: 송신 주소와 요청 ID 확인
```

#### `udp.ts`

```ts
const host = "127.0.0.1";
const id = crypto.randomUUID();
let dropFirst = true;

function parsePacket(bytes: Uint8Array): Record<string, unknown> | null {
  if (bytes.byteLength > 512) return null;
  try {
    const value: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    return value !== null && typeof value === "object" && !Array.isArray(value)
      ? value as Record<string, unknown>
      : null;
  } catch {
    return null;
  }
}

const receiver = await Bun.udpSocket({
  hostname: host,
  port: 0,
  socket: {
    data(socket, bytes, port, address) {
      const packet = parsePacket(bytes);
      if (!packet || typeof packet.id !== "string" || packet.id.length > 64 ||
          typeof packet.value !== "number" || !Number.isInteger(packet.value) ||
          Math.abs(packet.value) > 10_000) return;

      if (dropFirst) {
        dropFirst = false;
        return;
      }
      socket.send(JSON.stringify({ id: packet.id, square: packet.value ** 2 }), port, address);
    },
  },
});

let accept: ((value: number) => void) | undefined;
const sender = await Bun.udpSocket({
  hostname: host,
  port: 0,
  socket: {
    data(_socket, bytes, port, address) {
      if (address !== host || port !== receiver.port) return;
      const packet = parsePacket(bytes);
      if (packet?.id === id && typeof packet.square === "number") accept?.(packet.square);
    },
  },
}).catch((error) => {
  receiver.close();
  throw error;
});

function attempt(timeoutMs: number) {
  return new Promise<number | null>((resolve, reject) => {
    const timer = setTimeout(() => {
      accept = undefined;
      resolve(null);
    }, timeoutMs);

    accept = (value) => {
      clearTimeout(timer);
      accept = undefined;
      resolve(value);
    };

    try {
      if (!sender.send(JSON.stringify({ id, value: 7 }), receiver.port, host)) {
        console.log("local send buffer full; waiting before retry");
      }
    } catch (error) {
      clearTimeout(timer);
      accept = undefined;
      reject(error);
    }
  });
}

try {
  let result = await attempt(300);
  if (result === null) {
    console.log("timeout; retry with same id");
    result = await attempt(300);
  }
  if (result === null) throw new Error("no UDP response");
  console.log({ id, square: result });
} finally {
  sender.close();
  receiver.close();
}
```

```bash
bun udp.ts
```

첫 번째 시도 뒤 타임아웃 메시지가 보이고, 두 번째 시도에서 `square: 49`를 받습니다. UDP에서 `send()`의 `true`는 로컬 OS가 데이터그램을 받았다는 의미입니다. 수신 확인이 필요한가에 따라 요청 ID, ACK, 타이머, 재시도, 중복 제거를 설계합니다. 실시간 위치처럼 과거 샘플의 가치가 낮은 데이터는 시퀀스 번호로 오래된 패킷을 걸러내는 방식이 적합합니다.

`Bun.udpSocket({ connect: { hostname, port } })`는 기본 상대를 소켓에 고정하는 옵션입니다. TCP의 연결 수립이나 신뢰성은 추가되지 않습니다. `sendMany()`는 데이터그램 묶음을 보내고 보낸 수를 반환합니다. 브로드캐스트는 `setBroadcast(true)`, 멀티캐스트 그룹 가입·탈퇴는 `addMembership()`과 `dropMembership()`을 사용합니다. 큰 패킷은 경로 MTU에 맞춰 설계합니다. 예제의 512바이트는 앱이 정한 입력 상한입니다. [Bun UDP 전송·멀티캐스트](https://bun.com/docs/runtime/networking/udp)

## 8. Unix 도메인 소켓 위의 HTTP

§6은 Unix 소켓에서 직접 프레임을 교환했습니다. 여기서는 Unix 소켓 위에서 HTTP 메서드, 경로, 상태 코드, JSON을 그대로 사용합니다. 테스트는 서버와 클라이언트를 한 스크립트에서 실행하고, 끝난 뒤 자신이 만든 소켓 디렉터리를 정리합니다. 실제 배치에서는 두 독립 프로세스가 경로를 공유할 수 있습니다.

```mermaid
flowchart LR
    B["브라우저"] -->|"HTTPS 요청"| P["로컬 프록시 또는 게이트웨이"]
    P -->|"HTTP over Unix socket"| U[("파일시스템의 app.sock")]
    U --> S["Bun.serve의 HTTP 라우트"]
```

#### `unix-http.ts`

```ts
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const directory = await mkdtemp(join(tmpdir(), "bun-http-"));
const unix = join(directory, "app.sock");
let stop: (() => void) | undefined;

try {
  const server = Bun.serve({
    unix,
    routes: {
      "/local": {
        POST: async (req) => {
          const contentType = req.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
          if (contentType !== "application/json") return new Response(null, { status: 415 });
          const body = await req.json().catch(() => null);
          if (typeof body?.name !== "string" || body.name.length > 80) {
            return Response.json({ error: "name required" }, { status: 400 });
          }
          return Response.json({ greeting: "안녕하세요, " + body.name });
        },
      },
    },
    maxRequestBodySize: 4_096,
  });
  stop = () => { server.stop(true); };

  // URL에서 HTTP 경로와 Host를 정하고, 연결 대상은 unix 옵션으로 지정합니다.
  const response = await fetch("http://localhost/local", {
    unix,
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Bun" }),
    signal: AbortSignal.timeout(3_000),
  });
  if (!response.ok) throw new Error("HTTP " + response.status);
  console.log(await response.json());
} finally {
  stop?.();
  await rm(directory, { recursive: true, force: true });
}
```

```bash
bun unix-http.ts
```

결과는 `{ greeting: "안녕하세요, Bun" }`입니다. 별도 서버가 같은 경로에서 실행 중이면 CLI에서도 `curl --unix-socket /절대/경로/app.sock … http://localhost/local`로 연결할 수 있습니다. Unix 소켓의 파일 경로 길이는 OS 제한을 받으므로 임시 디렉터리 경로가 길면 짧은 경로를 사용합니다. 파일시스템 소켓으로 접근 가능한 프로세스 범위는 디렉터리와 소켓 권한으로 관리합니다. [Bun Unix 소켓 서버](https://bun.com/docs/runtime/http/server#unix-domain-sockets), [Unix 소켓을 통한 Fetch](https://bun.com/guides/http/fetch-unix)

## 9. HTTPS, HTTP/2, HTTP/3와 TLS

공통 인증서를 사용해 세 가지 HTTP 버전과 §6의 TLS 소켓을 실습합니다. 직접 만든 실습 CA를 명시적으로 신뢰하므로 인증서 검증을 유지할 수 있습니다. 다음 명령은 OpenSSL의 `-addext` 옵션을 사용하며, 실습 디렉터리에서 실행합니다.

```bash
mkdir -p demo-tls
openssl req -x509 -newkey rsa:2048 -sha256 -nodes -days 7 \
  -subj '/CN=Bun Local Demo CA' \
  -addext 'basicConstraints=critical,CA:TRUE' \
  -addext 'keyUsage=critical,keyCertSign,cRLSign' \
  -keyout demo-tls/ca-key.pem -out demo-tls/ca-cert.pem

openssl req -new -newkey rsa:2048 -sha256 -nodes -subj '/CN=localhost' \
  -keyout demo-tls/server-key.pem -out demo-tls/server.csr
cat > demo-tls/server.ext <<'EOF'
basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth
subjectAltName=DNS:localhost,IP:127.0.0.1
EOF
openssl x509 -req -in demo-tls/server.csr -CA demo-tls/ca-cert.pem -CAkey demo-tls/ca-key.pem \
  -CAcreateserial -days 7 -sha256 -extfile demo-tls/server.ext -out demo-tls/server-cert.pem
```

#### `https-server.ts`

```ts
const mode = Bun.argv[2] ?? "h1";
if (!["h1", "h2", "h3", "h3-only"].includes(mode)) {
  throw new Error("choose h1, h2, h3, or h3-only");
}

const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 4106,
  http1: mode !== "h3-only",
  http2: mode === "h2",
  http3: mode === "h3" || mode === "h3-only",
  tls: {
    key: Bun.file("./demo-tls/server-key.pem"),
    cert: Bun.file("./demo-tls/server-cert.pem"),
  },
  routes: {
    "/health": {
      GET: () => Response.json({ ok: true, configuredMode: mode }),
    },
  },
});

console.log(server.url.href);
```

```bash
# 각 모드마다 이전 서버를 Ctrl+C로 멈춘 뒤 다시 시작합니다.
bun https-server.ts h1
curl -i --http1.1 --cacert demo-tls/ca-cert.pem https://127.0.0.1:4106/health

bun https-server.ts h2
curl -i --http2 --cacert demo-tls/ca-cert.pem https://127.0.0.1:4106/health

bun https-server.ts h3
curl -i --http3-only --cacert demo-tls/ca-cert.pem https://127.0.0.1:4106/health
```

각 `bun` 명령은 서버 터미널에서, `curl`은 클라이언트 터미널에서 실행합니다. `curl -V`에서 HTTP2 또는 HTTP3 지원 여부를 확인할 수 있습니다. 아래 Bun 클라이언트로 HTTP/3를 검증할 때는 서버를 `h3-only`로 실행합니다. 이 모드에서는 TCP 리스너가 열리지 않으므로 성공한 요청이 UDP의 HTTP/3를 사용했음을 확인할 수 있습니다. 응답의 `configuredMode`는 서버 옵션을 보여 주는 값입니다. 실습 CA는 `NODE_EXTRA_CA_CERTS`로 클라이언트 프로세스에 전달합니다. Bun 1.4.4에서 요청별 `tls.ca`를 강제 HTTP/3와 함께 전달하면 `HTTP3Unsupported`가 발생했습니다. [Bun Fetch의 protocol 옵션](https://bun.com/reference/globals/BunFetchRequestInit/protocol)

#### `https-client.ts`

```ts
const mode = Bun.argv[2] ?? "h1";
if (mode !== "h1" && mode !== "h2" && mode !== "h3") {
  throw new Error("choose h1, h2, or h3");
}
const protocols = { h1: "http1.1", h2: "http2", h3: "http3" } as const;
const response = await fetch("https://127.0.0.1:4106/health", {
  protocol: protocols[mode],
  signal: AbortSignal.timeout(5_000),
});
if (!response.ok) throw new Error("HTTP " + response.status);
console.log(await response.json());
```

```bash
# 터미널 A. HTTP/3 전용
bun https-server.ts h3-only
# 터미널 B
NODE_EXTRA_CA_CERTS="$PWD/demo-tls/ca-cert.pem" bun https-client.ts h3

# §6의 소켓을 TLS 모드로 실행. 두 터미널에서 같은 디렉터리를 사용합니다.
DEMO_TLS=1 bun tcp-server.ts
DEMO_TLS=1 bun tcp-client.ts
```

| 버전 또는 API | 실제 연결 | 호환성 확인 |
|---|---|---|
| HTTPS HTTP/1.1 | TCP + TLS | `curl --http1.1`. 이 보고서의 WebSocket 업그레이드도 HTTP/1.1에서 시작 |
| HTTPS HTTP/2 | TCP + TLS에서 ALPN으로 `h2` 협상. 한 연결에 여러 HTTP 스트림 다중화 | `curl --http2` 후 상태 줄 `HTTP/2` 확인. 평문 h2는 prior knowledge 방식 지원 |
| HTTP/3 | UDP 위의 QUIC. TLS 1.3 사용. HTTP 스트림을 다중화 | `curl --http3-only`가 TCP로 폴백 없이 확인. `http3: true`만 켜면 같은 숫자 포트에 TCP 리스너도 열림 |
| Raw TLS 소켓 | TCP + TLS. 앱에서 만든 길이 헤더와 JSON을 전송 | `Bun.connect`에서 실습 CA 및 서버 이름으로 인증서 검증 |

HTTP/2·HTTP/3에서 HTTP 메서드와 JSON 응답 계약은 그대로입니다. 달라지는 것은 연결 협상과 스트림 전송 방식입니다. HTTP/2의 여러 스트림은 하나의 TCP 연결을 공유하므로 TCP 바이트 재전송 동안 다른 스트림도 영향을 받을 수 있습니다. QUIC은 스트림별로 바이트를 전달하므로 한 스트림의 데이터 손실로 다른 스트림의 정렬까지 기다릴 필요는 없습니다. 네트워크 혼잡 제어는 여전히 연결 전체에 영향을 줄 수 있습니다. raw UDP에는 이런 신뢰성이나 TLS가 기본으로 제공되지 않습니다.

`Bun.serve`의 HTTP/2에서는 현재 `server.upgrade()`와 응답 트레일러를 쓸 수 없습니다. 프록시가 HTTP/2나 HTTP/3를 외부에서 종료하는 배치에서는 WebSocket용 업스트림이 HTTP/1.1 업그레이드를 전달하도록 설정합니다. HTTP/3를 직접 노출하면 UDP 리스너로 트래픽이 들어올 수 있어야 합니다. [Bun HTTP/2·HTTP/3 서버](https://bun.com/docs/runtime/http/server), [Bun TLS](https://bun.com/docs/runtime/http/tls), [Bun Fetch HTTP/3 변경 기록](https://bun.com/blog/release-notes/bun-v1.4.3)

## 10. 자식 프로세스 IPC와 Worker

두 예제 모두 배열을 보내 합계를 받습니다. `Bun.spawn()`은 별도 OS 프로세스를 띄우고 IPC 채널을 만들 수 있습니다. Worker는 같은 프로세스 안의 다른 스레드에서 JS를 실행합니다. 데이터가 많아질수록 복사 비용과 연결 종료 시 자원 정리 방식의 차이가 중요해집니다.

```mermaid
sequenceDiagram
    participant P as 메인 Bun 프로세스
    participant C as 자식 프로세스
    participant W as Worker 스레드
    P->>C: Bun.spawn + IPC 활성화
    P->>C: child.send, 숫자 배열
    C-->>P: process.send, 합계
    P->>C: disconnect
    P->>W: postMessage, ArrayBuffer 소유권 이전
    W-->>P: postMessage, 합계
    P->>W: terminate
```

#### `ipc-child.ts`

```ts
process.on("message", (message: unknown) => {
  if (
    message === null || typeof message !== "object" ||
    !("values" in message) || !Array.isArray(message.values) ||
    message.values.length > 1_000 ||
    message.values.some((value) => typeof value !== "number" || !Number.isSafeInteger(value))
  ) {
    process.send?.({ error: "safe integer array required" });
    return;
  }
  const sum = (message.values as number[]).reduce((total, value) => total + BigInt(value), 0n);
  process.send?.({ sum: sum.toString() });
});
```

#### `ipc-parent.ts`

```ts
import { fileURLToPath } from "node:url";

const childScript = fileURLToPath(new URL("./ipc-child.ts", import.meta.url));
let child: ReturnType<typeof Bun.spawn> | undefined;
let timeout: ReturnType<typeof setTimeout> | undefined;

try {
  const reply = await new Promise<unknown>((resolve, reject) => {
    const worker = Bun.spawn({
      cmd: [process.execPath, childScript],
      ipc(message) {
        resolve(message);
      },
      stderr: "inherit",
      onExit(_process, code, signal, error) {
        reject(error ?? new Error(`child exited without reply: ${code ?? signal}`));
      },
    });
    child = worker;
    timeout = setTimeout(() => reject(new Error("IPC timed out")), 3_000);
    worker.send({ values: [10, 20, 30] });
  });
  if (reply === null || typeof reply !== "object" || !("sum" in reply)) {
    throw new Error("unexpected IPC reply: " + JSON.stringify(reply));
  }
  console.log("IPC sum", reply.sum);
} finally {
  clearTimeout(timeout);
  if (child) {
    child.disconnect();
    // 실습 자식이 종료되지 않으면 같은 실행에서 시작한 자식만 정리합니다.
    const childToStop = child;
    const forceExit = setTimeout(() => childToStop.kill(), 1_000);
    try {
      await childToStop.exited;
    } finally {
      clearTimeout(forceExit);
    }
  }
}
```

#### `worker-task.ts`

```ts
self.addEventListener("message", (event: MessageEvent<{ buffer: ArrayBuffer }>) => {
  const values = new Int32Array(event.data.buffer);
  const sum = values.reduce((total, value) => total + value, 0);
  postMessage({ sum });
});
```

#### `worker-main.ts`

```ts
const worker = new Worker(new URL("./worker-task.ts", import.meta.url).href);
const values = new Int32Array([10, 20, 30]);
let timeout: ReturnType<typeof setTimeout> | undefined;

try {
  const reply = await new Promise<{ sum: number }>((resolve, reject) => {
    worker.addEventListener("message", (event) => resolve(event.data), { once: true });
    worker.addEventListener("error", (event) => reject(new Error(event.message)), { once: true });
    timeout = setTimeout(() => reject(new Error("worker timed out")), 3_000);

    worker.postMessage({ buffer: values.buffer }, [values.buffer]);
    console.log("buffer bytes after transfer", values.byteLength);
  });
  console.log("Worker sum", reply.sum);
} finally {
  clearTimeout(timeout);
  worker.terminate();
}
```

```bash
bun ipc-parent.ts
bun worker-main.ts
```

두 예제 모두 합계 `60`을 출력합니다. Worker 예제에서 전송 직후 메인 쪽 배열의 `byteLength`는 `0`입니다. 전송 목록을 생략하면 구조화 복사를 사용합니다. 부모와 자식 사이에서 여러 요청을 병렬 처리할 때는 각 메시지에 요청 ID를 넣어 결과와 매칭합니다. 실행 파일이 Node.js 자식인 경우 Bun 문서의 `serialization: "json"` 설정을 사용합니다. 표준 입력·출력 스트림으로 데이터를 교환하는 프로그램은 `Bun.spawn`의 `stdin`, `stdout`으로 연결할 수 있습니다. [Bun Spawn과 IPC](https://bun.com/docs/runtime/child-process), [Bun Worker](https://bun.com/docs/runtime/workers), [MDN Transferable objects](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects)

## 11. 여러 서버에 이벤트 전달하기

`server.publish()`의 구독자는 해당 `Bun.serve` 인스턴스에 연결된 소켓입니다. 프로세스가 여러 개면 각 프로세스가 같은 브로커 채널을 구독하고 자기 소켓에 전달할 수 있습니다. 예제에는 수신 확인까지 포함했으며 실행 중인 로컬 Redis 또는 Valkey가 필요합니다.

```mermaid
flowchart LR
    A["클라이언트 A"] <-->|"WebSocket"| X["Bun 서버 A"]
    X -->|"PUBLISH"| R["Redis / Valkey"]
    R -->|"SUBSCRIBE 결과"| X
    R -->|"SUBSCRIBE 결과"| Y["Bun 서버 B"]
    Y <-->|"WebSocket"| B["클라이언트 B"]
```

#### `redis-pubsub.ts`

```ts
import { RedisClient } from "bun";

const url = process.env.REDIS_URL ?? "redis://127.0.0.1:6379";
const options = { autoReconnect: false, connectionTimeout: 2_000 };
const publisher = new RedisClient(url, options);
const subscriber = new RedisClient(url, options);
const channel = "bun-demo:" + crypto.randomUUID();
let timeout: ReturnType<typeof setTimeout> | undefined;

try {
  await Promise.all([publisher.connect(), subscriber.connect()]);
  const { promise, resolve } = Promise.withResolvers<string>();
  await subscriber.subscribe(channel, (message) => resolve(message));

  const listeners = await publisher.publish(channel, JSON.stringify({ type: "updated", id: 17 }));
  if (listeners === 0) throw new Error("Redis reported no subscriber");
  const deadline = new Promise<never>((_, reject) => {
    timeout = setTimeout(() => reject(new Error("message not received")), 3_000);
  });
  console.log({ listeners, event: JSON.parse(await Promise.race([promise, deadline])) });
} finally {
  clearTimeout(timeout);
  subscriber.close();
  publisher.close();
}
```

```bash
REDIS_URL=redis://127.0.0.1:6379 bun redis-pubsub.ts
```

한 구독자가 있으면 `listeners: 1`과 `{ type: "updated", id: 17 }`이 출력됩니다. WebSocket 서버에 붙일 때는 구독 콜백에서 `server.publish("room:demo", message)`를 호출합니다. 발행 측 서버도 브로커 메시지를 다시 받으므로, 메시지 한 건을 동일 방에 두 번 보내지 않도록 실제 전파는 구독 콜백에서 한 번 수행합니다. Redis Pub/Sub은 접속 중인 구독자에게 실시간으로 전달합니다. 연결이 끊겼을 때 놓친 이벤트까지 읽어야 하면 Redis Streams나 이벤트 저장소처럼 보존과 커서를 제공하는 방식이 필요합니다. [Bun Redis Pub/Sub](https://bun.com/docs/runtime/redis#pub-sub), [Redis Pub/Sub 전달 의미](https://redis.io/docs/latest/develop/pubsub/)

## 12. 관련 API와 프로토콜

| 항목 | Bun에서 만나는 API | 연결할 때 알아둘 점 |
|---|---|---|
| DNS | `Bun.dns.lookup()`, `Bun.dns.resolve()`, `node:dns` | 주소를 찾는 단계입니다. `Bun.udpSocket().send()`에 목적지를 넘길 때는 IP 주소가 필요합니다. [Bun DNS](https://bun.com/docs/runtime/networking/dns) |
| Node.js API 호환 | `node:http`, `node:https`, `node:http2`, `node:net`, `node:tls`, `node:dgram`, `node:child_process`, `node:worker_threads` | 기존 Node.js 라이브러리의 인터페이스가 필요하면 각 모듈의 호환 범위를 확인합니다. `node:http2`의 기능 범위와 `Bun.serve({ http2: true })`의 범위는 별개입니다. [Bun Node.js 호환성](https://bun.com/docs/runtime/nodejs-compat) |
| 직접 QUIC 통신 | 실험적 `node:quic`의 `listen()`, `connect()`, `QuicSession`, `QuicStream` | HTTP 요청 대신 QUIC 스트림과 데이터그램을 다룰 때 사용합니다. 브라우저의 WebTransport와 연동하려면 WebTransport 세션 규약을 지원하는 서버가 필요합니다. [Bun QUIC API](https://bun.com/reference/node/quic), [MDN WebTransport](https://developer.mozilla.org/en-US/docs/Web/API/WebTransport) |
| 서비스·스토리지 클라이언트 | `Bun.SQL`, `Bun.RedisClient`, `Bun.S3Client` | 각각 데이터베이스, Redis/Valkey, S3 호환 스토리지의 프로토콜을 사용하는 클라이언트입니다. [Bun SQL](https://bun.com/docs/runtime/sql), [Bun Redis](https://bun.com/docs/runtime/redis), [Bun S3](https://bun.com/docs/runtime/s3) |
| gRPC·MQTT·Kafka | 해당 프로토콜을 구현하는 서버·클라이언트 라이브러리 | 단순 TCP 연결이나 HTTP/2 설정만으로는 상대 프로토콜의 프레이밍, 인증, 전송 의미를 구현할 수 없습니다. gRPC는 HTTP 트레일러 지원도 확인합니다. [Bun HTTP/2 제약](https://bun.com/docs/runtime/http/server#http-2), [gRPC HTTP/2 프로토콜](https://grpc.github.io/grpc/core/md_doc__p_r_o_t_o_c_o_l-_h_t_t_p2.html) |
| 브라우저 P2P | 브라우저의 `RTCPeerConnection`, `RTCDataChannel` | Bun은 시그널링용 HTTP API나 WebSocket 서버 역할을 할 수 있습니다. 브라우저 간 연결은 WebRTC와 ICE를 사용합니다. [MDN WebRTC 데이터 채널](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Using_data_channels) |

### QUIC의 양방향 스트림

§9의 인증서를 재사용합니다. 서버와 클라이언트를 한 프로세스에서 실행하고, QUIC 세션 하나에 양방향 스트림 두 개를 엽니다. ALPN 토큰 `bun-echo`는 양쪽이 합의한 실습 프로토콜 이름입니다. 각 스트림에는 요청 하나와 응답 하나를 넣고 송신 방향의 FIN을 메시지 끝으로 읽습니다.

#### `quic.ts`

```ts
import { createPrivateKey } from "node:crypto";
import { SocketAddress } from "node:net";
import { connect, listen, type QuicStream } from "node:quic";

async function readText(stream: QuicStream) {
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "";
  let total = 0;
  for await (const chunks of stream) {
    for (const chunk of chunks) {
      total += chunk.byteLength;
      if (total > 4_096) throw new Error("stream exceeds 4 KiB");
      text += decoder.decode(chunk, { stream: true });
    }
  }
  return text + decoder.decode();
}

const alpn = "bun-echo";
const endpoint = await listen((session) => {
  session.closed.catch((error) => console.error("server session", error.message));
  session.onstream = async (stream) => {
    stream.closed.catch(() => {});
    try {
      if (stream.direction !== "bidi") throw new Error("bidirectional stream required");
      const message = await readText(stream);
      stream.setBody("echo: " + message);
    } catch (error) {
      stream.destroy(error);
    }
  };
}, {
  alpn,
  endpoint: { address: new SocketAddress({ address: "127.0.0.1", port: 0, family: "ipv4" }) },
  sni: {
    "*": {
      keys: [createPrivateKey(await Bun.file("./demo-tls/server-key.pem").text())],
      certs: [await Bun.file("./demo-tls/server-cert.pem").bytes()],
    },
  },
});

try {
  if (!endpoint.address) throw new Error("missing QUIC address");
  const session = await connect(endpoint.address, {
    alpn,
    servername: "localhost",
    ca: await Bun.file("./demo-tls/ca-cert.pem").bytes(),
    handshakeTimeout: 3_000,
    verifyPeer: "strict",
  });
  session.closed.catch(() => {});
  const timeout = setTimeout(() => session.destroy(new Error("QUIC demo timed out")), 5_000);
  try {
    await session.opened;
    const replies = await Promise.all(["첫 번째", "두 번째"].map(async (text) => {
      const stream = await session.createBidirectionalStream({ body: text });
      stream.closed.catch(() => {});
      return await readText(stream);
    }));
    console.log(replies);
  } finally {
    try {
      await session.close();
    } finally {
      clearTimeout(timeout);
    }
  }
} finally {
  await endpoint.close();
}
```

```bash
bun quic.ts
```

결과는 `["echo: 첫 번째", "echo: 두 번째"]`입니다. TCP 한 연결 위에서 독립 작업을 다중화하려면 자체 메시지에 스트림이나 요청 ID를 넣습니다. QUIC에서는 전송 계층이 스트림을 구분합니다. 각 스트림 내부에서 레코드를 여러 개 교환하려면 여전히 NDJSON이나 길이 헤더 같은 메시지 경계가 필요합니다. [Bun node:quic API](https://bun.com/reference/node/quic), [Bun 1.4 QUIC 지원](https://bun.com/blog/bun-v1.4)

### DNS 이름 조회

#### `dns.ts`

```ts
import { dns } from "bun";

const hostname = Bun.argv[2] ?? "localhost";
const answers = await dns.lookup(hostname, { backend: "system" });
for (const { address, family } of answers) {
  console.log({ hostname, address, family });
}
```

```bash
bun dns.ts
```

## 13. 장애 상황별 설계 차이

| 재현할 상황 | 관찰할 동작 | 앱에서 결정할 사항 |
|---|---|---|
| JSON POST가 서버에 도착한 뒤 클라이언트 타임아웃 | 서버에서 저장은 끝났을 수 있음 | 멱등성 키, 처리 결과 조회, 재시도 조건 |
| SSE 연결을 끊은 사이 새 이벤트가 들어옴 | `Last-Event-ID` 이후 이벤트 재생 또는 스냅샷 복구 | 이력 보존량, 서버 간 공유, 커서 유효 기간 |
| 느린 WebSocket 수신자 | 큐가 차면 `drain`이 오거나 설정에 따라 연결이 종료됨 | 버릴 이벤트, 재접속 시 재동기화, 전달 확인 |
| TCP 헤더나 본문이 여러 읽기로 나뉨 | 프레임이 완성된 뒤 한 번만 처리 | 프레임 상한, 타임아웃, 부분 쓰기 큐 |
| UDP 응답이 빠지거나 늦게 도착 | 타임아웃된 뒤 같은 ID로 다시 요청하고 주소·ID를 확인 | 재전송 횟수, 중복 억제, 최신 샘플 우선 여부 |
| 앱 인스턴스 하나가 종료됨 | 연결과 메모리 상태는 인스턴스에 종속 | 영속 저장소, 공유 커서, 브로커, 세션 복원 |
| TLS 검증 실패 | HTTP 요청이나 앱 메시지를 읽기 전에 연결 실패 | 신뢰할 CA, 이름과 SAN 일치, 인증서 교체 |

### 검증 환경

macOS arm64의 Bun 1.4.4에서 HTTP API와 NDJSON, 폴링과 SSE 재생, WebSocket의 두 구독자 송수신, TCP/TLS/Unix 소켓, UDP 재시도, HTTPS/HTTP/2/HTTP/3, QUIC, IPC, Worker, DNS 예제를 확인했습니다. Redis Pub/Sub은 로컬 Redis 8.12.1에서 실행했고, Mermaid 블록 10개는 Mermaid 파서로 검사했습니다.

### 저장소에서 이어 볼 예제

- [`allblue.ts`](../../../allblue.ts)에서 24번 SSE, 28번 스트리밍, 29번 WebSocket Pub/Sub, 30번 REST CRUD, 58번 Unix 소켓, 62번 TLS, 64번 HTTP/3를 찾을 수 있습니다. 실행 방법은 [README](../../../README.md#choosing-what-to-run)에 있습니다.
- [중급 가이드 31번 TCP·UDP·DNS](../01_Guide/16_Intermediate_Examples_Server_and_Network.md#예제-31-tcp-udp-dns)에는 소켓의 송수신 흐름과 추가 예제가 있습니다.
- [기존 HTTP·WebSocket 교재](./260802_1639_bun_http_websocket_ts.md)에는 같은 서버에서 정적 파일, HTTP API, WebSocket을 함께 제공하는 실습이 있습니다.
