/* ============================================================================
 * allblue: Bun's built-in APIs, one TypeScript file
 * ============================================================================
 * Each numbered block contains its own listener, helpers, and fixture data.
 * Run this file with Bun to start the examples in source order. To run one
 * example independently, copy its complete block into the TypeScript file
 * named in the header, then run that file with Bun. Per-example Try commands
 * use port 3000 + the example number, except [77], which prints a Unix socket path.
 *
 * Read BEGINNER [01]-[25], INTERMEDIATE [26]-[75], then ADVANCED [76]-[107].
 * The English comments explain how each API works. The Korean notes and
 * commands are included alongside them. FIXED and UPDATED mark lessons
 * from the original examples.
 *
 * Levels
 *   Beginner      01 hello, 02 HTML, 03 JSON + routes, 04 path params, 05
 *                 per-method handlers, 06 query, 07 request body, 08
 *                 static file, 09 ◇ CSS modules, 10 cookies, 11
 *                 static Response / redirect, 12 error handler, 13 data formats,
 *                 14 hashing & ids, 15 file API, 16 markdown & escaping, 17
 *                 compression, 18 ★ HTTP server, 19 ◇ serve defaults, 20
 *                 ★ passwords, 21 stdlib utilities, 22 ◇ util.diff, 23
 *                 ◇ Bun.diff, 24 ◇ Promise.allKeyed, 25 ◆ runtime versions
 *   Intermediate  26 WebSocket echo, 27 CORS, 28 upload, 29 ◇ ZIP + patch, 30
 *                 ◇ node:zlib ZIP, 31 SSE, 32 bearer auth, 33 middleware, 34
 *                 static directory, 35 streaming, 36 ws pub/sub, 37 REST CRUD,
 *                 38 bun:sqlite, 39 ◆ SQLite 3.54, 40 ◇ node:sqlite close, 41
 *                 ◇ SQLite functions, 42 metrics, 43 rate limit, 44
 *                 graceful stop, 45 Range, 46 session, 47 validation 422, 48
 *                 paging + If-Match, 49 ETag / 304, 50 NDJSON, 51 slow & flaky,
 *                 52 CSRF, 53 HTMLRewriter, 54 Bun.cron, 55 shell & spawn, 56
 *                 ◇ shell env, 57 ◇ exit code 13, 58 ★ bun test, 59 ◇ Vitest, 60
 *                 ◇ lint & fmt, 61 toolchain, 62 ◇ import.meta.glob, 63
 *                 ◇ .d.ts build, 64 ★ WebSockets, 65 ★ Bun.sql, 66
 *                 ◇ COPY & cancel, 67 ★ Bun.redis, 68 ◇ Redis bytes, 69
 *                 ◇ Redis INCREX, 70 ★ Bun.s3, 71 ★ Bun Shell, 72 fetch extras,
 *                 73 ◇ FetchSession, 74 Bun.secrets, 75 ◆ RSA signatures
 *   Advanced      76 server.reload, 77 unix socket, 78 reverse proxy, 79
 *                 timeouts, 80 route priority, 81 TLS, 82 ◆ TLS cert errors, 83
 *                 ◇ HTTP/2, 84 HTTP/3, 85 HTML import, 86 ws backpressure, 87
 *                 ◇ ws pause/resume, 88 JWT, 89 mini framework, 90 integration,
 *                 91 hardening, 92 ws.publish vs server.publish, 93
 *                 background jobs, 94 WebSocket RPC, 95 image service, 96
 *                 ◇ JPEG maxBytes, 97 file vault, 98 workers, 99 ◇ ?worker, 100
 *                 TCP/UDP, 101 client patterns, 102 spawn IPC, 103
 *                 ◇ bun compile, 104 ★ frontend, 105 ◇ Bun.plugin, 106 ★ FFI,
 *                 107 ◇ Wasm import source
 *
 * ◇ Added for Bun 1.5.0 (December 2026): 26 examples for its new features
 *   and behaviour changes, plus a few built-ins the file did not cover yet.
 * ◆ Added for Bun 1.4.5, a security release with no new APIs: [25] versions,
 *   [39] SQLite 3.54, [75] RSA + SHA-3 signatures and [82] TLS error codes.
 *   The numbers are reassigned so that every level stays one continuous range.
 *
 * ★ The ten official bun.com showcase samples, each with a full version
 *   HTTP server [18], Passwords [20], Testing [58], WebSockets [64],
 *   PostgreSQL [65], Redis [67], S3 [70], Shell [71], Frontend [104], FFI [106]
 *
 * The bun toolchain (explained and run live in [58] and [61])
 *   bun run     run TS/JS directly, package.json scripts, --watch, --hot
 *   bun install npm-compatible installs, text lockfile bun.lock
 *   bun test    Jest- and Vitest-compatible test runner
 *   bun build   bundler for browser/server, --compile for executables
 *   bun check   type checker reporting the same errors as tsc
 *   bun fmt     Prettier-compatible formatter, --check for CI
 *   bun lint    ESLint/oxlint-compatible linter (new in 1.5.0)
 *   bun compile AOT-compiles to a native executable (new in 1.5.0)
 *
 * Run (Bun 1.5.0 or newer)
 *   bun allblue.ts
 *   bun --hot path/to/copied_example.ts   reload that example on save
 * Copy individual examples to run them separately. Ctrl+C exits the process.
 * Example [44] demonstrates draining its own listener before closing it.
 *
 * Platforms
 *   Wherever Bun runs: macOS 13+ (arm64, x64), Linux (x64, arm64; glibc 2.17+
 *   or musl), Windows 10 1809+ (x64, arm64). OS-specific parts adapt:
 *   the unix socket path, the C library names in [106], and Bun Shell builtins
 *   (cat, echo, ls) instead of external programs. External programs that
 *   may be missing (gzip, git) are skipped when appropriate.
 *
 * Optional services (opt-in, so nothing real is touched by default)
 *   BUN_DEMO_PG_URL=postgres://...  [65] uses PostgreSQL, else in-memory SQLite
 *   BUN_DEMO_REDIS_URL=redis://...  [67] uses Redis, else an in-process RESP3 toy
 *   BUN_DEMO_PG_URL / _REDIS_URL    [66] / [68] [69] need them, else answer 503
 *   BUN_DEMO_S3=1 + S3_* variables  [70] reads/writes a bucket, else presign only
 *   BUN_DEMO_SECRETS=1              [74] uses the OS keychain, else disabled
 *
 * Runtime files
 *   Examples that write beside the script keep their files in separate
 *   _allblue_example_data/<example>/ directories. Temporary tool projects
 *   and socket paths are created under the OS temporary locations.
 *
 * Facts verified on Bun 1.4.5 while writing these notes
 *   (the original examples also note findings from 1.4.4)
 *   - On macOS, bun:sqlite and node:sqlite use the SYSTEM SQLite (3.51.0 on
 *     the development Mac), not the bundled 3.54.1. Database.setCustomSQLite()
 *     switches BOTH to another libsqlite3; allblue.ts uses Homebrew's
 *     (3.54.1) when installed. The selection is process-wide; see [18], [25] and [39].
 *   - An expired certificate reports CERT_HAS_EXPIRED in fetch() and in
 *     node:tls, even when it is also untrusted or trusted via `ca` ([82]).
 *   - (changed in 1.5.0) Bun.serve `development` defaults to FALSE; use
 *     --hot, --watch or `development: true`. In development mode a thrown
 *     error without an `error()` handler returns a page that shows the
 *     message, stack and source code ([12], [19]).
 *   - A method missing from a { GET, POST } route object is NOT answered 405:
 *     the request falls through to `fetch` (or a default 404) ([05]).
 *   - `await req.json()` THROWS on invalid JSON. Without try/catch the
 *     request ends as a 500 ([05], [37]).
 *   - `new Response(Bun.file(path))` answers HEAD and `Range: bytes=a-b`
 *     (206) automatically and sets Content-Length, but adds no ETag ([45]).
 *   - A handler that awaits longer than idleTimeout MAY be reset
 *     (ECONNRESET), depending on timing; server.timeout(req, 0) is reliable ([79]).
 *   - A closed WebSocket is removed from all its topics automatically ([92]).
 *   - Bun.markdown.html() keeps raw HTML unless you pass { tagFilter: true,
 *     noHtmlBlocks: true, noHtmlSpans: true }, and keeps javascript: links ([16]).
 *   - Bun Shell does not accept an input AND an output redirect on one
 *     command: `gzip -9 < ${res} > out.gz` (the bun.com Shell sample) throws
 *     a parse error; `gzip -9 < ${res} | cat > out.gz` works ([71]).
 *   - $`...`.env({ A: "1" }) REPLACES the environment ($HOME is then empty);
 *     spread process.env in to add a variable ([71]).
 *   - bcrypt reads only the first 72 bytes of a password, also in Bun;
 *     argon2id (the default) has no such limit ([20]).
 *   - Bun.sql(obj, "a", "b") inserts only the listed columns ([65]).
 *   - In a compiled binary, import.meta.dir is read-only (/$bunfs/root) and
 *     process.execPath is the binary itself (see the local BASE_DIR and BUN_CHILD_ENV notes).
 * ==========================================================================*/

// ============================================================================
// BEGINNER [01]-[25]
// ============================================================================

// ========== [01] 01_hello.ts ==========
// ★ IMPORTANT — first step towards the official bun.com sample "HTTP server"; full version: [18].
// Level: Beginner. The smallest possible server.
// Bun.serve() starts an HTTP server and returns a Server object at once
// (no callback, no .listen()). `fetch` is called for EVERY request and must
// return a Response (or a Promise of one). server.url is the real address,
// which matters when you pass port: 0 and let the OS choose.
{
// 01. Hello World — 최소 Bun.serve
// 확인: curl http://localhost:3001/

const server = Bun.serve({
  port: 3001,
  // `fetch(req, server)` receives the Request; it is unused here, so every
  // path and method gets the same answer. Try: curl -X DELETE localhost:3001/x
  fetch() {
    return new Response("Hello, Bun.serve!");
  },
});

console.log(`01 hello → ${server.url}`);
}

// ========== [02] 02_html.ts ==========
// Level: Beginner. Returning HTML.
// A string body is sent as text/plain;charset=utf-8 by default. Browsers
// only render it as a page when Content-Type says text/html, so the header
// below is what turns text into a web page. The template string is built
// once, at startup, not per request.
{
// 02. HTML 응답
// 실행: bun --hot 02_html.ts
// 확인: 브라우저에서 http://localhost:3002/

const html = `<!DOCTYPE html>
  <html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Bun.serve HTML</title>
    <style>
      body {
        min-height: 100dvh;
        display: grid;
        place-items: center;
        font-family: ui-sans-serif, system-ui, sans-serif;
        background: #0f1115;
        color: #e8eaed;
      }
      h1 { font-weight: 600; letter-spacing: -0.03em; }
      p { color: #9aa0a6; margin-top: 0.5rem; }
    </style>
  </head>
  <body>
    <main>
      <h1>Hello HTML</h1>
      <p>Content-Type: text/html</p>
    </main>
  </body>
  </html>`;

const server = Bun.serve({
  port: 3002,
  fetch() {
    return new Response(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  },
});

console.log(`02 html → ${server.url}`);
}

// ========== [03] 03_json.ts ==========
// Level: Beginner. JSON responses and the routes table.
// Response.json(data, init) = JSON.stringify(data) + Content-Type:
// application/json. `routes` is matched in native code first; `fetch` is
// only the fallback for paths that no route matched (here: a JSON 404).
{
// 03. JSON 응답 — Response.json
// 실행: bun --hot 03_json.ts
// 확인: curl http://localhost:3003/api/status

const server = Bun.serve({
  port: 3003,
  routes: {
    "/": () =>
      Response.json({
        message: "Bun.serve JSON 예제",
        tip: "GET /api/status",
      }),
    "/api/status": () =>
      Response.json({
        ok: true,
        runtime: "bun",
        time: new Date().toISOString(),
      }),
  },
  fetch() {
    return Response.json({ error: "Not Found" }, { status: 404 });
  },
});

console.log(`03 json → ${server.url}`);
}

// ========== [04] 04_routes.ts ==========
// Level: Beginner. Path parameters.
// "/users/:id" matches /users/42 and puts "42" in req.params.id. TypeScript
// knows the param names from the route string itself. Params are always
// STRINGS and already URL-decoded: validate and convert them (Number(),
// a regex) before using them as numbers or in file paths.
{
// 04. routes — 다중 경로 + 경로 파라미터 (:id)
// 실행: bun --hot 04_routes.ts
// 확인:
//   curl http://localhost:3004/
//   curl http://localhost:3004/users/42
//   curl http://localhost:3004/orgs/acme/repos/api

const server = Bun.serve({
  port: 3004,
  routes: {
    "/": () => new Response("홈"),
    "/about": () => new Response("소개 페이지"),
    "/users/:id": (req) => {
      // :id 자리에 들어온 값. 숫자처럼 보여도 문자열이다
      const { id } = req.params;
      return Response.json({ userId: id });
    },
    "/orgs/:orgId/repos/:repoId": (req) => {
      const { orgId, repoId } = req.params;
      return Response.json({ orgId, repoId });
    },
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`04 routes → ${server.url}`);
}

// ========== [05] 05_methods.ts ==========
// Level: Beginner. One handler per HTTP method.
// A route value can be { GET, POST, ... }. Verified on 1.4.4: a method you
// do not list (PUT here) is NOT answered 405; the request falls through to
// `fetch` (here a 404). If you want a proper 405 with an Allow header,
// return it yourself from fetch. HEAD is answered from GET automatically.
{
// 05. HTTP 메서드별 핸들러 (GET / POST)
// 실행: bun --hot 05_methods.ts
// 확인:
//   curl http://localhost:3005/api/posts
//   curl -X POST http://localhost:3005/api/posts \
//     -H 'Content-Type: application/json' \
//     -d '{"title":"첫 글"}'

type Post = { id: number; title: string };

const posts: Post[] = [
  { id: 1, title: "Hello Bun" },
  { id: 2, title: "routes 배우기" },
];

let lastId = posts.length; // next id = ++lastId (see POST)

const server = Bun.serve({
  port: 3005,
  routes: {
    "/api/posts": {
      GET: () => Response.json({ posts }),
      POST: async (req) => {
        // FIXED (was: invalid JSON -> 500, ids from posts.length + 1).
        // req.json() THROWS on invalid JSON, so it is caught and answered 400.
        // The parsed value is `unknown` until checked: `as { title?: string }`
        // alone would be a compile-time promise that nothing enforces.
        let body: { title?: unknown };
        try {
          body = (await req.json()) as { title?: unknown };
        } catch {
          return Response.json({ error: "invalid JSON" }, { status: 400 });
        }
        if (typeof body.title !== "string" || !body.title.trim()) {
          return Response.json({ error: "title required" }, { status: 400 });
        }
        // A counter never hands out the same id twice, even after deletes.
        const post: Post = { id: ++lastId, title: body.title.trim() };
        posts.push(post);
        return Response.json({ created: true, post }, { status: 201 });
      },
    },
  },
  fetch(req) {
    // FIXED: a method missing from the route object (PUT, DELETE, ...)
    // falls through to here; Bun does not answer 405 by itself (verified
    // on 1.4.4). The correct answer is 405 + an Allow header.
    if (new URL(req.url).pathname === "/api/posts") {
      return Response.json(
        { error: `${req.method} not allowed` },
        { status: 405, headers: { Allow: "GET, HEAD, POST" } },
      );
    }
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`05 methods → ${server.url}`);
}

// ========== [06] 06_query.ts ==========
// Level: Beginner. Query parameters.
// new URL(req.url).searchParams parses "?q=bun&page=2" and decodes %-escapes.
// Values are always strings or null. Number("") is 0 and Number("2x") is
// NaN, which is why the result is checked with Number.isInteger below.
{
// 06. 쿼리 파라미터 — new URL(req.url).searchParams
// 실행: bun --hot 06_query.ts
// 확인:
//   curl 'http://localhost:3006/search?q=bun&page=2'
//   curl 'http://localhost:3006/search'   # 400 기대

const server = Bun.serve({
port: 3006,
routes: {
  "/": () =>
    new Response("예: GET /search?q=키워드&page=1"),
  "/search": (req) => {
    const url = new URL(req.url);
    // 쿼리가 없으면 get()은 null. ?. 덕분에 여기서 에러가 안 난다
    const term = url.searchParams.get("q")?.trim();
    const page = Number(url.searchParams.get("page") ?? "1");

    if (!term) {
      return Response.json({ error: "q required" }, { status: 400 });
    }
    if (!Number.isInteger(page) || page < 1) {
      return Response.json({ error: "bad page" }, { status: 400 });
    }

    return Response.json({
      term,
      page,
      results: [`${term} 결과 #${page}`],
    });
  },
},
fetch() {
  return new Response("Not Found", { status: 404 });
},
});

console.log(`06 query → ${server.url}`);
}

// ========== [07] 07_body.ts ==========
// Level: Beginner. Reading a request body three ways.
// A body can be read only ONCE: req.text(), req.json(), req.formData(),
// req.bytes() all consume the stream. Call one of them, not two.
{
// 07. 요청 바디 — text / json / formData
// 실행: bun --hot 07_body.ts
// 확인:
//   curl -X POST http://localhost:3007/echo/text -d 'hello'
//   curl -X POST http://localhost:3007/echo/json \
//     -H 'Content-Type: application/json' -d '{"name":"bun"}'
//   curl -X POST http://localhost:3007/echo/form -d 'name=bun&age=1'

const server = Bun.serve({
  port: 3007,
  routes: {
    "/": () =>
      new Response(
        "POST /echo/text | /echo/json | /echo/form 을 호출해 보세요",
      ),
    "/echo/text": {
      POST: async (req) => {
        // text.length counts UTF-16 code units, not bytes: "한" is 1 here but 3
        // bytes on the wire. Use (await req.bytes()).length when you need bytes.
        const text = await req.text();
        return Response.json({ type: "text", length: text.length, text });
      },
    },
    "/echo/json": {
      POST: async (req) => {
        try {
          const data = await req.json();
          return Response.json({ type: "json", data });
        } catch {
          return Response.json({ error: "invalid JSON" }, { status: 400 });
        }
      },
    },
    "/echo/form": {
      POST: async (req) => {
        const form = await req.formData();
        // formData() parses both application/x-www-form-urlencoded and
        // multipart/form-data. Object.fromEntries keeps only the LAST value of a
        // repeated key (a=1&a=2 -> "2"); use form.getAll("a") for lists. A File
        // entry would serialize as {} in JSON.
        const entries = Object.fromEntries(form.entries());
        return Response.json({ type: "form", entries });
      },
    },
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`07 body → ${server.url}`);
}

// ========== [08] 08_static.ts ==========
// Level: Beginner. Serving files with Bun.file.
// Bun.file(path) reads NOTHING when created; it is a lazy handle (a Blob).
// new Response(Bun.file(path)) lets Bun send the file with sendfile(2),
// so the bytes never enter JavaScript. Content-Type comes from the file
// extension, and (verified on 1.4.4) HEAD and Range requests are handled
// for you. A missing file makes the response fail with a 500 / ENOENT, so
// check `await file.exists()` when the file may not be there ([34] does).
{
// 08. 정적 파일 — Bun.file + Response
// 실행: bun --hot 08_static.ts
// 확인:
//   curl http://localhost:3008/
//   curl http://localhost:3008/readme.txt
//   curl -o /tmp/out.html http://localhost:3008/page.html

// Give this example a separate directory for its files. A compiled binary
// writes under cwd because /$bunfs/root and ~BUN are read-only.
const compiled = import.meta.dir.startsWith("/$bunfs") || import.meta.dir.includes("~BUN");
const scriptDirectory = compiled ? process.cwd() : import.meta.dir;
const BASE_DIR = `${scriptDirectory}/_allblue_example_data/08_static`;

const ROOT = BASE_DIR; // UPDATED (compile): was import.meta.dir

// 예제용 파일 (같은 폴더에 없으면 실행 시 생성)
const readmePath = `${ROOT}/_static/readme.txt`;
const pagePath = `${ROOT}/_static/page.html`;

// Bun.write는 폴더가 없으면 만들고, 파일이 있으면 덮어쓴다
await Bun.write(
  readmePath,
  "Bun.file 로 정적 파일을 서빙하는 초급 예제입니다.\n",
);
await Bun.write(
  pagePath,
  `<!DOCTYPE html>
  <html lang="ko">
  <head><meta charset="UTF-8" /><title>Static</title></head>
  <body><h1>정적 HTML</h1><p>Bun.file → Response</p></body>
  </html>
  `,
);

const server = Bun.serve({
  port: 3008,
  routes: {
    "/": () =>
      Response.json({
        files: ["/readme.txt", "/page.html"],
      }),
    // 요청마다 파일 읽기 (큰 파일·자주 바뀌는 파일에 적합)
    "/readme.txt": () => new Response(Bun.file(readmePath)),
    "/page.html": () =>
      new Response(Bun.file(pagePath), {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }),
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`08 static → ${server.url}`);
}

// ========== [09] 09_css_module.ts ==========
// ◇ Bun 1.5.0 edition. Level: Beginner.
// The runtime understands the same import forms as the bundler. A
// `.module.css` file exports its class names (scoped, so two files can both
// define `.badge`), and `?inline` returns the CSS source as a string. Before
// 1.5.0 a CSS module imported at run time did not give you the class names.
{
// 09. CSS 모듈 — 런타임 import
// 확인: curl http://localhost:3009/

  const { tmpdir } = await import("node:os");
  const dir = `${tmpdir()}/allblue-css-module`;
  await Bun.write(`${dir}/badge.module.css`, ".badge { color: steelblue; }\n");
  const badge = Bun.pathToFileURL(`${dir}/badge.module.css`).href;
  const { default: classes }: { default: { badge: string } } = await import(badge);
  const { default: css }: { default: string } = await import(`${badge}?inline`);
  const server = Bun.serve({
    port: 3009,
    fetch() {
      return Response.json({ className: classes.badge, css });
    },
  });

console.log(`09 css_module → ${server.url}`);
}

// ========== [10] 10_cookies.ts ==========
// Level: Beginner. Cookies with req.cookies.
// req.cookies is a Bun.CookieMap parsed from the Cookie header. set() and
// delete() are remembered and written as Set-Cookie headers on the
// response automatically. httpOnly hides the cookie from page JavaScript;
// sameSite: "lax" stops it from being sent on most cross-site requests.
{
// 10. 쿠키 — req.cookies (BunRequest)
// 실행: bun --hot 10_cookies.ts
// 확인:
//   curl -i -c /tmp/bun-c.txt -b /tmp/bun-c.txt http://localhost:3010/visit
//   curl -i -c /tmp/bun-c.txt -b /tmp/bun-c.txt http://localhost:3010/visit
//   curl -i -c /tmp/bun-c.txt -b /tmp/bun-c.txt http://localhost:3010/logout

const server = Bun.serve({
  port: 3010,
  routes: {
    "/": () =>
      new Response("GET /visit → 방문 횟수 쿠키 | GET /logout → 쿠키 삭제"),
    "/visit": (req) => {
      // FIXED: cookies are client-controlled text. visits=abc used to give
      // NaN ("NaN번째"); anything that is not a non-negative integer now
      // counts as 0.
      const raw = req.cookies.get("visits") ?? "0";
      const prev = Number(raw);
      const visits = (Number.isSafeInteger(prev) && prev >= 0 ? prev : 0) + 1;
      // set만 해 두면 응답에 Set-Cookie 헤더가 알아서 붙는다
      req.cookies.set("visits", String(visits), {
        path: "/",
        httpOnly: true,
        sameSite: "lax",
      });
      return Response.json({ visits, message: `${visits}번째 방문` });
    },
    "/logout": (req) => {
      // 삭제 = 만료된 쿠키를 다시 보내는 것. path가 처음과 같아야 지워진다
      req.cookies.delete("visits", { path: "/" });
      return Response.json({ ok: true, message: "visits 쿠키 삭제" });
    },
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`10 cookies → ${server.url}`);
}

// ========== [11] 11_redirect.ts ==========
// Level: Beginner. Static responses and redirects.
// A Response object (not a function) as a route value is prepared ONCE at
// startup and served from native code with no JS per request. Good for
// health checks and fixed JSON. Anything inside it is frozen at startup:
// a timestamp in a static Response.json never changes.
{
// 11. 정적 Response · 리다이렉트 · 헬스체크
// 실행: bun --hot 11_redirect.ts
// 확인:
//   curl -i http://localhost:3011/health
//   curl -i http://localhost:3011/blog          # 302 Location
//   curl -i http://localhost:3011/api/config

const server = Bun.serve({
  port: 3011,
  routes: {
    // Response 객체를 그대로 두면 제로할당 디스패치 (고정 응답에 적합)
    "/health": new Response("OK"),
    "/ready": new Response("Ready", {
      headers: { "X-Ready": "1" },
    }),
    // Response.redirect(url) defaults to 302 (temporary). 301/308 are cached
    // by browsers, sometimes forever, so use them only for permanent moves.
    "/blog": Response.redirect("https://bun.com/blog"),
    "/api/config": Response.json({
      version: "1.0.0",
      env: "development",
    }),
    "/": () =>
      Response.json({
        tip: ["GET /health", "GET /ready", "GET /blog", "GET /api/config"],
      }),
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`11 redirect → ${server.url}`);
}

// ========== [12] 12_error.ts ==========
// Level: Beginner. Central error handling.
// error(err) is called for anything thrown inside routes or fetch and must
// return a Response. It is the single place to log, hide internals and
// choose the status code.
{
// 12. 에러 처리 — error 핸들러 + development
// 실행: bun --hot 12_error.ts
// 확인:
//   curl -i http://localhost:3012/ok
//   curl -i http://localhost:3012/boom          # error() 가 잡음
//   curl -i http://localhost:3012/missing      # 404

const server = Bun.serve({
  port: 3012,
  // Since 1.5.0 development is false by default, so it is switched on here.
  // With error() defined, your handler wins; without it, development mode
  // returns an HTML page with the message, stack and source code.
  // Note that this handler also returns err.message to the client: fine
  // for learning, but in production return a generic message ([91]).
  development: true,
  routes: {
    "/ok": () => Response.json({ ok: true }),
    "/boom": () => {
      throw new Error("의도적으로 터뜨린 에러");
    },
  },
  fetch() {
    return Response.json({ error: "Not Found" }, { status: 404 });
  },
  // 라우트/fetch 안에서 던진 에러 → 여기서 Response 로 변환
  error(err) {
    console.error("[error]", err);
    return Response.json(
      {
        error: "Internal Server Error",
        message: err instanceof Error ? err.message : String(err),
      },
      { status: 500 },
    );
  },
});

console.log(`12 error → ${server.url}`);
}

// ========== [13] 13_data_formats.ts ==========
{
// Level: Beginner. Built-in parsers for common text formats.
// Bun ships parsers for YAML, TOML, JSON5, JSONC (JSON with comments),
// JSONL (one JSON value per line) and XML, imported from "bun". No npm
// package needed. Every parser THROWS on invalid input, so each call is
// wrapped in try/catch and turned into a 400 with the parser's message.
// Try:
//   curl -X POST 'localhost:3013/convert?from=yaml' --data-binary $'a: 1\nb: [x, y]'
//   curl -X POST 'localhost:3013/convert?from=toml' --data-binary $'[server]\nport = 8080'
//   curl -X POST localhost:3013/to/yaml -H 'Content-Type: application/json' -d '{"a":[1,2]}'
// Notes: XML attributes come back as "@name" keys; TOML and XML have no
// stringify here, YAML and JSON5 do. YAML.stringify(value, null, 2)
// gives block style; without the indent argument it gives flow style
// ({a: 1, b: [1,2]}), like JSON.stringify.

// 포맷 이름으로 파서를 고르는 표. if/else를 길게 늘어놓지 않아도 된다

const { JSON5, JSONC, JSONL, TOML, XML, YAML } = await import("bun");

/** Read a query parameter. */
const qp = (req: Request, name: string) => new URL(req.url).searchParams.get(name);

const parsers: Record<string, (text: string) => unknown> = {
  json: (t) => JSON.parse(t),
  yaml: (t) => YAML.parse(t),
  toml: (t) => TOML.parse(t),
  json5: (t) => JSON5.parse(t), // trailing commas, unquoted keys, comments
  jsonc: (t) => JSONC.parse(t), // JSON + comments (tsconfig.json style)
  jsonl: (t) => JSONL.parse(t), // returns an array, one item per line
  xml: (t) => XML.parse(t),
};

const server = Bun.serve({
  port: 3013,
  routes: {
    "/": () =>
      Response.json({
        usage: [`POST /convert?from=${Object.keys(parsers).join("|")}  (body = text)`, "POST /to/yaml  (body = JSON)"],
      }),
    "/convert": {
      POST: async (req) => {
        const from = qp(req, "from") ?? "";
        const parse = parsers[from];
        if (!parse) return Response.json({ error: `from must be one of: ${Object.keys(parsers).join(", ")}` }, { status: 400 });
        const text = await req.text();
        try {
          return Response.json({ from, value: parse(text) });
        } catch (err) {
          return Response.json({ error: `invalid ${from}`, detail: (err as Error).message }, { status: 400 });
        }
      },
    },
    "/to/yaml": {
      POST: async (req) => {
        let value: unknown;
        try {
          value = await req.json();
        } catch {
          return Response.json({ error: "body must be JSON" }, { status: 400 });
        }
        return new Response(YAML.stringify(value, null, 2) + "\n", { headers: { "Content-Type": "text/yaml; charset=utf-8" } });
      },
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
});

console.log(`13 data_formats → ${server.url}`);
}

// ========== [14] 14_hash_ids_passwords.ts ==========
// ★ IMPORTANT — raw calls of the official bun.com sample "Passwords"; the full log-in flow: [20].
{
// Level: Beginner. Hashes, ids and passwords: pick the right tool.
//   Bun.hash (wyhash), xxHash3   very fast, NOT secure: cache keys,
//                                sharding, dedup. Same input = same output.
//   Bun.hash.crc32               checksums inside file formats (PNG, ZIP).
//   CryptoHasher("sha256")       secure fingerprint: integrity, ETags.
//   CryptoHasher("sha256", key)  HMAC: proves "made by someone who knows
//                                the key" (signed cookies, webhooks).
//   Bun.password.hash            for PASSWORDS only. Deliberately slow
//                                (argon2id) and salted, so a stolen database
//                                cannot be brute-forced cheaply. Never store
//                                passwords with sha256.
//   crypto.randomUUID()          v4: random.
//   Bun.randomUUIDv7()           v7: starts with a timestamp, so ids sort by
//                                creation time; good database keys.
// Try:
//   curl 'localhost:3014/hash?text=hello'
//   curl localhost:3014/ids
//   H=$(curl -s -X POST localhost:3014/password/hash -H 'Content-Type: application/json' -d '{"password":"pw"}' | bun -e 'console.log((await Bun.stdin.json()).hash)')
//   curl -X POST localhost:3014/password/verify -H 'Content-Type: application/json' -d "{\"password\":\"pw\",\"hash\":\"$H\"}"

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

/**
 * Read a JSON body safely:
 *   415 if Content-Type is not JSON (so a form post is not misread),
 *   413 if bigger than `limit` (checked while the bytes ARRIVE: the body
 *       stream is read chunk by chunk and abandoned as soon as it is too big,
 *       so a 1 GB body costs `limit` bytes of memory, not 1 GB),
 *   400 if it is not valid JSON.
 * Compare with `await req.json()` in [05]/[37], which does none of this.
 */
async function readJsonCapped(req: Request, limit = 64 * 1024): Promise<unknown> {
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) {
    throw new HttpError(415, "send Content-Type: application/json");
  }
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limit) throw new HttpError(413, `body is larger than ${limit} bytes`);
  if (!req.body) throw new HttpError(400, "request has no body");
  const sink = new Bun.ArrayBufferSink(); // a growable native byte buffer
  sink.start({ asUint8Array: true });
  let total = 0;
  for await (const chunk of req.body) {
    total += chunk.byteLength;
    if (total > limit) throw new HttpError(413, `body is larger than ${limit} bytes`);
    sink.write(chunk);
  }
  try {
    return JSON.parse(new TextDecoder().decode(sink.end() as Uint8Array));
  } catch {
    throw new HttpError(400, "body is not valid JSON");
  }
}

/** SHA-256 as hex. Bun.CryptoHasher is native (BoringSSL) and incremental. */
const sha256hex = (data: string | Uint8Array) => new Bun.CryptoHasher("sha256").update(data).digest("hex");

/** Read a query parameter. */
const qp = (req: Request, name: string) => new URL(req.url).searchParams.get(name);

const server = Bun.serve({
  port: 3014,
  routes: {
    "/hash": (req) => {
      const text = qp(req, "text") ?? "";
      return Response.json({
        text,
        // 해시값이 bigint라서 JSON에 넣으려면 문자열로 바꿔야 한다
        wyhash: Bun.hash(text).toString(),
        xxHash3: Bun.hash.xxHash3(text).toString(),
        crc32: Bun.hash.crc32(text).toString(16).padStart(8, "0"),
        sha256: sha256hex(text),
        hmacSha256: new Bun.CryptoHasher("sha256", "demo-key").update(text).digest("hex"),
      });
    },
    "/ids": () => {
      const v7 = [Bun.randomUUIDv7(), Bun.randomUUIDv7(), Bun.randomUUIDv7()];
      return Response.json({
        v4: crypto.randomUUID(),
        v7,
        v7SortsByCreationTime: [...v7].sort().join() === v7.join(),
        // v5는 랜덤이 아니다. 같은 이름이면 언제나 같은 id
        v5SameNameSameId: Bun.randomUUIDv5("bun.com", "dns"),
      });
    },
    "/password/hash": {
      POST: async (req) => {
        const body = (await readJsonCapped(req, 4096)) as { password?: unknown };
        if (typeof body.password !== "string" || body.password.length < 1 || body.password.length > 200) {
          throw new HttpError(422, "password: string of 1..200 characters");
        }
        const t0 = performance.now();
        // The result embeds algorithm, parameters and a random salt:
        // "$argon2id$v=19$m=65536,t=2,p=1$<salt>$<hash>". Hashing the same
        // password twice gives two different strings; verify() reads the
        // parameters back out of the string.
        const hash = await Bun.password.hash(body.password, { algorithm: "argon2id" });
        return Response.json({ hash, ms: Math.round(performance.now() - t0) });
      },
    },
    "/password/verify": {
      POST: async (req) => {
        const body = (await readJsonCapped(req, 4096)) as { password?: unknown; hash?: unknown };
        if (typeof body.password !== "string" || typeof body.hash !== "string") throw new HttpError(422, "password and hash: strings");
        let ok = false;
        try {
          ok = await Bun.password.verify(body.password, body.hash);
        } catch {
          throw new HttpError(400, "hash is not a valid password hash string");
        }
        return Response.json({ ok });
      },
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`14 hash_ids_passwords → ${server.url}`);
}

// ========== [15] 15_file_api.ts ==========
{
// Level: Beginner. The Bun file API as a tiny text-file service.
//   Bun.write(path, data)     write (creates parent folders), returns bytes
//   Bun.file(path)            lazy handle: .size .type .lastModified need no
//                             read; .text() .bytes() .stream() do read
//   await file.exists()       check before reading
//   await file.delete()       remove
//   new Bun.Glob("*.txt").scan({ cwd })   list files (async iterator)
// All files live in ONE folder under 15_file_api/_data/files-api, and the name regex has
// no "/" so a name can never leave that folder (path traversal).
// Try:
//   curl -X PUT localhost:3015/files/hello.txt --data-binary 'hi there'
//   curl localhost:3015/files
//   curl localhost:3015/files/hello.txt/info
//   curl -X DELETE localhost:3015/files/hello.txt

const { $ } = await import("bun");

// Give this example a separate directory for its files. A compiled binary
// writes under cwd because /$bunfs/root and ~BUN are read-only.
const compiled = import.meta.dir.startsWith("/$bunfs") || import.meta.dir.includes("~BUN");
const scriptDirectory = compiled ? process.cwd() : import.meta.dir;
const BASE_DIR = `${scriptDirectory}/_allblue_example_data/15_file_api`;

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

const DIR = `${BASE_DIR}/_data/files-api`;
await $`mkdir -p ${DIR}`.quiet(); // Bun Shell: built-in, cross-platform mkdir
const NAME = /^[a-z0-9][a-z0-9-]{0,39}\.txt$/;
const pathOf = (name: string) => {
  if (!NAME.test(name)) throw new HttpError(400, "name must look like my-note.txt ([a-z0-9-], .txt)");
  return `${DIR}/${name}`;
};

const server = Bun.serve({
  port: 3015,
  maxRequestBodySize: 64 * 1024, // bigger bodies get 413 before any JS runs
  routes: {
    "/files": async () => {
      const files = [];
      // scan()은 비동기 반복자라 for await로 하나씩 받는다
      for await (const name of new Bun.Glob("*.txt").scan({ cwd: DIR, onlyFiles: true })) {
        const f = Bun.file(`${DIR}/${name}`);
        files.push({ name, size: f.size, lastModified: new Date(f.lastModified).toISOString() });
      }
      files.sort((a, b) => a.name.localeCompare(b.name));
      return Response.json(files);
    },
    "/files/:name": {
      GET: async (req) => {
        const file = Bun.file(pathOf(req.params.name));
        if (!(await file.exists())) throw new HttpError(404, `${req.params.name} not found`);
        return new Response(file, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
      },
      PUT: async (req) => {
        const path = pathOf(req.params.name);
        const existed = await Bun.file(path).exists();
        // 반환값은 실제로 쓴 바이트 수
        const written = await Bun.write(path, await req.text());
        return Response.json({ name: req.params.name, bytes: written, created: !existed }, { status: existed ? 200 : 201 });
      },
      DELETE: async (req) => {
        const file = Bun.file(pathOf(req.params.name));
        if (!(await file.exists())) throw new HttpError(404, `${req.params.name} not found`);
        await file.delete();
        return new Response(null, { status: 204 });
      },
    },
    "/files/:name/info": async (req) => {
      // A NEW Bun.file each time: a BunFile caches what it learned, so an
      // old handle can report stale size/exists after the file changed.
      const file = Bun.file(pathOf(req.params.name));
      const exists = await file.exists();
      return Response.json({
        name: req.params.name,
        exists,
        size: exists ? file.size : null,
        type: file.type, // MIME type guessed from the extension, no read needed
        lastModified: exists ? new Date(file.lastModified).toISOString() : null,
      });
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`15 file_api → ${server.url}`);
}

// ========== [16] 16_markdown_escape.ts ==========
{
// Level: Beginner. Rendering user-written Markdown WITHOUT XSS.
// Verified on 1.4.4: Bun.markdown.html(md) passes raw HTML through, so
// "<script>" or "<img onerror=...>" in user input reaches the browser.
// Three options turn raw HTML into visible text:
//   tagFilter: true, noHtmlBlocks: true, noHtmlSpans: true
// but links like [x](javascript:alert(1)) survive in every mode, so a
// second pass with HTMLRewriter ([53]) removes hrefs that are not
// http(s), mailto, relative or #anchors. A Content-Security-Policy
// header is the third layer: even if something slips through, the
// browser refuses to run inline scripts.
// Bun.escapeHTML(text) escapes & < > " ' for putting plain text into HTML.
// Try:
//   curl -X POST localhost:3016/render/compare --data-binary $'# Hi <script>alert(1)</script>\n[x](javascript:alert(1))'
//   curl 'localhost:3016/escape?text=<b>"hi"</b>'

/** Read a query parameter. */
const qp = (req: Request, name: string) => new URL(req.url).searchParams.get(name);

const SAFE_URL = /^(https?:|mailto:|\/|#)/i;

async function renderSafe(md: string): Promise<string> {
  const html = Bun.markdown.html(md, { tagFilter: true, noHtmlBlocks: true, noHtmlSpans: true });
  // HTML을 흘려 읽으면서 선택자에 걸린 태그만 손보는 변환기
  return new HTMLRewriter()
    .on("a[href]", {
      element(el) {
        const href = el.getAttribute("href") ?? "";
        if (!SAFE_URL.test(href)) el.removeAttribute("href");
        else if (/^https?:/i.test(href)) el.setAttribute("rel", "noopener noreferrer nofollow");
      },
    })
    .on("img[src]", {
      element(el) {
        if (!/^(https?:|\/)/i.test(el.getAttribute("src") ?? "")) el.removeAttribute("src");
      },
    })
    // 문자열이 아니라 Response를 넣고 Response를 돌려받는다
    .transform(new Response(html))
    .text();
}

const server = Bun.serve({
  port: 3016,
  maxRequestBodySize: 100 * 1024,
  routes: {
    "/": () => new Response("POST /render (markdown -> HTML page) | POST /render/compare | GET /escape?text=\n"),
    "/render": {
      POST: async (req) => {
        const body = await renderSafe(await req.text());
        const page = `<!doctype html><meta charset="utf-8"><title>Preview</title><article>${body}</article>`;
        return new Response(page, {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Content-Security-Policy": "default-src 'none'; img-src https: data:; style-src 'unsafe-inline'",
          },
        });
      },
    },
    "/render/compare": {
      POST: async (req) => {
        const md = await req.text();
        return Response.json({ unsafeDefault: Bun.markdown.html(md), safe: await renderSafe(md) });
      },
    },
    "/escape": (req) => Response.json({ escaped: Bun.escapeHTML(qp(req, "text") ?? "") }),
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
});

console.log(`16 markdown_escape → ${server.url}`);
}

// ========== [17] 17_compression.ts ==========
{
// Level: Beginner. Compressing responses (content negotiation).
// The client says what it can decode in Accept-Encoding ("gzip, br,
// zstd"). The server picks one, compresses, and says which in
// Content-Encoding. Vary: Accept-Encoding tells caches that the body
// differs per client. Bun.serve does NOT compress automatically.
// Here the variants are compressed ONCE at startup (the data is fixed);
// compressing per request costs CPU on every hit.
// Verified on 1.4.4: Bun's fetch sends Accept-Encoding and decodes
// gzip and zstd transparently, so `await res.text()` is plain text.
// Try:
//   curl -s -H 'Accept-Encoding: gzip' localhost:3017/data -o /dev/null -w '%{size_download} bytes\n'
//   curl -s localhost:3017/data -o /dev/null -w '%{size_download} bytes\n'
//   curl localhost:3017/sizes

const json = JSON.stringify({
  items: Array.from({ length: 500 }, (_, i) => ({ id: i, name: `item-${i}`, tags: ["alpha", "beta", "gamma"] })),
});
const variants = {
  zstd: Bun.zstdCompressSync(json),
  gzip: Bun.gzipSync(json),
  identity: new TextEncoder().encode(json),
};

/** Parse "gzip;q=0.5, zstd, br;q=0" into the encodings with q > 0. */
function accepted(header: string | null): Set<string> {
  const out = new Set<string>();
  for (const part of (header ?? "").split(",")) {
    const [name, ...params] = part.trim().toLowerCase().split(";");
    const q = params.find((p) => p.trim().startsWith("q="));
    // q=0 은 '이 인코딩은 쓰지 마'라는 뜻이라 뺀다
    if (name && (!q || Number(q.trim().slice(2)) > 0)) out.add(name);
  }
  return out;
}

const server = Bun.serve({
  port: 3017,
  routes: {
    "/data": (req) => {
      const ok = accepted(req.headers.get("accept-encoding"));
      // zstd가 gzip보다 작고 빨라서 먼저 고른다
      const enc = ok.has("zstd") ? "zstd" : ok.has("gzip") ? "gzip" : "identity";
      const headers: Record<string, string> = { "Content-Type": "application/json", Vary: "Accept-Encoding", "X-Uncompressed-Length": String(json.length) };
      if (enc !== "identity") headers["Content-Encoding"] = enc;
      return new Response(variants[enc], { headers });
    },
    "/sizes": () =>
      Response.json({ identity: variants.identity.length, gzip: variants.gzip.length, zstd: variants.zstd.length }),
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
});

console.log(`17 compression → ${server.url}`);
}

// ========== [18] 18_http_server.ts ==========
// ★ IMPORTANT — official bun.com showcase sample "HTTP server".
{

const { SQL } = await import("bun");
const { Database } = await import("bun:sqlite");
const { existsSync } = await import("node:fs");

// UPDATED (SQLite 3.54): Bun bundles SQLite 3.54.1 on Linux and Windows, but
// on macOS it links the SYSTEM libsqlite3, which is older and cannot be
// upgraded. Database.setCustomSQLite(path) points bun:sqlite AND node:sqlite
// at another libsqlite3 instead; it must run before the first database is
// opened. On macOS the Homebrew
// build is used when it is installed (`brew install sqlite`, keg-only, so
// it does not replace the system one):
//   BUN_SQLITE_LIB=/path/libsqlite3.dylib   use this library
//   BUN_SQLITE_LIB=system                   keep the macOS system SQLite
// [25] and [39] show which SQLite ended up in use.
const SQLITE_LIB = (() => {
  const wanted = Bun.env.BUN_SQLITE_LIB;
  if (wanted === "system") return null;
  if (wanted) return wanted;
  if (process.platform !== "darwin") return null; // bundled 3.54.1 already
  // Apple Silicon, then Intel Homebrew prefixes.
  return ["/opt/homebrew/opt/sqlite/lib/libsqlite3.dylib", "/usr/local/opt/sqlite/lib/libsqlite3.dylib"].find((p) => existsSync(p)) ?? null;
})();
if (SQLITE_LIB) {
  try {
    Database.setCustomSQLite(SQLITE_LIB);
  } catch (err) {
    console.warn(`custom SQLite ${SQLITE_LIB} not loaded, using the default library: ${(err as Error).message}`);
  }
}

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

/**
 * Read a JSON body safely:
 *   415 if Content-Type is not JSON (so a form post is not misread),
 *   413 if bigger than `limit` (checked while the bytes ARRIVE: the body
 *       stream is read chunk by chunk and abandoned as soon as it is too big,
 *       so a 1 GB body costs `limit` bytes of memory, not 1 GB),
 *   400 if it is not valid JSON.
 * Compare with `await req.json()` in [05]/[37], which does none of this.
 */
async function readJsonCapped(req: Request, limit = 64 * 1024): Promise<unknown> {
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) {
    throw new HttpError(415, "send Content-Type: application/json");
  }
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limit) throw new HttpError(413, `body is larger than ${limit} bytes`);
  if (!req.body) throw new HttpError(400, "request has no body");
  const sink = new Bun.ArrayBufferSink(); // a growable native byte buffer
  sink.start({ asUint8Array: true });
  let total = 0;
  for await (const chunk of req.body) {
    total += chunk.byteLength;
    if (total > limit) throw new HttpError(413, `body is larger than ${limit} bytes`);
    sink.write(chunk);
  }
  try {
    return JSON.parse(new TextDecoder().decode(sink.end() as Uint8Array));
  } catch {
    throw new HttpError(400, "body is not valid JSON");
  }
}

// Level: Beginner. Bun.serve() with routes, params, static responses and
// Bun.sql, written the way a real API needs it.
//
// The official sample is: routes "/" -> new Response("Welcome to Bun!") and
// "/api/users/:id" -> `await sql\`SELECT * FROM users WHERE id = ${id}\``.
// This version adds what that sample leaves out:
//   - the id is validated (a non-number is 400, not a database error);
//   - a missing row is 404, not `null` with status 200;
//   - POST creates a user and answers 201 + Location;
//   - every error becomes JSON through `error()` (no stack traces leak);
//   - an orderly shutdown drains requests before closing the database.
//
// How the pieces work
//   routes        Matched natively (in Zig/C++) before any JavaScript runs.
//                 Order does not matter; exact paths beat ":params", and
//                 params beat "/*" (see [80]).
//   static route  "/" holds a Response OBJECT, not a function. Bun builds it
//                 once and answers every request from memory without
//                 calling into JavaScript at all: the fastest route type.
//   per-method    { GET, POST } objects. A method you do not list falls
//                 through to `fetch` (verified on 1.4.4: 404, not 405).
//   Bun.sql       `sql\`... ${value}\`` is a tagged template: the database
//                 receives the SQL text and the values SEPARATELY (bound
//                 parameters), so a value can never change the query.
//                 That is why the template form is injection-safe and
//                 string concatenation is not.
//                 The official sample uses the default `sql`, which
//                 connects to $DATABASE_URL. Here a private SQLite
//                 database in memory is used, so the example runs
//                 anywhere; [65] shows the same API against Postgres.
// Try:
//   curl localhost:3018/
//   curl localhost:3018/api/users/1
//   curl localhost:3018/api/users/abc            # 400
//   curl localhost:3018/api/users/999            # 404
//   curl -i localhost:3018/api/users -H 'Content-Type: application/json' -d '{"name":"Dan","email":"dan@example.com"}'

const sql = new SQL(":memory:"); // adapter chosen from the URL: SQLite here
await sql`CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE)`;
// sql(배열)을 넣으면 여러 행을 INSERT 한 번으로 넣는다
await sql`INSERT INTO users ${sql([
  { name: "Alice", email: "alice@example.com" },
  { name: "Bob", email: "bob@example.com" },
])}`;

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}$/;

const server = Bun.serve({
  port: 3018,
  routes: {
    "/": new Response("Welcome to Bun!"),
    "/favicon.ico": new Response(null, { status: 204 }), // browsers ask for it; answer cheaply
    "/api/users": {
      GET: async () => Response.json(await sql`SELECT id, name, email FROM users ORDER BY id LIMIT 100`),
      POST: async (req) => {
        const body = (await readJsonCapped(req, 4096)) as { name?: unknown; email?: unknown };
        const name = typeof body.name === "string" ? body.name.trim() : "";
        const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
        if (name.length < 1 || name.length > 50) throw new HttpError(422, "name: 1-50 characters");
        if (!EMAIL.test(email)) throw new HttpError(422, "email: not an e-mail address");
        try {
          // RETURNING gives the stored row back in the same round trip.
          const [user] = await sql`INSERT INTO users ${sql({ name, email })} RETURNING id, name, email`;
          return Response.json(user, { status: 201, headers: { Location: `/api/users/${user.id}` } });
        } catch (err) {
          if ((err as { code?: string }).code === "SQLITE_CONSTRAINT_UNIQUE") throw new HttpError(409, "email already registered");
          throw err;
        }
      },
    },
    "/api/users/:id": async (req) => {
      // req.params is typed from the route string: { id: string }.
      if (!/^\d{1,9}$/.test(req.params.id)) throw new HttpError(400, "id must be a positive integer");
      const [user] = await sql`SELECT id, name, email FROM users WHERE id = ${Number(req.params.id)}`;
      if (!user) throw new HttpError(404, `user ${req.params.id} not found`);
      return Response.json(user);
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`18 http_server ★ → ${server.url}`);
// 서버를 먼저 멈추고 DB를 닫아야 처리 중인 요청이 안 깨진다
// To stop only this example from code, use this sequence:
//   await server.stop();
//   await sql.close();
}

// ========== [19] 19_serve.ts ==========
// ◇ Bun 1.5.0 edition. Level: Beginner.
// Two behaviour changes in Bun.serve:
//  1. `development` is now false unless you ask for it: run with --hot or
//     --watch, or pass `development: true`. NODE_ENV=development alone no
//     longer turns it on, and reusePort is no longer implied by either.
//  2. A streaming response sends its headers at once, without waiting for the
//     first body chunk. `curl -iN /stream` shows the headers, then "ready".
{
// 19. 기본 모드는 production · 스트리밍 헤더 선전송
// 확인: curl http://localhost:3019/
//   curl -iN http://localhost:3019/stream

  const server = Bun.serve({
    port: 3019,
    routes: {
      "/": (_request, listener) => Response.json({ development: listener.development }),
      "/stream": () =>
        new Response(
          new ReadableStream<Uint8Array>({
            async pull(controller) {
              await Bun.sleep(500);
              controller.enqueue(new TextEncoder().encode("ready\n"));
              controller.close();
            },
          }),
          { headers: { "content-type": "text/plain; charset=utf-8" } },
        ),
    },
  });

console.log(`19 serve → ${server.url}`);
}

// ========== [20] 20_passwords.ts ==========
// ★ IMPORTANT — official bun.com showcase sample "Passwords".
{
// Level: Beginner. Sign-up and log-in with Bun.password, done right.
//
// The official sample: Bun.password.hash(pw) (argon2id), .verify(pw, hash),
// and .hash(pw, { algorithm: "bcrypt", cost: 12 }). [14] shows the raw
// calls; this example is the FLOW a login system needs around them:
//   1. never store the password, only the hash string. It contains the
//      algorithm, the parameters and a random salt:
//        $argon2id$v=19$m=65536,t=2,p=1$<salt>$<hash>
//      so verify() needs no other information;
//   2. unknown user: still run one verify() against a dummy hash, so the
//      answer takes as long as for a real user. Otherwise response time
//      reveals which user names exist (user enumeration);
//   3. one generic message for "no such user" and "wrong password";
//   4. upgrade on log-in: an old bcrypt hash that verifies is replaced by
//      an argon2id hash. Moving to a stronger algorithm needs no password
//      reset, because the plain password is only available at log-in;
//   5. limit the length (here 1-200 characters): hashing is deliberately
//      slow and memory-hungry, so huge inputs are a cheap DoS;
//   6. use the async hash()/verify() in servers: the work runs on a
//      thread pool and the event loop keeps serving. hashSync() blocks.
// Verified on 1.4.4: bcrypt only reads the first 72 bytes of a password,
// and Bun keeps that behaviour: two 80-character passwords that differ
// only after byte 72 verify against the same bcrypt hash. argon2id has no
// such limit, which is one more reason it is the default.
// Try:
//   curl localhost:3020/signup -H 'Content-Type: application/json' -d '{"user":"ada","password":"correct horse"}'
//   curl localhost:3020/login  -H 'Content-Type: application/json' -d '{"user":"ada","password":"correct horse"}'
//   curl localhost:3020/login  -H 'Content-Type: application/json' -d '{"user":"legacy","password":"old-password"}'

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

/**
 * Read a JSON body safely:
 *   415 if Content-Type is not JSON (so a form post is not misread),
 *   413 if bigger than `limit` (checked while the bytes ARRIVE: the body
 *       stream is read chunk by chunk and abandoned as soon as it is too big,
 *       so a 1 GB body costs `limit` bytes of memory, not 1 GB),
 *   400 if it is not valid JSON.
 * Compare with `await req.json()` in [05]/[37], which does none of this.
 */
async function readJsonCapped(req: Request, limit = 64 * 1024): Promise<unknown> {
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) {
    throw new HttpError(415, "send Content-Type: application/json");
  }
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limit) throw new HttpError(413, `body is larger than ${limit} bytes`);
  if (!req.body) throw new HttpError(400, "request has no body");
  const sink = new Bun.ArrayBufferSink(); // a growable native byte buffer
  sink.start({ asUint8Array: true });
  let total = 0;
  for await (const chunk of req.body) {
    total += chunk.byteLength;
    if (total > limit) throw new HttpError(413, `body is larger than ${limit} bytes`);
    sink.write(chunk);
  }
  try {
    return JSON.parse(new TextDecoder().decode(sink.end() as Uint8Array));
  } catch {
    throw new HttpError(400, "body is not valid JSON");
  }
}

const USER = /^[a-z0-9_-]{3,32}$/;
const users = new Map<string, string>(); // user -> hash string
// A legacy account whose hash was made by an older system with bcrypt.
// cost 4 keeps start-up fast; production bcrypt uses cost 10-12.
users.set("legacy", await Bun.password.hash("old-password", { algorithm: "bcrypt", cost: 4 }));
// The dummy hash for unknown users (computed once, never matches).
const DUMMY = await Bun.password.hash(crypto.randomUUID());

async function readCredentials(req: Request) {
  const body = (await readJsonCapped(req, 4096)) as { user?: unknown; password?: unknown };
  if (typeof body.user !== "string" || !USER.test(body.user)) throw new HttpError(422, "user: 3-32 of [a-z0-9_-]");
  if (typeof body.password !== "string" || body.password.length < 1 || body.password.length > 200) {
    throw new HttpError(422, "password: 1-200 characters");
  }
  return { user: body.user, password: body.password };
}
// 해시 문자열 앞부분만 봐도 어떤 알고리즘인지 알 수 있다
const algorithmOf = (hash: string) => (hash.startsWith("$argon2id$") ? "argon2id" : hash.startsWith("$2") ? "bcrypt" : "other");

const server = Bun.serve({
  port: 3020,
  routes: {
    "/signup": {
      POST: async (req) => {
        const { user, password } = await readCredentials(req);
        if (users.has(user)) throw new HttpError(409, "user exists");
        users.set(user, await Bun.password.hash(password)); // argon2id by default
        return Response.json({ user, algorithm: "argon2id" }, { status: 201 });
      },
    },
    "/login": {
      POST: async (req) => {
        const { user, password } = await readCredentials(req);
        const hash = users.get(user);
        const ok = await Bun.password.verify(password, hash ?? DUMMY); // same cost either way
        if (!hash || !ok) throw new HttpError(401, "wrong user or password");
        let upgraded = false;
        if (algorithmOf(hash) !== "argon2id") {
          users.set(user, await Bun.password.hash(password));
          upgraded = true;
        }
        return Response.json({ user, ok: true, upgraded, algorithm: algorithmOf(users.get(user)!) });
      },
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`20 passwords ★ → ${server.url}`);
}

// ========== [21] 21_stdlib_utils.ts ==========
{
// Level: Beginner. The small built-ins you reach for every day.
// bun.com lists "Bun.escapeHTML() and 40+ utilities". The useful ones,
// each shown with a real input and its output at GET /utils:
//   Bun.escapeHTML(s)        & < > " ' -> entities. Use it whenever user
//                            text goes into HTML (see /escape). Fast:
//                            SIMD, returns the same string if nothing to do.
//   Bun.deepEquals(a, b)     structural equality (what expect().toEqual uses).
//                            Third argument `true` = strict: {a: undefined}
//                            is then NOT equal to {}.
//   Bun.inspect(v)           the string console.log would print; .table()
//                            gives the console.table box as a string.
//   Bun.stringWidth(s)       columns a string takes in a terminal: Korean
//                            characters count 2, ANSI colour codes 0. Use it
//                            to align CLI output; .length gets this wrong.
//   Bun.semver               satisfies("1.4.5", "^1.4.0"), order(a, b) -> -1|0|1.
//   Bun.peek(promise)        read a settled promise's value synchronously
//                            (returns the promise itself if still pending).
//   Bun.nanoseconds()        monotonic high-resolution clock since start.
//   Bun.sleep(ms)            a promise-based setTimeout.
//   Bun.color(input, fmt)    parse/convert CSS colours ("red" -> "#ff0000").
//   Bun.Glob#match(path)     test a path against a glob WITHOUT touching
//                            the disk ([15]/[97] use .scan() to list files).
//   Bun.fileURLToPath(url)   file:///a%20b -> "/a b" (and pathToFileURL).
//   structuredClone(v)       deep copy with the same algorithm postMessage
//                            uses for Workers ([98]) and IPC ([102]): Map, Set,
//                            Date, typed arrays survive; functions throw.
//   Bun.version / Bun.revision   the running Bun (1.4.5 + git commit); [25] shows more.
//   Bun.env                  the same object as process.env. Bun loads .env,
//                            .env.local and .env.<NODE_ENV> automatically
//                            before your code runs: no dotenv package.
//   import.meta              .dir/.file/.path of THIS file, .main is true
//                            only in the entry file (Bun.main is its path).
// Bun.YAML / TOML IMPORTS: besides parsing strings ([13]), Bun can import
// a .yaml/.toml/.json5/.jsonc file like a module (GET /config). The file
// is parsed once at import time and cached like any module, and a static
// import is even type-checked/bundled by `bun build`.
// Try:
//   curl localhost:3021/utils
//   curl 'localhost:3021/escape?name=<script>alert(1)</script>'
//   curl localhost:3021/config

// Give this example a separate directory for its files. A compiled binary
// writes under cwd because /$bunfs/root and ~BUN are read-only.
const compiled = import.meta.dir.startsWith("/$bunfs") || import.meta.dir.includes("~BUN");
const scriptDirectory = compiled ? process.cwd() : import.meta.dir;
const BASE_DIR = `${scriptDirectory}/_allblue_example_data/21_stdlib_utils`;

// Create missing fixture files without replacing an edited copy. Bun.write()
// creates the missing parent directories, and Bun.file().exists() does a stat.
async function writeIfMissing(path: string, content: string) {
  if (!(await Bun.file(path).exists())) await Bun.write(path, content);
}

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

/** Read a query parameter. */
const qp = (req: Request, name: string) => new URL(req.url).searchParams.get(name);

const CONFIG_DIR = `${BASE_DIR}/_data/config`;
await writeIfMissing(`${CONFIG_DIR}/app.toml`, `# loaded with import()\n[server]\nport = 8080\nhosts = ["a.example", "b.example"]\n`);
await writeIfMissing(`${CONFIG_DIR}/features.yaml`, `# loaded with import()\nbeta: true\nlimits:\n  upload_mb: 4\n`);

const server = Bun.serve({
  port: 3021,
  routes: {
    "/utils": async () => {
      const t0 = Bun.nanoseconds();
      await Bun.sleep(5);
      const settled = Promise.resolve(42);
      // 영원히 안 끝나는 Promise. peek이 그대로 돌려주는지 보려고
      const pending = new Promise(() => {});
      const original = { when: new Date(0), tags: new Set(["a"]), counts: new Map([["x", 1]]) };
      const copy = structuredClone(original);
      let cloneFunction = "";
      try {
        structuredClone({ fn: () => 1 });
      } catch (err) {
        cloneFunction = (err as Error).name; // DataCloneError
      }
      const glob = new Bun.Glob("src/**/*.{ts,tsx}");
      return Response.json({
        escapeHTML: Bun.escapeHTML(`<a href="x">Tom & 'Jerry'</a>`),
        deepEquals: {
          loose: Bun.deepEquals({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }),
          undefinedLoose: Bun.deepEquals({ a: undefined }, {}),
          undefinedStrict: Bun.deepEquals({ a: undefined }, {}, true),
        },
        inspect: Bun.inspect({ nested: { deep: [1, 2, 3] } }),
        inspectTable: Bun.inspect.table([{ name: "ada", lang: "ts" }, { name: "linus", lang: "c" }]),
        stringWidth: { abc: Bun.stringWidth("abc"), korean: Bun.stringWidth("한글"), ansi: Bun.stringWidth("\x1b[31mred\x1b[0m"), lengthOfKorean: "한글".length },
        semver: { satisfies: Bun.semver.satisfies(Bun.version, "^1.4.0"), order: Bun.semver.order("1.10.0", "1.9.0") },
        peek: { settled: Bun.peek(settled), pendingIsSame: Bun.peek(pending) === pending },
        sleptMs: Math.round((Bun.nanoseconds() - t0) / 1e6),
        color: { red: Bun.color("red", "hex"), rgba: Bun.color("#ff000080", "rgba"), number: Bun.color("white", "number") },
        glob: { tsx: glob.match("src/ui/app.tsx"), md: glob.match("src/readme.md") },
        // Windows needs a drive letter in a file: URL.
        fileURLToPath: Bun.fileURLToPath(new URL(process.platform === "win32" ? "file:///C:/tmp/a%20b.txt" : "file:///tmp/a%20b.txt")),
        structuredClone: {
          dateKept: copy.when instanceof Date,
          setKept: copy.tags instanceof Set,
          mapKept: copy.counts.get("x") === 1,
          isNewObject: copy !== original,
          functionThrows: cloneFunction,
        },
        runtime: { version: Bun.version, revision: Bun.revision.slice(0, 7), envIsProcessEnv: Bun.env === process.env, port: Bun.env.PORT ?? "(PORT not set: default it like this)" },
        importMeta: { file: import.meta.file, isMain: import.meta.main, mainIsThisFile: Bun.main === import.meta.path },
      });
    },
    "/escape": (req) => {
      const name = qp(req, "name") ?? "world";
      // The ONLY difference between safe and unsafe here is escapeHTML().
      return new Response(`<!doctype html><meta charset="utf-8"><p>Hello, ${Bun.escapeHTML(name)}!</p>`, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    },
    "/config": async () => {
      // The default export of a TOML/YAML module is the parsed object.
      const app = (await import(`${CONFIG_DIR}/app.toml`)).default;
      const features = (await import(`${CONFIG_DIR}/features.yaml`)).default;
      return Response.json({ app, features });
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`21 stdlib_utils → ${server.url}utils`);
}

// ========== [22] 22_util_diff.ts ==========
// ◇ Bun 1.5.0 edition. Level: Beginner.
// util.diff(a, b) is the Node-compatible comparison of two strings or two
// arrays. It returns [operation, value] pairs: 0 unchanged, 1 inserted,
// -1 deleted. For line or word diffs and patches use Bun.diff (next one).
{
// 22. node:util diff — 두 목록 비교
// 확인: curl http://localhost:3022/

  const { diff } = await import("node:util");
  const server = Bun.serve({
    port: 3022,
    fetch() {
      const before = ["draft", "review"];
      const after = ["draft", "published"];
      return Response.json({ before, after, changes: diff(before, after) });
    },
  });

console.log(`22 util_diff → ${server.url}`);
}

// ========== [23] 23_bun_diff.ts ==========
// ◇ Bun 1.5.0 edition. Level: Beginner.
// Bun.diff is built in: lines(), words(), chars() and arrays() return change
// objects { value, added, removed, count }, and createPatch()/applyPatch()
// work with unified diffs (see the ZIP example). The same engine powers the
// failure messages of `bun test`.
//   ?a=...&b=...  compares your own two strings word by word
{
// 23. Bun.diff — 줄 · 단어 비교
// 확인: curl http://localhost:3023/
//   curl 'http://localhost:3023/?a=red+fox&b=red+dog'

  const server = Bun.serve({
    port: 3023,
    fetch(req) {
      const q = new URL(req.url).searchParams;
      const a = (q.get("a") ?? "Bun is fast").slice(0, 2000);
      const b = (q.get("b") ?? "Bun is very fast").slice(0, 2000);
      return Response.json({
        words: Bun.diff.words(a, b),
        lines: Bun.diff.lines("one\ntwo\n", "one\nthree\n"),
      });
    },
  });

console.log(`23 bun_diff → ${server.url}`);
}

// ========== [24] 24_promise_keys.ts ==========
// ◇ Bun 1.5.0 edition. Level: Beginner.
// Promise.all gives results by position. allKeyed and allSettledKeyed take an
// object and give back an object with the same keys, so adding one more task
// cannot silently shift the others.
{
// 24. Promise.allKeyed — 이름으로 결과 받기
// 확인: curl http://localhost:3024/

  const server = Bun.serve({
    port: 3024,
    async fetch() {
      const summary = await Promise.allKeyed({
        readings: Promise.resolve(2),
        unit: Promise.resolve("Wh"),
      });
      const states = await Promise.allSettledKeyed({
        local: Promise.resolve(42),
        backup: Promise.reject(new Error("backup unavailable")),
      });
      return Response.json({ summary, local: states.local.status, backup: states.backup.status });
    },
  });

console.log(`24 promise_keys → ${server.url}`);
}

// ========== [25] 25_runtime_versions.ts ==========
// NEW in Bun 1.4.5 edition.
{

const { Database } = await import("bun:sqlite");
const { existsSync } = await import("node:fs");

// UPDATED (SQLite 3.54): Bun bundles SQLite 3.54.1 on Linux and Windows, but
// on macOS it links the SYSTEM libsqlite3, which is older and cannot be
// upgraded. Database.setCustomSQLite(path) points bun:sqlite AND node:sqlite
// at another libsqlite3 instead; it must run before the first database is
// opened. On macOS the Homebrew
// build is used when it is installed (`brew install sqlite`, keg-only, so
// it does not replace the system one):
//   BUN_SQLITE_LIB=/path/libsqlite3.dylib   use this library
//   BUN_SQLITE_LIB=system                   keep the macOS system SQLite
// [25] and [39] show which SQLite ended up in use.
const SQLITE_LIB = (() => {
  const wanted = Bun.env.BUN_SQLITE_LIB;
  if (wanted === "system") return null;
  if (wanted) return wanted;
  if (process.platform !== "darwin") return null; // bundled 3.54.1 already
  // Apple Silicon, then Intel Homebrew prefixes.
  return ["/opt/homebrew/opt/sqlite/lib/libsqlite3.dylib", "/usr/local/opt/sqlite/lib/libsqlite3.dylib"].find((p) => existsSync(p)) ?? null;
})();
let SQLITE_SOURCE = process.platform === "darwin" ? "system libsqlite3 (macOS)" : "bundled with Bun";
if (SQLITE_LIB) {
  try {
    Database.setCustomSQLite(SQLITE_LIB);
    SQLITE_SOURCE = `custom: ${SQLITE_LIB}`;
  } catch (err) {
    console.warn(`custom SQLite ${SQLITE_LIB} not loaded, using ${SQLITE_SOURCE}: ${(err as Error).message}`);
  }
}

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

/** Read a query parameter. */
const qp = (req: Request, name: string) => new URL(req.url).searchParams.get(name);

// Level: Beginner. Which Bun is running, and what is built into it?
// Bun 1.4.5 (November 2026) is a SECURITY release: it adds no new API.
// It fixes HTTP/3, TLS and DNS problems and updates the native libraries
// Bun is built from (lsquic, c-ares, SQLite, llhttp, BoringSSL). Your code
// does not change, but behaviour can, so it pays to know exactly what you
// are running:
//   Bun.version              "1.4.5" (the same as process.versions.bun)
//   Bun.revision             the git commit Bun was built from
//   process.versions         the libraries inside Bun, as versions or
//                            commit hashes: boringssl, llhttp, sqlite,
//                            zstd, ares (c-ares DNS), uwebsockets, webkit ...
//   Bun.semver.satisfies(v, ">=1.4.5")   a version gate for your app
//   Bun.semver.order(a, b)   -1 | 0 | 1, compares versions correctly
//                            ("1.10.0" > "1.9.0", unlike a string compare)
// process.versions.sqlite is the SQLite that bun:sqlite really uses. On
// Linux and Windows Bun bundles SQLite (3.54.1 in Bun 1.4.5). On macOS Bun
// uses the system's libsqlite3, whose version comes with macOS, unless
// The local SQLite setup can select Homebrew's 3.54.1 with
// Database.setCustomSQLite(). /versions shows which one is in use.
// The 1.4.5 changes are shown live in: [39] SQLite 3.54 rules,
// [75] RSA signatures with SHA-3 (node:crypto), [82] TLS certificate errors.
// Try:
//   curl localhost:3025/versions
//   curl 'localhost:3025/require?min=1.5.0'
//   curl 'localhost:3025/require?min=2.0.0'
//   curl localhost:3025/changes

const MIN_BUN = "1.5.0";
// A start-up gate: warn (or exit) when the runtime is too old.
if (!Bun.semver.satisfies(Bun.version, `>=${MIN_BUN}`)) {
  console.warn(`[25] Bun ${Bun.version} is older than ${MIN_BUN}: the 1.5.0 examples need it`);
}

// Ask SQLite itself: this is the version bun:sqlite actually links.
// :memory: 는 파일 없이 메모리에만 만드는 DB
const probe = new Database(":memory:");
const sqliteInUse = (probe.query("SELECT sqlite_version() AS v").get() as { v: string }).v;
probe.close();

// Hashes are long; 12 characters are enough to compare two builds.
const short = (v: string | undefined) => (v && /^[0-9a-f]{40}$/.test(v) ? v.slice(0, 12) : v ?? null);
const LIBRARIES = ["boringssl", "llhttp", "sqlite", "zstd", "ares", "uwebsockets", "webkit", "zlib"] as const;

const server = Bun.serve({
  port: 3025,
  routes: {
    "/versions": () =>
      Response.json({
        bun: Bun.version,
        revision: Bun.revision.slice(0, 12),
        platform: process.platform,
        arch: process.arch,
        libraries: Object.fromEntries(LIBRARIES.map((name) => [name, short(process.versions[name])])),
        sqlite: {
          inUse: sqliteInUse,
          source: SQLITE_SOURCE,
          has354Rules: Bun.semver.satisfies(sqliteInUse, ">=3.54.0"),
        },
      }),
    "/require": (req) => {
      const min = qp(req, "min") ?? MIN_BUN;
      // Bun.semver.satisfies() never throws: a bad range is just `false`.
      // Validate first, so a typo is a 400 and not a silent "too old".
      if (!/^\d+\.\d+\.\d+$/.test(min)) throw new HttpError(400, "min must look like 1.4.5");
      return Response.json({
        running: Bun.version,
        required: min,
        ok: Bun.semver.satisfies(Bun.version, `>=${min}`),
        order: Bun.semver.order(Bun.version, min), // -1 older, 0 same, 1 newer
      });
    },
    "/changes": () =>
      Response.json({
        release: "1.5.0",
        kind: "feature release",
        added: ["bun compile (AOT)", "bun lint", "Vitest compatibility", "Bun.diff", "ZIP in Bun.Archive"],
        nowDifferent: ["Bun.serve and bun build default to production", "async assertions must be awaited", "an unsettled top-level await exits with code 13"],
        previousSecurityRelease: "1.4.5",
        fixedAreas: ["HTTP/3", "HTTP/1.1", "TLS", "DNS", "Zstandard"],
        updated: {
          lsquic: "4.9.4 -> 4.11.2",
          "c-ares": "1.34.8 -> 1.34.9",
          sqlite: "3.53.4 -> 3.54.1",
          llhttp: "9.4.2 -> 9.4.4",
          boringssl: "August 2026 -> November 2026",
        },
        behaviourChanges: {
          "[39]": "SQLite 3.54: ALTER TABLE refuses columns named rowid/oid/_rowid_; the authorizer sees functions in DEFAULT expressions",
          "[75]": "node:crypto: RSA sign/verify with SHA-3, SHA-512/224, SHA-512/256 and RIPEMD-160 no longer throws",
          "[82]": "TLS: an expired cert from an unknown issuer reports CERT_HAS_EXPIRED; custom roots (ca) are validated more strictly",
        },
      }),
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`25 runtime_versions → ${server.url}versions  (Bun ${Bun.version}, SQLite ${sqliteInUse})`);
}

// ============================================================================
// INTERMEDIATE [26]-[75]
// ============================================================================

// ========== [26] 26_websocket.ts ==========
// ★ IMPORTANT — first step towards the official bun.com sample "WebSockets"; full version: [64].
// Level: Intermediate. WebSocket echo.
// A WebSocket starts as a normal HTTP request with "Upgrade: websocket".
// server.upgrade(req) hands the socket to the WebSocket engine and writes
// the 101 Switching Protocols reply itself. After that, both sides can send
// messages at any time. Handlers live in `websocket: { open, message,
// close }`, one set for all sockets; per-socket state goes in ws.data
// (see [36]).
{
// 26. WebSocket — 에코 서버
// 실행: bun --hot 26_websocket.ts
// 확인 (브라우저 콘솔 또는 아래 스크립트):
//   const ws = new WebSocket("ws://localhost:3026/ws");
//   ws.onmessage = (e) => console.log(e.data);
//   ws.onopen = () => ws.send("안녕");
//
// 또는: bun -e '
//   const ws = new WebSocket("ws://localhost:3026/ws");
//   ws.addEventListener("message", (e) => { console.log(e.data); ws.close(); });
//   ws.addEventListener("open", () => ws.send("ping"));
// '

const html = `<!DOCTYPE html>
  <html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <title>WS Echo</title>
    <style>
      body { font-family: ui-sans-serif, system-ui, sans-serif; padding: 2rem; }
      #log { white-space: pre-wrap; background: #f4f4f5; padding: 1rem; }
    </style>
  </head>
  <body>
    <h1>WebSocket Echo</h1>
    <input id="msg" value="hello" />
    <button id="send">보내기</button>
    <pre id="log"></pre>
    <script>
      const log = document.getElementById("log");
      const ws = new WebSocket("ws://" + location.host + "/ws");
      ws.onmessage = (e) => { log.textContent += "← " + e.data + "\\n"; };
      ws.onopen = () => { log.textContent += "연결됨\\n"; };
      document.getElementById("send").onclick = () => {
        const v = document.getElementById("msg").value;
        ws.send(v);
        log.textContent += "→ " + v + "\\n";
      };
    </script>
  </body>
  </html>`;

const server = Bun.serve({
  port: 3026,
  routes: {
    "/": () =>
      new Response(html, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }),
  },
  fetch(req, server) {
    const url = new URL(req.url);
    if (url.pathname === "/ws") {
      // HTTP → WebSocket 업그레이드
      // When upgrade() succeeds you must return undefined: the HTTP reply was
      // already sent. `as never` only satisfies TypeScript.
      if (server.upgrade(req)) return undefined as never;
      return new Response("WebSocket upgrade failed", { status: 400 });
    }
    return new Response("Not Found", { status: 404 });
  },
  websocket: {
    open(ws) {
      ws.send("connected");
    },
    message(ws, message) {
      // `message` is a string for text frames and a Buffer for binary frames;
      // the template string decodes a Buffer as UTF-8.
      ws.send(`echo: ${message}`);
    },
    close(ws) {
      console.log("client closed");
    },
  },
});

console.log(`26 websocket → ${server.url}`);
}

// ========== [27] 27_cors.ts ==========
// Level: Intermediate. CORS.
// Browsers block JS on origin A from reading responses from origin B unless
// B says so with Access-Control-Allow-* headers. For non-simple requests
// (custom headers like Authorization, methods like PUT, JSON bodies) the
// browser first sends an OPTIONS "preflight"; answering it with 204 + the
// headers lets the real request through. CORS is enforced by browsers
// only: curl and servers ignore it, so it is NOT an access control.
{
// 27. CORS — 프리플라이트(OPTIONS) 포함
// 실행: bun --hot 27_cors.ts
// 확인:
//   curl -i -X OPTIONS http://localhost:3027/api/hello \
//     -H 'Origin: http://localhost:5173' \
//     -H 'Access-Control-Request-Method: GET'
//   curl -i http://localhost:3027/api/hello -H 'Origin: http://localhost:5173'

const CORS = {
  // "*" cannot be combined with credentials (cookies): browsers refuse it.
  // To allow cookies, echo one trusted Origin, add
  // Access-Control-Allow-Credentials: true and Vary: Origin. Adding
  // Access-Control-Max-Age: 600 lets browsers cache the preflight.
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const server = Bun.serve({
  port: 3027,
  async fetch(req) {
    // 프리플라이트: 브라우저가 본 요청 전에 '보내도 돼?' 하고 먼저 묻는 요청
    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }

    const url = new URL(req.url);
    if (url.pathname === "/api/hello") {
      return Response.json({ message: "cors ok" }, { headers: CORS });
    }

    return Response.json({ error: "Not Found" }, { status: 404, headers: CORS });
  },
});

console.log(`27 cors → ${server.url}`);
}

// ========== [28] 28_upload.ts ==========
// Level: Intermediate. Multipart upload.
// req.formData() parses multipart/form-data; parts with a filename become
// File objects (a Blob plus name/type). Bun.write(path, file) streams the
// File to disk.
// Missing on purpose to keep it short (see [97] for a hardened version):
// no allow-list of types, no per-file size limit (the only limit is the
// default maxRequestBodySize of 128 MB), no check that a ".png" is really
// a PNG, and file.type is whatever the client claimed.
{
// 28. 파일 업로드 — multipart formData + File + Bun.write
// 실행: bun --hot 28_upload.ts
// 확인:
//   echo 'hello upload' > /tmp/demo.txt
//   curl -F 'file=@/tmp/demo.txt' http://localhost:3028/upload
//   ls ./_allblue_example_data/28_upload/_uploads

// Give this example a separate directory for its files. A compiled binary
// writes under cwd because /$bunfs/root and ~BUN are read-only.
const compiled = import.meta.dir.startsWith("/$bunfs") || import.meta.dir.includes("~BUN");
const scriptDirectory = compiled ? process.cwd() : import.meta.dir;
const BASE_DIR = `${scriptDirectory}/_allblue_example_data/28_upload`;

const UPLOAD_DIR = `${BASE_DIR}/_uploads`;

// Bun.write creates missing parent folders, so writing an empty .keep
// file is a cheap "mkdir -p".
await Bun.write(`${UPLOAD_DIR}/.keep`, "");

const server = Bun.serve({
  port: 3028,
  routes: {
    "/": () =>
      new Response(
        "POST /upload (multipart, field name: file)\n예: curl -F 'file=@./readme.md' http://localhost:3028/upload\n",
      ),
    "/upload": {
      POST: async (req) => {
        const form = await req.formData();
        // 파일 칸이면 File, 일반 입력칸이면 문자열이 들어 있다
        const file = form.get("file");

        if (!(file instanceof File)) {
          return Response.json(
            { error: "file field required (multipart)" },
            { status: 400 },
          );
        }

        // 간단 안전: 파일명에서 경로 분리자 제거
        // Replacing / and \ blocks path traversal ("../x" becomes ".._x"), and
        // the Date.now() prefix below means a name can never be just "..".
        const safeName = file.name.replace(/[/\\]/g, "_") || "upload.bin";
        const out = `${UPLOAD_DIR}/${Date.now()}_${safeName}`;
        await Bun.write(out, file);

        return Response.json({
          saved: out,
          name: file.name,
          size: file.size,
          type: file.type || "application/octet-stream",
        });
      },
    },
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`28 upload → ${server.url}`);
}

// ========== [29] 29_zip_patch.ts ==========
// ◇ Bun 1.5.0 edition. Level: Intermediate.
// Bun.Archive now writes and reads ZIP ({ format: "zip" }; the input format
// is detected when reading). Bun.diff.createPatch makes a unified diff, and
// applyPatch replays it on the old text.
{
// 29. Bun.Archive ZIP + Bun.diff 패치
// 확인: curl http://localhost:3029/

  const server = Bun.serve({
    port: 3029,
    async fetch() {
      const before = "theme=light\nlocale=ko\n";
      const after = "theme=dark\nlocale=ko\n";
      const patch = Bun.diff.createPatch(before, after, { oldFileName: "settings.ini" });
      const zip = new Bun.Archive({ "settings.ini": after, "settings.patch": patch }, { format: "zip" });
      const files = await new Bun.Archive(await zip.bytes()).files();
      const savedPatch = files.get("settings.patch");
      if (!savedPatch) throw new Error("ZIP entry settings.patch is missing");
      return Response.json({
        files: [...files.keys()].sort(),
        restored: Bun.diff.applyPatch(before, await savedPatch.text()),
      });
    },
  });

console.log(`29 zip_patch → ${server.url}`);
}

// ========== [30] 30_node_zip.ts ==========
// ◇ Bun 1.5.0 edition. Level: Intermediate.
// The Node 26 ZIP classes: ZipEntry.create() makes an entry,
// createZipArchive() streams an archive, ZipBuffer reads one from memory.
{
// 30. node:zlib ZIP API
// 확인: curl http://localhost:3030/

  const { ZipBuffer, ZipEntry, createZipArchive } = await import("node:zlib");
  const { buffer } = await import("node:stream/consumers");
  const server = Bun.serve({
    port: 3030,
    async fetch() {
      const entry = await ZipEntry.create("report.txt", Buffer.from("ready\n"));
      const stream = createZipArchive([entry], { comment: "allblue" });
      const zip = new ZipBuffer(await buffer(stream));
      const report = await zip.get("report.txt").content();
      return Response.json({ files: [...zip.keys()], comment: zip.comment, report: report.toString("utf8") });
    },
  });

console.log(`30 node_zip → ${server.url}`);
}

// ========== [31] 31_sse.ts ==========
// Level: Intermediate. Server-Sent Events (SSE).
// One GET whose response never ends; the server writes blocks of
// "data: ...\n\n". Browsers read it with EventSource. SSE is one-way
// (server -> client) and plain HTTP; WebSocket ([26]) is two-way.
{
// 31. SSE (Server-Sent Events) — 실시간 이벤트 스트림
// 실행: bun --hot 31_sse.ts
// 확인:
//   curl -N http://localhost:3031/events
//   브라우저: http://localhost:3031/

const html = `<!DOCTYPE html>
  <html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <title>SSE</title>
    <style>
      body { font-family: ui-sans-serif, system-ui, sans-serif; padding: 2rem; }
      #log { white-space: pre-wrap; background: #f4f4f5; padding: 1rem; }
    </style>
  </head>
  <body>
    <h1>SSE Demo</h1>
    <pre id="log"></pre>
    <script>
      const log = document.getElementById("log");
      const es = new EventSource("/events");
      es.onmessage = (e) => { log.textContent += e.data + "\\n"; };
      // FIXED: the server sends "event: done" last; closing here stops the
      // browser from reconnecting and replaying 1..10 forever.
      es.addEventListener("done", () => { log.textContent += "(done)\\n"; es.close(); });
    </script>
  </body>
  </html>`;

const server = Bun.serve({
  port: 3031,
  routes: {
    "/": () =>
      new Response(html, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }),
    "/events": (req, srv) => {
      // 기본 idleTimeout(10s)에 끊기지 않도록 비활성
      // Verified on 1.4.4: idleTimeout closes a streaming response that stays
      // SILENT longer than the limit. This stream writes every 500 ms, so it
      // would survive anyway; timeout(req, 0) matters for quiet streams.
      srv.timeout(req, 0);

      let timer: ReturnType<typeof setInterval> | undefined;
      // start는 스트림이 만들어질 때 한 번 불린다. 여기서 타이머를 건다
      const stream = new ReadableStream({
        start(controller) {
          const enc = new TextEncoder();
          let n = 0;
          timer = setInterval(() => {
            n += 1;
            // SSE 한 건 = 'data: 내용' 줄 + 빈 줄 하나
            controller.enqueue(
              enc.encode(`data: ${JSON.stringify({ n, t: Date.now() })}\n\n`),
            );
            if (n >= 10) {
              clearInterval(timer);
              // FIXED: when a server just ends the stream, EventSource
              // RECONNECTS after ~3 s and the count starts again from 1. A named
              // final event lets the page call es.close() (see the script above).
              controller.enqueue(enc.encode(`event: done\ndata: {}\n\n`));
              controller.close();
            }
          }, 500);
        },
        // 클라이언트가 끊으면 불린다. 타이머를 안 치우면 혼자 계속 돈다
        cancel() {
          if (timer) clearInterval(timer);
        },
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      });
    },
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`31 sse → ${server.url}`);
}

// ========== [32] 32_auth.ts ==========
// Level: Intermediate. Bearer token guard.
// The pattern "return a Response to stop, or null to continue" composes
// well with `??`: requireBearer(...) ?? realHandler().
{
// 32. Bearer 토큰 인증 가드
// 실행: bun --hot 32_auth.ts
// 확인:
//   curl -i http://localhost:3032/public
//   curl -i http://localhost:3032/admin
//   curl -i http://localhost:3032/admin -H 'Authorization: Bearer s3cret'

const TOKEN = "s3cret";

// FIXED (was: `auth === \`Bearer ${token}\``, a timing leak).
// Both strings are HMAC-ed with a random per-process key, then compared
// with a loop that always visits every byte. The time no longer depends
// on how many leading characters were right, nor on the token length.
const MAC_KEY = crypto.getRandomValues(new Uint8Array(32));
const mac = (s: string) => new Bun.CryptoHasher("sha256", MAC_KEY).update(s).digest();

function requireBearer(req: Request, token: string): Response | null {
  const auth = req.headers.get("authorization") ?? "";
  const a = mac(auth);
  const b = mac(`Bearer ${token}`);
  let diff = 0;
  // 다른 바이트가 하나라도 있으면 diff가 0이 아니게 된다. 중간에 안 멈추고 끝까지 도는 게 요점
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  if (diff === 0) return null; // 통과
  return new Response("Unauthorized", {
    status: 401,
    headers: { "WWW-Authenticate": "Bearer" },
  });
}

const server = Bun.serve({
  port: 3032,
  routes: {
    "/": () =>
      new Response(
        "GET /public (공개) | GET /admin (Bearer s3cret 필요)\n",
      ),
    "/public": () => Response.json({ message: "누구나 볼 수 있음" }),
    "/admin": (req) =>
      requireBearer(req, TOKEN) ??
      Response.json({ secret: 42, message: "인증 성공" }),
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`32 auth → ${server.url}`);
}

// ========== [33] 33_middleware.ts ==========
// Level: Intermediate. Middleware without a framework.
// A middleware is (req, next) => Promise<Response>: it can act before
// next(), after next(), or not call next() at all (e.g. auth failure).
{
// 33. 미들웨어 합성 — 로깅 · 타이밍 · 헤더 (프레임워크 없이)
// 실행: bun --hot 33_middleware.ts
// 확인: curl -i http://localhost:3033/api/hello

type Mw = (
  req: Request,
  next: () => Promise<Response>,
) => Promise<Response>;

const withLog: Mw = async (req, next) => {
  const t = performance.now();
  const res = await next();
  const ms = (performance.now() - t).toFixed(1);
  console.log(`${req.method} ${new URL(req.url).pathname} ${res.status} ${ms}ms`);
  return res;
};

const withRequestId: Mw = async (req, next) => {
  const id = crypto.randomUUID().slice(0, 8);
  const res = await next();
  const headers = new Headers(res.headers);
  headers.set("X-Request-Id", id);
  // Headers of some Responses are immutable (e.g. ones from fetch()), so a
  // copy is made. Passing res.body re-uses the body stream without reading
  // it into memory.
  return new Response(res.body, { status: res.status, headers });
};

// reduceRight wraps the handler from the inside out, so compose([a, b], h)
// runs a -> b -> h -> b -> a (the "onion"). withLog is outermost and
// therefore also measures withRequestId's time.
const compose =
  (mws: Mw[], handler: (req: Request) => Promise<Response>) =>
  (req: Request) =>
    mws.reduceRight<() => Promise<Response>>(
      (next, mw) => () => mw(req, next),
      () => handler(req),
    )();

const handler = async (req: Request) => {
  const url = new URL(req.url);
  if (url.pathname === "/api/hello") {
    await Bun.sleep(5); // 처리 지연 흉내
    return Response.json({ message: "middleware ok" });
  }
  return new Response("Not Found", { status: 404 });
};

const server = Bun.serve({
  port: 3033,
  fetch: compose([withLog, withRequestId], handler),
});

console.log(`33 middleware → ${server.url}`);
}

// ========== [34] 34_static_dir.ts ==========
// Level: Intermediate. Serving a directory by hand.
{
// 34. 정적 디렉터리 서버 — 경로 이탈(..) 방지
// 실행: bun --hot 34_static_dir.ts
// 확인:
//   curl http://localhost:3034/
//   curl http://localhost:3034/about.html
//   curl http://localhost:3034/%2e%2e/secret.txt     # 400 (.. 인코딩)

// Give this example a separate directory for its files. A compiled binary
// writes under cwd because /$bunfs/root and ~BUN are read-only.
const compiled = import.meta.dir.startsWith("/$bunfs") || import.meta.dir.includes("~BUN");
const scriptDirectory = compiled ? process.cwd() : import.meta.dir;
const BASE_DIR = `${scriptDirectory}/_allblue_example_data/34_static_dir`;

const PUBLIC = `${BASE_DIR}/_public`;

await Bun.write(
  `${PUBLIC}/index.html`,
  `<!DOCTYPE html><html lang="ko"><body><h1>Public</h1><a href="/about.html">about</a></body></html>\n`,
);
await Bun.write(
  `${PUBLIC}/about.html`,
  `<!DOCTYPE html><html lang="ko"><body><h1>About</h1></body></html>\n`,
);
await Bun.write(`${PUBLIC}/hello.txt`, "static dir ok\n");

const server = Bun.serve({
  port: 3034,
  async fetch(req) {
    const url = new URL(req.url);
    // FIXED (was: a malformed escape like /%E0%A4%A -> URIError -> 500 with
    // Bun's development error page). decodeURIComponent is now in try/catch.
    // new URL() has already resolved "/../" and "/%2e%2e/" segments, so the
    // ".." check is a second line of defense. Hidden files are refused too:
    // no path segment may start with "." (/.env, /.git/config).
    // Bun 1.4.3+ can do this natively: routes: { "/static/*": { dir } }.
    let rel: string;
    try {
      rel = decodeURIComponent(url.pathname.slice(1)) || "index.html";
    } catch {
      return new Response("Bad path", { status: 400 });
    }

    if (rel.includes("..") || rel.includes("\0") || rel.split("/").some((seg) => seg.startsWith("."))) {
      return new Response("Bad path", { status: 400 });
    }

    const file = Bun.file(`${PUBLIC}/${rel}`);
    if (await file.exists()) return new Response(file);
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`34 static_dir → ${server.url}`);
}

// ========== [35] 35_stream.ts ==========
// Level: Intermediate. Streaming a response.
// With a ReadableStream body, Bun sends each enqueued chunk as soon as it
// exists (Transfer-Encoding: chunked); use `curl -N` to see it arrive.
{
// 35. ReadableStream 응답 — 청크 스트리밍
// 실행: bun --hot 35_stream.ts
// 확인: curl -N http://localhost:3035/stream

const server = Bun.serve({
  port: 3035,
  routes: {
    "/": () => new Response("GET /stream 으로 청크 스트림을 받아보세요"),
    "/stream": () => {
      // start() pushes everything regardless of how fast the client reads.
      // For large or endless data use pull(), which the runtime calls only when
      // the consumer wants more (backpressure); see [50].
      const stream = new ReadableStream({
        async start(controller) {
          const enc = new TextEncoder();
          for (const chunk of ["하나\n", "둘\n", "셋\n", "끝\n"]) {
            controller.enqueue(enc.encode(chunk));
            await Bun.sleep(200);
          }
          controller.close();
        },
      });
      return new Response(stream, {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    },
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`35 stream → ${server.url}`);
}

// ========== [36] 36_ws_pubsub.ts ==========
// Level: Intermediate. WebSocket rooms with pub/sub.
// ws.subscribe(topic) joins a topic; server.publish(topic, msg) sends to
// every subscriber from native code, with no JS loop over sockets.
// ws.data (set in upgrade()) holds per-connection state.
{
// 36. WebSocket Pub/Sub — 방(room) 채팅
// 실행: bun --hot 36_ws_pubsub.ts
// 확인: 브라우저 http://localhost:3036/?user=ada&room=lobby
//       다른 탭에서 ?user=bob&room=lobby

type WsData = { username: string; room: string };

const html = `<!DOCTYPE html>
  <html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <title>WS Pub/Sub</title>
    <style>
      body { font-family: ui-sans-serif, system-ui, sans-serif; padding: 2rem; max-width: 40rem; }
      #log { height: 16rem; overflow: auto; background: #f4f4f5; padding: 1rem; white-space: pre-wrap; }
      .row { display: flex; gap: 0.5rem; margin-top: 0.75rem; }
      input { flex: 1; padding: 0.5rem; }
    </style>
  </head>
  <body>
    <h1>Room Chat</h1>
    <p id="meta"></p>
    <pre id="log"></pre>
    <div class="row">
      <input id="msg" placeholder="메시지" />
      <button id="send">보내기</button>
    </div>
    <script>
      const q = new URLSearchParams(location.search);
      const room = q.get("room") || "lobby";
      const user = q.get("user") || "anon";
      document.getElementById("meta").textContent = user + " @ " + room;
      const log = document.getElementById("log");
      const ws = new WebSocket("ws://" + location.host + "/ws?room=" + encodeURIComponent(room) + "&user=" + encodeURIComponent(user));
      ws.onmessage = (e) => { log.textContent += e.data + "\\n"; log.scrollTop = log.scrollHeight; };
      document.getElementById("send").onclick = () => {
        const v = document.getElementById("msg").value;
        if (!v) return;
        ws.send(v);
        document.getElementById("msg").value = "";
      };
    </script>
  </body>
  </html>`;

const server = Bun.serve({
  port: 3036,
  routes: {
    "/": () =>
      new Response(html, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }),
    "/stats": (_req, srv) =>
      Response.json({
        // 그 토픽을 구독 중인 소켓 수
        lobby: srv.subscriberCount("lobby"),
        pendingWebSockets: srv.pendingWebSockets,
      }),
  },
  fetch(req, srv) {
    const url = new URL(req.url);
    if (url.pathname === "/ws") {
      // 여기 넣은 data가 그 소켓의 ws.data로 계속 따라다닌다
      const ok = srv.upgrade(req, {
        data: {
          username: url.searchParams.get("user") ?? "anon",
          room: url.searchParams.get("room") ?? "lobby",
        } satisfies WsData,
      });
      return ok ? undefined : new Response("Upgrade failed", { status: 400 });
    }
    return new Response("Not Found", { status: 404 });
  },
  websocket: {
    // 실제 값이 아니라 ws.data의 타입을 알려 주는 자리
    data: {} as WsData,
    open(ws) {
      ws.subscribe(ws.data.room);
      // server.publish → 토픽 구독자 전원
      // `server` is the const being initialized by Bun.serve(...). Using it
      // inside a handler is fine because handlers run later, after it exists.
      // user and room come straight from the query string with no auth: anyone
      // can join any room under any name ([90] has the same issue).
      server.publish(ws.data.room, `* ${ws.data.username} joined`);
    },
    message(ws, message) {
      server.publish(ws.data.room, `${ws.data.username}: ${message}`);
    },
    close(ws) {
      // Verified on 1.4.4: a closed socket leaves all its topics automatically,
      // so this line is harmless but not required.
      ws.unsubscribe(ws.data.room);
      server.publish(ws.data.room, `* ${ws.data.username} left`);
    },
  },
});

console.log(`36 ws_pubsub → ${server.url}?user=ada&room=lobby`);
}

// ========== [37] 37_crud.ts ==========
// Level: Intermediate. REST CRUD on a Map.
// PUT replaces the whole item (all fields required); PATCH changes only
// the fields sent; DELETE answers 204 No Content.
{
// 37. REST CRUD — GET/POST/PUT/PATCH/DELETE
// 실행: bun --hot 37_crud.ts
// 확인:
//   curl http://localhost:3037/api/items
//   curl -X POST http://localhost:3037/api/items -H 'Content-Type: application/json' -d '{"name":"pen"}'
//   curl -X PUT http://localhost:3037/api/items/1 -H 'Content-Type: application/json' -d '{"name":"pencil","qty":10}'
//   curl -X PATCH http://localhost:3037/api/items/1 -H 'Content-Type: application/json' -d '{"qty":3}'
//   curl -X DELETE http://localhost:3037/api/items/1

type Item = { id: string; name: string; qty: number };

const items = new Map<string, Item>([
  ["1", { id: "1", name: "notebook", qty: 2 }],
]);

// FIXED (was: invalid JSON -> 500, qty never type-checked).
// readBody() returns either the parsed object or a ready 400 Response;
// `if (body instanceof Response) return body;` keeps handlers flat.
async function readBody(req: Request): Promise<{ name?: unknown; qty?: unknown } | Response> {
  try {
    const v = (await req.json()) as unknown;
    // null, 배열, 숫자도 JSON으로는 맞는 값이라 객체인지 따로 확인
    if (v && typeof v === "object" && !Array.isArray(v)) return v as { name?: unknown; qty?: unknown };
    return Response.json({ error: "body must be a JSON object" }, { status: 400 });
  } catch {
    return Response.json({ error: "invalid JSON" }, { status: 400 });
  }
}
// v is string: true를 돌려주면 그 뒤로 TS가 v를 string으로 본다
const isName = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const isQty = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;

const server = Bun.serve({
  port: 3037,
  routes: {
    "/api/items": {
      GET: () => Response.json([...items.values()]),
      POST: async (req) => {
        const body = await readBody(req);
        if (body instanceof Response) return body;
        if (!isName(body.name)) {
          return Response.json({ error: "name required" }, { status: 400 });
        }
        if (body.qty !== undefined && !isQty(body.qty)) {
          return Response.json({ error: "qty must be an integer >= 0" }, { status: 400 });
        }
        const item: Item = {
          id: crypto.randomUUID().slice(0, 8),
          name: body.name.trim(),
          qty: (body.qty as number | undefined) ?? 1,
        };
        items.set(item.id, item);
        return Response.json(item, { status: 201 });
      },
    },
    "/api/items/:id": {
      GET: (req) => {
        const item = items.get(req.params.id);
        if (!item) return new Response("Not Found", { status: 404 });
        return Response.json(item);
      },
      PUT: async (req) => {
        if (!items.has(req.params.id)) {
          return new Response("Not Found", { status: 404 });
        }
        const body = await readBody(req);
        if (body instanceof Response) return body;
        if (!isName(body.name) || !isQty(body.qty)) {
          return Response.json(
            { error: "name and qty required" },
            { status: 400 },
          );
        }
        const item: Item = {
          id: req.params.id,
          name: body.name.trim(),
          qty: body.qty,
        };
        items.set(item.id, item);
        return Response.json(item);
      },
      PATCH: async (req) => {
        const cur = items.get(req.params.id);
        if (!cur) return new Response("Not Found", { status: 404 });
        const body = await readBody(req);
        if (body instanceof Response) return body;
        if (body.name !== undefined && !isName(body.name)) {
          return Response.json({ error: "name must be a non-empty string" }, { status: 400 });
        }
        if (body.qty !== undefined && !isQty(body.qty)) {
          return Response.json({ error: "qty must be an integer >= 0" }, { status: 400 });
        }
        // 보낸 필드만 덮어쓰고 나머지는 기존 값 그대로
        const next: Item = {
          ...cur,
          ...(body.name !== undefined ? { name: (body.name as string).trim() } : {}),
          ...(body.qty !== undefined ? { qty: body.qty as number } : {}),
        };
        items.set(next.id, next);
        return Response.json(next);
      },
      DELETE: (req) => {
        if (!items.delete(req.params.id)) {
          return new Response("Not Found", { status: 404 });
        }
        return new Response(null, { status: 204 });
      },
    },
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`37 crud → ${server.url}`);
}

// ========== [38] 38_sqlite.ts ==========
// ★ RELATED — official sample "PostgreSQL" uses Bun.sql, the newer API for Postgres/MySQL/SQLite: [65].
// Level: Intermediate. REST over bun:sqlite.
// bun:sqlite is SQLite compiled into Bun with a synchronous API. db.query()
// compiles SQL once and caches the prepared statement. `?` placeholders
// bind values safely: user input is never pasted into SQL text.
{
// 38. SQLite REST — bun:sqlite (내장, npm 패키지 아님)
// 실행: bun --hot 38_sqlite.ts
// 확인:
//   curl http://localhost:3038/api/posts
//   curl -X POST http://localhost:3038/api/posts \
//     -H 'Content-Type: application/json' \
//     -d '{"title":"hello","content":"world"}'
//   curl http://localhost:3038/api/posts/<id>

const { Database } = await import("bun:sqlite");

// Give this example a separate directory for its files. A compiled binary
// writes under cwd because /$bunfs/root and ~BUN are read-only.
const compiled = import.meta.dir.startsWith("/$bunfs") || import.meta.dir.includes("~BUN");
const scriptDirectory = compiled ? process.cwd() : import.meta.dir;
const BASE_DIR = `${scriptDirectory}/_allblue_example_data/38_sqlite`;

const dbPath = `${BASE_DIR}/_data/posts.db`;
await Bun.write(`${BASE_DIR}/_data/.keep`, "");

// The database under 38_sqlite/_data/posts.db persists across runs.
// For concurrent readers run db.exec("PRAGMA journal_mode = WAL") once.
// ISO-8601 strings sort correctly as text, so ORDER BY created_at works.
const db = new Database(dbPath);
db.exec(`
    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `);

const listPosts = db.query("SELECT * FROM posts ORDER BY created_at DESC");
const getPost = db.query("SELECT * FROM posts WHERE id = ?");
const insertPost = db.query(
  `INSERT INTO posts (id, title, content, created_at) VALUES (?, ?, ?, ?)`,
);
const deletePost = db.query("DELETE FROM posts WHERE id = ?");

const server = Bun.serve({
  port: 3038,
  routes: {
    "/api/posts": {
      // all()은 행 배열, get()은 첫 행 하나(없으면 null)
      GET: () => Response.json(listPosts.all()),
      POST: async (req) => {
        const body = (await req.json()) as { title?: string; content?: string };
        if (!body.title?.trim() || !body.content?.trim()) {
          return Response.json(
            { error: "title and content required" },
            { status: 400 },
          );
        }
        const id = crypto.randomUUID();
        const created_at = new Date().toISOString();
        insertPost.run(id, body.title.trim(), body.content.trim(), created_at);
        return Response.json(
          { id, title: body.title.trim(), content: body.content.trim(), created_at },
          { status: 201 },
        );
      },
    },
    "/api/posts/:id": {
      GET: (req) => {
        const post = getPost.get(req.params.id);
        if (!post) return new Response("Not Found", { status: 404 });
        return Response.json(post);
      },
      DELETE: (req) => {
        const r = deletePost.run(req.params.id);
        // changes는 실제로 바뀐 행 수. 0이면 그런 id가 없었다는 뜻
        if (r.changes === 0) return new Response("Not Found", { status: 404 });
        return new Response(null, { status: 204 });
      },
    },
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
  error(err) {
    console.error(err);
    return new Response("Internal Server Error", { status: 500 });
  },
});

console.log(`38 sqlite → ${server.url} (db: ${dbPath})`);
}

// ========== [39] 39_sqlite_354.ts ==========
// NEW in Bun 1.4.5 edition.
{

const { Database } = await import("bun:sqlite");
const { existsSync } = await import("node:fs");

// UPDATED (SQLite 3.54): Bun bundles SQLite 3.54.1 on Linux and Windows, but
// on macOS it links the SYSTEM libsqlite3, which is older and cannot be
// upgraded. Database.setCustomSQLite(path) points bun:sqlite AND node:sqlite
// at another libsqlite3 instead; it must run before the first database is
// opened. On macOS the Homebrew
// build is used when it is installed (`brew install sqlite`, keg-only, so
// it does not replace the system one):
//   BUN_SQLITE_LIB=/path/libsqlite3.dylib   use this library
//   BUN_SQLITE_LIB=system                   keep the macOS system SQLite
// [25] and [39] show which SQLite ended up in use.
const SQLITE_LIB = (() => {
  const wanted = Bun.env.BUN_SQLITE_LIB;
  if (wanted === "system") return null;
  if (wanted) return wanted;
  if (process.platform !== "darwin") return null; // bundled 3.54.1 already
  // Apple Silicon, then Intel Homebrew prefixes.
  return ["/opt/homebrew/opt/sqlite/lib/libsqlite3.dylib", "/usr/local/opt/sqlite/lib/libsqlite3.dylib"].find((p) => existsSync(p)) ?? null;
})();
let SQLITE_SOURCE = process.platform === "darwin" ? "system libsqlite3 (macOS)" : "bundled with Bun";
if (SQLITE_LIB) {
  try {
    Database.setCustomSQLite(SQLITE_LIB);
    SQLITE_SOURCE = `custom: ${SQLITE_LIB}`;
  } catch (err) {
    console.warn(`custom SQLite ${SQLITE_LIB} not loaded, using ${SQLITE_SOURCE}: ${(err as Error).message}`);
  }
}

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

/**
 * Read a JSON body safely:
 *   415 if Content-Type is not JSON (so a form post is not misread),
 *   413 if bigger than `limit` (checked while the bytes ARRIVE: the body
 *       stream is read chunk by chunk and abandoned as soon as it is too big,
 *       so a 1 GB body costs `limit` bytes of memory, not 1 GB),
 *   400 if it is not valid JSON.
 * Compare with `await req.json()` in [05]/[37], which does none of this.
 */
async function readJsonCapped(req: Request, limit = 64 * 1024): Promise<unknown> {
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) {
    throw new HttpError(415, "send Content-Type: application/json");
  }
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limit) throw new HttpError(413, `body is larger than ${limit} bytes`);
  if (!req.body) throw new HttpError(400, "request has no body");
  const sink = new Bun.ArrayBufferSink(); // a growable native byte buffer
  sink.start({ asUint8Array: true });
  let total = 0;
  for await (const chunk of req.body) {
    total += chunk.byteLength;
    if (total > limit) throw new HttpError(413, `body is larger than ${limit} bytes`);
    sink.write(chunk);
  }
  try {
    return JSON.parse(new TextDecoder().decode(sink.end() as Uint8Array));
  } catch {
    throw new HttpError(400, "body is not valid JSON");
  }
}

// Level: Intermediate. SQLite 3.54: safe schema changes, and an authorizer
// for queries you did not write.
// Bun 1.4.5 updates its bundled SQLite from 3.53.4 to 3.54.1 (used by both
// bun:sqlite and node:sqlite). Two 3.54 changes can break existing code:
//  1. ALTER TABLE can no longer ADD, RENAME or DROP a column named rowid,
//     oid or _rowid_. Every ordinary table has a hidden 64-bit row id
//     reachable under those three names; a real column with that name
//     hides it, which is a classic source of bugs. What to do: never use
//     those names, declare `id INTEGER PRIMARY KEY` (it BECOMES the row
//     id), and check column names before ALTER TABLE, so the API answers
//     the same 422 on every SQLite version (POST /columns). GET / tries the
//     raw ALTER TABLE and shows what this SQLite really does.
//  2. The authorizer is now also asked about functions used in DEFAULT
//     expressions, such as `created TEXT DEFAULT (datetime('now'))`. An
//     allow-list that forgot datetime makes an INSERT fail where it used
//     to work (GET /authorizer).
// On macOS Bun uses the SYSTEM SQLite unless the local SQLITE_LIB selection
// switched to Homebrew's, so these rules apply there only when the library
// in use is 3.54 or newer. Every answer includes the version.
//
// What an authorizer is: while SQLite COMPILES a statement it calls
// fn(action, arg1, arg2, dbName, trigger) for every operation it is about
// to do (SELECT, READ table.column, FUNCTION name, INSERT, DELETE ...).
// Returning constants.SQLITE_DENY makes prepare() throw "not authorized".
// That makes it the right guard when users may send their own SELECT (a
// report builder): allow SELECT, reading the allowed tables and a short
// list of functions, deny everything else, including recursive CTEs that
// could loop forever. It is a second wall, not a replacement for a
// read-only database file and a row limit.
// bun:sqlite has no authorizer; node:sqlite (Node's API, built into Bun
// too) has db.setAuthorizer(fn). This example uses both.
// Try:
//   curl localhost:3039/
//   curl -X POST localhost:3039/columns -H 'Content-Type: application/json' -d '{"name":"rowid"}'
//   curl -X POST localhost:3039/columns -H 'Content-Type: application/json' -d '{"name":"note"}'
//   curl -X POST localhost:3039/report -H 'Content-Type: application/json' \
//     -d '{"sql":"SELECT name, upper(name) AS shout, price FROM products"}'
//   curl -X POST localhost:3039/report -H 'Content-Type: application/json' -d '{"sql":"SELECT * FROM users"}'
//   curl -X POST localhost:3039/report -H 'Content-Type: application/json' -d '{"sql":"DELETE FROM products"}'
//   curl localhost:3039/authorizer

const { DatabaseSync, constants: SQ } = await import("node:sqlite");
const RESERVED = new Set(["rowid", "oid", "_rowid_"]);
const SEED: [string, number][] = [["apple", 3], ["bread", 5], ["cheese", 9]];

// --- 1. bun:sqlite: the schema we change through the API -----------------
const db = new Database(":memory:");
db.exec("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT NOT NULL, price INTEGER NOT NULL)");
const insertProduct = db.query("INSERT INTO products (name, price) VALUES (?, ?)");
for (const [name, price] of SEED) insertProduct.run(name, price);
const sqliteVersion = (db.query("SELECT sqlite_version() AS v").get() as { v: string }).v;
const rules354 = Bun.semver.satisfies(sqliteVersion, ">=3.54.0");
// PRAGMA table_info: 테이블의 컬럼 목록을 돌려주는 SQLite 명령
const columns = () => (db.query("PRAGMA table_info(products)").all() as { name: string }[]).map((c) => c.name);

// What THIS SQLite does with the raw statement, on a scratch table.
function rawAlter(): { refused: boolean; error: string | null } {
  const scratch = new Database(":memory:");
  try {
    scratch.exec("CREATE TABLE t (a TEXT)");
    scratch.exec("ALTER TABLE t ADD COLUMN rowid TEXT");
    return { refused: false, error: null };
  } catch (err) {
    return { refused: true, error: (err as Error).message };
  } finally {
    scratch.close();
  }
}

// --- 2. node:sqlite: a report database guarded by an authorizer ----------
const reports = new DatabaseSync(":memory:");
reports.exec(`
    CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT NOT NULL, price INTEGER NOT NULL);
    CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT NOT NULL, password_hash TEXT NOT NULL);
    INSERT INTO users (email, password_hash) VALUES ('ada@example.com', '$argon2id$not-for-you');
  `);
const seedReports = reports.prepare("INSERT INTO products (name, price) VALUES (?, ?)");
for (const [name, price] of SEED) seedReports.run(name, price);
// Set the authorizer AFTER the setup above: it applies to every later
// prepare() on this connection, including our own.
const READABLE = new Set(["products"]);
const FUNCTIONS = new Set(["upper", "lower", "length", "round", "abs", "count", "sum", "avg", "min", "max", "coalesce"]);
reports.setAuthorizer((action: number, arg1: string | null, arg2: string | null) => {
  switch (action) {
    case SQ.SQLITE_SELECT:
      return SQ.SQLITE_OK;
    case SQ.SQLITE_READ: // arg1 = table, arg2 = column
      return arg1 !== null && READABLE.has(arg1) ? SQ.SQLITE_OK : SQ.SQLITE_DENY;
    case SQ.SQLITE_FUNCTION: // arg2 = function name
      return arg2 !== null && FUNCTIONS.has(arg2.toLowerCase()) ? SQ.SQLITE_OK : SQ.SQLITE_DENY;
    default: // INSERT, UPDATE, DELETE, PRAGMA, ATTACH, RECURSIVE, ...
      return SQ.SQLITE_DENY;
  }
});

const server = Bun.serve({
  port: 3039,
  routes: {
    "/": () =>
      Response.json({
        sqlite: sqliteVersion,
        source: SQLITE_SOURCE,
        rules354,
        rawAlterAddRowid: rawAlter(), // refused: true on 3.54+
        columns: columns(),
      }),
    "/columns": {
      GET: () => Response.json({ columns: columns() }),
      POST: async (req) => {
        const body = (await readJsonCapped(req, 1024)) as { name?: unknown };
        const name = typeof body.name === "string" ? body.name : "";
        // An identifier cannot be a ? placeholder, so it must be checked
        // against a strict pattern before it goes into the SQL text.
        if (!/^[A-Za-z_][A-Za-z0-9_]{0,30}$/.test(name)) throw new HttpError(422, "name: letters, digits and _, max 31 characters");
        if (RESERVED.has(name.toLowerCase())) {
          throw new HttpError(422, `"${name}" is reserved: it would hide the table's row id (SQLite 3.54+ refuses it anyway)`);
        }
        const existing = columns();
        if (existing.some((c) => c.toLowerCase() === name.toLowerCase())) throw new HttpError(409, `column "${name}" already exists`);
        if (existing.length >= 16) throw new HttpError(409, "this demo table is full (16 columns): restart allblue.ts");
        // 위에서 이름을 검사했으니 SQL 문자열에 직접 넣어도 된다
        db.exec(`ALTER TABLE products ADD COLUMN "${name}" TEXT`);
        return Response.json({ added: name, columns: columns() }, { status: 201 });
      },
    },
    "/report": {
      POST: async (req) => {
        const body = (await readJsonCapped(req, 4096)) as { sql?: unknown };
        if (typeof body.sql !== "string" || body.sql.length > 1000) throw new HttpError(422, "sql: a string of at most 1000 characters");
        let stmt;
        try {
          stmt = reports.prepare(body.sql); // the authorizer runs HERE
        } catch (err) {
          // A denied READ fails with errcode 23 (SQLITE_AUTH, "access to
          // users.email is prohibited"); a denied FUNCTION or statement
          // with errcode 1 and "not authorized". Both are the user's
          // fault, but a 403, not a syntax error.
          const { message, errcode } = err as Error & { errcode?: number };
          const denied = errcode === 23 || /not authorized|prohibited/.test(message);
          throw new HttpError(denied ? 403 : 400, message);
        }
        const rows = stmt.all().slice(0, 100); // and a row limit on top
        return Response.json({ rows, count: rows.length });
      },
    },
    "/authorizer": () => {
      // Change 2: is datetime() in a DEFAULT expression shown to the authorizer?
      const scratch = new DatabaseSync(":memory:");
      scratch.exec("CREATE TABLE events (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, created TEXT NOT NULL DEFAULT (datetime('now')))");
      const nodeSqlite = (scratch.prepare("SELECT sqlite_version() AS v").get() as { v: string }).v;
      const asked: string[] = [];
      scratch.setAuthorizer((action: number, _arg1: string | null, arg2: string | null) => {
        if (action !== SQ.SQLITE_FUNCTION) return SQ.SQLITE_OK;
        asked.push(String(arg2));
        return arg2 === "datetime" ? SQ.SQLITE_DENY : SQ.SQLITE_OK; // an allow-list that forgot datetime
      });
      let insert = "ok";
      try {
        scratch.prepare("INSERT INTO events (kind) VALUES (?)").run("signup"); // no function in OUR SQL
      } catch (err) {
        insert = `denied: ${(err as Error).message}`;
      }
      scratch.close();
      const is354 = Bun.semver.satisfies(nodeSqlite, ">=3.54.0");
      return Response.json({
        sqlite: nodeSqlite,
        rules354: is354,
        functionsAsked: asked,
        insert,
        why: is354
          ? "SQLite 3.54+ asks the authorizer about datetime() in the DEFAULT, so this allow-list blocks the INSERT"
          : "before SQLite 3.54 functions in DEFAULT expressions skip the authorizer, so the INSERT works",
      });
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`39 sqlite_354 → ${server.url}  (SQLite ${sqliteVersion}${rules354 ? "" : ", 3.54 rules not active"})`);
// To stop only this example from code, use this sequence:
//   await server.stop(); // let in-flight requests finish first
//   db.close();
//   reports.close();
}

// ========== [40] 40_sqlite_statement.ts ==========
// ◇ Bun 1.5.0 edition. Level: Intermediate.
// A prepared statement holds native memory until it is collected. close()
// releases it now. The cast only adds the method to the Node type.
{
// 40. node:sqlite 문장 해제
// 확인: curl http://localhost:3040/

  const { DatabaseSync } = await import("node:sqlite");
  const server = Bun.serve({
    port: 3040,
    fetch() {
      const db = new DatabaseSync(":memory:");
      try {
        const statement = db.prepare("SELECT ? + ? AS total") as ReturnType<typeof db.prepare> & { close(): void };
        const row = statement.get(12, 30);
        statement.close();
        return Response.json({ total: row?.total, statementClosed: true });
      } finally {
        db.close();
      }
    },
  });

console.log(`40 sqlite_statement → ${server.url}`);
}

// ========== [41] 41_sqlite_functions.ts ==========
// ◇ Bun 1.5.0 edition. Level: Intermediate.
// db.function(name, fn) makes a JavaScript function callable from SQL,
// db.aggregate(name, { start, step, result }) an aggregate like SUM, and
// assigning db.onInsert = fn runs fn for every inserted row (onUpdate and
// onDelete likewise).
{
// 41. bun:sqlite 사용자 함수 · 집계 · 변경 훅
// 확인: curl http://localhost:3041/

  const { Database } = await import("bun:sqlite");
  const server = Bun.serve({
    port: 3041,
    fetch() {
      const db = new Database(":memory:");
      try {
        db.run("CREATE TABLE items (name TEXT, price INTEGER)");
        let inserted = 0;
        db.onInsert = () => { inserted++; };
        db.function("with_tax", (price: number) => Math.round(price * 1.1));
        db.aggregate("joined", {
          start: () => [] as string[],
          step: (names: string[], name: string) => [...names, name],
          result: (names: string[]) => names.join("+"),
        });
        db.run("INSERT INTO items VALUES ('pen', 1000), ('cup', 5000)");
        const rows = db.query("SELECT name, with_tax(price) AS total FROM items").all();
        const all = db.query("SELECT joined(name) AS names FROM items").get();
        return Response.json({ inserted, rows, all });
      } finally {
        db.close();
      }
    },
  });

console.log(`41 sqlite_functions → ${server.url}`);
}

// ========== [42] 42_metrics.ts ==========
// Level: Intermediate. Server introspection.
// pendingRequests / pendingWebSockets / subscriberCount() are live counters
// kept by the native server; cheap enough for a /metrics endpoint.
{
// 42. 메트릭 · requestIP · Server API
// 실행: bun --hot 42_metrics.ts
// 확인:
//   curl http://localhost:3042/whoami
//   curl http://localhost:3042/metrics

const server = Bun.serve({
  port: 3042,
  routes: {
    "/": () =>
      new Response("GET /whoami | GET /metrics | WS /ws (메트릭용)\n"),
    "/whoami": (req, srv) => {
      // This is the TCP peer. Behind a reverse proxy it is the proxy's address;
      // read X-Forwarded-For only when the request really came from your proxy.
      const ip = srv.requestIP(req);
      return Response.json({
        ip: ip?.address ?? null,
        family: ip?.family ?? null,
        port: ip?.port ?? null,
      });
    },
    "/metrics": (_req, srv) =>
      Response.json({
        // 지금 처리 중인 요청 수 (이 요청 자신도 포함)
        pendingRequests: srv.pendingRequests,
        pendingWebSockets: srv.pendingWebSockets,
        hostname: srv.hostname,
        port: srv.port,
        url: String(srv.url),
        topicDemo: srv.subscriberCount("demo"),
      }),
  },
  fetch(req, srv) {
    const url = new URL(req.url);
    if (url.pathname === "/ws") {
      if (srv.upgrade(req)) return undefined as never;
      return new Response("Upgrade failed", { status: 400 });
    }
    return new Response("Not Found", { status: 404 });
  },
  websocket: {
    open(ws) {
      ws.subscribe("demo");
    },
    // 메시지는 안 쓰지만 message 핸들러는 꼭 있어야 한다
    message() {},
    close(ws) {
      ws.unsubscribe("demo");
    },
  },
});

console.log(`42 metrics → ${server.url}`);
}

// ========== [43] 43_ratelimit.ts ==========
// Level: Intermediate. Fixed-window rate limiting.
// Each IP gets LIMIT requests per WINDOW_MS; then 429 + Retry-After.
{
// 43. Rate limit — IP 기준 고정 윈도우 (인메모리)
// 실행: bun --hot 43_ratelimit.ts
// 확인: for i in $(seq 1 8); do curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3043/; done
//       (LIMIT=5 → 앞 5개는 200, 이후 429)

// FIXED (was: entries were never removed, so memory grew with every
// distinct IP). Expired entries are now swept at most once per window,
// lazily, inside rateLimit(): no timer needed.
// A fixed window still allows a burst of 2 x LIMIT across a window
// boundary; a token bucket ([94]) smooths that. State is per process.

const hits = new Map<string, { count: number; resetAt: number }>();
const LIMIT = 5;
const WINDOW_MS = 10_000;
let nextSweep = Date.now() + WINDOW_MS;

function rateLimit(ip: string): { ok: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  if (now >= nextSweep) {
    for (const [key, r] of hits) if (now > r.resetAt) hits.delete(key);
    nextSweep = now + WINDOW_MS;
  }
  let rec = hits.get(ip);
  // 처음 온 IP거나 창이 지났으면 카운트를 0부터 다시
  if (!rec || now > rec.resetAt) {
    rec = { count: 0, resetAt: now + WINDOW_MS };
    hits.set(ip, rec);
  }
  if (rec.count >= LIMIT) {
    return { ok: false, remaining: 0, resetAt: rec.resetAt };
  }
  rec.count++;
  return {
    ok: true,
    remaining: LIMIT - rec.count,
    resetAt: rec.resetAt,
  };
}

const server = Bun.serve({
  port: 3043,
  fetch(req, srv) {
    const ip = srv.requestIP(req)?.address ?? "unknown";
    const { ok, remaining, resetAt } = rateLimit(ip);
    // Retry-After: 몇 초 뒤에 다시 오라는 값 (초 단위)
    const retryAfter = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));

    if (!ok) {
      return new Response("Too Many Requests", {
        status: 429,
        headers: {
          "Retry-After": String(retryAfter),
          "X-RateLimit-Limit": String(LIMIT),
          "X-RateLimit-Remaining": "0",
        },
      });
    }

    return Response.json(
      { ok: true, ip, remaining },
      {
        headers: {
          "X-RateLimit-Limit": String(LIMIT),
          "X-RateLimit-Remaining": String(remaining),
        },
      },
    );
  },
});

console.log(`43 ratelimit → ${server.url} (limit ${LIMIT}/${WINDOW_MS}ms)`);
}

// ========== [44] 44_graceful.ts ==========
// Level: Intermediate. Graceful shutdown.
// server.stop() stops accepting connections and resolves when in-flight
// requests are done; server.stop(true) cuts them off.
{

// 44. Graceful shutdown — stop just this example
// 실행: bun 44_graceful.ts
// 확인:
//   터미널1: bun 44_graceful.ts
//   터미널2: curl http://localhost:3044/slow   # 0.8초 걸리는 요청
//   터미널3: curl -X POST http://localhost:3044/shutdown

const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 3044,
  routes: {
    "/": () => new Response("Start GET /slow, then POST /shutdown to drain this listener."),
    "/shutdown": {
      POST: () => {
        // Stop accepting new connections and let the active requests finish.
        // Awaiting stop() here would also wait for this very response.
        void server.stop();
        return new Response("Draining");
      },
    },
    "/slow": async () => {
      await Bun.sleep(800);
      return Response.json({ done: true, at: Date.now() });
    },
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
});

// A signal handler in a one-server app can use the same server.stop() call.
// Pass true to cut off in-flight requests instead of waiting for them.
console.log(`44 graceful → ${server.url} (POST /shutdown)`);
}

// ========== [45] 45_range.ts ==========
// Level: Intermediate. Range requests by hand.
// Verified on 1.4.4: new Response(Bun.file(path)) already answers Range
// requests with 206 by itself. This manual version exists to show how it
// works: parse "bytes=start-end", slice the file lazily with
// file.slice(start, end), answer 206 + Content-Range, or 416 when invalid.
{
// 45. Range 요청 — Bun.file.slice (부분 다운로드 / 미디어 seek)
// 실행: bun --hot 45_range.ts
// 확인:
//   curl -i http://localhost:3045/file
//   curl -i -H 'Range: bytes=0-11' http://localhost:3045/file
//   curl -i -H 'Range: bytes=12-' http://localhost:3045/file

// Give this example a separate directory for its files. A compiled binary
// writes under cwd because /$bunfs/root and ~BUN are read-only.
const compiled = import.meta.dir.startsWith("/$bunfs") || import.meta.dir.includes("~BUN");
const scriptDirectory = compiled ? process.cwd() : import.meta.dir;
const BASE_DIR = `${scriptDirectory}/_allblue_example_data/45_range`;

const FILE = `${BASE_DIR}/_data/range-demo.txt`;
await Bun.write(
  FILE,
  "Hello Range!\nSecond line here.\nThird line end.\n",
);

const server = Bun.serve({
  port: 3045,
  routes: {
    "/": () =>
      new Response(
        "GET /file  (전체)\nGET /file  + Header Range: bytes=0-11\n",
      ),
    "/file": async (req) => {
      const file = Bun.file(FILE);
      const size = file.size;
      const range = req.headers.get("Range");

      if (!range) {
        return new Response(file, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Accept-Ranges": "bytes",
            "Content-Length": String(size),
          },
        });
      }

      // bytes=start-end | bytes=start- | bytes=-suffix
      // Multi-range requests ("bytes=0-1,5-6") are not supported: "1,5" becomes
      // NaN and the answer is 416.
      const raw = range.split("=").at(-1) ?? "0-";
      const [a, b] = raw.split("-");
      let start: number;
      let end: number;

      if (a === "") {
        // bytes=-N → 끝에서 N바이트
        const suffix = Number(b);
        start = Math.max(0, size - suffix);
        end = size;
      } else {
        start = Number(a);
        end = b === "" || b == null ? size : Number(b) + 1; // end inclusive → slice exclusive
      }

      if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        start < 0 ||
        start >= size ||
        end <= start
      ) {
        return new Response("Range Not Satisfiable", {
          status: 416,
          headers: { "Content-Range": `bytes */${size}` },
        });
      }

      end = Math.min(end, size);
      // slice는 바로 읽지 않는다. 보낼 때 그 구간만 디스크에서 읽는다
      const slice = file.slice(start, end);

      return new Response(slice, {
        status: 206,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Accept-Ranges": "bytes",
          // Content-Range의 끝 값은 포함 범위라 1을 뺀다
          "Content-Range": `bytes ${start}-${end - 1}/${size}`,
          "Content-Length": String(end - start),
        },
      });
    },
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`45 range → ${server.url}`);
}

// ========== [46] 46_session.ts ==========
// Level: Intermediate. Cookie sessions.
// The cookie holds only a random id; the data stays on the server.
{
// 46. 쿠키 세션 — 로그인 쿠키로 보호 라우트
// 실행: bun --hot 46_session.ts
// 확인:
//   curl -i -c /tmp/s.txt -b /tmp/s.txt -X POST http://localhost:3046/login \
//     -H 'Content-Type: application/json' -d '{"user":"ada"}'
//   curl -i -c /tmp/s.txt -b /tmp/s.txt http://localhost:3046/me
//   curl -i -c /tmp/s.txt -b /tmp/s.txt -X POST http://localhost:3046/logout
//   curl -i -c /tmp/s.txt -b /tmp/s.txt http://localhost:3046/me

type Session = { user: string; createdAt: number };

// In memory: lost on restart and never expired on the server (maxAge only
// tells the browser). Check createdAt on every request. Add secure: true
// when served over HTTPS. A new sid on every login (done below) prevents
// session fixation.
const sessions = new Map<string, Session>();
const SESSION_TTL_MS = 60 * 60 * 1000;

const server = Bun.serve({
  port: 3046,
  routes: {
    "/": () =>
      new Response(
        "POST /login {user} → POST /logout → GET /me (세션 필요)\n",
      ),
    "/login": {
      POST: async (req) => {
        const body = (await req.json()) as { user?: string };
        if (!body.user?.trim()) {
          return Response.json({ error: "user required" }, { status: 400 });
        }
        const sid = crypto.randomUUID();
        sessions.set(sid, { user: body.user.trim(), createdAt: Date.now() });
        req.cookies.set("sid", sid, {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60,
        });
        return Response.json({ ok: true, user: body.user.trim() });
      },
    },
    "/logout": {
      POST: (req) => {
        const sid = req.cookies.get("sid");
        if (sid) sessions.delete(sid);
        req.cookies.delete("sid", { path: "/" });
        return Response.json({ ok: true });
      },
    },
    "/me": (req) => {
      const sid = req.cookies.get("sid");
      let session = sid ? sessions.get(sid) : undefined;
      // FIXED: sessions now expire on the SERVER after 1 hour too (the
      // cookie's maxAge only asks the browser to forget it; a copied cookie
      // would otherwise work forever).
      if (session && Date.now() - session.createdAt > SESSION_TTL_MS) {
        sessions.delete(sid!);
        session = undefined;
      }
      if (!session) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
      }
      return Response.json({ user: session.user, sid });
    },
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`46 session → ${server.url}`);
}

// ========== [47] 47_validation.ts ==========
{
// Level: Intermediate. Validating JSON input properly.
// Status codes that tell the client exactly what went wrong:
//   415 wrong Content-Type   413 body too big   400 not parseable JSON
//   422 parsed, but the VALUES are wrong
// The 422 lists EVERY problem at once ({field, message}), so a form can
// show all errors in one round trip. Unknown fields are errors too: a
// typo like "emial" silently ignored is a bug that hides.
// The validator returns a fully typed object, so code after it never
// touches `unknown` data again.
// Try:
//   curl -X POST localhost:3047/api/signup -H 'Content-Type: application/json' -d '{"email":"x","age":-1,"emial":1}'
//   curl -X POST localhost:3047/api/signup -H 'Content-Type: application/json' -d '{"email":"a@b.co","name":"Ada","age":36}'

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

/**
 * Read a JSON body safely:
 *   415 if Content-Type is not JSON (so a form post is not misread),
 *   413 if bigger than `limit` (checked while the bytes ARRIVE: the body
 *       stream is read chunk by chunk and abandoned as soon as it is too big,
 *       so a 1 GB body costs `limit` bytes of memory, not 1 GB),
 *   400 if it is not valid JSON.
 * Compare with `await req.json()` in [05]/[37], which does none of this.
 */
async function readJsonCapped(req: Request, limit = 64 * 1024): Promise<unknown> {
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) {
    throw new HttpError(415, "send Content-Type: application/json");
  }
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limit) throw new HttpError(413, `body is larger than ${limit} bytes`);
  if (!req.body) throw new HttpError(400, "request has no body");
  const sink = new Bun.ArrayBufferSink(); // a growable native byte buffer
  sink.start({ asUint8Array: true });
  let total = 0;
  for await (const chunk of req.body) {
    total += chunk.byteLength;
    if (total > limit) throw new HttpError(413, `body is larger than ${limit} bytes`);
    sink.write(chunk);
  }
  try {
    return JSON.parse(new TextDecoder().decode(sink.end() as Uint8Array));
  } catch {
    throw new HttpError(400, "body is not valid JSON");
  }
}

type Signup = { email: string; name: string; age: number; tags: string[]; newsletter: boolean };

function validateSignup(input: unknown): Signup {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new HttpError(422, "validation failed", [{ field: "", message: "body must be a JSON object" }]);
  }
  const o = input as Record<string, unknown>;
  const errors: Array<{ field: string; message: string }> = [];
  const allowed = ["email", "name", "age", "tags", "newsletter"];
  for (const k of Object.keys(o)) if (!allowed.includes(k)) errors.push({ field: k, message: "unknown field" });

  if (typeof o.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.email)) errors.push({ field: "email", message: "a valid e-mail address" });
  if (typeof o.name !== "string" || !o.name.trim() || o.name.length > 50) errors.push({ field: "name", message: "1..50 characters" });
  if (!Number.isInteger(o.age) || (o.age as number) < 0 || (o.age as number) > 150) errors.push({ field: "age", message: "integer 0..150" });
  if (o.tags !== undefined && (!Array.isArray(o.tags) || o.tags.length > 5 || !o.tags.every((t) => typeof t === "string" && /^[a-z0-9-]{1,20}$/.test(t)))) {
    errors.push({ field: "tags", message: "up to 5 tags matching [a-z0-9-]{1,20}" });
  }
  if (o.newsletter !== undefined && typeof o.newsletter !== "boolean") errors.push({ field: "newsletter", message: "true or false" });
  if (errors.length) throw new HttpError(422, "validation failed", errors);

  return {
    email: (o.email as string).toLowerCase(),
    name: (o.name as string).trim(),
    age: o.age as number,
    tags: [...new Set((o.tags as string[] | undefined) ?? [])], // Set removes duplicates
    newsletter: (o.newsletter as boolean | undefined) ?? false,
  };
}

const server = Bun.serve({
  port: 3047,
  routes: {
    "/api/signup": {
      POST: async (req) => {
        const signup = validateSignup(await readJsonCapped(req, 16 * 1024));
        return Response.json({ created: signup }, { status: 201 });
      },
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`47 validation → ${server.url}`);
}

// ========== [48] 48_rest_paging_ifmatch.ts ==========
{
// Level: Intermediate. A REST API with the three things real APIs need.
// 1. LOCATION on create: POST answers 201 with "Location: /api/notes/7",
//    the URL of the new item.
// 2. CURSOR PAGINATION: GET /api/notes?limit=2&cursor=<last id seen>
//    returns { items, nextCursor }; nextCursor is null on the last page.
//    Unlike OFFSET, the database jumps straight to the cursor via the
//    primary key, and rows inserted meanwhile do not shift pages. We
//    fetch limit + 1 rows: if the extra row exists, there is a next page.
// 3. OPTIMISTIC CONCURRENCY: every note has a version, sent as its ETag.
//    PATCH with "If-Match: \"3\"" succeeds only if the note is still
//    version 3; otherwise 412 Precondition Failed. This prevents "lost
//    updates" (two editors silently overwriting each other). The check is
//    inside the SQL UPDATE (WHERE version = ?), so it is atomic.
// SQLite runs in ":memory:" here, so data resets on restart. RETURNING *
// gives back the written row in the same statement.
// Try:
//   curl 'localhost:3048/api/notes?limit=2'
//   curl -i -X PATCH localhost:3048/api/notes/1 -H 'Content-Type: application/json' -H 'If-Match: "1"' -d '{"text":"edited"}'
//   (run it twice: the second time you get 412)

const { Database } = await import("bun:sqlite");

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

/**
 * Read a JSON body safely:
 *   415 if Content-Type is not JSON (so a form post is not misread),
 *   413 if bigger than `limit` (checked while the bytes ARRIVE: the body
 *       stream is read chunk by chunk and abandoned as soon as it is too big,
 *       so a 1 GB body costs `limit` bytes of memory, not 1 GB),
 *   400 if it is not valid JSON.
 * Compare with `await req.json()` in [05]/[37], which does none of this.
 */
async function readJsonCapped(req: Request, limit = 64 * 1024): Promise<unknown> {
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) {
    throw new HttpError(415, "send Content-Type: application/json");
  }
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limit) throw new HttpError(413, `body is larger than ${limit} bytes`);
  if (!req.body) throw new HttpError(400, "request has no body");
  const sink = new Bun.ArrayBufferSink(); // a growable native byte buffer
  sink.start({ asUint8Array: true });
  let total = 0;
  for await (const chunk of req.body) {
    total += chunk.byteLength;
    if (total > limit) throw new HttpError(413, `body is larger than ${limit} bytes`);
    sink.write(chunk);
  }
  try {
    return JSON.parse(new TextDecoder().decode(sink.end() as Uint8Array));
  } catch {
    throw new HttpError(400, "body is not valid JSON");
  }
}

/** Read a query parameter. */
const qp = (req: Request, name: string) => new URL(req.url).searchParams.get(name);

type NoteRow = { id: number; text: string; tags: string; version: number; updated_at: string };
const db = new Database(":memory:", { strict: true }); // strict: bind { id } instead of { $id }
// 끝의 STRICT: 컬럼 타입과 안 맞는 값을 넣으면 에러를 낸다
db.run(`CREATE TABLE notes (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, tags TEXT NOT NULL, version INTEGER NOT NULL, updated_at TEXT NOT NULL) STRICT`);
const q = {
  // 제네릭 첫째는 결과 행 타입, 둘째는 바인딩할 파라미터 타입
  insert: db.query<NoteRow, { text: string; tags: string; now: string }>(
    `INSERT INTO notes (text, tags, version, updated_at) VALUES ($text, $tags, 1, $now) RETURNING *`,
  ),
  get: db.query<NoteRow, { id: number }>(`SELECT * FROM notes WHERE id = $id`),
  page: db.query<NoteRow, { cursor: number; limit: number; tag: string | null }>(
    // json_each() turns the tags JSON array into rows so we can filter by tag.
    `SELECT * FROM notes WHERE id > $cursor
         AND ($tag IS NULL OR EXISTS (SELECT 1 FROM json_each(notes.tags) WHERE value = $tag))
       ORDER BY id LIMIT $limit`,
  ),
  update: db.query<NoteRow, { id: number; version: number; text: string; tags: string; now: string }>(
    `UPDATE notes SET text = $text, tags = $tags, version = version + 1, updated_at = $now
       WHERE id = $id AND version = $version RETURNING *`,
  ),
  remove: db.query(`DELETE FROM notes WHERE id = $id`),
};
const toNote = (r: NoteRow) => ({ ...r, tags: JSON.parse(r.tags) as string[] });
const etagOf = (r: { version: number }) => `"${r.version}"`;
for (let i = 1; i <= 5; i++) q.insert.get({ text: `seed note ${i}`, tags: JSON.stringify(i % 2 ? ["odd"] : ["even"]), now: new Date().toISOString() });

function parseBody(input: unknown, create: boolean) {
  const o = (input && typeof input === "object" && !Array.isArray(input) ? input : null) as Record<string, unknown> | null;
  if (!o) throw new HttpError(422, "validation failed", [{ field: "", message: "JSON object expected" }]);
  const errors: Array<{ field: string; message: string }> = [];
  if ((create || o.text !== undefined) && (typeof o.text !== "string" || !o.text.trim())) errors.push({ field: "text", message: "non-empty string" });
  if (o.tags !== undefined && (!Array.isArray(o.tags) || !o.tags.every((t) => typeof t === "string"))) errors.push({ field: "tags", message: "array of strings" });
  if (errors.length) throw new HttpError(422, "validation failed", errors);
  return { text: o.text as string | undefined, tags: o.tags as string[] | undefined };
}
function idOf(raw: string): number {
  if (!/^\d{1,12}$/.test(raw)) throw new HttpError(400, "id must be a positive integer");
  return Number(raw);
}

const server = Bun.serve({
  port: 3048,
  routes: {
    "/api/notes": {
      GET: (req) => {
        // 이상한 값이 와도 1~100 사이로 잘라서 쓴다
        const limit = Math.min(100, Math.max(1, Number(qp(req, "limit")) || 20));
        const cursor = Math.max(0, Number(qp(req, "cursor")) || 0);
        const rows = q.page.all({ cursor, limit: limit + 1, tag: qp(req, "tag") });
        const items = rows.slice(0, limit).map(toNote);
        return Response.json({ items, nextCursor: rows.length > limit ? items.at(-1)!.id : null });
      },
      POST: async (req) => {
        const b = parseBody(await readJsonCapped(req), true);
        const row = q.insert.get({ text: b.text!.trim(), tags: JSON.stringify(b.tags ?? []), now: new Date().toISOString() })!;
        return Response.json(toNote(row), { status: 201, headers: { Location: `/api/notes/${row.id}`, ETag: etagOf(row) } });
      },
    },
    "/api/notes/:id": {
      GET: (req) => {
        const row = q.get.get({ id: idOf(req.params.id) });
        if (!row) throw new HttpError(404, "note not found");
        return Response.json(toNote(row), { headers: { ETag: etagOf(row) } });
      },
      PATCH: async (req) => {
        const id = idOf(req.params.id);
        const b = parseBody(await readJsonCapped(req), false);
        const cur = q.get.get({ id });
        if (!cur) throw new HttpError(404, "note not found");
        const ifMatch = req.headers.get("if-match");
        // If-Match가 없으면 지금 버전으로 치고 그냥 덮어쓴다
        const expected = ifMatch === null ? cur.version : Number(ifMatch.replaceAll('"', ""));
        const row = q.update.get({ id, version: expected, text: b.text?.trim() ?? cur.text, tags: b.tags ? JSON.stringify(b.tags) : cur.tags, now: new Date().toISOString() });
        // 업데이트된 행이 없다 = 그 사이 누가 먼저 고쳐서 버전이 바뀌었다
        if (!row) throw new HttpError(412, `note is now version ${cur.version}, you sent If-Match ${ifMatch}; GET it again`);
        return Response.json(toNote(row), { headers: { ETag: etagOf(row) } });
      },
      DELETE: (req) => {
        const r = q.remove.run({ id: idOf(req.params.id) });
        if (r.changes === 0) throw new HttpError(404, "note not found");
        return new Response(null, { status: 204 });
      },
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`48 rest_paging_ifmatch → ${server.url}`);
}

// ========== [49] 49_etag_304.ts ==========
{
// Level: Intermediate. Conditional GET: ETag / If-None-Match and
// Last-Modified / If-Modified-Since.
// The server labels a response with a fingerprint (ETag) and a date.
// A client that already has it asks "only if it changed":
//   If-None-Match: "<etag>"          -> 304 Not Modified, empty body
//   If-Modified-Since: <http date>   -> 304 if not modified since then
// ETag wins when both are sent (it is exact; dates have 1 s resolution).
// "Cache-Control: no-cache" does NOT mean "do not cache": it means
// "store it, but revalidate every time", which is exactly this dance.
// A 304 must still carry the ETag so the client can keep using it.
// Try:
//   curl -i localhost:3049/report             (note the ETag)
//   curl -i localhost:3049/report -H 'If-None-Match: "<etag>"'   -> 304
//   curl -X POST localhost:3049/report/bump    (changes the content)

/** SHA-256 as hex. Bun.CryptoHasher is native (BoringSSL) and incremental. */
const sha256hex = (data: string | Uint8Array) => new Bun.CryptoHasher("sha256").update(data).digest("hex");

let version = 1;
let body = "";
let etag = "";
let lastModified = new Date();
function rebuild() {
  body = JSON.stringify({ version, generatedAt: new Date().toISOString(), rows: Array.from({ length: 50 }, (_, i) => i * version) });
  etag = `"${sha256hex(body).slice(0, 16)}"`; // strong ETag: byte-exact content id
  lastModified = new Date(Math.floor(Date.now() / 1000) * 1000); // HTTP dates have no milliseconds
}
rebuild();

/** If-None-Match may hold a list ("a", "b") or "*", and weak tags (W/"a"). */
function matches(header: string | null): boolean {
  if (!header) return false;
  if (header.trim() === "*") return true;
  return header.split(",").some((t) => t.trim().replace(/^W\//, "") === etag);
}

const server = Bun.serve({
  port: 3049,
  routes: {
    "/report": (req) => {
      const headers = { ETag: etag, "Last-Modified": lastModified.toUTCString(), "Cache-Control": "no-cache" };
      const inm = req.headers.get("if-none-match");
      if (inm !== null) {
        if (matches(inm)) return new Response(null, { status: 304, headers });
      } else {
        const ims = Date.parse(req.headers.get("if-modified-since") ?? "");
        if (Number.isFinite(ims) && lastModified.getTime() <= ims) return new Response(null, { status: 304, headers });
      }
      return new Response(body, { headers: { ...headers, "Content-Type": "application/json" } });
    },
    "/report/bump": {
      POST: () => {
        version++;
        rebuild();
        return Response.json({ version, etag });
      },
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
});

console.log(`49 etag_304 → ${server.url}`);
}

// ========== [50] 50_ndjson_stream.ts ==========
{
// Level: Intermediate. Streaming a large result as NDJSON.
// Response.json(bigArray) builds the WHOLE string in memory before the
// first byte is sent. NDJSON (one JSON value per line) can be produced
// and consumed row by row: the client handles row 1 while row 2000 is
// still being read from the database.
//   stmt.iterate()  yields one row at a time (no big array)
//   pull()          is called only when the network wants more data
//                   (backpressure), 200 rows per chunk
// The statement is created with db.prepare() per export and finalized
// at the end: an unfinished iterator keeps its statement busy, so two
// exports sharing one cached statement would corrupt each other.
// Reading it: see [101] (Bun's JSONL.parseChunk) or:
//   curl -N localhost:3050/export.ndjson | head -3

const { Database } = await import("bun:sqlite");

type Ev = { id: number; kind: string; at: string };
const db = new Database(":memory:");
db.run(`CREATE TABLE events (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, at TEXT NOT NULL)`);
const ins = db.query(`INSERT INTO events (kind, at) VALUES (?, ?)`);
// A transaction makes 2000 inserts one commit instead of 2000.
// transaction()은 감싼 함수를 돌려준다. 끝의 ()가 실제 실행
db.transaction(() => {
  for (let i = 0; i < 2000; i++) ins.run(["login", "click", "logout"][i % 3]!, new Date(1_700_000_000_000 + i * 1000).toISOString());
})();

function exportStream(): Response {
  const stmt = db.prepare<Ev, []>(`SELECT * FROM events ORDER BY id`);
  const rows = stmt.iterate();
  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      let chunk = "";
      for (let i = 0; i < 200; i++) {
        const next = rows.next();
        if (next.done) {
          if (chunk) controller.enqueue(enc.encode(chunk));
          controller.close();
          stmt.finalize();
          return;
        }
        chunk += JSON.stringify(next.value) + "\n";
      }
      controller.enqueue(enc.encode(chunk));
    },
    cancel: () => stmt.finalize(), // client went away mid-export
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8" } });
}

const server = Bun.serve({
  port: 3050,
  routes: {
    "/export.ndjson": () => exportStream(),
    "/export.json": () => Response.json(db.query(`SELECT * FROM events ORDER BY id`).all()), // for comparison
    "/count": () => Response.json(db.query(`SELECT COUNT(*) AS n FROM events`).get()),
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
});

console.log(`50 ndjson_stream → ${server.url}`);
}

// ========== [51] 51_slow_flaky.ts ==========
{

/** Read a query parameter. */
const qp = (req: Request, name: string) => new URL(req.url).searchParams.get(name);

// Level: Intermediate. Endpoints that misbehave on purpose, so clients
// can practice timeouts, cancellation and retries (see also the client patterns in [101]).
// GET /slow?ms=2000
//   Answers after ms. req.signal is an AbortSignal that Bun fires when
//   the CLIENT disconnects (aborted, timed out, closed). Listening to it
//   lets the server stop work nobody will receive. Verified on 1.4.4.
//   /stats.aborted counts how often that happened.
// GET /flaky?key=abc&fail=2
//   The first `fail` calls with that key answer 503 + Retry-After, then
//   200. 503 means "temporary, try again later". The key map is capped
//   so it cannot be used to fill memory.
// Try:
//   curl -m 1 'localhost:3051/slow?ms=3000'; curl localhost:3051/stats
//   for i in 1 2 3; do curl -s 'localhost:3051/flaky?key=k&fail=2'; echo; done

const stats = { slow: 0, aborted: 0, flaky503: 0 };
const counts = new Map<string, number>();

const server = Bun.serve({
  port: 3051,
  routes: {
    "/slow": async (req) => {
      stats.slow++;
      const ms = Math.min(10_000, Math.max(0, Number(qp(req, "ms")) || 0));
      const aborted = await new Promise<boolean>((resolve) => {
        const timer = setTimeout(() => resolve(false), ms);
        req.signal.addEventListener(
          "abort",
          () => {
            clearTimeout(timer);
            resolve(true);
          },
          // once: 한 번 불리면 리스너가 저절로 빠진다
          { once: true },
        );
      });
      if (aborted) stats.aborted++;
      return Response.json({ waitedMs: ms, aborted });
    },
    "/flaky": (req) => {
      const key = (qp(req, "key") ?? "default").slice(0, 64);
      const fail = Math.min(10, Math.max(0, Number(qp(req, "fail")) || 0));
      const n = (counts.get(key) ?? 0) + 1;
      counts.set(key, n);
      // Map은 넣은 순서를 기억해서 첫 키가 가장 오래된 키다
      if (counts.size > 1000) counts.delete(counts.keys().next().value!); // drop the oldest key
      if (n <= fail) {
        stats.flaky503++;
        return Response.json({ error: "temporarily unavailable", attempt: n }, { status: 503, headers: { "Retry-After": "0" } });
      }
      return Response.json({ ok: true, attempts: n });
    },
    "/stats": () => Response.json(stats),
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
});

console.log(`51 slow_flaky → ${server.url}`);
}

// ========== [52] 52_csrf.ts ==========
{
// Level: Intermediate. CSRF protection with Bun.CSRF.
// Cross-Site Request Forgery: evil.com contains a form that POSTs to
// your site; the browser attaches YOUR cookies, so the request looks
// logged-in. Defenses, all used here:
//   1. A CSRF token that evil.com cannot read: GET /form puts it in the
//      page; POST /transfer must send it back. Bun.CSRF.generate(secret)
//      makes a signed, expiring token; Bun.CSRF.verify(token, { secret })
//      checks it. The secret includes the session id, so a token taken
//      from another session does not work.
//   2. SameSite=Strict on the session cookie: browsers do not send it
//      on cross-site requests at all.
//   3. An Origin check: browsers send the Origin header on POST; if it
//      is present and not ours, refuse.
// Verified on 1.4.4: Bun.CSRF.verify("") THROWS ("Token must be a
// non-empty string") instead of returning false, so empty tokens are
// rejected first.
// Try: open http://localhost:3052/form in a browser and submit.

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

const SECRET = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
const secretFor = (sid: string) => `${SECRET}:${sid}`;

function sessionOf(req: Bun.BunRequest): string {
  let sid = req.cookies.get("sid");
  if (!sid || !/^[0-9a-f-]{36}$/.test(sid)) {
    sid = Bun.randomUUIDv7();
    req.cookies.set("sid", sid, { httpOnly: true, sameSite: "strict", path: "/" });
  }
  return sid;
}

const server = Bun.serve({
  port: 3052,
  routes: {
    "/form": (req) => {
      const token = Bun.CSRF.generate(secretFor(sessionOf(req)), { expiresIn: 10 * 60 * 1000 });
      const html = `<!doctype html><meta charset="utf-8"><title>Transfer</title>
<form method="post" action="/transfer">
  <input name="amount" value="10"> <input type="hidden" name="csrf" value="${Bun.escapeHTML(token)}">
  <button>Send</button>
</form>`;
      return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
    },
    // For JS clients: fetch the token as JSON, send it back in X-CSRF-Token.
    "/token": (req) => Response.json({ token: Bun.CSRF.generate(secretFor(sessionOf(req)), { expiresIn: 10 * 60 * 1000 }) }),
    "/transfer": {
      POST: async (req) => {
        const origin = req.headers.get("origin");
        if (origin !== null && origin !== server.url.origin) throw new HttpError(403, `cross-site request from ${origin}`);
        const sid = req.cookies.get("sid");
        if (!sid) throw new HttpError(403, "no session");
        const form = await req.formData();
        const token = String(form.get("csrf") ?? req.headers.get("x-csrf-token") ?? "");
        if (!token || !Bun.CSRF.verify(token, { secret: secretFor(sid) })) throw new HttpError(403, "invalid or expired CSRF token");
        const amount = Number(form.get("amount"));
        if (!Number.isFinite(amount) || amount <= 0) throw new HttpError(422, "amount must be a positive number");
        return Response.json({ ok: true, transferred: amount });
      },
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`52 csrf → ${server.url}form`);
}

// ========== [53] 53_html_rewriter.ts ==========
{
// Level: Intermediate. HTMLRewriter: change or read HTML as a stream.
// You register CSS selectors and handlers; the rewriter calls them while
// the HTML streams through, without building a DOM. That makes it fast
// and memory-light even for huge pages, and safe to use in a proxy.
//   element(el)  attributes, remove(), before()/after()/prepend()/append()
//   text(t)      text chunks; t.lastInTextNode marks the end of a node
// Content inserted with { html: true } is parsed as HTML; without it,
// it is escaped as text.
// Try: curl localhost:3053/rewritten ; curl localhost:3053/extract

const PAGE = `<!doctype html><html><head><title>Rewriter demo</title>
<script>console.log("tracking")</script></head>
<body><h1>Guide</h1>
<h2>Install</h2><p>See <a href="https://bun.com">Bun</a> and <a href="/local">local docs</a>.</p>
<h2>Run</h2><img src="http://example.com/x.png" alt="x">
</body></html>`;

async function rewrite(): Promise<string> {
  return new HTMLRewriter()
    // void: 반환값을 버린다는 표시. 핸들러가 값을 돌려주지 않게 한다
    .on("script", { element: (el) => void el.remove() }) // drop scripts entirely
    .on("a[href^='http']", {
      element(el) {
        el.setAttribute("target", "_blank");
        el.setAttribute("rel", "noopener noreferrer");
      },
    })
    .on("img[src^='http:']", { element: (el) => void el.setAttribute("src", el.getAttribute("src")!.replace(/^http:/, "https:")) })
    .on("body", { element: (el) => void el.prepend(`<p class="banner">Rewritten by Bun ${Bun.version}</p>`, { html: true }) })
    .transform(new Response(PAGE))
    .text();
}

async function extract() {
  const out = { title: "", headings: [] as string[], links: [] as string[] };
  let heading = "";
  await new HTMLRewriter()
    .on("title", { text: (t) => void (out.title += t.text) })
    .on("h1, h2", {
      text(t) {
        heading += t.text;
        if (t.lastInTextNode) {
          out.headings.push(heading.trim());
          heading = "";
        }
      },
    })
    .on("a[href]", { element: (el) => void out.links.push(el.getAttribute("href")!) })
    .transform(new Response(PAGE))
    .arrayBuffer(); // consume the output so every handler runs
  return out;
}

const html = (body: string) => new Response(body, { headers: { "Content-Type": "text/html; charset=utf-8" } });
const server = Bun.serve({
  port: 3053,
  routes: {
    "/original": () => html(PAGE),
    "/rewritten": async () => html(await rewrite()),
    "/extract": async () => Response.json(await extract()),
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
});

console.log(`53 html_rewriter → ${server.url}rewritten`);
}

// ========== [54] 54_cron.ts ==========
{
// Level: Intermediate. Scheduled work with Bun.cron.
// Bun.cron(expr, fn) runs fn inside this process on a cron schedule
// ("minute hour day month weekday"). The next run is computed only
// after the previous one finished, so a slow job never overlaps itself.
// It runs only while the process lives; for "even when the app is
// down" Bun.cron(scriptPath, expr, name) registers with the OS
// (launchd / crontab / Task Scheduler) instead.
// Bun.cron.parse(expr, from?, { tz }) only CALCULATES the next time
// (a Date, or null for impossible dates like Feb 30); it throws on
// invalid expressions.
// Keep the job function separate from the schedule, so it can also be
// triggered by hand (POST /run-now) and tested.
// Try:
//   curl 'localhost:3054/next?expr=0%209%20*%20*%20MON-FRI&count=3&tz=Asia/Seoul'
//   curl localhost:3054/status

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

/** Read a query parameter. */
const qp = (req: Request, name: string) => new URL(req.url).searchParams.get(name);

let runs = 0;
let lastRun: string | null = null;
async function cleanupJob() {
  runs++;
  lastRun = new Date().toISOString();
}
// 매 분 실행. 돌려받은 job으로 나중에 stop() 한다
const job = Bun.cron("* * * * *", cleanupJob);

const server = Bun.serve({
  port: 3054,
  routes: {
    "/status": () => Response.json({ schedule: job.cron, runs, lastRun, nextRun: Bun.cron.parse(job.cron)?.toISOString() ?? null }),
    "/run-now": {
      POST: async () => {
        await cleanupJob();
        return Response.json({ runs, lastRun });
      },
    },
    "/next": (req) => {
      const expr = qp(req, "expr") ?? "* * * * *";
      const tz = qp(req, "tz") ?? undefined;
      const count = Math.min(10, Math.max(1, Number(qp(req, "count")) || 3));
      const times: string[] = [];
      let cursor = new Date();
      try {
        for (let i = 0; i < count; i++) {
          const next = Bun.cron.parse(expr, cursor, tz ? { tz } : undefined);
          if (!next) break; // the expression can never match
          times.push(next.toISOString());
          // 방금 구한 시각을 기준으로 그다음 시각을 또 구한다
          cursor = next;
        }
      } catch (err) {
        throw new HttpError(400, (err as Error).message);
      }
      return Response.json({ expr, tz: tz ?? "local", next: times });
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`54 cron → ${server.url}status`);
// When stopping the example from code, stop the timer so it cannot fire again:
//   job.stop();
//   await server.stop();
}

// ========== [55] 55_shell_spawn.ts ==========
// ★ IMPORTANT — official bun.com sample "Shell" (safety side); scripting features and a pitfall: [71].
{
// Level: Intermediate. Running other programs: Bun Shell ($) and Bun.spawn.
//   $`cmd ${value}`   Bun's own shell (cross-platform built-ins like
//                     echo/ls/rm/mkdir). An interpolated value is ONE
//                     argument and is never re-parsed, so
//                     "; rm -rf / $(whoami)" is printed literally, not run
//                     (verified). .text() reads stdout; a non-zero exit
//                     THROWS unless you add .nothrow().
//   Bun.spawn([...])  start any program with an argv array (no shell at
//                     all). stdout is a ReadableStream; `await
//                     proc.exited` gives the exit code.
//   Bun.which(name)   find a program on PATH (null if missing).
// Never expose endpoints like these on a public server; they are here
// on localhost to show the APIs. Only harmless commands are used.
// Try:
//   curl 'localhost:3055/echo?text=;%20rm%20-rf%20/'
//   curl localhost:3055/bun-version

const { $ } = await import("bun");

// UPDATED (compile): examples that start Bun as a child process use
// process.execPath. In a compiled binary that is the binary ITSELF, which
// would start a second copy of allblue.ts. BUN_BE_BUN=1 makes a compiled binary
// behave like the plain `bun` CLI instead; with normal bun it changes nothing.
const BUN_CHILD_ENV = { ...process.env, BUN_BE_BUN: "1" };

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

/** Read a query parameter. */
const qp = (req: Request, name: string) => new URL(req.url).searchParams.get(name);

const server = Bun.serve({
  port: 3055,
  routes: {
    "/bun-version": async () => {
      const proc = Bun.spawn([process.execPath, "--version"], { stdout: "pipe", stderr: "pipe", env: BUN_CHILD_ENV });
      const out = await new Response(proc.stdout).text(); // Response is a handy stream reader
      return Response.json({ stdout: out.trim(), exitCode: await proc.exited });
    },
    "/echo": async (req) => {
      const text = (qp(req, "text") ?? "").slice(0, 200);
      return Response.json({ input: text, shellOutput: (await $`echo ${text}`.text()).trimEnd() });
    },
    "/which": (req) => {
      const cmd = qp(req, "cmd") ?? "";
      if (!/^[a-z0-9._-]{1,32}$/i.test(cmd)) throw new HttpError(400, "cmd: a program name");
      return Response.json({ cmd, path: Bun.which(cmd) });
    },
    "/failing": async () => {
      // nothrow: 실패해도 throw 대신 exitCode로 확인, quiet: 터미널에 안 찍음
      const r = await $`ls /definitely-missing-dir`.nothrow().quiet();
      return Response.json({ exitCode: r.exitCode, stderr: r.stderr.toString().trim() });
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`55 shell_spawn → ${server.url}`);
}

// ========== [56] 56_shell_env.ts ==========
// ◇ Bun 1.5.0 edition. Level: Intermediate.
// `NAME=value command` sets the variable for that one command only, as in
// POSIX shells. .env({}) starts from an empty environment.
{
// 56. Bun Shell 환경변수 접두사
// 확인: curl http://localhost:3056/

  const { $ } = await import("bun");
  const printSample = "console.log(Bun.env.ALLBLUE_SAMPLE ?? 'unset')";
  const childEnv = { BUN_BE_BUN: "1" }; // a compiled binary must still act as `bun`
  const server = Bun.serve({
    port: 3056,
    async fetch() {
      const result = await $`
        ALLBLUE_SAMPLE=inside ${process.execPath} --no-env-file -e ${printSample}
        ${process.execPath} --no-env-file -e ${printSample}
      `.env(childEnv).text();
      const [firstCommand, nextCommand] = result.trim().split(/\r?\n/);
      return Response.json({ firstCommand, nextCommand });
    },
  });

console.log(`56 shell_env → ${server.url}`);
}

// ========== [57] 57_tla_exit.ts ==========
// ◇ Bun 1.5.0 edition. Level: Intermediate.
// A top-level await whose promise nothing can ever settle used to keep the
// process hanging. Now Bun warns and exits with code 13, like Node. A server
// or a timer keeps the process alive, so real services are not affected.
{
// 57. 끝나지 않는 top-level await → 종료 코드 13
// 확인: curl http://localhost:3057/

  const server = Bun.serve({
    port: 3057,
    async fetch() {
      const run = async (code: string) => {
        const child = Bun.spawn([process.execPath, "--no-env-file", "-e", code], {
          env: { ...process.env, BUN_BE_BUN: "1" },
          stdout: "ignore",
          stderr: "ignore",
        });
        return await child.exited;
      };
      return Response.json({
        neverSettles: await run("await new Promise(() => {});"),
        settlesLater: await run("await Bun.sleep(50);"),
      });
    },
  });

console.log(`57 tla_exit → ${server.url}`);
}

// ========== [58] 58_bun_test.ts ==========
// ★ IMPORTANT — official bun.com showcase sample "Testing" (and the
// toolchain command `bun test`).
{
// Level: Intermediate. bun test: a Jest-compatible test runner built in.
//
// The official sample: describe/test/expect, test.concurrent, mock() and
// toHaveBeenCalledTimes. This example writes a small project with a test
// file that uses each of those plus test.each, spyOn, setSystemTime and
// test.todo (see ensureToolchainProject() above for its exact content),
// then runs `bun test` on it as a child process and reports the result.
//
// How bun test works
//   - Finds files named *.test.ts, *_test.ts, *.spec.ts (and .js/.tsx/...)
//     under the current folder; `bun test foo` runs only paths containing
//     "foo"; `-t "name"` filters by test name.
//   - Each file runs in the same process as the runner (no worker spawn
//     per file), which is why start-up takes milliseconds.
//   - Tests in a file run one after another in order, except
//     test.concurrent(), which runs its tests at the same time (good for
//     I/O-bound tests).
//   - expect() is Jest-compatible: toBe (Object.is), toEqual (deep),
//     toMatchObject (subset), toThrow, toBeCloseTo, resolves/rejects, ...
//   - mock(fn) records calls; spyOn(obj, "method") wraps a real method
//     (mockRestore() puts it back); setSystemTime() fakes Date.
//   - Lifecycle: beforeAll/beforeEach/afterEach/afterAll.
//   - Snapshots: toMatchSnapshot() writes __snapshots__/ next to the test;
//     `bun test -u` updates them. (Not used here so nothing is written.)
//   - Exit code is 1 when anything fails: CI only checks that.
//   Useful flags: --watch (rerun on save), --coverage (line/function
//   coverage table; --coverage-reporter=lcov for CI tools), --bail
//   (stop at first failure), --timeout <ms> (default 5000 per test),
//   --rerun-each <n> (find flaky tests), --reporter=junit for CI.
// The file that tests THIS file (the SELF-TEST section at the bottom) is a bun:test suite too.
// Try:
//   curl localhost:3058/run
//   curl 'localhost:3058/run?coverage=1'
//   curl localhost:3058/run-failing

const { tmpdir } = await import("node:os");
const { mkdtemp } = await import("node:fs/promises");
const { join } = await import("node:path");

// UPDATED (compile): examples that start Bun as a child process use
// process.execPath. In a compiled binary that is the binary ITSELF, which
// would start a second copy of allblue.ts. BUN_BE_BUN=1 makes a compiled binary
// behave like the plain `bun` CLI instead; with normal bun it changes nothing.
const BUN_CHILD_ENV = { ...process.env, BUN_BE_BUN: "1" };

// A private temporary project is outside this directory's normal bun test
// discovery. It contains intentional failure cases and is created fresh.
const TOOLCHAIN_DIR = await mkdtemp(join(tmpdir(), "bun-allblue-47-"));

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

/** Read a query parameter. */
const qp = (req: Request, name: string) => new URL(req.url).searchParams.get(name);

// ----------------------------------------------------------------------------
// Process and toolchain helpers
// ----------------------------------------------------------------------------

/**
 * Run the bun binary that is running this file (process.execPath), so the
 * child uses exactly the same Bun version. Returns exit code and output.
 *   - stdin: a string is piped in through a Response (Bun.spawn accepts
 *     Response, Blob, Request, a file or "pipe" as stdin);
 *   - timeout: Bun.spawn kills the child after this many ms (exited then
 *     resolves with the signal's code), so a hung tool cannot hang a request;
 *   - NO_COLOR=1: tools print plain text instead of ANSI colour codes.
 */
async function runBun(args: string[], opts: { cwd: string; stdin?: string; timeoutMs?: number }) {
  const proc = Bun.spawn([process.execPath, ...args], {
    cwd: opts.cwd,
    stdin: opts.stdin === undefined ? "ignore" : new Response(opts.stdin),
    stdout: "pipe",
    stderr: "pipe",
    timeout: opts.timeoutMs ?? 30_000,
    env: { ...BUN_CHILD_ENV, NO_COLOR: "1", FORCE_COLOR: "0" },
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { exitCode, stdout, stderr };
}

/** Keep only the last `n` non-empty lines of tool output for a JSON answer. */
const tail = (text: string, n = 12) => text.split("\n").filter((l) => l.trim() !== "").slice(-n);

async function ensureToolchainProject() {
  const files: Record<string, string> = {
    "package.json": JSON.stringify(
      {
        name: "toolchain-demo",
        private: true,
        type: "module",
        scripts: {
          hello: "bun ./src/hello.ts",
          greet: "echo hello from $npm_package_name",
          build: "bun build ./src/hello.ts --outdir dist --target bun --minify",
        },
      },
      null,
      2,
    ),
    "src/math.ts": [
      "export const add = (a: number, b: number) => a + b;",
      "export function divide(a: number, b: number) {",
      '  if (b === 0) throw new Error("division by zero");',
      "  return a / b;",
      "}",
      "export function greet(name: string, now = new Date()) {",
      '  return (now.getUTCHours() < 12 ? "good morning, " : "good afternoon, ") + name;',
      "}",
      "type FetchLike = (url: string) => Promise<Response>;",
      "export async function loadUser(id: number, fetchFn: FetchLike = fetch) {",
      '  const res = await fetchFn("https://api.example.com/users/" + id);',
      "  return (await res.json()) as { id: number; name: string };",
      "}",
      "",
    ].join("\n"),
    "src/hello.ts": ['import { add } from "./math.ts";', 'console.log("hello from bun run, 2 + 3 =", add(2, 3));', ""].join("\n"),
    "src/math.test.ts": [
      'import { afterEach, describe, expect, mock, setSystemTime, spyOn, test } from "bun:test";',
      'import { add, divide, greet, loadUser } from "./math.ts";',
      "",
      'describe("add", () => {',
      '  test("adds", () => {',
      "    expect(add(2, 2)).toBe(4);",
      "  });",
      "  test.each([",
      "    [1, 2, 3],",
      "    [-1, 1, 0],",
      "    [0.1, 0.2, 0.30000000000000004],",
      '  ])("add(%p, %p) = %p", (a, b, sum) => {',
      "    expect(add(a, b)).toBe(sum);",
      "  });",
      "});",
      "",
      'describe("divide", () => {',
      '  test("throws on zero", () => {',
      '    expect(() => divide(1, 0)).toThrow("division by zero");',
      "  });",
      '  test("compares floats with toBeCloseTo", () => {',
      "    expect(divide(1, 3)).toBeCloseTo(0.333, 3);",
      "  });",
      "});",
      "",
      'describe("mocks and time", () => {',
      "  afterEach(() => setSystemTime()); // back to the real clock",
      '  test("mock() records every call", async () => {',
      '    const fakeFetch = mock(async (url: string) => Response.json({ id: 1, name: "Alice", url }));',
      "    const user = await loadUser(1, fakeFetch);",
      '    expect(user.name).toBe("Alice");',
      "    expect(fakeFetch).toHaveBeenCalledTimes(1);",
      '    expect(fakeFetch).toHaveBeenCalledWith("https://api.example.com/users/1");',
      "  });",
      '  test("spyOn() replaces a real method and restores it", () => {',
      '    const spy = spyOn(Math, "random").mockReturnValue(0.5);',
      "    expect(Math.random()).toBe(0.5);",
      "    spy.mockRestore();",
      "  });",
      '  test("setSystemTime() freezes Date", () => {',
      '    setSystemTime(new Date("2026-01-01T09:00:00Z"));',
      '    expect(greet("ada")).toBe("good morning, ada");',
      "  });",
      "});",
      "",
      'test.concurrent("concurrent A", async () => {',
      "  await Bun.sleep(20);",
      "  expect(true).toBe(true);",
      "});",
      'test.concurrent("concurrent B", async () => {',
      "  await Bun.sleep(20);",
      "  expect([1, 2]).toEqual([1, 2]);",
      "});",
      'test("toEqual vs toMatchObject", () => {',
      "  expect({ a: 1, b: [2] }).toEqual({ a: 1, b: [2] });",
      "  expect({ a: 1, extra: true }).toMatchObject({ a: 1 });",
      "});",
      'test.todo("a test you plan to write");',
      "",
    ].join("\n"),
    "src/failing.test.ts": [
      'import { expect, test } from "bun:test";',
      'test("this one fails on purpose", () => {',
      '  expect({ status: 200, body: "ok" }).toEqual({ status: 201, body: "ok" });',
      "});",
      "",
    ].join("\n"),
    "src/good.ts": "export const total: number = [1, 2, 3].reduce((a, b) => a + b, 0);\n",
    "src/bad.ts": 'const count: number = "three";\nexport { count };\n',
    "src/ugly.ts": "const   point = {x:1,\n      y:2}\nexport   {point}\n",
  };
  for (const [name, text] of Object.entries(files)) await Bun.write(`${TOOLCHAIN_DIR}/${name}`, text);
}

/** "3 pass", "1 fail", "1 todo" from bun test's summary. */
function testSummary(output: string) {
  const n = (word: string) => Number(new RegExp(`^\\s*(\\d+) ${word}$`, "m").exec(output)?.[1] ?? 0);
  return { pass: n("pass"), fail: n("fail"), todo: n("todo") };
}

// describe()/test() group and name tests. expect().toBe tests strict equality,
// and toEqual compares structure. The third argument to test gives its timeout.
// beforeAll()/afterAll() run once around a group of tests.
await ensureToolchainProject();

const server = Bun.serve({
  port: 3058,
  routes: {
    "/run": async (req, srv) => {
      // 이 요청만 idleTimeout을 60초로 늘린다. 테스트 실행이 오래 걸려서
      srv.timeout(req, 60);
      const args = ["test", "./src/math.test.ts"];
      if (qp(req, "coverage") === "1") args.push("--coverage");
      const r = await runBun(args, { cwd: TOOLCHAIN_DIR });
      const out = r.stdout + r.stderr; // bun test reports on stderr
      return Response.json({ command: `bun ${args.join(" ")}`, exitCode: r.exitCode, ...testSummary(out), output: tail(out, args.includes("--coverage") ? 16 : 8) });
    },
    "/run-failing": async (req, srv) => {
      srv.timeout(req, 60);
      const r = await runBun(["test", "./src/failing.test.ts"], { cwd: TOOLCHAIN_DIR });
      const out = r.stdout + r.stderr;
      return Response.json({ command: "bun test ./src/failing.test.ts", exitCode: r.exitCode, ...testSummary(out), output: tail(out, 16) });
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`58 bun_test ★ → ${server.url}run`);
}

// ========== [59] 59_vitest.ts ==========
// ◇ Bun 1.5.0 edition. Level: Intermediate.
// `import ... from "vitest"` works in bun test without installing vitest.
// vi.mock() is hoisted above the imports, so values its factory reads must
// come from vi.hoisted(). Async assertions (.resolves, .rejects) now return
// promises: await them.
{
// 59. Vitest 호환 — vi.hoisted · vi.mock
// 확인: curl -X POST http://localhost:3059/

const SUM_SOURCE = `
export function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export async function readSamples(): Promise<readonly number[]> {
  return [3, 5];
}
`;

  const { tmpdir } = await import("node:os");
  const dir = `${tmpdir()}/allblue-vitest`;
  await Bun.write(`${dir}/sum.ts`, SUM_SOURCE);
  await Bun.write(`${dir}/readings.test.ts`, `
import { expect, test, vi } from "vitest";
import { readSamples, sum } from "./sum";

const mockRead = vi.hoisted(() => vi.fn(async () => [12, 30]));
vi.mock("./sum", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./sum")>()),
  readSamples: mockRead,
}));

test("uses the hoisted sample source", async () => {
  await expect(readSamples().then(sum)).resolves.toBe(42);
  expect(mockRead).toHaveBeenCalledTimes(1);
});
`);
  const server = Bun.serve({
    port: 3059,
    routes: {
      "/": {
        async POST() {
          const run = Bun.spawn(
            [process.execPath, "--no-env-file", "--no-install", "test", "./readings.test.ts"],
            { cwd: dir, env: { ...process.env, BUN_BE_BUN: "1" }, stdout: "ignore", stderr: "ignore" },
          );
          const exitCode = await run.exited;
          return Response.json({ exitCode }, { status: exitCode === 0 ? 200 : 500 });
        },
      },
    },
  });

console.log(`59 vitest → ${server.url}`);
}

// ========== [60] 60_lint_fmt.ts ==========
// ◇ Bun 1.5.0 edition. Level: Intermediate.
// Both are built into the bun binary: no ESLint or Prettier to install.
// `bun lint` exits 1 when it finds an error, and `bun fmt --check` exits 1
// when a file is not formatted, so both work as CI gates. `bun lint --fix`
// and `bun fmt` rewrite the files; --staged limits them to staged files.
{
// 60. bun lint · bun fmt — 내장 린터와 포매터
// 확인: curl http://localhost:3060/

  const { tmpdir } = await import("node:os");
  const dir = `${tmpdir()}/allblue-lint`;
  await Bun.write(`${dir}/messy.ts`, "const  a = 1;debugger\nexport {a}\n");
  const server = Bun.serve({
    port: 3060,
    async fetch() {
      const run = async (...args: string[]) => {
        const child = Bun.spawn([process.execPath, ...args, "messy.ts"], {
          cwd: dir,
          env: { ...process.env, BUN_BE_BUN: "1" },
          stdout: "pipe",
          stderr: "pipe",
        });
        const [out, err, exitCode] = await Promise.all([
          new Response(child.stdout).text(),
          new Response(child.stderr).text(),
          child.exited,
        ]);
        return { exitCode, output: (out + err).trim().split(/\r?\n/).slice(0, 12) };
      };
      return Response.json({ lint: await run("lint"), format: await run("fmt", "--check") });
    },
  });

console.log(`60 lint_fmt → ${server.url}`);
}

// ========== [61] 61_toolchain.ts ==========
{
// Level: Intermediate. The rest of the bun toolchain: run, install,
// build, check, fmt (test is [58]). One binary replaces node + npm +
// tsc + esbuild + prettier + jest. Each endpoint below runs the real
// command on the throwaway project and shows its output.
//
// bun run   (replaces node, ts-node, tsx, nodemon)
//   `bun file.ts` runs TypeScript/JSX directly: Bun transpiles each file
//   on load (types are REMOVED, not checked; checking is `bun check`).
//   `bun run <script>` runs a package.json script; Bun puts
//   node_modules/.bin on PATH and sets npm_package_* variables, like npm.
//   If no script has that name, `bun run x` runs the file x.
//   `--watch` restarts the process on file changes; `--hot` swaps code
//   INSIDE the running process (Bun.serve keeps its port and sockets).
//   `bunx <pkg>` runs a package's binary without installing it globally.
//
// bun install   (replaces npm, yarn, pnpm)
//   Reads package.json, writes a text lockfile bun.lock (reviewable in
//   diffs) and node_modules. Packages are cached globally and hard-linked
//   (copy-on-write clones on macOS), so a second install is near instant.
//   Lifecycle scripts of dependencies do NOT run unless the package is in
//   "trustedDependencies": a supply-chain safety default.
//   `bun add zod`, `bun add -d @types/bun`, `bun remove x`, `bun update`,
//   `bun outdated`, `bun pm ls`; workspaces, catalogs, overrides and
//   `bun patch` are supported. CI: `bun install --frozen-lockfile`.
//   This project has no dependencies, so the demo needs no network.
//
// bun build   (replaces esbuild, vite, webpack)
//   Bundles TS/JSX/CSS/HTML for the browser (--target browser, default)
//   or for Bun/Node (--target bun|node). --minify, --sourcemap,
//   --splitting, --outdir. `bun build ./index.html --production` builds
//   a whole site; `bun ./index.html` starts a dev server ([104]).
//   `bun build --compile app.ts` makes a single-file executable that
//   contains the Bun runtime (tens of MB; cross-compile with --target
//   bun-linux-x64 etc.). The same bundler is available as Bun.build() ([104]).
//
// bun check   (replaces tsc --noEmit; new in 1.4.4)
//   Type-checks using the nearest tsconfig.json and prints the same
//   errors as tsc (codes like TS2322), using all CPU cores. Exit code 1
//   when there are errors. Code that uses Bun's globals needs the type
//   definitions: `bun add -d @types/bun`. When stdout is not a terminal
//   the errors come as <error file=... line=... code=...> blocks, easy
//   to parse in CI.
//
// bun fmt   (replaces prettier, oxfmt)
//   Formats JS/TS/CSS/HTML/JSON/YAML/Markdown, reading your Prettier or
//   oxfmt config. `bun fmt --check` writes nothing and exits 1 if a file
//   would change (use it in CI); `--stdin-filepath=x.ts` formats stdin
//   and prints the result; `--staged` formats only git-staged files.
//
// Try:
//   curl localhost:3061/run
//   curl localhost:3061/install
//   curl localhost:3061/build
//   curl localhost:3061/check
//   curl localhost:3061/fmt

const { tmpdir } = await import("node:os");
const { mkdtemp } = await import("node:fs/promises");
const { join } = await import("node:path");

// UPDATED (compile): examples that start Bun as a child process use
// process.execPath. In a compiled binary that is the binary ITSELF, which
// would start a second copy of allblue.ts. BUN_BE_BUN=1 makes a compiled binary
// behave like the plain `bun` CLI instead; with normal bun it changes nothing.
const BUN_CHILD_ENV = { ...process.env, BUN_BE_BUN: "1" };

// A private temporary project is outside this directory's normal bun test
// discovery. It contains intentional failure cases and is created fresh.
const TOOLCHAIN_DIR = await mkdtemp(join(tmpdir(), "bun-allblue-48-"));

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

// ----------------------------------------------------------------------------
// Process and toolchain helpers
// ----------------------------------------------------------------------------

/**
 * Run the bun binary that is running this file (process.execPath), so the
 * child uses exactly the same Bun version. Returns exit code and output.
 *   - stdin: a string is piped in through a Response (Bun.spawn accepts
 *     Response, Blob, Request, a file or "pipe" as stdin);
 *   - timeout: Bun.spawn kills the child after this many ms (exited then
 *     resolves with the signal's code), so a hung tool cannot hang a request;
 *   - NO_COLOR=1: tools print plain text instead of ANSI colour codes.
 */
async function runBun(args: string[], opts: { cwd: string; stdin?: string; timeoutMs?: number }) {
  const proc = Bun.spawn([process.execPath, ...args], {
    cwd: opts.cwd,
    stdin: opts.stdin === undefined ? "ignore" : new Response(opts.stdin),
    stdout: "pipe",
    stderr: "pipe",
    timeout: opts.timeoutMs ?? 30_000,
    env: { ...BUN_CHILD_ENV, NO_COLOR: "1", FORCE_COLOR: "0" },
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { exitCode, stdout, stderr };
}

/** Keep only the last `n` non-empty lines of tool output for a JSON answer. */
const tail = (text: string, n = 12) => text.split("\n").filter((l) => l.trim() !== "").slice(-n);

async function ensureToolchainProject() {
  const files: Record<string, string> = {
    "package.json": JSON.stringify(
      {
        name: "toolchain-demo",
        private: true,
        type: "module",
        scripts: {
          hello: "bun ./src/hello.ts",
          greet: "echo hello from $npm_package_name",
          build: "bun build ./src/hello.ts --outdir dist --target bun --minify",
        },
      },
      null,
      2,
    ),
    "src/math.ts": [
      "export const add = (a: number, b: number) => a + b;",
      "export function divide(a: number, b: number) {",
      '  if (b === 0) throw new Error("division by zero");',
      "  return a / b;",
      "}",
      "export function greet(name: string, now = new Date()) {",
      '  return (now.getUTCHours() < 12 ? "good morning, " : "good afternoon, ") + name;',
      "}",
      "type FetchLike = (url: string) => Promise<Response>;",
      "export async function loadUser(id: number, fetchFn: FetchLike = fetch) {",
      '  const res = await fetchFn("https://api.example.com/users/" + id);',
      "  return (await res.json()) as { id: number; name: string };",
      "}",
      "",
    ].join("\n"),
    "src/hello.ts": ['import { add } from "./math.ts";', 'console.log("hello from bun run, 2 + 3 =", add(2, 3));', ""].join("\n"),
    "src/math.test.ts": [
      'import { afterEach, describe, expect, mock, setSystemTime, spyOn, test } from "bun:test";',
      'import { add, divide, greet, loadUser } from "./math.ts";',
      "",
      'describe("add", () => {',
      '  test("adds", () => {',
      "    expect(add(2, 2)).toBe(4);",
      "  });",
      "  test.each([",
      "    [1, 2, 3],",
      "    [-1, 1, 0],",
      "    [0.1, 0.2, 0.30000000000000004],",
      '  ])("add(%p, %p) = %p", (a, b, sum) => {',
      "    expect(add(a, b)).toBe(sum);",
      "  });",
      "});",
      "",
      'describe("divide", () => {',
      '  test("throws on zero", () => {',
      '    expect(() => divide(1, 0)).toThrow("division by zero");',
      "  });",
      '  test("compares floats with toBeCloseTo", () => {',
      "    expect(divide(1, 3)).toBeCloseTo(0.333, 3);",
      "  });",
      "});",
      "",
      'describe("mocks and time", () => {',
      "  afterEach(() => setSystemTime()); // back to the real clock",
      '  test("mock() records every call", async () => {',
      '    const fakeFetch = mock(async (url: string) => Response.json({ id: 1, name: "Alice", url }));',
      "    const user = await loadUser(1, fakeFetch);",
      '    expect(user.name).toBe("Alice");',
      "    expect(fakeFetch).toHaveBeenCalledTimes(1);",
      '    expect(fakeFetch).toHaveBeenCalledWith("https://api.example.com/users/1");',
      "  });",
      '  test("spyOn() replaces a real method and restores it", () => {',
      '    const spy = spyOn(Math, "random").mockReturnValue(0.5);',
      "    expect(Math.random()).toBe(0.5);",
      "    spy.mockRestore();",
      "  });",
      '  test("setSystemTime() freezes Date", () => {',
      '    setSystemTime(new Date("2026-01-01T09:00:00Z"));',
      '    expect(greet("ada")).toBe("good morning, ada");',
      "  });",
      "});",
      "",
      'test.concurrent("concurrent A", async () => {',
      "  await Bun.sleep(20);",
      "  expect(true).toBe(true);",
      "});",
      'test.concurrent("concurrent B", async () => {',
      "  await Bun.sleep(20);",
      "  expect([1, 2]).toEqual([1, 2]);",
      "});",
      'test("toEqual vs toMatchObject", () => {',
      "  expect({ a: 1, b: [2] }).toEqual({ a: 1, b: [2] });",
      "  expect({ a: 1, extra: true }).toMatchObject({ a: 1 });",
      "});",
      'test.todo("a test you plan to write");',
      "",
    ].join("\n"),
    "src/failing.test.ts": [
      'import { expect, test } from "bun:test";',
      'test("this one fails on purpose", () => {',
      '  expect({ status: 200, body: "ok" }).toEqual({ status: 201, body: "ok" });',
      "});",
      "",
    ].join("\n"),
    "src/good.ts": "export const total: number = [1, 2, 3].reduce((a, b) => a + b, 0);\n",
    "src/bad.ts": 'const count: number = "three";\nexport { count };\n',
    "src/ugly.ts": "const   point = {x:1,\n      y:2}\nexport   {point}\n",
  };
  for (const [name, text] of Object.entries(files)) await Bun.write(`${TOOLCHAIN_DIR}/${name}`, text);
}

await ensureToolchainProject();
const cwd = TOOLCHAIN_DIR;

const server = Bun.serve({
  port: 3061,
  routes: {
    "/run": async () => {
      const script = await runBun(["run", "hello"], { cwd });
      const shell = await runBun(["run", "greet"], { cwd });
      const direct = await runBun(["./src/hello.ts"], { cwd });
      return Response.json({
        "bun run hello": { exitCode: script.exitCode, stdout: tail(script.stdout), stderr: tail(script.stderr) },
        "bun run greet": { exitCode: shell.exitCode, stdout: tail(shell.stdout) },
        "bun ./src/hello.ts": { exitCode: direct.exitCode, stdout: tail(direct.stdout) },
      });
    },
    "/install": async () => {
      const r = await runBun(["install"], { cwd });
      return Response.json({ command: "bun install", exitCode: r.exitCode, output: tail(r.stdout + r.stderr) });
    },
    "/build": async () => {
      const r = await runBun(["build", "./src/hello.ts", "--outdir", "dist", "--target", "bun", "--minify"], { cwd });
      // 빌드가 실패해 파일이 없으면 빈 문자열로 넘어간다
      const built = await Bun.file(`${cwd}/dist/hello.js`).text().catch(() => "");
      const run = await runBun(["./dist/hello.js"], { cwd });
      return Response.json({
        command: "bun build ./src/hello.ts --outdir dist --target bun --minify",
        exitCode: r.exitCode,
        output: tail(r.stdout + r.stderr),
        bundleBytes: built.length,
        bundleRuns: tail(run.stdout),
      });
    },
    "/check": async () => {
      const good = await runBun(["check", "./src/good.ts"], { cwd });
      const bad = await runBun(["check", "./src/bad.ts"], { cwd });
      const out = bad.stdout + bad.stderr;
      return Response.json({
        good: { exitCode: good.exitCode, output: tail(good.stdout + good.stderr, 2) },
        bad: { exitCode: bad.exitCode, code: /TS\d{4}/.exec(out)?.[0] ?? null, output: tail(out) },
      });
    },
    "/fmt": async () => {
      const check = await runBun(["fmt", "--check", "./src/ugly.ts"], { cwd });
      const formatted = await runBun(["fmt", "--stdin-filepath=ugly.ts"], { cwd, stdin: await Bun.file(`${cwd}/src/ugly.ts`).text() });
      return Response.json({
        check: { command: "bun fmt --check ./src/ugly.ts", exitCode: check.exitCode, output: tail(check.stdout + check.stderr) },
        stdin: { command: "bun fmt --stdin-filepath=ugly.ts < src/ugly.ts", exitCode: formatted.exitCode, before: await Bun.file(`${cwd}/src/ugly.ts`).text(), after: formatted.stdout },
      });
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`61 toolchain → ${server.url}`);
}

// ========== [62] 62_module_glob.ts ==========
// ◇ Bun 1.5.0 edition. Level: Intermediate.
// import.meta.glob("./handlers/*.ts") returns { path: () => import(path) }.
// Modules load only when called; { import: "run" } picks one export. It works
// in the runtime, tests, the bundler and the dev server.
{
// 62. import.meta.glob — 패턴으로 모듈 찾기
// 확인: curl http://localhost:3062/
//   curl http://localhost:3062/status

  const { tmpdir } = await import("node:os");
  const dir = `${tmpdir()}/allblue-glob`;
  await Bun.write(`${dir}/handlers/ping.ts`, 'export const run = () => "pong";');
  await Bun.write(`${dir}/handlers/status.ts`, 'export const run = () => "ready";');
  await Bun.write(`${dir}/index.ts`, 'export const handlers = import.meta.glob("./handlers/*.ts", { import: "run" });');
  const { handlers }: { handlers: Record<string, () => Promise<() => string>> } =
    await import(Bun.pathToFileURL(`${dir}/index.ts`).href);
  const server = Bun.serve({
    port: 3062,
    routes: {
      "/": () => Response.json({ files: Object.keys(handlers).sort() }),
      "/:name": async (request) => {
        const load = handlers[`./handlers/${request.params.name}.ts`];
        if (!load) return new Response("Unknown handler\n", { status: 404 });
        const run = await load();
        return Response.json({ result: run() });
      },
    },
  });

console.log(`62 module_glob → ${server.url}`);
}

// ========== [63] 63_declarations.ts ==========
// ◇ Bun 1.5.0 edition. Level: Intermediate.
// dts: true (CLI: --dts) emits .d.ts files next to the bundle, so a library
// needs no separate tsc step. --library also writes the package.json fields.
{
// 63. Bun.build dts — 타입 선언 함께 생성
// 확인: curl http://localhost:3063/

const SUM_SOURCE = `
export function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export async function readSamples(): Promise<readonly number[]> {
  return [3, 5];
}
`;

  const { basename } = await import("node:path");
  const { tmpdir } = await import("node:os");
  const dir = `${tmpdir()}/allblue-dts`;
  await Bun.write(`${dir}/sum.ts`, SUM_SOURCE);
  const server = Bun.serve({
    port: 3063,
    async fetch() {
      const { outputs } = await Bun.build({ entrypoints: [`${dir}/sum.ts`], target: "bun", dts: true });
      const declaration = outputs.find((file) => file.kind === "declaration");
      if (!declaration) throw new Error("Type declaration is missing");
      return Response.json({
        files: outputs.map((file) => basename(file.path)).sort(),
        declaration: await declaration.text(),
      });
    },
  });

console.log(`63 declarations → ${server.url}`);
}

// ========== [64] 64_websockets.ts ==========
// ★ IMPORTANT — official bun.com showcase sample "WebSockets".
{
// Level: Intermediate. The reference shape of a Bun WebSocket server.
//
// The official sample: fetch() calls server.upgrade(req, { data: { room:
// "lobby" } }) and answers 400 "Expected a WebSocket" otherwise; open()
// subscribes to ws.data.room; message() does ws.publish(room, message).
// This version keeps that shape and adds the parts a real one needs.
// Deeper topics live elsewhere, so they are not repeated here:
//   [26] echo basics  [36] rooms page  [86] backpressure/cork
//   [92] ws.publish vs server.publish  [94] RPC protocol + rate limit
//
// What is new here
//   - `websocket: { data: {} as Chat }` types ws.data (the 1.3+ style:
//     the empty object is only a type carrier and is never used).
//   - Input is validated BEFORE upgrade: a bad room is a normal HTTP 400,
//     and a request that is not a WebSocket gets 426 Upgrade Required
//     (the precise status; the official sample uses 400).
//   - Subprotocol negotiation: the client offers Sec-WebSocket-Protocol
//     values; the server picks one and returns it in the upgrade headers.
//     This lets you version your message format ("chat.v1").
//   - Limits: maxPayloadLength (bigger frames close the socket with 1009),
//     idleTimeout (Bun pings and closes dead connections).
//   - publishToSelf: false (default) means ws.publish skips the sender.
//   - HTTP -> WebSocket: POST /rooms/:room/broadcast uses server.publish,
//     the usual way a webhook or a cron job pushes to connected clients.
//   - The CLIENT side in Bun: `new WebSocket(url, { protocols, headers })`.
//     Browsers cannot set headers on a WebSocket; Bun can, which is how a
//     backend service authenticates to another one (GET /client-demo).
// Try:
//   open http://localhost:3064/ in two tabs
//   curl localhost:3064/client-demo
//   curl localhost:3064/rooms/lobby
//   curl -X POST localhost:3064/rooms/lobby/broadcast -d 'deploy finished'

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

type Chat = { room: string; name: string; protocol: string | null };
const ROOM = /^[a-z0-9-]{1,32}$/;
const NAME = /^[\w-]{1,20}$/;
const SUPPORTED = ["chat.v1"];

const page = `<!doctype html><meta charset="utf-8"><title>WebSockets ★</title>
<h1>room <span id="room"></span></h1><ul id="log"></ul>
<form id="f"><input id="msg" autocomplete="off" placeholder="say something"><button>send</button></form>
<script>
const room = new URLSearchParams(location.search).get("room") || "lobby";
const name = "guest-" + Math.random().toString(36).slice(2, 6);
document.getElementById("room").textContent = room;
const ws = new WebSocket("ws://" + location.host + "/ws?room=" + room + "&name=" + name, ["chat.v1"]);
const log = (t) => { const li = document.createElement("li"); li.textContent = t; document.getElementById("log").append(li); };
ws.onmessage = (e) => { const m = JSON.parse(e.data); log(m.type + ": " + (m.text ?? m.name ?? "") + (m.members ? " (" + m.members + " here)" : "")); };
document.getElementById("f").onsubmit = (e) => { e.preventDefault(); const i = document.getElementById("msg"); ws.send(i.value); log("me: " + i.value); i.value = ""; };
</script>`;

// 핸들러 안에서 server를 다시 쓰니 타입을 직접 적어 줘야 TS가 헷갈리지 않는다
const server: import("bun").Server<Chat> = Bun.serve({
  port: 3064,
  routes: {
    "/": new Response(page, { headers: { "Content-Type": "text/html; charset=utf-8" } }),
    "/rooms/:room": (req) => {
      if (!ROOM.test(req.params.room)) throw new HttpError(400, "room: [a-z0-9-]{1,32}");
      return Response.json({ room: req.params.room, members: server.subscriberCount(req.params.room) });
    },
    "/rooms/:room/broadcast": {
      POST: async (req) => {
        if (!ROOM.test(req.params.room)) throw new HttpError(400, "room: [a-z0-9-]{1,32}");
        const text = (await req.text()).slice(0, 500);
        // server.publish returns the bytes sent, 0 if nobody is subscribed
        // (or -1 when a client is backpressured: the message is queued).
        const sent = server.publish(req.params.room, JSON.stringify({ type: "system", text }));
        return Response.json({ room: req.params.room, members: server.subscriberCount(req.params.room), sentBytes: sent });
      },
    },
    "/client-demo": async () => {
      // Two Bun WebSocket clients talk to this same server.
      const room = `demo-${crypto.randomUUID().slice(0, 8)}`;
      const open = (name: string) =>
        new Promise<WebSocket>((resolve, reject) => {
          const ws = new WebSocket(`ws://127.0.0.1:3064/ws?room=${room}&name=${name}`, {
            protocols: ["chat.v1"],
            headers: { "User-Agent": "bun-service-client" }, // Bun-only option
          });
          ws.onopen = () => resolve(ws);
          ws.onerror = () => reject(new Error("connect failed"));
        });
      const received: Record<string, string[]> = { ada: [], bob: [] };
      const ada = await open("ada");
      ada.onmessage = (e) => received.ada!.push(JSON.parse(String(e.data)).type);
      const bob = await open("bob");
      const bobGotChat = new Promise<string>((resolve) => {
        bob.onmessage = (e) => {
          const m = JSON.parse(String(e.data));
          received.bob!.push(m.type);
          if (m.type === "chat") resolve(m.text);
        };
      });
      ada.send("hi bob");
      const text = await Promise.race([bobGotChat, Bun.sleep(2000).then(() => "(timeout)")]);
      await Bun.sleep(50); // let the ack reach ada
      const result = { room, protocol: ada.protocol, bobReceived: text, adaReceived: received.ada, bobTypes: received.bob };
      ada.close();
      bob.close();
      return Response.json(result);
    },
  },
  fetch(req, srv) {
    const url = new URL(req.url);
    if (url.pathname !== "/ws") return Response.json({ error: "Not Found" }, { status: 404 });
    const room = url.searchParams.get("room") ?? "lobby";
    const name = url.searchParams.get("name") ?? "";
    if (!ROOM.test(room) || !NAME.test(name)) return Response.json({ error: "room or name invalid" }, { status: 400 });
    // 클라이언트는 'a, b'처럼 쉼표로 여러 개를 제안한다
    const offered = (req.headers.get("sec-websocket-protocol") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    const protocol = offered.find((p) => SUPPORTED.includes(p)) ?? null;
    if (offered.length > 0 && !protocol) return Response.json({ error: `supported protocols: ${SUPPORTED.join(", ")}` }, { status: 400 });
    const ok = srv.upgrade(req, {
      data: { room, name, protocol },
      headers: protocol ? { "Sec-WebSocket-Protocol": protocol } : undefined,
    });
    if (ok) return undefined; // Bun has taken over the connection
    return new Response("Expected a WebSocket", { status: 426, headers: { Upgrade: "websocket" } });
  },
  websocket: {
    data: {} as Chat,
    maxPayloadLength: 16 * 1024,
    idleTimeout: 120,
    publishToSelf: false,
    open(ws) {
      ws.subscribe(ws.data.room);
      ws.send(JSON.stringify({ type: "welcome", name: ws.data.name, members: server.subscriberCount(ws.data.room) }));
      ws.publish(ws.data.room, JSON.stringify({ type: "join", name: ws.data.name }));
    },
    message(ws, message) {
      const text = (typeof message === "string" ? message : new TextDecoder().decode(message)).slice(0, 1000);
      ws.publish(ws.data.room, JSON.stringify({ type: "chat", name: ws.data.name, text }));
      ws.send(JSON.stringify({ type: "ack" }));
    },
    close(ws) {
      // ws has already left its topics here (verified on 1.4.4), so
      // server.publish reaches only the others.
      server.publish(ws.data.room, JSON.stringify({ type: "leave", name: ws.data.name }));
    },
  },
  error: errorResponse,
});

console.log(`64 websockets ★ → ${server.url}`);
}

// ========== [65] 65_bun_sql.ts ==========
// ★ IMPORTANT — official bun.com showcase sample "PostgreSQL".
{
// Level: Intermediate. Bun.sql: one tagged-template API for PostgreSQL,
// MySQL and SQLite, with no driver package.
//
// The official sample: `sql\`SELECT * FROM users WHERE active = ${true}
// LIMIT ${10}\`` and `INSERT INTO users ${sql({ name, email })} RETURNING *`.
//
// Which database
//   new SQL(url) picks the adapter from the URL: postgres://..., mysql://...,
//   sqlite://file.db or ":memory:". The default `sql` export reads
//   $DATABASE_URL. This example uses Postgres ONLY when you opt in with
//   BUN_DEMO_PG_URL (it creates a table named bun_demo_users there);
//   otherwise the identical code runs on SQLite in memory. Only the
//   CREATE TABLE differs between the two.
//
// The helpers, all of them safe from SQL injection
//   ${value}                 a bound parameter (never pasted into the text)
//   ${sql(obj)}              INSERT columns+values from an object
//   ${sql(obj, "a", "b")}    ...only columns a and b. Use this with request
//                            bodies: extra fields like {"role":"admin"} are
//                            ignored instead of written (mass assignment).
//   ${sql([obj, obj])}       multi-row INSERT in one statement
//   IN ${sql([1, 2, 3])}     a list for IN (...)
//   ${sql("column")}         an IDENTIFIER (quoted name), for dynamic ORDER
//                            BY; still check it against an allow-list
//   ${cond ? sql`DESC` : sql`ASC`}   compose fragments
//   sql.unsafe("...")        raw text, ONLY for trusted strings (migrations)
//   .values()                rows as arrays instead of objects
// Transactions: sql.begin(async (tx) => { ... }). Every query inside uses
// the same connection; if the callback throws, Bun sends ROLLBACK and
// rethrows, otherwise COMMIT. Use tx`...`, not sql`...`, inside it.
// Pipelining (Postgres): queries started together (Promise.all) are sent
// without waiting for each answer, so 3 queries cost about 1 round trip.
// Results are arrays with extra fields: count, command, lastInsertRowid.
// Errors: SQLite throws SQLiteError (code "SQLITE_CONSTRAINT_UNIQUE");
// Postgres throws PostgresError (errno "23505" = unique violation).
// Try:
//   curl 'localhost:3065/users?active=true&limit=10'
//   curl 'localhost:3065/users/by-ids?ids=1,3'
//   curl 'localhost:3065/users/sorted?by=name&dir=desc'
//   curl localhost:3065/users -H 'Content-Type: application/json' -d '{"name":"Eve","email":"eve@example.com","role":"admin"}'
//   curl -X POST localhost:3065/tx-demo
//   curl localhost:3065/pipelining

const { SQL } = await import("bun");

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

/**
 * Read a JSON body safely:
 *   415 if Content-Type is not JSON (so a form post is not misread),
 *   413 if bigger than `limit` (checked while the bytes ARRIVE: the body
 *       stream is read chunk by chunk and abandoned as soon as it is too big,
 *       so a 1 GB body costs `limit` bytes of memory, not 1 GB),
 *   400 if it is not valid JSON.
 * Compare with `await req.json()` in [05]/[37], which does none of this.
 */
async function readJsonCapped(req: Request, limit = 64 * 1024): Promise<unknown> {
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) {
    throw new HttpError(415, "send Content-Type: application/json");
  }
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limit) throw new HttpError(413, `body is larger than ${limit} bytes`);
  if (!req.body) throw new HttpError(400, "request has no body");
  const sink = new Bun.ArrayBufferSink(); // a growable native byte buffer
  sink.start({ asUint8Array: true });
  let total = 0;
  for await (const chunk of req.body) {
    total += chunk.byteLength;
    if (total > limit) throw new HttpError(413, `body is larger than ${limit} bytes`);
    sink.write(chunk);
  }
  try {
    return JSON.parse(new TextDecoder().decode(sink.end() as Uint8Array));
  } catch {
    throw new HttpError(400, "body is not valid JSON");
  }
}

/** Read a query parameter. */
const qp = (req: Request, name: string) => new URL(req.url).searchParams.get(name);

const pgUrl = Bun.env.BUN_DEMO_PG_URL;
const sql = pgUrl ? new SQL(pgUrl) : new SQL(":memory:");
const adapter = pgUrl ? "postgres" : "sqlite";

if (adapter === "postgres") {
  await sql`CREATE TABLE IF NOT EXISTS bun_demo_users (
      id SERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL DEFAULT 'user',
      active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
} else {
  await sql`CREATE TABLE IF NOT EXISTS bun_demo_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL DEFAULT 'user',
      active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)`;
}
// 결과는 행 배열이라 첫 행을 바로 구조 분해한다
const [{ n }] = await sql`SELECT count(*) AS n FROM bun_demo_users`;
if (Number(n) === 0) {
  await sql`INSERT INTO bun_demo_users ${sql([
    { name: "Alice", email: "alice@example.com", active: true },
    { name: "Bob", email: "bob@example.com", active: false },
    { name: "Cy", email: "cy@example.com", active: true },
  ])}`;
}

type Row = { id: number; name: string; email: string; active: boolean | number };
// SQLite는 boolean을 0/1로 돌려줘서 응답 모양을 하나로 맞춘다
const shape = (r: Row) => ({ id: Number(r.id), name: r.name, email: r.email, active: Boolean(r.active) });
const isUnique = (err: unknown) => {
  const e = err as { code?: string; errno?: string | number };
  return e.code === "SQLITE_CONSTRAINT_UNIQUE" || e.errno === "23505";
};
const SORTABLE = ["id", "name", "email"];
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}$/;
function validUser(v: unknown) {
  const o = v as { name?: unknown; email?: unknown };
  if (typeof o?.name !== "string" || o.name.trim().length < 1 || o.name.length > 50) throw new HttpError(422, "name: 1-50 characters");
  if (typeof o.email !== "string" || !EMAIL.test(o.email)) throw new HttpError(422, "email: not an e-mail address");
  return o as { name: string; email: string };
}

const server = Bun.serve({
  port: 3065,
  routes: {
    "/": () => Response.json({ adapter, table: "bun_demo_users" }),
    "/users": {
      GET: async (req) => {
        // 'false'일 때만 false, 나머지는 전부 true
        const active = qp(req, "active") !== "false";
        const limit = Math.min(Math.max(Number(qp(req, "limit") ?? 10) || 10, 1), 100);
        const rows = await sql`SELECT id, name, email, active FROM bun_demo_users
                                 WHERE active = ${active} ORDER BY id LIMIT ${limit}`;
        return Response.json(rows.map(shape));
      },
      POST: async (req) => {
        const body = validUser(await readJsonCapped(req, 4096));
        try {
          // body may contain {"role":"admin"}; only name and email are written.
          const [row] = await sql`INSERT INTO bun_demo_users ${sql(body, "name", "email")}
                                    RETURNING id, name, email, active, role`;
          return Response.json({ ...shape(row), role: row.role }, { status: 201, headers: { Location: `/users/${row.id}` } });
        } catch (err) {
          if (isUnique(err)) throw new HttpError(409, "email already registered");
          throw err;
        }
      },
    },
    "/users/bulk": {
      POST: async (req) => {
        const body = await readJsonCapped(req, 64 * 1024);
        if (!Array.isArray(body) || body.length < 1 || body.length > 50) throw new HttpError(422, "send an array of 1-50 users");
        const rows = body.map(validUser);
        try {
          const result = await sql`INSERT INTO bun_demo_users ${sql(rows, "name", "email")}`;
          return Response.json({ inserted: result.count }, { status: 201 });
        } catch (err) {
          if (isUnique(err)) throw new HttpError(409, "an email is already registered; nothing was inserted");
          throw err;
        }
      },
    },
    "/users/by-ids": async (req) => {
      const ids = (qp(req, "ids") ?? "").split(",").filter((s) => /^\d{1,9}$/.test(s)).map(Number).slice(0, 100);
      if (ids.length === 0) throw new HttpError(400, "ids=1,2,3");
      return Response.json((await sql`SELECT id, name, email, active FROM bun_demo_users WHERE id IN ${sql(ids)} ORDER BY id`).map(shape));
    },
    "/users/sorted": async (req) => {
      const by = qp(req, "by") ?? "id";
      if (!SORTABLE.includes(by)) throw new HttpError(400, `by: one of ${SORTABLE.join(", ")}`);
      const desc = qp(req, "dir") === "desc";
      const rows = await sql`SELECT id, name, email, active FROM bun_demo_users
                               ORDER BY ${sql(by)} ${desc ? sql`DESC` : sql`ASC`} LIMIT 20`;
      return Response.json(rows.map(shape));
    },
    "/tx-demo": {
      POST: async () => {
        const count = async () => Number((await sql`SELECT count(*) AS n FROM bun_demo_users`)[0].n);
        const before = await count();
        const tag = crypto.randomUUID().slice(0, 8);
        let error = "";
        try {
          await sql.begin(async (tx) => {
            await tx`INSERT INTO bun_demo_users ${tx({ name: "Tx-ok", email: `tx-${tag}@example.com` })}`;
            // The same e-mail again: violates UNIQUE, the callback throws,
            // and the first INSERT is rolled back with it.
            await tx`INSERT INTO bun_demo_users ${tx({ name: "Tx-dup", email: `tx-${tag}@example.com` })}`;
          });
        } catch (err) {
          error = isUnique(err) ? "unique violation" : (err as Error).message;
        }
        const after = await count();
        return Response.json({ before, after, rolledBack: before === after, error });
      },
    },
    "/pipelining": async () => {
      const t0 = performance.now();
      const [users, active, first] = await Promise.all([
        sql`SELECT count(*) AS n FROM bun_demo_users`,
        sql`SELECT count(*) AS n FROM bun_demo_users WHERE active = ${true}`,
        sql`SELECT id, name FROM bun_demo_users ORDER BY id LIMIT 1`.values(),
      ]);
      return Response.json({
        adapter,
        users: Number(users[0].n),
        active: Number(active[0].n),
        firstAsArray: first[0],
        ms: Math.round((performance.now() - t0) * 10) / 10,
      });
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`65 bun_sql ★ → ${server.url}  (adapter: ${adapter})`);
// To stop only this example from code, use this sequence:
//   await server.stop();
//   await sql.close();
}

// ========== [66] 66_postgres_copy.ts ==========
// ◇ Bun 1.5.0 edition. Level: Intermediate.
// Needs a real PostgreSQL: set BUN_DEMO_PG_URL, otherwise the route answers
// 503. COPY ... FROM STDIN exposes .writable(); query.cancel() rejects with
// ERR_POSTGRES_QUERY_CANCELLED, and since 1.5.0 a query cancelled while still
// waiting for a connection is no longer sent to the server.
{
// 66. Bun.SQL COPY 스트림 · 쿼리 취소
// 확인: curl -X POST http://localhost:3066/

  const { default: assert } = await import("node:assert/strict");
  const server = Bun.serve({
    port: 3066,
    routes: {
      "/": {
        async POST() {
          const url = Bun.env.BUN_DEMO_PG_URL;
          if (!url) return new Response("Set BUN_DEMO_PG_URL to a test PostgreSQL server\n", { status: 503 });
          const db = new Bun.SQL(url, { max: 1, connectionTimeout: 3 });
          try {
            await db`CREATE TEMP TABLE allblue_demo_readings (units integer NOT NULL)`;
            await new Blob(["12\n30\n"]).stream().pipeTo(
              db`COPY pg_temp.allblue_demo_readings (units) FROM STDIN (FORMAT csv)`.writable(),
            );
            // Reserve the only connection so the INSERT has to wait in the pool.
            const reserved = await db.reserve();
            let cancelled: Promise<void>;
            try {
              const query = db`INSERT INTO pg_temp.allblue_demo_readings VALUES (99)`.execute();
              cancelled = assert.rejects(Promise.resolve(query), { code: "ERR_POSTGRES_QUERY_CANCELLED" });
              query.cancel();
            } finally {
              await reserved.release();
            }
            await cancelled;
            const [result] = await db`SELECT count(*)::integer AS rows, sum(units)::integer AS total FROM pg_temp.allblue_demo_readings`;
            return Response.json({ ...result, cancelled: true });
          } finally {
            await db.close();
          }
        },
      },
    },
  });

console.log(`66 postgres_copy → ${server.url}`);
}

// ========== [67] 67_bun_redis.ts ==========
// ★ IMPORTANT — official bun.com showcase sample "Redis".
{

const { RedisClient } = await import("bun");

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

/** Read a query parameter. */
const qp = (req: Request, name: string) => new URL(req.url).searchParams.get(name);

/**
 * A toy server for this example that speaks RESP3, the Redis wire protocol.
 * RESP is simple text framing:
 *   request   *3\r\n$3\r\nSET\r\n$1\r\nk\r\n$1\r\nv\r\n   (array of bulk strings)
 *   replies   +OK  :42 (integer)  $5\r\nhello (bulk)  _ (null)
 *             %2 (map, RESP3)  >3 (push: pub/sub messages, RESP3)  -ERR ...
 * Bun's client starts with HELLO 3 to switch to RESP3, which is why HELLO
 * must answer with a map. Data can arrive split or several commands at
 * once (pipelining), so bytes are buffered and parsed in a loop: a TCP
 * stream has no message boundaries ([100] shows the same with Bun.listen).
 */
function startToyRedis() {
  type Conn = { buf: Buffer; channels: Set<string> };
  const store = new Map<string, { value: string | Map<string, string>; expiresAt?: number }>();
  const subscribers = new Map<string, Set<Bun.Socket<Conn>>>();
  const enc = {
    simple: (s: string) => `+${s}\r\n`,
    error: (s: string) => `-ERR ${s}\r\n`,
    int: (n: number) => `:${n}\r\n`,
    bulk: (s: string | null) => (s === null ? "_\r\n" : `$${Buffer.byteLength(s)}\r\n${s}\r\n`),
    map: (o: Record<string, string>) =>
      `%${Object.keys(o).length}\r\n` + Object.entries(o).map(([k, v]) => enc.bulk(k) + enc.bulk(v)).join(""),
    push: (items: string[]) => `>${items.length}\r\n` + items.join(""),
  };
  // Expiry is lazy, like in real Redis: a key is removed when read after its deadline.
  const live = (key: string) => {
    const e = store.get(key);
    if (e?.expiresAt !== undefined && Date.now() >= e.expiresAt) {
      store.delete(key);
      return undefined;
    }
    return e;
  };
  /** One complete command from the buffer, or null if more bytes are needed. */
  function parse(c: Conn): string[] | null {
    const b = c.buf;
    if (b.length === 0 || b[0] !== 0x2a /* "*" */) return null;
    const pos = b.indexOf("\r\n");
    if (pos < 0) return null;
    const n = Number(b.subarray(1, pos).toString());
    const args: string[] = [];
    let at = pos + 2;
    for (let i = 0; i < n; i++) {
      const end = b.indexOf("\r\n", at);
      if (end < 0) return null;
      const len = Number(b.subarray(at + 1, end).toString());
      if (b.length < end + 2 + len + 2) return null;
      args.push(b.subarray(end + 2, end + 2 + len).toString());
      at = end + 2 + len + 2;
    }
    // 처리한 만큼 버퍼 앞을 잘라 낸다
    c.buf = b.subarray(at);
    return args;
  }
  function run(s: Bun.Socket<Conn>, [cmd = "", ...a]: string[]): string {
    switch (cmd.toUpperCase()) {
      case "HELLO":
        return enc.map({ server: "toy-redis", version: "0.0.1", proto: "3" });
      case "PING":
        return enc.simple("PONG");
      case "SET": {
        const ex = a.findIndex((x) => x.toUpperCase() === "EX");
        store.set(a[0]!, { value: a[1]!, expiresAt: ex >= 0 ? Date.now() + Number(a[ex + 1]) * 1000 : undefined });
        return enc.simple("OK");
      }
      case "GET": {
        const e = live(a[0]!);
        return enc.bulk(typeof e?.value === "string" ? e.value : null);
      }
      case "INCR": {
        const e = live(a[0]!);
        const n = Number(e?.value ?? 0) + 1;
        store.set(a[0]!, { value: String(n), expiresAt: e?.expiresAt });
        return enc.int(n);
      }
      case "EXPIRE": {
        const e = live(a[0]!);
        if (!e) return enc.int(0);
        e.expiresAt = Date.now() + Number(a[1]) * 1000;
        return enc.int(1);
      }
      case "TTL": {
        const e = live(a[0]!);
        // Redis 규칙: -2는 키 없음, -1은 만료 시간 없음
        if (!e) return enc.int(-2);
        return enc.int(e.expiresAt === undefined ? -1 : Math.ceil((e.expiresAt - Date.now()) / 1000));
      }
      case "HSET": {
        const e = live(a[0]!);
        const h = e && typeof e.value !== "string" ? e.value : new Map<string, string>();
        let added = 0;
        for (let i = 1; i + 1 < a.length; i += 2) {
          if (!h.has(a[i]!)) added++;
          h.set(a[i]!, a[i + 1]!);
        }
        store.set(a[0]!, { value: h, expiresAt: e?.expiresAt });
        return enc.int(added);
      }
      case "HGETALL": {
        const e = live(a[0]!);
        return enc.map(e && typeof e.value !== "string" ? Object.fromEntries(e.value) : {});
      }
      case "PUBLISH": {
        const subs = subscribers.get(a[0]!) ?? new Set();
        for (const sub of subs) sub.write(enc.push([enc.bulk("message"), enc.bulk(a[0]!), enc.bulk(a[1]!)]));
        return enc.int(subs.size);
      }
      case "SUBSCRIBE":
        return a
          .map((ch) => {
            s.data.channels.add(ch);
            if (!subscribers.has(ch)) subscribers.set(ch, new Set());
            subscribers.get(ch)!.add(s);
            return enc.push([enc.bulk("subscribe"), enc.bulk(ch), enc.int(s.data.channels.size)]);
          })
          .join("");
      case "UNSUBSCRIBE":
        return (a.length ? a : [...s.data.channels])
          .map((ch) => {
            s.data.channels.delete(ch);
            subscribers.get(ch)?.delete(s);
            return enc.push([enc.bulk("unsubscribe"), enc.bulk(ch), enc.int(s.data.channels.size)]);
          })
          .join("");
      default:
        return enc.error(`unknown command '${cmd}'`);
    }
  }
  return Bun.listen<Conn>({
    hostname: "127.0.0.1",
    port: 0,
    socket: {
      open(s) {
        s.data = { buf: Buffer.alloc(0), channels: new Set() };
      },
      data(s, chunk) {
        s.data.buf = Buffer.concat([s.data.buf, chunk]);
        let out = "";
        for (let args = parse(s.data); args; args = parse(s.data)) out += run(s, args);
        if (out) s.write(out);
      },
      close(s) {
        for (const ch of s.data.channels) subscribers.get(ch)?.delete(s);
      },
    },
  });
}

// Level: Intermediate. Bun.redis: a built-in Redis client (no ioredis).
//
// The official sample: redis.set/get, redis.hset("user:1", {...}),
// redis.expire(key, 3600), and a subscriber from redis.duplicate() that
// calls subscribe("events", cb). This example uses each of those in the
// patterns they exist for:
//   GET  /hits            INCR: an atomic counter shared by all servers
//   GET  /square?n=7      cache-aside: look in Redis first, compute and
//                         SET ... EX 30 on a miss (expires by itself)
//   POST /profile         HSET a hash + EXPIRE; GET /profile -> HGETALL
//   POST /publish?msg=hi  PUBLISH; GET /events shows what the subscriber got
//
// How the client works
//   - `redis` (default export) reads $REDIS_URL (or localhost:6379);
//     new RedisClient(url, options) makes your own. It connects lazily on
//     the first command and reconnects automatically.
//   - Commands sent while others are in flight are PIPELINED: written
//     back-to-back on one connection, answers matched in order. 20
//     concurrent INCRs cost about one round trip, not 20.
//   - A connection in subscribe mode can only (un)subscribe, so pub/sub
//     needs a SECOND connection: `await client.duplicate()`.
//   - Unusual commands: client.send("CMD", ["arg", ...]).
//   - Keys here start with "bun-demo:" so they never collide with real data.
//
// No Redis needed: unless BUN_DEMO_REDIS_URL is set, the local startToyRedis() helper
// runs a tiny server that speaks the Redis wire protocol (RESP3) for just
// the commands used here. The real RedisClient talks to it exactly as it
// would to Redis. It is a teaching toy (no persistence, no eviction, 10
// commands), not a Redis replacement.
// Try:
//   curl localhost:3067/hits
//   curl 'localhost:3067/square?n=12'     # twice: cached:false then true
//   curl -X POST 'localhost:3067/profile?name=Alice&plan=pro' && curl localhost:3067/profile
//   curl -X POST 'localhost:3067/publish?msg=deployed' && curl localhost:3067/events

const external = Bun.env.BUN_DEMO_REDIS_URL;
const toy = external ? null : startToyRedis();
const url = external ?? `redis://127.0.0.1:${toy!.port}`;
const client = new RedisClient(url, { connectionTimeout: 3000, autoReconnect: true });
const subscriber = await client.duplicate();
const CHANNEL = "bun-demo:events";
const received: { channel: string; message: string; at: string }[] = [];
// 메시지가 올 때마다 콜백이 불린다. 최근 20개만 남긴다
await subscriber.subscribe(CHANNEL, (message, channel) => {
  received.push({ channel, message, at: new Date().toISOString() });
  if (received.length > 20) received.shift();
});

const server = Bun.serve({
  port: 3067,
  routes: {
    "/": () => Response.json({ backend: external ? "external redis (BUN_DEMO_REDIS_URL)" : "in-process toy RESP3 server" }),
    "/hits": async () => Response.json({ hits: await client.incr("bun-demo:hits") }),
    "/square": async (req) => {
      const n = Number(qp(req, "n"));
      if (!Number.isInteger(n) || Math.abs(n) > 1e6) throw new HttpError(400, "n: an integer");
      const key = `bun-demo:square:${n}`;
      const hit = await client.get(key);
      if (hit !== null) return Response.json({ n, square: Number(hit), cached: true, ttl: await client.ttl(key) });
      await Bun.sleep(100); // pretend this is expensive
      const square = n * n;
      // EX 30: 30초 뒤에 Redis가 알아서 지운다
      await client.set(key, String(square), "EX", 30);
      return Response.json({ n, square, cached: false, ttl: 30 });
    },
    "/profile": {
      POST: async (req) => {
        const name = (qp(req, "name") ?? "").slice(0, 50);
        const plan = qp(req, "plan") ?? "free";
        if (!name || !["free", "pro"].includes(plan)) throw new HttpError(400, "name=...&plan=free|pro");
        await client.hset("bun-demo:user:1", { name, plan, updatedAt: Date.now() });
        await client.expire("bun-demo:user:1", 3600);
        return Response.json({ saved: true, ttl: await client.ttl("bun-demo:user:1") });
      },
      GET: async () => Response.json(await client.hgetall("bun-demo:user:1")),
    },
    "/publish": {
      POST: async (req) => {
        const msg = (qp(req, "msg") ?? "").slice(0, 200);
        if (!msg) throw new HttpError(400, "msg=...");
        // publish는 메시지를 받은 구독자 수를 돌려준다
        return Response.json({ receivers: await client.publish(CHANNEL, msg) });
      },
    },
    "/events": () => Response.json(received),
    "/pipelining": async () => {
      const t0 = performance.now();
      const values = await Promise.all(Array.from({ length: 20 }, () => client.incr("bun-demo:pipelined")));
      return Response.json({ last: values.at(-1), commands: values.length, ms: Math.round((performance.now() - t0) * 10) / 10 });
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`67 bun_redis ★ → ${server.url}  (${external ? "external" : "toy server"})`);
// To stop only this example from code, use this sequence:
//   await server.stop();
//   subscriber.close();
//   client.close();
//   toy?.stop(true);
}

// ========== [68] 68_redis_bytes.ts ==========
// ◇ Bun 1.5.0 edition. Level: Intermediate.
// Needs a real Redis: set BUN_DEMO_REDIS_URL. { buffer: true } returns a
// Buffer, so bytes that are not UTF-8 survive. (getBuffer() is deprecated.)
{
// 68. Bun.redis { buffer: true } — 바이너리 읽기
// 확인: curl -X POST http://localhost:3068/

  const server = Bun.serve({
    port: 3068,
    routes: {
      "/": {
        async POST() {
          const url = Bun.env.BUN_DEMO_REDIS_URL;
          if (!url) return new Response("Set BUN_DEMO_REDIS_URL to a test Redis server\n", { status: 503 });
          const redis = new Bun.RedisClient(url, { maxRetries: 0 });
          const key = `allblue:1.5.0:${crypto.randomUUID()}`;
          try {
            await redis.hset(key, "payload", new Uint8Array([0xff, 0x00, 0x61]));
            await redis.expire(key, 60);
            const value = await redis.hget(key, "payload", { buffer: true });
            if (!Buffer.isBuffer(value)) throw new Error("Expected a Buffer");
            return Response.json({ type: "Buffer", hex: value.toString("hex") });
          } finally {
            try {
              if (redis.connected) await redis.del(key);
            } finally {
              redis.close();
            }
          }
        },
      },
    },
  });

console.log(`68 redis_bytes → ${server.url}`);
}

// ========== [69] 69_redis_increx.ts ==========
// ◇ Bun 1.5.0 edition. Level: Intermediate.
// Needs Redis 8.8 or newer: set BUN_DEMO_REDIS_URL. INCREX sets the step,
// an upper bound and a TTL in one atomic command: a rate limiter without Lua.
{
// 69. Redis INCREX — 상한 · 만료가 있는 증가
// 확인: curl -X POST http://localhost:3069/

  const server = Bun.serve({
    port: 3069,
    routes: {
      "/": {
        async POST() {
          const url = Bun.env.BUN_DEMO_REDIS_URL;
          if (!url) return new Response("Set BUN_DEMO_REDIS_URL to a test Redis server\n", { status: 503 });
          const redis = new Bun.RedisClient(url, { maxRetries: 0 });
          const key = `allblue:1.5.0:increx:${crypto.randomUUID()}`;
          try {
            const first = await redis.increx(key, "BYINT", 3, "UBOUND", 5, "EX", 60);
            const capped = await redis.increx(key, "BYINT", 3, "UBOUND", 5, "SATURATE");
            return Response.json({ first, capped, ttlSeconds: await redis.ttl(key) });
          } finally {
            try {
              if (redis.connected) await redis.del(key);
            } finally {
              redis.close();
            }
          }
        },
      },
    },
  });

console.log(`69 redis_increx → ${server.url}`);
}

// ========== [70] 70_bun_s3.ts ==========
// ★ IMPORTANT — official bun.com showcase sample "S3".
{
// Level: Intermediate. Bun.s3: read, write and presign objects on any
// S3-compatible store (AWS S3, Cloudflare R2, MinIO, DigitalOcean ...).
//
// The official sample: s3.file("uploads/avatar.png"), file.write(bytes,
// { type }), file.presign({ expiresIn: 3600 }), file.exists().
//
// How it works
//   - s3.file(key) returns an S3File: LAZY like Bun.file(), nothing is
//     fetched until you call .text()/.bytes()/.stream()/.exists()/.write().
//     .slice(a, b) becomes an HTTP Range request.
//   - Bun.write(s3file, Bun.file("local")) copies a file up, streaming.
//   - The default `s3` reads S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY,
//     S3_BUCKET, S3_ENDPOINT, S3_REGION (or the AWS_* names). new
//     S3Client({...}) takes the same values explicitly.
//   - presign() is pure local computation: an HMAC-SHA256 signature
//     (AWS Signature V4) over method, key and expiry, using your secret
//     key. It needs NO network, which is why it works in this demo even
//     without a bucket. Anyone holding the URL can do exactly that one
//     operation until it expires, and nothing else.
//
// The pattern shown: clients upload and download DIRECTLY with S3 using
// presigned URLs; your server only decides who may do what and signs.
// Your server never carries the bytes, so large files cost it nothing.
//   GET /presign?key=uploads/avatar.png&method=PUT  -> URL to PUT to
//   GET /download/uploads/avatar.png                -> 302 to a GET URL
//   PUT /objects/<key>  and  GET /objects/<key>     -> server-side copy
//                       (needs BUN_DEMO_S3=1 and a real bucket)
// Try:
//   curl 'localhost:3070/presign?key=uploads/avatar.png&method=PUT&type=image/png'
//   curl -i localhost:3070/download/uploads/avatar.png
//   curl -X PUT --data-binary @some.png localhost:3070/objects/uploads/x.png   # 503 unless enabled

const { S3Client } = await import("bun");

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

/** Read a query parameter. */
const qp = (req: Request, name: string) => new URL(req.url).searchParams.get(name);

const live = Bun.env.BUN_DEMO_S3 === "1";
// With no bucket configured, a client with dummy keys still presigns
// (the URLs just will not work against a real server).
const s3 = live
  ? new S3Client()
  : new S3Client({ accessKeyId: "DEMOKEY", secretAccessKey: "DEMOSECRET", bucket: "demo-bucket", endpoint: "http://127.0.0.1:9000", region: "us-east-1" });
// (?!.*\.\.) : 문자열 어디에도 '..'가 없을 때만 통과
const KEY = /^(?!.*\.\.)[A-Za-z0-9][A-Za-z0-9/_.-]{0,200}$/;
const checkKey = (key: string) => {
  if (!KEY.test(key)) throw new HttpError(400, "key: [A-Za-z0-9/_.-], no '..'");
  return key;
};
const needLive = () => {
  if (!live) throw new HttpError(503, "S3 is not configured: set BUN_DEMO_S3=1 and S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_BUCKET, S3_ENDPOINT");
};

const server = Bun.serve({
  port: 3070,
  routes: {
    "/": () => Response.json({ live }),
    "/presign": (req) => {
      const key = checkKey(qp(req, "key") ?? "");
      const method = (qp(req, "method") ?? "GET").toUpperCase();
      if (method !== "GET" && method !== "PUT") throw new HttpError(400, "method: GET or PUT");
      const expiresIn = Math.min(Math.max(Number(qp(req, "expires") ?? 600) || 600, 60), 3600);
      const type = qp(req, "type") ?? undefined;
      const url = s3.file(key).presign({ method, expiresIn, type });
      return Response.json({ key, method, expiresIn, live, url });
    },
    "/download/*": (req) => {
      const key = checkKey(decodeURIComponent(new URL(req.url).pathname.slice("/download/".length)));
      return Response.redirect(s3.presign(key, { method: "GET", expiresIn: 300 }), 302);
    },
    "/objects/*": {
      PUT: async (req) => {
        needLive();
        const key = checkKey(decodeURIComponent(new URL(req.url).pathname.slice("/objects/".length)));
        const bytes = await req.bytes();
        if (bytes.byteLength > 4 * 1024 * 1024) throw new HttpError(413, "max 4 MB");
        await s3.file(key).write(bytes, { type: req.headers.get("content-type") ?? "application/octet-stream" });
        return Response.json({ key, size: bytes.byteLength }, { status: 201 });
      },
      GET: async (req) => {
        needLive();
        const key = checkKey(decodeURIComponent(new URL(req.url).pathname.slice("/objects/".length)));
        const file = s3.file(key);
        if (!(await file.exists())) throw new HttpError(404, "no such object");
        // 통째로 읽지 않고 스트림으로 바로 흘려보낸다
        return new Response(file.stream());
      },
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`70 bun_s3 ★ → ${server.url}  (${live ? "live bucket" : "presign only"})`);
}

// ========== [71] 71_bun_shell.ts ==========
// ★ IMPORTANT — official bun.com showcase sample "Shell".
{
// Level: Intermediate. Bun.$ as a scripting language: the features a
// build or deploy script uses. [55] covers the safety side (interpolation
// cannot inject, .nothrow()) and Bun.spawn; this one is about scripting.
//
// The official sample:
//   const branch = await $`git rev-parse --abbrev-ref HEAD`.text();
//   await $`bun run build`;
//   await $`gzip -9 < ${res} > data.json.gz`;
// VERIFIED ON 1.4.4: the last line throws a parse error ("expected a
// command or assignment but got: Redirect"). Bun's shell does not accept
// an input AND an output redirect on the same command. Two forms that
// work, both used below:
//   await $`gzip -9 < ${res} | cat > ${outPath}`;      // pipe, then redirect
//   const r = await $`gzip -9 < ${res}`.quiet(); await Bun.write(outPath, r.stdout);
//
// What the steps at GET /script show
//   .text() .json() .lines()   read stdout as text, parsed JSON, or line
//                              by line (async iterator; note the trailing "")
//   .cwd(dir)                  run in another folder (no `cd` state leaks)
//   .env({...})                REPLACES the environment for that command:
//                              $HOME is empty afterwards (verified). Spread
//                              process.env in if you only want to add.
//   < ${response}              a Response/Blob/Buffer as stdin, no temp file
//   cat, echo, ls, mkdir, rm   built into Bun Shell, so they work on Windows too
//   > ${buffer}                stdout straight into a JS Buffer
//   *.txt                      globs are expanded by Bun itself (also on
//                              Windows, where there is no bash)
//   $.escape(s)                how an interpolated value is quoted
//   ShellError                 a non-zero exit THROWS with .exitCode, .stderr
// Commands like echo, ls, cat, mkdir, rm, cd, pwd are built into Bun's
// shell and behave the same on every OS; gzip and git are real programs
// from PATH (the gzip step is skipped if gzip is missing).
// Try:
//   curl localhost:3071/script

const { $ } = await import("bun");
const { tmpdir } = await import("node:os");

// Resolve the git command from the script directory, or cwd in a compiled binary.
const compiled = import.meta.dir.startsWith("/$bunfs") || import.meta.dir.includes("~BUN");
const BASE_DIR = compiled ? process.cwd() : import.meta.dir;

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

const WORK = `${tmpdir()}/bun-all-ts-shell`;

const server = Bun.serve({
  port: 3071,
  routes: {
    "/script": async (req, srv) => {
      srv.timeout(req, 30);
      const steps: Record<string, unknown> = {};
      await $`mkdir -p ${WORK}/out`;
      await Bun.write(`${WORK}/a.txt`, "alpha\n");
      await Bun.write(`${WORK}/b.txt`, "beta\n");
      await Bun.write(`${WORK}/notes.md`, "# not a txt\n");

      steps.glob = (await $`ls *.txt`.cwd(WORK).text()).split(/\s+/).filter(Boolean).sort();
      steps.json = await $`echo ${JSON.stringify({ ok: true, n: 3 })}`.json();
      const lines: string[] = [];
      for await (const line of $`cat a.txt b.txt`.cwd(WORK).lines()) lines.push(line);
      steps.lines = lines;
      steps.envReplaced = (await $`echo "$GREETING|$HOME|"`.env({ GREETING: "hi" }).text()).trim();
      steps.envAdded = (await $`echo "$GREETING"`.env({ ...process.env, GREETING: "hi" }).text()).trim();
      // `cat` is built into Bun Shell on every OS (wc is not, e.g. on Windows).
      steps.stdinFromResponse = String((await $`cat < ${new Response("1\n2\n3\n")}`.text()).split("\n").filter(Boolean).length);
      const buf = Buffer.alloc(32);
      await $`echo into-a-buffer > ${buf}`;
      steps.stdoutToBuffer = buf.toString().replace(/\0+$/, "").trim();
      steps.escape = $.escape("a b; rm -rf /");

      if (Bun.which("gzip")) {
        const gz = `${WORK}/out/data.json.gz`;
        const payload = JSON.stringify({ items: Array.from({ length: 50 }, (_, i) => ({ i, name: `item-${i}` })) });
        let doubleRedirect = "worked";
        try {
          await $`gzip -9 < ${new Response(payload)} > ${gz}`.quiet();
        } catch (err) {
          doubleRedirect = `fails on ${Bun.version}: ${(err as Error).message}`;
        }
        await $`gzip -9 < ${new Response(payload)} | cat > ${gz}`;
        const roundTrip = new TextDecoder().decode(Bun.gunzipSync(await Bun.file(gz).bytes()));
        steps.gzip = { doubleRedirect, pipeForm: roundTrip === payload, bytes: { json: payload.length, gzip: Bun.file(gz).size } };
      } else {
        steps.gzip = "skipped: gzip is not on PATH";
      }

      const branch = await $`git rev-parse --abbrev-ref HEAD`.cwd(BASE_DIR).nothrow().quiet();
      steps.gitBranch = branch.exitCode === 0 ? branch.text().trim() : `(not a git checkout: exit ${branch.exitCode})`;
      try {
        await $`ls ${WORK}/does-not-exist`.quiet();
      } catch (err) {
        const e = err as { name: string; exitCode: number };
        steps.error = { name: e.name, exitCode: e.exitCode };
      }
      return Response.json(steps);
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`71 bun_shell ★ → ${server.url}script`);
}

// ========== [72] 72_fetch_extras.ts ==========
{

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

// UPDATED: embedded development certificate for [81] and [84].
// It is a self-signed cert for CN=localhost (SAN localhost, 127.0.0.1),
// valid until 2027-11-17. Its private key is public on purpose: it is a
// throwaway for local testing, NEVER use it for a real host. ensureDevCert()
// writes it to _certs/ only if the files are missing, so if you regenerate
// the pair with the openssl command shown in [81], yours are used instead.
// (Bun has no built-in X.509 generator, which is why it is embedded and
// not created at run time.)
const DEV_TLS_KEY = `-----BEGIN PRIVATE KEY-----
MIIEvAIBADANBgkqhkiG9w0BAQEFAASCBKYwggSiAgEAAoIBAQCy071/bSju8xMX
CNEwhrtyPGuxwNnhsWDx+J0vdWjZLOO0o79a85NBlOlXT7lOMEyHQNQhxj985RjC
9qH+K4j+FoBBqeZ3mC6upe7PHzuMfxZ7fkZ57aTS6TXJohy/J7bj/dV62SD3gFsr
J1qmDafHTW1B2Br6X+7IWQhfEphqWJu2lpK1peieVK38oH9y4Kk9jCzFqxJt/5Pg
i6TRDsJPOYm8U99aIcEkPuWo/BHG6gexIhjLHGdPFuh74mX9ydBhSUR80fl5R/rT
vrlhwNE9Agsa69wQ6f2gQD4SqR+TjMljzBhFwSVKBRkS6intnnGNA/kAnze4X59o
NrNdRjw9AgMBAAECggEAHIE45wtw52nSpKzQn4ISdfqglgRuFpYuJFPjRlHaRSft
IfmqAmbqFZ2Vdkfse0SipjqUtc+ChjeEc2tZ1gh9fTb7+buJ041r/4XOo7BQTyxg
2o190Wiqib4Hx1yyZVwAwKXQ9hSPNzR8E8xhnC94C4JRhJncbwWEq+XZOkJeDjFO
JuBPuOTcFT+uPOCEDYssOh98j6XqCYdKBLLYSlTOfsNSmpgcIBx0HaNIo/WYkSGM
qUlSYXy7pDor/5asPi1TaLWiZscyl2GK5DyBurSaoi4zfHW3qRmEg+ecvddYoETG
vqGqCZHnmyVroyGzj+ob8i6i6wDCpesm7DFi9N1p9wKBgQDpDVoDFou6VrgvDidt
SLORGzJ3fw8wKRggXQDlnRVdn5ZuruAzPZVdOtd7jYjuehhqdUNdx4Q36BTT8YkA
oEtnriBM2xCdCCLTe5kC6oO2SY0pUdRDr3o4aKV2y9KeEtSzC5oz9nNrGD/nYSfq
+gwR6yvO+OnLVZTA40BALkLfdwKBgQDEb4OWtf0a7gL3m+gYpSQLhMj45XTK5Fr+
uCvsAfF1Kh8lJqadURyHJht59N8u8nBB90p6frJXizt3orQrbMV/jPd2fQTHoOQ0
46MMcHFB8e3Tiy98RuR22XmCGRI3EEbL7DAP4Bj/re2olUMw1VCtSLPU9GsRrFn/
05tFu0A26wKBgB2RhxkbNDE5LXcy6YexEK9ZbwbARTIMFLaOdj2rt3lAdTqnz2RQ
7PF+NLbFV1lCfnSLWje8x6a8OGBHpeVBcS+/ZPO7W5lA3gJNDTXUgU+Qd2uFqVPJ
IM2lYVD4PUm3A+uPjkoHe89brUfzCLiEbyGa390LscYNnqj2bEF4XR2zAoGAEoeK
XB8SnwWwlfbI7/oz6jo+UuwiFjlwM/LfgcW1Jx4wDesVcGWEUWNQ2DI3E1CfMjnH
dsKYxBVIKMLaR/ZcsulzNmQYnVQZ8rs+WCALLvNJQdkxQ4HUbzmYcqM2yqboZrgC
2JyE/ylC79IUonicwZvICuB7cRFW9ADb9rnxFr0CgYB/Ljfz21ysTe8NAYbdysAF
8Ry6EE0dfoFeY5vK3zH5yzl6ki3IRxvrJ/MLovz9Gb3SwQ9NMY1oOL+BX/sqbz/s
+44j6PNiDxKkXspFT78zLrHil2A4gRQKr0hGENm0w/3EmAd850S9DqPBp03fs2+C
YV+sSmx1MlybXeqb/RdK+A==
-----END PRIVATE KEY-----
`;

const DEV_TLS_CERT = `-----BEGIN CERTIFICATE-----
MIIDJTCCAg2gAwIBAgIUR71oiAgPzmRdlZfRGD6FTxxxXvswDQYJKoZIhvcNAQEL
BQAwFDESMBAGA1UEAwwJbG9jYWxob3N0MB4XDTI2MTExNzE4MTAwMVoXDTI3MTEx
NzE4MTAwMVowFDESMBAGA1UEAwwJbG9jYWxob3N0MIIBIjANBgkqhkiG9w0BAQEF
AAOCAQ8AMIIBCgKCAQEAstO9f20o7vMTFwjRMIa7cjxrscDZ4bFg8fidL3Vo2Szj
tKO/WvOTQZTpV0+5TjBMh0DUIcY/fOUYwvah/iuI/haAQanmd5gurqXuzx87jH8W
e35Gee2k0uk1yaIcvye24/3Vetkg94BbKydapg2nx01tQdga+l/uyFkIXxKYalib
tpaStaXonlSt/KB/cuCpPYwsxasSbf+T4Iuk0Q7CTzmJvFPfWiHBJD7lqPwRxuoH
sSIYyxxnTxboe+Jl/cnQYUlEfNH5eUf60765YcDRPQILGuvcEOn9oEA+Eqkfk4zJ
Y8wYRcElSgUZEuop7Z5xjQP5AJ83uF+faDazXUY8PQIDAQABo28wbTAdBgNVHQ4E
FgQUuod3Da40T45eA/RG9Y7/05hkAfwwHwYDVR0jBBgwFoAUuod3Da40T45eA/RG
9Y7/05hkAfwwDwYDVR0TAQH/BAUwAwEB/zAaBgNVHREEEzARgglsb2NhbGhvc3SH
BH8AAAEwDQYJKoZIhvcNAQELBQADggEBABQM+TyI3hgdAHJzdlzOSzc2rfDwei6t
V9tlun23DVxw9Gaj/1nKY0AvUR19PTUYSK+jOV2ZDnLQkZmgL9LCpfP60qLT4b2Z
SwQfCo7EGIhTTaZoQpTliixMV2snjHWJdW204zyIK32V9S4VKX7FuPYTg3u1RYkn
OO+3l14cqrW3ss0yMGGuEtNuUvVSe0L/AcFfKWePyozuOK6ossqRCel9/hdePfSp
DjLMcWZMmUNXcIew5dkGwpaBlcoss/KPfJd1y18W4Xp+uKL/3GBF/yPS7FnP9tGD
+2PCrlsIZVke4aYNYRa8P3ZVhKJgy1t8trh96OevZ5+CMW/fcQBp0QM=
-----END CERTIFICATE-----
`;

// Level: Intermediate. fetch() options that only Bun has. [78] uses fetch
// as a reverse proxy and [101] covers timeouts, retries and streaming; this
// one shows the transport options from bun.com's "HTTP/2, proxies, unix
// sockets" line:
//   unix: path        talk HTTP over a unix domain socket instead of TCP
//                     (Docker's API or a local daemon, for example). The
//                     host in the URL is then only used for the Host header.
//   proxy: url        send the request through an HTTP proxy. For http://
//                     targets the proxy receives the ABSOLUTE URL in the
//                     request line ("GET http://host/path"); for https://
//                     targets fetch uses CONNECT and the proxy only relays
//                     encrypted bytes.
//   tls: { ca }       trust a specific certificate authority, e.g. your
//                     company CA or a self-signed dev cert. This is the
//                     correct fix for "self signed certificate" errors;
//                     tls: { rejectUnauthorized: false } turns ALL checking
//                     off and must never ship.
//   decompress: false keep the body compressed (Bun otherwise decodes gzip,
//                     br, zstd, deflate for you, see [17]).
//   verbose: true     print request/response headers to stdout (debugging).
// A tiny forward proxy is started on a random port to make the proxy step
// observable: it records the request line it received.
// Try:
//   curl localhost:3072/report

const { mkdtemp, rm } = await import("node:fs/promises");
const { tmpdir } = await import("node:os");
const { join } = await import("node:path");

// Start local targets for this report and close them when it finishes.
// The short directory prefix keeps the Unix socket path within OS limits.
async function transportReport() {
  const socketDirectory = await mkdtemp(join(process.platform === "win32" ? tmpdir() : "/tmp", "allblue-fetch-"));
  const socketPath = join(socketDirectory, "http.sock");
  const fixtures: Array<ReturnType<typeof Bun.serve>> = [];
  const report: Record<string, unknown> = {};

  // A failed probe is recorded so the remaining transport options can be tested.
  const attempt = async (name: string, fn: () => Promise<unknown>) => {
    try {
      report[name] = await fn();
    } catch (err) {
      const error = err as { code?: string; message: string };
      report[name] = { error: error.code ?? error.message };
    }
  };

  try {
    const http = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      routes: {
        "/": Response.json({ message: "Local proxy target" }),
        "/data": () => new Response(Bun.gzipSync("Compressed fixture"), {
          headers: { "Content-Encoding": "gzip", "Content-Type": "text/plain" },
        }),
      },
    });
    fixtures.push(http);

    const proxied: string[] = [];
    await attempt("unixSocket", async () => {
      const unix = Bun.serve({ unix: socketPath, routes: { "/health": new Response("OK") } });
      fixtures.push(unix);
      const response = await fetch("http://localhost/health", { unix: socketPath });
      return { status: response.status, body: await response.text() };
    });

    await attempt("proxy", async () => {
      const proxy = Bun.serve({
        hostname: "127.0.0.1",
        port: 0,
        fetch(req) {
          // The proxy sees an absolute URL. Forward only to the local fixture.
          if (new URL(req.url).origin !== http.url.origin) {
            return new Response("Unknown proxy target", { status: 403 });
          }
          proxied.push(`${req.method} ${req.url}`);
          return fetch(req.url, { method: req.method, redirect: "manual" });
        },
      });
      fixtures.push(proxy);
      const response = await fetch(http.url, { proxy: proxy.url.href });
      await response.body?.cancel();
      return { status: response.status, proxySaw: proxied };
    });

    const https = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      tls: { key: DEV_TLS_KEY, cert: DEV_TLS_CERT },
      fetch: () => Response.json({ protocol: "https" }),
    });
    fixtures.push(https);

    await attempt("tlsWithCa", async () => {
      const response = await fetch(https.url, { tls: { ca: DEV_TLS_CERT } });
      return { status: response.status, protocol: ((await response.json()) as { protocol: string }).protocol };
    });
    await attempt("tlsWithoutCa", async () => {
      const response = await fetch(https.url);
      await response.body?.cancel();
      return { status: response.status };
    });
    await attempt("decompressFalse", async () => {
      const response = await fetch(new URL("/data", http.url), {
        headers: { "Accept-Encoding": "gzip" },
        decompress: false,
      });
      const raw = await response.bytes();
      // Every gzip stream begins with the two magic bytes 1f 8b.
      return { contentEncoding: response.headers.get("content-encoding"), rawBytes: raw.byteLength, gzipMagic: raw[0] === 0x1f && raw[1] === 0x8b };
    });

    return report;
  } finally {
    await Promise.allSettled(fixtures.map((fixture) => fixture.stop(true)));
    // Windows may still hold the socket file for a moment; it is in the temp dir.
    await rm(socketDirectory, { recursive: true, force: true }).catch(() => {});
  }
}

const server = Bun.serve({
  port: 3072,
  routes: { "/report": async () => Response.json(await transportReport()) },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`72 fetch_extras → ${server.url}report`);
}

// ========== [73] 73_fetch_session.ts ==========
// ◇ Bun 1.5.0 edition. Level: Intermediate.
// A session is a private pool: pass { session } to fetch() and its sockets
// are not shared with other requests. close() releases them all at once,
// which suits a job or a tenant. (Added in 1.4.3.)
{
// 73. Bun.FetchSession — fetch 전용 연결 풀
// 확인: curl http://localhost:3073/

  const server = Bun.serve({
    port: 3073,
    async fetch() {
      const upstream = Bun.serve({ port: 0, fetch: (req, srv) => Response.json(srv.requestIP(req)?.port) });
      const session = new Bun.FetchSession();
      try {
        const ask = async (options: RequestInit & { session?: unknown }) =>
          (await fetch(upstream.url, options)).json();
        const shared = await ask({});
        const first = await ask({ session });
        const second = await ask({ session });
        return Response.json({ reusedInSession: first === second, separateFromShared: first !== shared });
      } finally {
        session.close();
        upstream.stop(true);
      }
    },
  });

console.log(`73 fetch_session → ${server.url}`);
}

// ========== [74] 74_bun_secrets.ts ==========
{
// Level: Intermediate. Bun.secrets: store credentials in the OS keychain
// instead of plain-text dotfiles.
//   macOS -> Keychain, Linux -> libsecret (GNOME Keyring / KWallet),
//   Windows -> Credential Manager. Values are encrypted at rest by the OS
//   and tied to the logged-in user.
// API (all async, run off the main thread):
//   await secrets.set({ service, name, value })
//   await secrets.get({ service, name })      -> string | null
//   await secrets.delete({ service, name })   -> true if something was deleted
// `service` is your app's id, `name` the credential's id.
// Where it fits: CLIs and desktop tools (a GitHub token for your CLI,
// instead of ~/.mytoolrc). Where it does not: servers and containers,
// which usually have no keychain session; use environment variables or a
// secrets manager there.
// Because it WRITES to your real keychain (and the OS may show a prompt),
// it only runs when you start allblue.ts with BUN_DEMO_SECRETS=1. It uses
// service "bun-all-ts-demo" and never returns the stored value, only
// whether it exists and its length.
// Try:
//   BUN_DEMO_SECRETS=1 bun allblue.ts
//   curl -X PUT localhost:3074/secret -H 'Content-Type: application/json' -d '{"value":"ghp_example"}'
//   curl localhost:3074/secret
//   curl -X DELETE localhost:3074/secret

const { secrets } = await import("bun");

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

/**
 * Read a JSON body safely:
 *   415 if Content-Type is not JSON (so a form post is not misread),
 *   413 if bigger than `limit` (checked while the bytes ARRIVE: the body
 *       stream is read chunk by chunk and abandoned as soon as it is too big,
 *       so a 1 GB body costs `limit` bytes of memory, not 1 GB),
 *   400 if it is not valid JSON.
 * Compare with `await req.json()` in [05]/[37], which does none of this.
 */
async function readJsonCapped(req: Request, limit = 64 * 1024): Promise<unknown> {
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) {
    throw new HttpError(415, "send Content-Type: application/json");
  }
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limit) throw new HttpError(413, `body is larger than ${limit} bytes`);
  if (!req.body) throw new HttpError(400, "request has no body");
  const sink = new Bun.ArrayBufferSink(); // a growable native byte buffer
  sink.start({ asUint8Array: true });
  let total = 0;
  for await (const chunk of req.body) {
    total += chunk.byteLength;
    if (total > limit) throw new HttpError(413, `body is larger than ${limit} bytes`);
    sink.write(chunk);
  }
  try {
    return JSON.parse(new TextDecoder().decode(sink.end() as Uint8Array));
  } catch {
    throw new HttpError(400, "body is not valid JSON");
  }
}

const enabled = Bun.env.BUN_DEMO_SECRETS === "1";
const ID = { service: "bun-all-ts-demo", name: "demo-token" };
const needEnabled = () => {
  if (!enabled) throw new HttpError(503, "disabled: start allblue.ts with BUN_DEMO_SECRETS=1 to use the OS keychain");
};

const server = Bun.serve({
  port: 3074,
  routes: {
    "/": () => Response.json({ enabled, service: ID.service, name: ID.name }),
    "/secret": {
      GET: async () => {
        needEnabled();
        const value = await secrets.get(ID);
        return Response.json({ found: value !== null, length: value?.length ?? 0 });
      },
      PUT: async (req) => {
        needEnabled();
        const body = (await readJsonCapped(req, 4096)) as { value?: unknown };
        if (typeof body.value !== "string" || body.value.length < 1 || body.value.length > 1000) throw new HttpError(422, "value: 1-1000 characters");
        await secrets.set({ ...ID, value: body.value });
        return Response.json({ stored: true });
      },
      DELETE: async () => {
        needEnabled();
        return Response.json({ deleted: await secrets.delete(ID) });
      },
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`74 bun_secrets → ${server.url}  (${enabled ? "keychain enabled" : "disabled"})`);
}

// ========== [75] 75_rsa_signatures.ts ==========
// NEW in Bun 1.4.5 edition.
{
// Level: Intermediate. Digital signatures with node:crypto, including the
// hashes Bun 1.4.5 fixed.
// A signature proves who produced some bytes and that nobody changed them:
// sign with the PRIVATE key, anyone checks it with the PUBLIC key. An HMAC
// (the HS256 JWT in [88]) needs the same secret on both sides; a signature
// does not, so the public key can be published (GET /public-key).
// node:crypto (Node's API, built into Bun):
//   generateKeyPairSync("rsa", { modulusLength: 2048 })  -> { publicKey, privateKey }
//   sign(alg, data, privateKey)           -> Buffer, the signature
//   verify(alg, data, publicKey, sig)     -> boolean
//   sign(alg, data, { key, padding: constants.RSA_PKCS1_PSS_PADDING, saltLength })
//                                         RSA-PSS instead of PKCS#1 v1.5
// `alg` is the hash that is signed. sha256 is the usual choice. Before Bun
// 1.4.5, an RSA key with sha3-256/384/512, sha512-224, sha512-256 or
// ripemd160 threw ERR_OSSL_RSA_UNKNOWN_ALGORITHM_TYPE; 1.4.5 accepts them
// as Node.js does. You meet them when another system dictates the hash:
// SHA-3 in newer standards, RIPEMD-160 in older PGP-era formats.
// GET /algorithms signs and verifies once with every hash and shows
// which ones this Bun supports.
// PKCS#1 v1.5 signatures are deterministic (same input -> same bytes).
// PSS mixes in a random salt: two signatures differ, both verify. Prefer
// PSS for new designs, PKCS#1 v1.5 when a format requires it (JWT RS256).
// The key pair is made at start-up and lives only in memory. A real app
// loads its private key from a secret store ([74] Bun.secrets, or the
// environment), never from git.
// Try:
//   curl localhost:3075/algorithms
//   curl localhost:3075/public-key
//   curl -X POST 'localhost:3075/sign?alg=sha3-256' --data-binary 'hello'
//   curl -X POST 'localhost:3075/sign?alg=sha3-256&pss=1' --data-binary 'hello'
//   curl -X POST localhost:3075/verify -H 'Content-Type: application/json' \
//     -d '{"alg":"sha3-256","data":"hello","signature":"<signature from /sign>"}'

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

/**
 * Read a JSON body safely:
 *   415 if Content-Type is not JSON (so a form post is not misread),
 *   413 if bigger than `limit` (checked while the bytes ARRIVE: the body
 *       stream is read chunk by chunk and abandoned as soon as it is too big,
 *       so a 1 GB body costs `limit` bytes of memory, not 1 GB),
 *   400 if it is not valid JSON.
 * Compare with `await req.json()` in [05]/[37], which does none of this.
 */
async function readJsonCapped(req: Request, limit = 64 * 1024): Promise<unknown> {
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) {
    throw new HttpError(415, "send Content-Type: application/json");
  }
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limit) throw new HttpError(413, `body is larger than ${limit} bytes`);
  if (!req.body) throw new HttpError(400, "request has no body");
  const sink = new Bun.ArrayBufferSink(); // a growable native byte buffer
  sink.start({ asUint8Array: true });
  let total = 0;
  for await (const chunk of req.body) {
    total += chunk.byteLength;
    if (total > limit) throw new HttpError(413, `body is larger than ${limit} bytes`);
    sink.write(chunk);
  }
  try {
    return JSON.parse(new TextDecoder().decode(sink.end() as Uint8Array));
  } catch {
    throw new HttpError(400, "body is not valid JSON");
  }
}

/** Read a query parameter. */
const qp = (req: Request, name: string) => new URL(req.url).searchParams.get(name);

const nodeCrypto = await import("node:crypto");
// RSA 키 생성은 꽤 느려서 시작할 때 한 번만 만든다
const { privateKey, publicKey } = nodeCrypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const ALGS = ["sha256", "sha384", "sha512", "sha512-224", "sha512-256", "sha3-256", "sha3-384", "sha3-512", "ripemd160"];
const FIXED_IN_145 = new Set(["sha512-224", "sha512-256", "sha3-256", "sha3-384", "sha3-512", "ripemd160"]);
const MAX_BYTES = 64 * 1024;

const checkAlg = (value: unknown): string => {
  if (typeof value !== "string" || !ALGS.includes(value)) throw new HttpError(422, `alg must be one of: ${ALGS.join(", ")}`);
  return value;
};
// The key argument decides the padding: a bare KeyObject means PKCS#1 v1.5.
const withPadding = <K>(key: K, pss: boolean) =>
  pss ? { key, padding: nodeCrypto.constants.RSA_PKCS1_PSS_PADDING, saltLength: nodeCrypto.constants.RSA_PSS_SALTLEN_DIGEST } : key;

const server = Bun.serve({
  port: 3075,
  routes: {
    "/algorithms": () => {
      const probe = Buffer.from("probe");
      const results = ALGS.map((alg) => {
        try {
          const sig = nodeCrypto.sign(alg, probe, privateKey);
          return { alg, ok: nodeCrypto.verify(alg, probe, publicKey, sig), fixedIn145: FIXED_IN_145.has(alg) };
        } catch (err) {
          // On Bun 1.4.4 and older the FIXED_IN_145 hashes end up here.
          return { alg, ok: false, fixedIn145: FIXED_IN_145.has(alg), error: (err as { code?: string }).code ?? (err as Error).message };
        }
      });
      return Response.json({ bun: Bun.version, keyBits: 2048, results });
    },
    "/public-key": () =>
      // spki는 공개키 표준 형식, pem은 그걸 base64 텍스트로 감싼 것
      new Response(publicKey.export({ type: "spki", format: "pem" }), {
        headers: { "Content-Type": "application/x-pem-file" },
      }),
    "/sign": {
      POST: async (req) => {
        const alg = checkAlg(qp(req, "alg") ?? "sha256");
        const pss = qp(req, "pss") === "1";
        if (Number(req.headers.get("content-length")) > MAX_BYTES) throw new HttpError(413, `body is larger than ${MAX_BYTES} bytes`);
        const data = new Uint8Array(await req.arrayBuffer());
        if (data.byteLength > MAX_BYTES) throw new HttpError(413, `body is larger than ${MAX_BYTES} bytes`);
        const signature = nodeCrypto.sign(alg, data, withPadding(privateKey, pss));
        return Response.json({ alg, padding: pss ? "pss" : "pkcs1", bytes: data.byteLength, signature: signature.toString("base64url") });
      },
    },
    "/verify": {
      POST: async (req) => {
        const body = (await readJsonCapped(req, MAX_BYTES * 2)) as { alg?: unknown; data?: unknown; signature?: unknown; pss?: unknown };
        const alg = checkAlg(body.alg);
        if (typeof body.data !== "string" || typeof body.signature !== "string") throw new HttpError(422, "data and signature (base64url) must be strings");
        // base64url: + / 대신 - _ 를 써서 URL에 그대로 넣을 수 있는 base64
        const signature = Buffer.from(body.signature, "base64url");
        // verify() returns false for a wrong signature; it does not throw.
        const valid = nodeCrypto.verify(alg, Buffer.from(body.data), withPadding(publicKey, body.pss === true), signature);
        return Response.json({ alg, valid });
      },
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`75 rsa_signatures → ${server.url}algorithms`);
}

// ============================================================================
// ADVANCED [76]-[107]
// ============================================================================

// ========== [76] 76_reload.ts ==========
// Level: Advanced. Hot-swapping handlers with server.reload().
// reload() replaces routes/fetch/error while keeping the port and the open
// connections. Pass the complete set of handlers: it is a replacement, not
// a merge. Values on globalThis survive `bun --hot` module re-evaluation.
{
// 76. server.reload — 포트 유지한 채 핸들러 교체
// 실행: bun 76_reload.ts
// 확인:
//   curl http://localhost:3076/api/version   # v1
//   # 3초 후 자동 reload
//   curl http://localhost:3076/api/version   # v2
//
// bun --hot 과 병행 시: globalThis 상태는 프로세스에 남음

const g = globalThis as typeof globalThis & { __reloadCount?: number };
// ??= : 값이 없을 때만 넣는다. 핫 리로드돼도 숫자가 유지된다
g.__reloadCount ??= 0;

const server = Bun.serve({
  port: 3076,
  routes: {
    "/api/version": () =>
      Response.json({
        version: "1.0.0",
        reloadCount: g.__reloadCount,
      }),
    "/": () =>
      new Response("GET /api/version — 3초 뒤 v2 로 reload 됩니다\n"),
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`76 reload → ${server.url} (v1)`);

setTimeout(() => {
  g.__reloadCount = (g.__reloadCount ?? 0) + 1;
  server.reload({
    routes: {
      "/api/version": () =>
        Response.json({
          version: "2.0.0",
          reloadCount: g.__reloadCount,
          note: "server.reload 로 교체됨",
        }),
      "/": () => new Response("이제 v2 입니다\n"),
    },
    fetch() {
      return new Response("Not Found", { status: 404 });
    },
  });
  console.log("→ reloaded to v2 (port unchanged)");
}, 3000);
}

// ========== [77] 77_unix.ts ==========
// Level: Advanced. Unix domain socket.
// No TCP port: clients connect through a file. Faster than loopback TCP
// and protected by file permissions; typical behind nginx on one machine.
// A stale socket file from a crash makes listen fail, hence the unlink
// first. Bun's fetch can call it with fetch(url, { unix: sock }).
{

const { tmpdir } = await import("node:os");

// Keep the socket path short and unique to this process.
const socketName = `allblue-58-${process.pid}.sock`;
const UNIX_SOCK = process.platform === "win32" ? `${tmpdir()}\\${socketName}` : `/tmp/${socketName}`;

// 77. Unix domain socket — 리버스 프록시 뒤 로컬 통신
// 실행: bun --hot 77_unix.ts
// 확인:
//   curl --unix-socket <socket path printed below> http://localhost/
//   (macOS/Linux curl 지원)

const sock = UNIX_SOCK;

try {
  const { unlinkSync } = await import("node:fs");
  unlinkSync(sock);
} catch {
  // 없으면 무시
}

const server = Bun.serve({
  unix: sock,
  routes: {
    "/": () =>
      Response.json({
        ok: true,
        via: "unix",
        tip: `curl --unix-socket ${sock} http://localhost/`,
      }),
    "/health": new Response("OK"),
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`77 unix → unix:${sock}`);
// server.url 은 unix 모드에서 의미가 다를 수 있음
void server;
}

// ========== [78] 78_proxy.ts ==========
// Level: Advanced. Reverse proxy with fetch().
// Only the path and query are forwarded and the upstream host is fixed, so
// a client cannot make the server call arbitrary hosts (no SSRF). Request
// headers such as Cookie and Authorization are deliberately not forwarded.
// Verified on 1.4.4: fetch() decompresses gzip and reports the decompressed
// Content-Length, so copying that header is safe.
// Needs internet access for /proxy/*; /local works offline.
{
// 78. 리버스 프록시 — fetch 결과를 그대로 전달
// 실행: bun --hot 78_proxy.ts
// 확인:
//   curl -i http://localhost:3078/proxy/get
//   curl -i http://localhost:3078/proxy/status/418
//
// 업스트림: https://httpbin.org  (네트워크 필요)
// 오프라인 테스트용 /local 도 제공

const UPSTREAM = "https://httpbin.org";

const server = Bun.serve({
  port: 3078,
  routes: {
    "/": () =>
      new Response(
        "GET /proxy/* → httpbin.org 로 프록시\nGET /local → 로컬 에코 (오프라인용)\n",
      ),
    "/local": () =>
      Response.json({ via: "local", message: "프록시 없이 로컬 응답" }),
    "/proxy/*": async (req) => {
      const url = new URL(req.url);
      // /proxy/get → https://httpbin.org/get
      const path = url.pathname.replace(/^\/proxy/, "") || "/";
      const target = `${UPSTREAM}${path}${url.search}`;

      try {
        const upstream = await fetch(target, {
          method: req.method,
          headers: {
            accept: req.headers.get("accept") ?? "*/*",
          },
          // GET/HEAD는 본문이 없어야 해서 undefined
          body:
            req.method === "GET" || req.method === "HEAD"
              ? undefined
              : await req.arrayBuffer(),
          // manual: 리다이렉트를 따라가지 않고 그대로 클라이언트에 넘긴다
          redirect: "manual",
        });

        // 응답 헤더 일부만 전달
        const headers = new Headers();
        const pass = ["content-type", "content-length", "cache-control"];
        for (const key of pass) {
          const v = upstream.headers.get(key);
          if (v) headers.set(key, v);
        }
        headers.set("X-Proxied-From", target);

        // 본문을 다 받지 않고 스트림째로 넘긴다
        return new Response(upstream.body, {
          status: upstream.status,
          headers,
        });
      } catch (err) {
        return Response.json(
          {
            error: "upstream unreachable",
            detail: err instanceof Error ? err.message : String(err),
            tip: "오프라인이면 GET /local 사용",
          },
          { status: 502 },
        );
      }
    },
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`78 proxy → ${server.url}`);
}

// ========== [79] 79_timeout.ts ==========
// Level: Advanced. idleTimeout and server.timeout().
{
// 79. idleTimeout · server.timeout — 요청별 타임아웃 제어
// 실행: bun --hot 79_timeout.ts
// 확인:
//   curl -m 5 http://localhost:3079/fast          # 즉시
//   curl -m 5 http://localhost:3079/slow-ok       # timeout(req,0) → 완료
//   curl -m 5 http://localhost:3079/slow-default  # 기본 idle 에 걸릴 수 있음
//
// 서버 기본 idleTimeout 을 2초로 낮춰 차이를 보기 쉽게 함

const server = Bun.serve({
  port: 3079,
  idleTimeout: 2, // 초 (HTTP 유휴). 기본은 10, 최대 255, 0=비활성
  routes: {
    "/": () =>
      new Response(
        [
          "GET /fast",
          "GET /slow-ok       — server.timeout(req, 0) 후 3초 대기",
          "GET /slow-default — timeout 미설정, idleTimeout=2 에 끊길 수 있음",
          "",
        ].join("\n"),
      ),
    "/fast": () => Response.json({ ok: true }),
    "/slow-ok": async (req, srv) => {
      // 이 요청만 유휴 타임아웃 비활성
      srv.timeout(req, 0);
      await Bun.sleep(3000);
      return Response.json({ ok: true, waitedMs: 3000, timeout: "disabled" });
    },
    // Observed on 1.4.4: the outcome is NOT deterministic. Run alone, this
    // route usually completes (200 after 3 s). Inside the full self-test
    // run it was reset with ECONNRESET about 1.35 s in, every time. On reused
    // keep-alive connections fetch() sometimes retried it silently (4 s
    // instead of 3 s). So the Korean comment above is right: it CAN be cut.
    // /slow-ok, which calls srv.timeout(req, 0), completed in every run.
    // Rule: a handler that may take longer than idleTimeout must call
    // server.timeout(req, 0) (or a larger value), like /slow-ok does.
    "/slow-default": async () => {
      // idleTimeout(2s) 동안 응답이 없으면 연결이 끊길 수 있음
      await Bun.sleep(3000);
      return Response.json({ ok: true, waitedMs: 3000 });
    },
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`79 timeout → ${server.url} (idleTimeout=2s)`);
}

// ========== [80] 80_export_default.ts ==========
// Level: Advanced. Route priority.
// Bun matches: exact path > :param > /prefix/* > /*, independent of the
// order in the object. With a "/*" route, fetch() is effectively
// unreachable for normal requests.
{
// 80. export default · 와일드카드 라우트 · 우선순위
// 실행: bun 80_export_default.ts
//   (또는: bun --hot 80_export_default.ts)
// 확인:
//   curl http://localhost:3080/
//   curl http://localhost:3080/api/users/me     # exact 우선
//   curl http://localhost:3080/api/users/42     # :id
//   curl http://localhost:3080/api/other        # /api/*
//   curl http://localhost:3080/anything         # /*

// 맨 끝의 satisfies: 옵션 타입은 검사하되 추론된 타입은 그대로 둔다

const server = Bun.serve({
  port: 3080,
  routes: {
    "/": () =>
      Response.json({
        tip: [
          "exact > param > wildcard > global",
          "/api/users/me",
          "/api/users/:id",
          "/api/*",
          "/*",
        ],
      }),
    // 1) Exact
    "/api/users/me": () => Response.json({ user: "current" }),
    // 2) Parameter
    "/api/users/:id": (req) => Response.json({ userId: req.params.id }),
    // 3) Wildcard
    "/api/*": (req) => {
      const url = new URL(req.url);
      return Response.json({ catch: "api", path: url.pathname });
    },
    // 4) Global catch-all
    "/*": (req) => {
      const url = new URL(req.url);
      return Response.json({ catch: "global", path: url.pathname }, { status: 404 });
    },
  },
  fetch() {
    // routes 의 /* 가 대부분 잡음. 여기까지 오면 진짜 미매칭
    return new Response("fallback", { status: 404 });
  },
} satisfies import("bun").Serve.Options<undefined>);

console.log(`80 export_default → ${server.url}`);
}

// ========== [81] 81_tls.ts ==========
// Level: Advanced. HTTPS.
// tls.key / tls.cert accept a BunFile, a string or a Buffer. The private key
// must never be committed to git. Since 1.4.4, client certificates (mTLS)
// are requested only with requestCert: true; `ca` alone no longer does it.
{
// 81. TLS / HTTPS — 자체 서명 인증서
// 실행: bun --hot 81_tls.ts
// 확인:
//   curl -k https://localhost:3081/
//   브라우저: https://localhost:3081/  (경고 무시 — 개발용 인증서)
//
// 인증서: ./_allblue_example_data/81_tls/_certs/{key,cert}.pem
// 재발급: openssl req -x509 -newkey rsa:2048 -nodes \
//   -keyout _allblue_example_data/81_tls/_certs/key.pem \
//   -out _allblue_example_data/81_tls/_certs/cert.pem -days 365 \
//   -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"

// Give this example a separate directory for its files. A compiled binary
// writes under cwd because /$bunfs/root and ~BUN are read-only.
const compiled = import.meta.dir.startsWith("/$bunfs") || import.meta.dir.includes("~BUN");
const scriptDirectory = compiled ? process.cwd() : import.meta.dir;
const BASE_DIR = `${scriptDirectory}/_allblue_example_data/81_tls`;

// Create missing fixture files without replacing an edited copy. Bun.write()
// creates the missing parent directories, and Bun.file().exists() does a stat.
async function writeIfMissing(path: string, content: string) {
  if (!(await Bun.file(path).exists())) await Bun.write(path, content);
}

// UPDATED: embedded development certificate for [81] and [84].
// It is a self-signed cert for CN=localhost (SAN localhost, 127.0.0.1),
// valid until 2027-11-17. Its private key is public on purpose: it is a
// throwaway for local testing, NEVER use it for a real host. ensureDevCert()
// writes it to _certs/ only if the files are missing, so if you regenerate
// the pair with the openssl command shown in [81], yours are used instead.
// (Bun has no built-in X.509 generator, which is why it is embedded and
// not created at run time.)
const DEV_TLS_KEY = `-----BEGIN PRIVATE KEY-----
MIIEvAIBADANBgkqhkiG9w0BAQEFAASCBKYwggSiAgEAAoIBAQCy071/bSju8xMX
CNEwhrtyPGuxwNnhsWDx+J0vdWjZLOO0o79a85NBlOlXT7lOMEyHQNQhxj985RjC
9qH+K4j+FoBBqeZ3mC6upe7PHzuMfxZ7fkZ57aTS6TXJohy/J7bj/dV62SD3gFsr
J1qmDafHTW1B2Br6X+7IWQhfEphqWJu2lpK1peieVK38oH9y4Kk9jCzFqxJt/5Pg
i6TRDsJPOYm8U99aIcEkPuWo/BHG6gexIhjLHGdPFuh74mX9ydBhSUR80fl5R/rT
vrlhwNE9Agsa69wQ6f2gQD4SqR+TjMljzBhFwSVKBRkS6intnnGNA/kAnze4X59o
NrNdRjw9AgMBAAECggEAHIE45wtw52nSpKzQn4ISdfqglgRuFpYuJFPjRlHaRSft
IfmqAmbqFZ2Vdkfse0SipjqUtc+ChjeEc2tZ1gh9fTb7+buJ041r/4XOo7BQTyxg
2o190Wiqib4Hx1yyZVwAwKXQ9hSPNzR8E8xhnC94C4JRhJncbwWEq+XZOkJeDjFO
JuBPuOTcFT+uPOCEDYssOh98j6XqCYdKBLLYSlTOfsNSmpgcIBx0HaNIo/WYkSGM
qUlSYXy7pDor/5asPi1TaLWiZscyl2GK5DyBurSaoi4zfHW3qRmEg+ecvddYoETG
vqGqCZHnmyVroyGzj+ob8i6i6wDCpesm7DFi9N1p9wKBgQDpDVoDFou6VrgvDidt
SLORGzJ3fw8wKRggXQDlnRVdn5ZuruAzPZVdOtd7jYjuehhqdUNdx4Q36BTT8YkA
oEtnriBM2xCdCCLTe5kC6oO2SY0pUdRDr3o4aKV2y9KeEtSzC5oz9nNrGD/nYSfq
+gwR6yvO+OnLVZTA40BALkLfdwKBgQDEb4OWtf0a7gL3m+gYpSQLhMj45XTK5Fr+
uCvsAfF1Kh8lJqadURyHJht59N8u8nBB90p6frJXizt3orQrbMV/jPd2fQTHoOQ0
46MMcHFB8e3Tiy98RuR22XmCGRI3EEbL7DAP4Bj/re2olUMw1VCtSLPU9GsRrFn/
05tFu0A26wKBgB2RhxkbNDE5LXcy6YexEK9ZbwbARTIMFLaOdj2rt3lAdTqnz2RQ
7PF+NLbFV1lCfnSLWje8x6a8OGBHpeVBcS+/ZPO7W5lA3gJNDTXUgU+Qd2uFqVPJ
IM2lYVD4PUm3A+uPjkoHe89brUfzCLiEbyGa390LscYNnqj2bEF4XR2zAoGAEoeK
XB8SnwWwlfbI7/oz6jo+UuwiFjlwM/LfgcW1Jx4wDesVcGWEUWNQ2DI3E1CfMjnH
dsKYxBVIKMLaR/ZcsulzNmQYnVQZ8rs+WCALLvNJQdkxQ4HUbzmYcqM2yqboZrgC
2JyE/ylC79IUonicwZvICuB7cRFW9ADb9rnxFr0CgYB/Ljfz21ysTe8NAYbdysAF
8Ry6EE0dfoFeY5vK3zH5yzl6ki3IRxvrJ/MLovz9Gb3SwQ9NMY1oOL+BX/sqbz/s
+44j6PNiDxKkXspFT78zLrHil2A4gRQKr0hGENm0w/3EmAd850S9DqPBp03fs2+C
YV+sSmx1MlybXeqb/RdK+A==
-----END PRIVATE KEY-----
`;

const DEV_TLS_CERT = `-----BEGIN CERTIFICATE-----
MIIDJTCCAg2gAwIBAgIUR71oiAgPzmRdlZfRGD6FTxxxXvswDQYJKoZIhvcNAQEL
BQAwFDESMBAGA1UEAwwJbG9jYWxob3N0MB4XDTI2MTExNzE4MTAwMVoXDTI3MTEx
NzE4MTAwMVowFDESMBAGA1UEAwwJbG9jYWxob3N0MIIBIjANBgkqhkiG9w0BAQEF
AAOCAQ8AMIIBCgKCAQEAstO9f20o7vMTFwjRMIa7cjxrscDZ4bFg8fidL3Vo2Szj
tKO/WvOTQZTpV0+5TjBMh0DUIcY/fOUYwvah/iuI/haAQanmd5gurqXuzx87jH8W
e35Gee2k0uk1yaIcvye24/3Vetkg94BbKydapg2nx01tQdga+l/uyFkIXxKYalib
tpaStaXonlSt/KB/cuCpPYwsxasSbf+T4Iuk0Q7CTzmJvFPfWiHBJD7lqPwRxuoH
sSIYyxxnTxboe+Jl/cnQYUlEfNH5eUf60765YcDRPQILGuvcEOn9oEA+Eqkfk4zJ
Y8wYRcElSgUZEuop7Z5xjQP5AJ83uF+faDazXUY8PQIDAQABo28wbTAdBgNVHQ4E
FgQUuod3Da40T45eA/RG9Y7/05hkAfwwHwYDVR0jBBgwFoAUuod3Da40T45eA/RG
9Y7/05hkAfwwDwYDVR0TAQH/BAUwAwEB/zAaBgNVHREEEzARgglsb2NhbGhvc3SH
BH8AAAEwDQYJKoZIhvcNAQELBQADggEBABQM+TyI3hgdAHJzdlzOSzc2rfDwei6t
V9tlun23DVxw9Gaj/1nKY0AvUR19PTUYSK+jOV2ZDnLQkZmgL9LCpfP60qLT4b2Z
SwQfCo7EGIhTTaZoQpTliixMV2snjHWJdW204zyIK32V9S4VKX7FuPYTg3u1RYkn
OO+3l14cqrW3ss0yMGGuEtNuUvVSe0L/AcFfKWePyozuOK6ossqRCel9/hdePfSp
DjLMcWZMmUNXcIew5dkGwpaBlcoss/KPfJd1y18W4Xp+uKL/3GBF/yPS7FnP9tGD
+2PCrlsIZVke4aYNYRa8P3ZVhKJgy1t8trh96OevZ5+CMW/fcQBp0QM=
-----END CERTIFICATE-----
`;

async function ensureDevCert(dir: string) {
  await writeIfMissing(`${dir}/key.pem`, DEV_TLS_KEY);
  await writeIfMissing(`${dir}/cert.pem`, DEV_TLS_CERT);
}

const CERT_DIR = `${BASE_DIR}/_certs`;
await ensureDevCert(CERT_DIR); // UPDATED: creates _certs/*.pem if missing

const server = Bun.serve({
  port: 3081,
  tls: {
    // 경로 문자열이 아니라 BunFile / 내용
    key: Bun.file(`${CERT_DIR}/key.pem`),
    cert: Bun.file(`${CERT_DIR}/cert.pem`),
  },
  routes: {
    "/": () =>
      Response.json({
        ok: true,
        protocol: "https",
        tip: "curl -k https://localhost:3081/",
      }),
    "/whoami": (req, srv) =>
      Response.json({
        url: req.url,
        ip: srv.requestIP(req)?.address ?? null,
      }),
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`81 tls → ${server.url}  (curl -k ${server.url})`);
}

// ========== [82] 82_tls_cert_errors.ts ==========
// NEW in Bun 1.4.5 edition.
{
// Level: Advanced. Why did the TLS handshake fail?
// When fetch() or node:tls rejects a server's certificate, the error has
// a `code` naming the reason. Each reason has a different fix, so log the
// code (never just "TLS failed"), and never "fix" it with
// rejectUnauthorized: false:
//   CERT_HAS_EXPIRED               the cert's notAfter date has passed.
//                                  Fix: renew it (or fix the clock).
//   DEPTH_ZERO_SELF_SIGNED_CERT    self-signed and not trusted by this client.
//                                  Fix: trust that cert explicitly with `ca`.
//   UNABLE_TO_VERIFY_LEAF_SIGNATURE, UNABLE_TO_GET_ISSUER_CERT_LOCALLY
//                                  the issuing CA is unknown, or the server
//                                  does not send its intermediate certs.
//   ERR_TLS_CERT_ALTNAME_INVALID   a valid cert, but for another host name.
// What Bun 1.4.5 (a security release) changed here:
//   - An EXPIRED cert from an UNKNOWN issuer now reports CERT_HAS_EXPIRED,
//     as Node.js does, so the real problem is no longer hidden behind a
//     "not trusted" code. Trusting the cert with `ca` does not help: the
//     date is checked anyway (cases 1 and 2 below).
//   - Custom root certificates passed with `ca` are validated more
//     strictly, and some legacy ones are now rejected (Bun's bundled
//     roots are not affected). If a private CA stopped working after the
//     upgrade, inspect it with `openssl x509 -text -noout -in ca.pem` and
//     re-issue it.
//   - allowPartialTrustChain together with crl now needs the chain to end
//     at a self-issued certificate, as in Node.js.
//   - BoringSSL, lsquic (HTTP/3, [84]) and c-ares (DNS) were updated.
// This example starts two throwaway HTTPS servers on random ports, bound
// to 127.0.0.1: one with an EXPIRED certificate (embedded below; it was
// valid for one day in January 2020) and one with the dev certificate of
// [81]. GET /check connects to them six ways and reports what each client
// saw. With rejectUnauthorized: false the connection succeeds, and
// node:tls still says WHY it is untrusted in socket.authorizationError:
// fine for a diagnostic tool like this one, wrong for anything else.
// GET /certs reads both certificates with node:crypto's X509Certificate.
// Try:
//   curl localhost:3082/check
//   curl localhost:3082/certs

// An EC P-256 pair made for this example with
//   openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:P-256 -nodes \
//     -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost,IP:127.0.0.1" \
//     -not_before 20200101000000Z -not_after 20200102000000Z
// Its private key is public on purpose: it is expired and useless.

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

// UPDATED: embedded development certificate for [81] and [84].
// It is a self-signed cert for CN=localhost (SAN localhost, 127.0.0.1),
// valid until 2027-11-17. Its private key is public on purpose: it is a
// throwaway for local testing, NEVER use it for a real host. ensureDevCert()
// writes it to _certs/ only if the files are missing, so if you regenerate
// the pair with the openssl command shown in [81], yours are used instead.
// (Bun has no built-in X.509 generator, which is why it is embedded and
// not created at run time.)
const DEV_TLS_KEY = `-----BEGIN PRIVATE KEY-----
MIIEvAIBADANBgkqhkiG9w0BAQEFAASCBKYwggSiAgEAAoIBAQCy071/bSju8xMX
CNEwhrtyPGuxwNnhsWDx+J0vdWjZLOO0o79a85NBlOlXT7lOMEyHQNQhxj985RjC
9qH+K4j+FoBBqeZ3mC6upe7PHzuMfxZ7fkZ57aTS6TXJohy/J7bj/dV62SD3gFsr
J1qmDafHTW1B2Br6X+7IWQhfEphqWJu2lpK1peieVK38oH9y4Kk9jCzFqxJt/5Pg
i6TRDsJPOYm8U99aIcEkPuWo/BHG6gexIhjLHGdPFuh74mX9ydBhSUR80fl5R/rT
vrlhwNE9Agsa69wQ6f2gQD4SqR+TjMljzBhFwSVKBRkS6intnnGNA/kAnze4X59o
NrNdRjw9AgMBAAECggEAHIE45wtw52nSpKzQn4ISdfqglgRuFpYuJFPjRlHaRSft
IfmqAmbqFZ2Vdkfse0SipjqUtc+ChjeEc2tZ1gh9fTb7+buJ041r/4XOo7BQTyxg
2o190Wiqib4Hx1yyZVwAwKXQ9hSPNzR8E8xhnC94C4JRhJncbwWEq+XZOkJeDjFO
JuBPuOTcFT+uPOCEDYssOh98j6XqCYdKBLLYSlTOfsNSmpgcIBx0HaNIo/WYkSGM
qUlSYXy7pDor/5asPi1TaLWiZscyl2GK5DyBurSaoi4zfHW3qRmEg+ecvddYoETG
vqGqCZHnmyVroyGzj+ob8i6i6wDCpesm7DFi9N1p9wKBgQDpDVoDFou6VrgvDidt
SLORGzJ3fw8wKRggXQDlnRVdn5ZuruAzPZVdOtd7jYjuehhqdUNdx4Q36BTT8YkA
oEtnriBM2xCdCCLTe5kC6oO2SY0pUdRDr3o4aKV2y9KeEtSzC5oz9nNrGD/nYSfq
+gwR6yvO+OnLVZTA40BALkLfdwKBgQDEb4OWtf0a7gL3m+gYpSQLhMj45XTK5Fr+
uCvsAfF1Kh8lJqadURyHJht59N8u8nBB90p6frJXizt3orQrbMV/jPd2fQTHoOQ0
46MMcHFB8e3Tiy98RuR22XmCGRI3EEbL7DAP4Bj/re2olUMw1VCtSLPU9GsRrFn/
05tFu0A26wKBgB2RhxkbNDE5LXcy6YexEK9ZbwbARTIMFLaOdj2rt3lAdTqnz2RQ
7PF+NLbFV1lCfnSLWje8x6a8OGBHpeVBcS+/ZPO7W5lA3gJNDTXUgU+Qd2uFqVPJ
IM2lYVD4PUm3A+uPjkoHe89brUfzCLiEbyGa390LscYNnqj2bEF4XR2zAoGAEoeK
XB8SnwWwlfbI7/oz6jo+UuwiFjlwM/LfgcW1Jx4wDesVcGWEUWNQ2DI3E1CfMjnH
dsKYxBVIKMLaR/ZcsulzNmQYnVQZ8rs+WCALLvNJQdkxQ4HUbzmYcqM2yqboZrgC
2JyE/ylC79IUonicwZvICuB7cRFW9ADb9rnxFr0CgYB/Ljfz21ysTe8NAYbdysAF
8Ry6EE0dfoFeY5vK3zH5yzl6ki3IRxvrJ/MLovz9Gb3SwQ9NMY1oOL+BX/sqbz/s
+44j6PNiDxKkXspFT78zLrHil2A4gRQKr0hGENm0w/3EmAd850S9DqPBp03fs2+C
YV+sSmx1MlybXeqb/RdK+A==
-----END PRIVATE KEY-----
`;

const DEV_TLS_CERT = `-----BEGIN CERTIFICATE-----
MIIDJTCCAg2gAwIBAgIUR71oiAgPzmRdlZfRGD6FTxxxXvswDQYJKoZIhvcNAQEL
BQAwFDESMBAGA1UEAwwJbG9jYWxob3N0MB4XDTI2MTExNzE4MTAwMVoXDTI3MTEx
NzE4MTAwMVowFDESMBAGA1UEAwwJbG9jYWxob3N0MIIBIjANBgkqhkiG9w0BAQEF
AAOCAQ8AMIIBCgKCAQEAstO9f20o7vMTFwjRMIa7cjxrscDZ4bFg8fidL3Vo2Szj
tKO/WvOTQZTpV0+5TjBMh0DUIcY/fOUYwvah/iuI/haAQanmd5gurqXuzx87jH8W
e35Gee2k0uk1yaIcvye24/3Vetkg94BbKydapg2nx01tQdga+l/uyFkIXxKYalib
tpaStaXonlSt/KB/cuCpPYwsxasSbf+T4Iuk0Q7CTzmJvFPfWiHBJD7lqPwRxuoH
sSIYyxxnTxboe+Jl/cnQYUlEfNH5eUf60765YcDRPQILGuvcEOn9oEA+Eqkfk4zJ
Y8wYRcElSgUZEuop7Z5xjQP5AJ83uF+faDazXUY8PQIDAQABo28wbTAdBgNVHQ4E
FgQUuod3Da40T45eA/RG9Y7/05hkAfwwHwYDVR0jBBgwFoAUuod3Da40T45eA/RG
9Y7/05hkAfwwDwYDVR0TAQH/BAUwAwEB/zAaBgNVHREEEzARgglsb2NhbGhvc3SH
BH8AAAEwDQYJKoZIhvcNAQELBQADggEBABQM+TyI3hgdAHJzdlzOSzc2rfDwei6t
V9tlun23DVxw9Gaj/1nKY0AvUR19PTUYSK+jOV2ZDnLQkZmgL9LCpfP60qLT4b2Z
SwQfCo7EGIhTTaZoQpTliixMV2snjHWJdW204zyIK32V9S4VKX7FuPYTg3u1RYkn
OO+3l14cqrW3ss0yMGGuEtNuUvVSe0L/AcFfKWePyozuOK6ossqRCel9/hdePfSp
DjLMcWZMmUNXcIew5dkGwpaBlcoss/KPfJd1y18W4Xp+uKL/3GBF/yPS7FnP9tGD
+2PCrlsIZVke4aYNYRa8P3ZVhKJgy1t8trh96OevZ5+CMW/fcQBp0QM=
-----END CERTIFICATE-----
`;

const EXPIRED_TLS_KEY = `-----BEGIN PRIVATE KEY-----
MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQgpUAsvTHKXc10hQAT
URKC6yV8Z7P1Ifkqd6vjLBNKpsqhRANCAAQAd138CMVccD5zjz/uRWHa106tHXjW
3xGH/IQPq7W8b2+HJw8z/nyRTgMqsoJTH6Mmwm88Ap/RV7BX3TJCbCFK
-----END PRIVATE KEY-----
`;
const EXPIRED_TLS_CERT = `-----BEGIN CERTIFICATE-----
MIIBmTCCAT+gAwIBAgIUO/N5k2nDjHzf8l+zit4DqapH0FswCgYIKoZIzj0EAwIw
FDESMBAGA1UEAwwJbG9jYWxob3N0MB4XDTIwMDEwMTAwMDAwMFoXDTIwMDEwMjAw
MDAwMFowFDESMBAGA1UEAwwJbG9jYWxob3N0MFkwEwYHKoZIzj0CAQYIKoZIzj0D
AQcDQgAEAHdd/AjFXHA+c48/7kVh2tdOrR141t8Rh/yED6u1vG9vhycPM/58kU4D
KrKCUx+jJsJvPAKf0VewV90yQmwhSqNvMG0wHQYDVR0OBBYEFFV1rVp3Ufv3s8go
tliWO/lAamTVMB8GA1UdIwQYMBaAFFV1rVp3Ufv3s8gotliWO/lAamTVMA8GA1Ud
EwEB/wQFMAMBAf8wGgYDVR0RBBMwEYIJbG9jYWxob3N0hwR/AAABMAoGCCqGSM49
BAMCA0gAMEUCIDV1o0TmCKxthqUrQfSnK0Lg6lL/VjJSmewwyScsilfRAiEA3YRW
VoVcUXp47HnEJGm2im8gSkycKw20N3PXZ+t3mhA=
-----END CERTIFICATE-----
`;

const tls = await import("node:tls");
const { X509Certificate } = await import("node:crypto");

const hello = (text: string) => () => new Response(text);
// port 0: 비어 있는 포트를 OS가 골라 준다
const expired = Bun.serve({ port: 0, hostname: "127.0.0.1", tls: { key: EXPIRED_TLS_KEY, cert: EXPIRED_TLS_CERT }, fetch: hello("expired cert") });
const selfSigned = Bun.serve({ port: 0, hostname: "127.0.0.1", tls: { key: DEV_TLS_KEY, cert: DEV_TLS_CERT }, fetch: hello("self-signed cert") });

type Outcome =
  | { ok: true; status?: number; authorized?: boolean; authorizationError?: string | null }
  | { ok: false; code: string; message: string };
const failure = (err: unknown): Outcome => {
  const e = err as { code?: string; name?: string; message?: string };
  return { ok: false, code: e.code ?? e.name ?? "Error", message: e.message ?? String(err) };
};
// authorizationError is an Error in Node.js and may be a string elsewhere.
const reason = (x: unknown) => (x == null ? null : typeof x === "string" ? x : ((x as { code?: string }).code ?? String(x)));

async function viaFetch(port: number, tlsOptions: Record<string, unknown>): Promise<Outcome> {
  try {
    // AbortSignal.timeout: 3초 안에 안 끝나면 저절로 취소된다
    const res = await fetch(`https://127.0.0.1:${port}/`, { tls: tlsOptions, signal: AbortSignal.timeout(3000) } as RequestInit);
    await res.arrayBuffer();
    return { ok: true, status: res.status };
  } catch (err) {
    return failure(err);
  }
}
function viaTls(port: number, servername: string, options: Record<string, unknown>): Promise<Outcome> {
  return new Promise((resolve) => {
    // servername은 SNI. 인증서의 호스트 이름도 이 값으로 검사한다
    const socket = tls.connect({ host: "127.0.0.1", port, servername, ...options }, () => {
      resolve({ ok: true, authorized: socket.authorized, authorizationError: reason(socket.authorizationError) });
      socket.end();
    });
    socket.once("error", (err) => resolve(failure(err)));
    socket.setTimeout(3000, () => {
      socket.destroy();
      resolve({ ok: false, code: "ETIMEDOUT", message: "no TLS handshake within 3 s" });
    });
  });
}

const describeCert = (pem: string) => {
  const x = new X509Certificate(pem);
  return {
    subject: x.subject,
    subjectAltName: x.subjectAltName,
    validFrom: new Date(x.validFrom).toISOString(),
    validTo: new Date(x.validTo).toISOString(),
    expired: Date.now() > Date.parse(x.validTo),
    selfIssued: x.subject === x.issuer,
    fingerprint256: x.fingerprint256,
  };
};

const server = Bun.serve({
  port: 3082,
  routes: {
    "/check": async () => {
      const cases = {
        "1 expired, not trusted (fetch)": { expect: "CERT_HAS_EXPIRED", got: await viaFetch(expired.port, {}) },
        "2 expired, trusted with ca (fetch)": { expect: "CERT_HAS_EXPIRED", got: await viaFetch(expired.port, { ca: EXPIRED_TLS_CERT }) },
        "3 self-signed, not trusted (fetch)": { expect: "DEPTH_ZERO_SELF_SIGNED_CERT", got: await viaFetch(selfSigned.port, {}) },
        "4 self-signed, trusted with ca (fetch)": { expect: "200", got: await viaFetch(selfSigned.port, { ca: DEV_TLS_CERT }) },
        "5 trusted, wrong host name (node:tls)": { expect: "ERR_TLS_CERT_ALTNAME_INVALID", got: await viaTls(selfSigned.port, "wrong.example", { ca: DEV_TLS_CERT }) },
        "6 expired, rejectUnauthorized: false (node:tls)": {
          expect: "connected, authorizationError CERT_HAS_EXPIRED",
          got: await viaTls(expired.port, "localhost", { rejectUnauthorized: false }),
        },
      };
      return Response.json({ bun: Bun.version, cases });
    },
    "/certs": () => Response.json({ expired: describeCert(EXPIRED_TLS_CERT), devCert: describeCert(DEV_TLS_CERT) }),
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`82 tls_cert_errors → ${server.url}check  (expired cert on :${expired.port}, self-signed on :${selfSigned.port})`);
// To stop only this example from code, use this sequence:
//   await Promise.all([expired.stop(), selfSigned.stop()]);
//   return server.stop();
}

// ========== [83] 83_http2.ts ==========
// ◇ Bun 1.5.0 edition. Level: Advanced.
// With tls, http2: true serves HTTP/2 and HTTP/1.1 on one port; the client
// chooses during the TLS handshake (ALPN). Added in 1.4.1. The certificate is
// the public throwaway test pair for localhost: never use it for a real host.
{
// 83. HTTP/2 — Bun.serve({ http2: true })
// 확인: curl -k https://localhost:3083/
//   curl -k https://localhost:3083/check

const DEV_TLS_KEY = `-----BEGIN PRIVATE KEY-----
MIIEvAIBADANBgkqhkiG9w0BAQEFAASCBKYwggSiAgEAAoIBAQCy071/bSju8xMX
CNEwhrtyPGuxwNnhsWDx+J0vdWjZLOO0o79a85NBlOlXT7lOMEyHQNQhxj985RjC
9qH+K4j+FoBBqeZ3mC6upe7PHzuMfxZ7fkZ57aTS6TXJohy/J7bj/dV62SD3gFsr
J1qmDafHTW1B2Br6X+7IWQhfEphqWJu2lpK1peieVK38oH9y4Kk9jCzFqxJt/5Pg
i6TRDsJPOYm8U99aIcEkPuWo/BHG6gexIhjLHGdPFuh74mX9ydBhSUR80fl5R/rT
vrlhwNE9Agsa69wQ6f2gQD4SqR+TjMljzBhFwSVKBRkS6intnnGNA/kAnze4X59o
NrNdRjw9AgMBAAECggEAHIE45wtw52nSpKzQn4ISdfqglgRuFpYuJFPjRlHaRSft
IfmqAmbqFZ2Vdkfse0SipjqUtc+ChjeEc2tZ1gh9fTb7+buJ041r/4XOo7BQTyxg
2o190Wiqib4Hx1yyZVwAwKXQ9hSPNzR8E8xhnC94C4JRhJncbwWEq+XZOkJeDjFO
JuBPuOTcFT+uPOCEDYssOh98j6XqCYdKBLLYSlTOfsNSmpgcIBx0HaNIo/WYkSGM
qUlSYXy7pDor/5asPi1TaLWiZscyl2GK5DyBurSaoi4zfHW3qRmEg+ecvddYoETG
vqGqCZHnmyVroyGzj+ob8i6i6wDCpesm7DFi9N1p9wKBgQDpDVoDFou6VrgvDidt
SLORGzJ3fw8wKRggXQDlnRVdn5ZuruAzPZVdOtd7jYjuehhqdUNdx4Q36BTT8YkA
oEtnriBM2xCdCCLTe5kC6oO2SY0pUdRDr3o4aKV2y9KeEtSzC5oz9nNrGD/nYSfq
+gwR6yvO+OnLVZTA40BALkLfdwKBgQDEb4OWtf0a7gL3m+gYpSQLhMj45XTK5Fr+
uCvsAfF1Kh8lJqadURyHJht59N8u8nBB90p6frJXizt3orQrbMV/jPd2fQTHoOQ0
46MMcHFB8e3Tiy98RuR22XmCGRI3EEbL7DAP4Bj/re2olUMw1VCtSLPU9GsRrFn/
05tFu0A26wKBgB2RhxkbNDE5LXcy6YexEK9ZbwbARTIMFLaOdj2rt3lAdTqnz2RQ
7PF+NLbFV1lCfnSLWje8x6a8OGBHpeVBcS+/ZPO7W5lA3gJNDTXUgU+Qd2uFqVPJ
IM2lYVD4PUm3A+uPjkoHe89brUfzCLiEbyGa390LscYNnqj2bEF4XR2zAoGAEoeK
XB8SnwWwlfbI7/oz6jo+UuwiFjlwM/LfgcW1Jx4wDesVcGWEUWNQ2DI3E1CfMjnH
dsKYxBVIKMLaR/ZcsulzNmQYnVQZ8rs+WCALLvNJQdkxQ4HUbzmYcqM2yqboZrgC
2JyE/ylC79IUonicwZvICuB7cRFW9ADb9rnxFr0CgYB/Ljfz21ysTe8NAYbdysAF
8Ry6EE0dfoFeY5vK3zH5yzl6ki3IRxvrJ/MLovz9Gb3SwQ9NMY1oOL+BX/sqbz/s
+44j6PNiDxKkXspFT78zLrHil2A4gRQKr0hGENm0w/3EmAd850S9DqPBp03fs2+C
YV+sSmx1MlybXeqb/RdK+A==
-----END PRIVATE KEY-----
`;

const DEV_TLS_CERT = `-----BEGIN CERTIFICATE-----
MIIDJTCCAg2gAwIBAgIUR71oiAgPzmRdlZfRGD6FTxxxXvswDQYJKoZIhvcNAQEL
BQAwFDESMBAGA1UEAwwJbG9jYWxob3N0MB4XDTI2MTExNzE4MTAwMVoXDTI3MTEx
NzE4MTAwMVowFDESMBAGA1UEAwwJbG9jYWxob3N0MIIBIjANBgkqhkiG9w0BAQEF
AAOCAQ8AMIIBCgKCAQEAstO9f20o7vMTFwjRMIa7cjxrscDZ4bFg8fidL3Vo2Szj
tKO/WvOTQZTpV0+5TjBMh0DUIcY/fOUYwvah/iuI/haAQanmd5gurqXuzx87jH8W
e35Gee2k0uk1yaIcvye24/3Vetkg94BbKydapg2nx01tQdga+l/uyFkIXxKYalib
tpaStaXonlSt/KB/cuCpPYwsxasSbf+T4Iuk0Q7CTzmJvFPfWiHBJD7lqPwRxuoH
sSIYyxxnTxboe+Jl/cnQYUlEfNH5eUf60765YcDRPQILGuvcEOn9oEA+Eqkfk4zJ
Y8wYRcElSgUZEuop7Z5xjQP5AJ83uF+faDazXUY8PQIDAQABo28wbTAdBgNVHQ4E
FgQUuod3Da40T45eA/RG9Y7/05hkAfwwHwYDVR0jBBgwFoAUuod3Da40T45eA/RG
9Y7/05hkAfwwDwYDVR0TAQH/BAUwAwEB/zAaBgNVHREEEzARgglsb2NhbGhvc3SH
BH8AAAEwDQYJKoZIhvcNAQELBQADggEBABQM+TyI3hgdAHJzdlzOSzc2rfDwei6t
V9tlun23DVxw9Gaj/1nKY0AvUR19PTUYSK+jOV2ZDnLQkZmgL9LCpfP60qLT4b2Z
SwQfCo7EGIhTTaZoQpTliixMV2snjHWJdW204zyIK32V9S4VKX7FuPYTg3u1RYkn
OO+3l14cqrW3ss0yMGGuEtNuUvVSe0L/AcFfKWePyozuOK6ossqRCel9/hdePfSp
DjLMcWZMmUNXcIew5dkGwpaBlcoss/KPfJd1y18W4Xp+uKL/3GBF/yPS7FnP9tGD
+2PCrlsIZVke4aYNYRa8P3ZVhKJgy1t8trh96OevZ5+CMW/fcQBp0QM=
-----END CERTIFICATE-----
`;

  const { connect } = await import("node:http2");
  const server = Bun.serve({
    port: 3083,
    http2: true,
    tls: { key: DEV_TLS_KEY, cert: DEV_TLS_CERT },
    routes: {
      "/": () => Response.json({ ok: true }),
      "/check": async () => {
        const session = connect(`https://localhost:${3083}`, { ca: DEV_TLS_CERT });
        try {
          const body = await new Promise<string>((resolve, reject) => {
            session.on("error", reject);
            const stream = session.request({ ":path": "/" });
            let text = "";
            stream.setEncoding("utf8");
            stream.on("data", (chunk) => (text += chunk));
            stream.on("end", () => resolve(text));
            stream.on("error", reject);
          });
          return Response.json({ alpn: session.alpnProtocol, body: JSON.parse(body) });
        } finally {
          session.close();
        }
      },
    },
  });

console.log(`83 http2 → ${server.url}`);
}

// ========== [84] 84_http3.ts ==========
// Level: Advanced. HTTP/3 (experimental).
// HTTP/3 runs over QUIC (UDP) on the same port number as the TCP listener.
// Requires TLS. Most curl builds lack --http3-only; plain HTTPS still works.
{
// 84. HTTP/3 (실험적) — TLS 필수, 같은 포트 TCP+UDP
// 실행: bun --hot 84_http3.ts
// 확인:
//   curl -k --http3-only https://localhost:3084/     # curl 이 HTTP/3 지원할 때
//   curl -k https://localhost:3084/                  # HTTP/1.1 로도 응답 (http1 기본 on)
//
// 주의: Unix 소켓과 함께 쓸 수 없음 (QUIC=UDP)

// Give this example a separate directory for its files. A compiled binary
// writes under cwd because /$bunfs/root and ~BUN are read-only.
const compiled = import.meta.dir.startsWith("/$bunfs") || import.meta.dir.includes("~BUN");
const scriptDirectory = compiled ? process.cwd() : import.meta.dir;
const BASE_DIR = `${scriptDirectory}/_allblue_example_data/84_http3`;

// Create missing fixture files without replacing an edited copy. Bun.write()
// creates the missing parent directories, and Bun.file().exists() does a stat.
async function writeIfMissing(path: string, content: string) {
  if (!(await Bun.file(path).exists())) await Bun.write(path, content);
}

// UPDATED: embedded development certificate for [81] and [84].
// It is a self-signed cert for CN=localhost (SAN localhost, 127.0.0.1),
// valid until 2027-11-17. Its private key is public on purpose: it is a
// throwaway for local testing, NEVER use it for a real host. ensureDevCert()
// writes it to _certs/ only if the files are missing, so if you regenerate
// the pair with the openssl command shown in [81], yours are used instead.
// (Bun has no built-in X.509 generator, which is why it is embedded and
// not created at run time.)
const DEV_TLS_KEY = `-----BEGIN PRIVATE KEY-----
MIIEvAIBADANBgkqhkiG9w0BAQEFAASCBKYwggSiAgEAAoIBAQCy071/bSju8xMX
CNEwhrtyPGuxwNnhsWDx+J0vdWjZLOO0o79a85NBlOlXT7lOMEyHQNQhxj985RjC
9qH+K4j+FoBBqeZ3mC6upe7PHzuMfxZ7fkZ57aTS6TXJohy/J7bj/dV62SD3gFsr
J1qmDafHTW1B2Br6X+7IWQhfEphqWJu2lpK1peieVK38oH9y4Kk9jCzFqxJt/5Pg
i6TRDsJPOYm8U99aIcEkPuWo/BHG6gexIhjLHGdPFuh74mX9ydBhSUR80fl5R/rT
vrlhwNE9Agsa69wQ6f2gQD4SqR+TjMljzBhFwSVKBRkS6intnnGNA/kAnze4X59o
NrNdRjw9AgMBAAECggEAHIE45wtw52nSpKzQn4ISdfqglgRuFpYuJFPjRlHaRSft
IfmqAmbqFZ2Vdkfse0SipjqUtc+ChjeEc2tZ1gh9fTb7+buJ041r/4XOo7BQTyxg
2o190Wiqib4Hx1yyZVwAwKXQ9hSPNzR8E8xhnC94C4JRhJncbwWEq+XZOkJeDjFO
JuBPuOTcFT+uPOCEDYssOh98j6XqCYdKBLLYSlTOfsNSmpgcIBx0HaNIo/WYkSGM
qUlSYXy7pDor/5asPi1TaLWiZscyl2GK5DyBurSaoi4zfHW3qRmEg+ecvddYoETG
vqGqCZHnmyVroyGzj+ob8i6i6wDCpesm7DFi9N1p9wKBgQDpDVoDFou6VrgvDidt
SLORGzJ3fw8wKRggXQDlnRVdn5ZuruAzPZVdOtd7jYjuehhqdUNdx4Q36BTT8YkA
oEtnriBM2xCdCCLTe5kC6oO2SY0pUdRDr3o4aKV2y9KeEtSzC5oz9nNrGD/nYSfq
+gwR6yvO+OnLVZTA40BALkLfdwKBgQDEb4OWtf0a7gL3m+gYpSQLhMj45XTK5Fr+
uCvsAfF1Kh8lJqadURyHJht59N8u8nBB90p6frJXizt3orQrbMV/jPd2fQTHoOQ0
46MMcHFB8e3Tiy98RuR22XmCGRI3EEbL7DAP4Bj/re2olUMw1VCtSLPU9GsRrFn/
05tFu0A26wKBgB2RhxkbNDE5LXcy6YexEK9ZbwbARTIMFLaOdj2rt3lAdTqnz2RQ
7PF+NLbFV1lCfnSLWje8x6a8OGBHpeVBcS+/ZPO7W5lA3gJNDTXUgU+Qd2uFqVPJ
IM2lYVD4PUm3A+uPjkoHe89brUfzCLiEbyGa390LscYNnqj2bEF4XR2zAoGAEoeK
XB8SnwWwlfbI7/oz6jo+UuwiFjlwM/LfgcW1Jx4wDesVcGWEUWNQ2DI3E1CfMjnH
dsKYxBVIKMLaR/ZcsulzNmQYnVQZ8rs+WCALLvNJQdkxQ4HUbzmYcqM2yqboZrgC
2JyE/ylC79IUonicwZvICuB7cRFW9ADb9rnxFr0CgYB/Ljfz21ysTe8NAYbdysAF
8Ry6EE0dfoFeY5vK3zH5yzl6ki3IRxvrJ/MLovz9Gb3SwQ9NMY1oOL+BX/sqbz/s
+44j6PNiDxKkXspFT78zLrHil2A4gRQKr0hGENm0w/3EmAd850S9DqPBp03fs2+C
YV+sSmx1MlybXeqb/RdK+A==
-----END PRIVATE KEY-----
`;

const DEV_TLS_CERT = `-----BEGIN CERTIFICATE-----
MIIDJTCCAg2gAwIBAgIUR71oiAgPzmRdlZfRGD6FTxxxXvswDQYJKoZIhvcNAQEL
BQAwFDESMBAGA1UEAwwJbG9jYWxob3N0MB4XDTI2MTExNzE4MTAwMVoXDTI3MTEx
NzE4MTAwMVowFDESMBAGA1UEAwwJbG9jYWxob3N0MIIBIjANBgkqhkiG9w0BAQEF
AAOCAQ8AMIIBCgKCAQEAstO9f20o7vMTFwjRMIa7cjxrscDZ4bFg8fidL3Vo2Szj
tKO/WvOTQZTpV0+5TjBMh0DUIcY/fOUYwvah/iuI/haAQanmd5gurqXuzx87jH8W
e35Gee2k0uk1yaIcvye24/3Vetkg94BbKydapg2nx01tQdga+l/uyFkIXxKYalib
tpaStaXonlSt/KB/cuCpPYwsxasSbf+T4Iuk0Q7CTzmJvFPfWiHBJD7lqPwRxuoH
sSIYyxxnTxboe+Jl/cnQYUlEfNH5eUf60765YcDRPQILGuvcEOn9oEA+Eqkfk4zJ
Y8wYRcElSgUZEuop7Z5xjQP5AJ83uF+faDazXUY8PQIDAQABo28wbTAdBgNVHQ4E
FgQUuod3Da40T45eA/RG9Y7/05hkAfwwHwYDVR0jBBgwFoAUuod3Da40T45eA/RG
9Y7/05hkAfwwDwYDVR0TAQH/BAUwAwEB/zAaBgNVHREEEzARgglsb2NhbGhvc3SH
BH8AAAEwDQYJKoZIhvcNAQELBQADggEBABQM+TyI3hgdAHJzdlzOSzc2rfDwei6t
V9tlun23DVxw9Gaj/1nKY0AvUR19PTUYSK+jOV2ZDnLQkZmgL9LCpfP60qLT4b2Z
SwQfCo7EGIhTTaZoQpTliixMV2snjHWJdW204zyIK32V9S4VKX7FuPYTg3u1RYkn
OO+3l14cqrW3ss0yMGGuEtNuUvVSe0L/AcFfKWePyozuOK6ossqRCel9/hdePfSp
DjLMcWZMmUNXcIew5dkGwpaBlcoss/KPfJd1y18W4Xp+uKL/3GBF/yPS7FnP9tGD
+2PCrlsIZVke4aYNYRa8P3ZVhKJgy1t8trh96OevZ5+CMW/fcQBp0QM=
-----END CERTIFICATE-----
`;

async function ensureDevCert(dir: string) {
  await writeIfMissing(`${dir}/key.pem`, DEV_TLS_KEY);
  await writeIfMissing(`${dir}/cert.pem`, DEV_TLS_CERT);
}

const CERT_DIR = `${BASE_DIR}/_certs`;
await ensureDevCert(CERT_DIR); // UPDATED: creates _certs/*.pem if missing

const server = Bun.serve({
  port: 3084,
  tls: {
    key: Bun.file(`${CERT_DIR}/key.pem`),
    cert: Bun.file(`${CERT_DIR}/cert.pem`),
  },
  http3: true,
  // http1: false, // 켜면 HTTP/3 만
  routes: {
    "/": (req) =>
      Response.json({
        ok: true,
        http3: true,
        // 클라이언트가 실제로 h3 로 왔는지는 프록시/환경에 따라 다름
        url: req.url,
      }),
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`84 http3 → ${server.url}`);
console.log("  try: curl -k --http3-only " + server.url);
}

// ========== [85] 85_html_import.ts ==========
// ★ IMPORTANT — first step towards the official bun.com sample "Frontend"; full version: [104].
// Level: Advanced. HTML import (full-stack bundling).
// `import homepage from "./index.html"` makes Bun bundle the page's
// <script>/<link> files when the server starts. With development: true you
// get source maps and browser hot reload; production uses `bun build`.
{
// 85. HTML import — 풀스택 번들 + bun --hot 브라우저 HMR
// 실행: bun --hot 85_html_import.ts
// 확인: 브라우저 http://localhost:3085/
//       _allblue_example_data/85_html_import/_html_import/app.ts 를 수정·저장하면 브라우저가 자동 갱신(HMR)
//
// 인라인 HTML 문자열과 달리, HTML 파일 import 는 Bun 번들러를 탄다.

// UPDATED: the page used to be a static top-level import, which made the
// whole file fail to start if _html_import/ was missing. Now the two
// source files are embedded here, written only if missing, and loaded
// with a dynamic import(). Bun treats a dynamically imported .html file
// exactly like a static one: the default export is an HTMLBundle, and
// Bun.serve bundles its <script src="./app.ts"> on first request
// (verified on 1.4.4). Because existing files are kept, editing
// _html_import/app.ts under `bun --hot` still triggers browser HMR.
// The browser code lives in a string, so it no longer needs DOM types in
// this project's type check.

// Give this example a separate directory for its files. A compiled binary
// writes under cwd because /$bunfs/root and ~BUN are read-only.
const compiled = import.meta.dir.startsWith("/$bunfs") || import.meta.dir.includes("~BUN");
const scriptDirectory = compiled ? process.cwd() : import.meta.dir;
const BASE_DIR = `${scriptDirectory}/_allblue_example_data/85_html_import`;

// Create missing fixture files without replacing an edited copy. Bun.write()
// creates the missing parent directories, and Bun.file().exists() does a stat.
async function writeIfMissing(path: string, content: string) {
  if (!(await Bun.file(path).exists())) await Bun.write(path, content);
}

const PAGE_DIR = `${BASE_DIR}/_html_import`;
await writeIfMissing(`${PAGE_DIR}/index.html`, `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>HTML Import</title>
  <style>
    body {
      min-height: 100dvh;
      display: grid;
      place-items: center;
      font-family: ui-sans-serif, system-ui, sans-serif;
      background: #0f1115;
      color: #e8eaed;
    }
    #count { font-size: 3rem; font-weight: 600; }
    button {
      margin-top: 1rem;
      padding: 0.6rem 1.2rem;
      border: 0;
      background: #3b82f6;
      color: white;
      font-size: 1rem;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <main>
    <p>HTML import + bun --hot → 브라우저 HMR</p>
    <div id="count">0</div>
    <button id="inc">+1</button>
  </main>
  <script type="module" src="./app.ts"></script>
</body>
</html>
`);
await writeIfMissing(`${PAGE_DIR}/app.ts`, `// bun --hot 로 돌리면 이 파일 수정 시 브라우저 HMR
const el = document.getElementById("count")!;
const btn = document.getElementById("inc")!;

let n = 0;
const render = () => {
  el.textContent = String(n);
};

btn.addEventListener("click", () => {
  n += 1;
  render();
});

render();
console.log("[app.ts] loaded. Save this file to trigger hot module replacement.");
`);
const { default: homepage } = await import(`${PAGE_DIR}/index.html`);

const server = Bun.serve({
  port: 3085,
  routes: {
    // HTMLBundle을 그대로 라우트에 주면 Bun이 번들링해서 서빙한다
    "/": homepage,
    "/api/time": () => Response.json({ now: Date.now() }),
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
  development: true,
});

console.log(`85 html_import → ${server.url}`);
console.log("  edit _html_import/app.ts then save → browser HMR");
}

// ========== [86] 86_ws_advanced.ts ==========
// Level: Advanced. WebSocket backpressure.
// ws.send() returns the bytes sent, -1 if queued because the client reads
// slowly (backpressure), or 0 if dropped. drain() fires when the queue
// empties. cork() batches several sends into one network write.
{
// 86. WebSocket 고급 — perMessageDeflate · 백프레셔 · cork · data
// 실행: bun --hot 86_ws_advanced.ts
// 확인: 브라우저 http://localhost:3086/

type WsData = { id: string; joinedAt: number };

const html = `<!DOCTYPE html>
  <html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <title>WS Advanced</title>
    <style>
      body { font-family: ui-sans-serif, system-ui, sans-serif; padding: 2rem; }
      #log { white-space: pre-wrap; background: #f4f4f5; padding: 1rem; height: 14rem; overflow: auto; }
    </style>
  </head>
  <body>
    <h1>WS Advanced</h1>
    <button id="burst">100개 연속 전송 (백프레셔 관찰)</button>
    <pre id="log"></pre>
    <script>
      const log = document.getElementById("log");
      const ws = new WebSocket("ws://" + location.host + "/ws");
      ws.binaryType = "arraybuffer";
      ws.onmessage = (e) => {
        log.textContent += (typeof e.data === "string" ? e.data : "[bin " + e.data.byteLength + "]") + "\\n";
      };
      document.getElementById("burst").onclick = () => {
        for (let i = 0; i < 100; i++) ws.send("burst-" + i);
      };
    </script>
  </body>
  </html>`;

const server = Bun.serve({
  port: 3086,
  routes: {
    "/": () =>
      new Response(html, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }),
  },
  fetch(req, srv) {
    const url = new URL(req.url);
    if (url.pathname === "/ws") {
      const ok = srv.upgrade(req, {
        data: {
          id: crypto.randomUUID().slice(0, 8),
          joinedAt: Date.now(),
        } satisfies WsData,
      });
      return ok ? undefined : new Response("Upgrade failed", { status: 400 });
    }
    return new Response("Not Found", { status: 404 });
  },
  websocket: {
    data: {} as WsData,
    // 메시지를 압축해서 주고받는다. 텍스트가 많을 때 효과가 크다
    perMessageDeflate: true,
    idleTimeout: 60,
    maxPayloadLength: 1024 * 1024,
    // 못 보내고 쌓인 데이터가 이만큼 넘으면 백프레셔 상태
    backpressureLimit: 1024 * 1024,
    // false: 한도를 넘어도 연결은 끊지 않는다
    closeOnBackpressureLimit: false,
    open(ws) {
      ws.send(`welcome ${ws.data.id}`);
    },
    message(ws, message) {
      // cork: 여러 send 를 한 번에 플러시
      ws.cork((socket) => {
        const status = socket.send(`echo: ${message}`, true); // compress
        // status: -1 큐잉(백프레셔), 0 드롭, 1+ 전송 바이트
        if (status === -1) {
          socket.send("(server backpressure)");
        }
      });
    },
    drain(ws) {
      // 백프레셔 해소 시
      ws.send("(drain: backpressure cleared)");
    },
  },
});

console.log(`86 ws_advanced → ${server.url}`);
}

// ========== [87] 87_ws_pause.ts ==========
// ◇ Bun 1.5.0 edition. Level: Advanced.
// ws.pause() stops reading from the socket, so a fast sender is slowed by TCP
// itself instead of filling your memory; ws.resume() continues. Frames already
// read may still be delivered. This is the receiving side of the backpressure
// lesson.
{
// 87. WebSocket pause / resume — 수신 흐름 제어
// 확인: bunx wscat -c ws://localhost:3087   (or new WebSocket in a browser)

  const server = Bun.serve({
    port: 3087,
    fetch(req, srv) {
      if (srv.upgrade(req)) return;
      return new Response("Connect with a WebSocket; each message is answered 200 ms apart.\n");
    },
    websocket: {
      async message(ws, message) {
        ws.pause();
        await Bun.sleep(200); // slow work: a database write, an upstream call
        ws.send(`done: ${message}`);
        ws.resume();
      },
    },
  });

console.log(`87 ws_pause → ${server.url}`);
}

// ========== [88] 88_jwt.ts ==========
// Level: Advanced. JWT (HS256) with Web Crypto only.
// A JWT is base64url(header).base64url(payload).base64url(signature).
// Anyone can READ the payload; the signature only proves it was not
// changed. Never put secrets in it.
{
// 88. JWT (HMAC-SHA256) — Web Crypto만 사용, npm 0
// 실행: bun --hot 88_jwt.ts
// 확인:
//   TOKEN=$(curl -s -X POST http://localhost:3088/login \
//     -H 'Content-Type: application/json' -d '{"sub":"ada"}' | bun -e 'console.log((await Bun.stdin.json()).token)')
//   curl -i http://localhost:3088/secret -H "Authorization: Bearer $TOKEN"

const SECRET = "dev-only-change-me";

function b64url(data: ArrayBuffer | string): string {
  const bytes =
    typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  // base64의 + / 를 - _ 로 바꾸고 끝의 = 패딩은 뗀다
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlJson(obj: unknown): string {
  return b64url(JSON.stringify(obj));
}

async function hmacKey() {
  // 문자열 비밀키를 Web Crypto가 쓰는 CryptoKey로 바꾼다
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

async function signJwt(payload: Record<string, unknown>, expiresInSec = 3600) {
  const header = { alg: "HS256", typ: "JWT" };
  const body = {
    ...payload,
    // 초 단위 유닉스 시간. iat는 발급 시각, exp는 만료 시각
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + expiresInSec,
  };
  const h = b64urlJson(header);
  const p = b64urlJson(body);
  const key = await hmacKey();
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${h}.${p}`),
  );
  return `${h}.${p}.${b64url(sig)}`;
}

function fromB64url(s: string): Uint8Array<ArrayBuffer> { // FIXED type: crypto.subtle needs an ArrayBuffer-backed view
  // 떼어 냈던 = 패딩을 길이가 4의 배수가 되게 다시 붙인다
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + pad;
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

async function verifyJwt(token: string): Promise<Record<string, unknown> | null> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  // The header's "alg" is ignored and HS256 is always used: correct, because
  // trusting alg from the token enables the "alg: none" attack.
  // crypto.subtle.verify compares in constant time.
  // FIXED: garbage input (bad base64, non-JSON payload) made atob() or
  // JSON.parse throw -> 500. Any such failure now means "invalid token".
  const [h, p, s] = parts;
  let payload: Record<string, unknown>;
  try {
    const key = await hmacKey();
    const ok = await crypto.subtle.verify(
      "HMAC",
      key,
      fromB64url(s!),
      new TextEncoder().encode(`${h}.${p}`),
    );
    if (!ok) return null;
    payload = JSON.parse(
      new TextDecoder().decode(fromB64url(p!)),
    ) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (typeof payload.exp === "number" && payload.exp < Date.now() / 1000) {
    return null;
  }
  return payload;
}

const server = Bun.serve({
  port: 3088,
  routes: {
    "/": () =>
      new Response("POST /login {sub} → GET /secret (Bearer JWT)\n"),
    "/login": {
      POST: async (req) => {
        const body = (await req.json()) as { sub?: string };
        if (!body.sub?.trim()) {
          return Response.json({ error: "sub required" }, { status: 400 });
        }
        const token = await signJwt({ sub: body.sub.trim() }, 60 * 60);
        return Response.json({ token, token_type: "Bearer" });
      },
    },
    "/secret": {
      GET: async (req) => {
        const auth = req.headers.get("authorization") ?? "";
        const m = /^Bearer\s+(.+)$/i.exec(auth);
        if (!m) return new Response("Unauthorized", { status: 401 });
        const payload = await verifyJwt(m[1]!);
        if (!payload) return new Response("Invalid token", { status: 401 });
        return Response.json({ ok: true, payload });
      },
    },
  },
  fetch() {
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`88 jwt → ${server.url}`);
}

// ========== [89] 89_mini_app.ts ==========
// Level: Advanced. An Express-style mini framework (included in this block).
// app.listen() wraps Bun.serve({ fetch }) and matches routes in JavaScript.
// Native `routes` ([04], [05]) match in C++ and are faster; a wrapper like
// this trades speed for a familiar API.
{
// 89. Express식 미니 프레임워크 — app.get/post + 미들웨어 + :id
// 실행: bun --hot 89_mini_app.ts
// 확인:
//   curl http://localhost:3089/
//   curl http://localhost:3089/api/users
//   curl -X POST http://localhost:3089/api/users \
//     -H 'Content-Type: application/json' -d '{"name":"lin"}'
//   curl http://localhost:3089/api/users/<id>

// This example includes its own router, request and response wrappers.
// _mini/mini.ts — Express식 초소형 라우터 (의존성 0)
// 고급 예제 [89]에서 사용. 학습용 축소판.

type Next = (err?: unknown) => void;
type Handler = (
  req: MiniReq,
  res: MiniRes,
  next: Next,
) => unknown | Promise<unknown>;

type Route = { method: string; pattern: string; handlers: Handler[] };

class MiniReq {
  raw: Request;
  method: string;
  url: URL;
  params: Record<string, string> = {};
  body: unknown;
  constructor(raw: Request) {
    this.raw = raw;
    this.method = raw.method;
    this.url = new URL(raw.url);
  }
  get path() {
    return this.url.pathname;
  }
  get query() {
    return this.url.searchParams;
  }
}

class MiniRes {
  statusCode = 200;
  headers = new Headers();
  finished = false;
  // FIXED type: BodyInit is a DOM-lib type; this derives the same type from Response.
  private _body: ConstructorParameters<typeof Response>[0] = null;

  status(code: number) {
    this.statusCode = code;
    return this;
  }
  json(data: unknown) {
    this.headers.set("Content-Type", "application/json; charset=utf-8");
    this._body = JSON.stringify(data);
    return this.end();
  }
  send(text: string) {
    if (!this.headers.has("Content-Type")) {
      this.headers.set("Content-Type", "text/plain; charset=utf-8");
    }
    this._body = text;
    return this.end();
  }
  end() {
    this.finished = true;
    return this;
  }
  toResponse() {
    return new Response(this._body, {
      status: this.statusCode,
      headers: this.headers,
    });
  }
}

function match(pattern: string, path: string): Record<string, string> | null {
  const pp = pattern.split("/").filter(Boolean);
  const sp = path.split("/").filter(Boolean);
  if (pp.length !== sp.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < pp.length; i++) {
    const a = pp[i]!;
    const b = sp[i]!;
    if (a.startsWith(":")) params[a.slice(1)] = decodeURIComponent(b);
    else if (a !== b) return null;
  }
  return params;
}

function mini() {
  const routes: Route[] = [];
  const middlewares: Handler[] = [];

  const add =
    (method: string) =>
    (pattern: string, ...handlers: Handler[]) => {
      routes.push({ method, pattern, handlers });
      return api;
    };

  const api = {
    use(mw: Handler) {
      middlewares.push(mw);
      return api;
    },
    get: add("GET"),
    post: add("POST"),
    put: add("PUT"),
    patch: add("PATCH"),
    delete: add("DELETE"),
    listen(port: number) {
      return Bun.serve({
        port,
        async fetch(raw) {
          const req = new MiniReq(raw);
          const res = new MiniRes();

          const stack: Handler[] = [...middlewares];
          const found = routes.find(
            (r) =>
              r.method === req.method &&
              match(r.pattern, req.path) !== null,
          );
          if (found) {
            req.params = match(found.pattern, req.path)!;
            stack.push(...found.handlers);
          } else {
            stack.push((_q, r) => {
              r.status(404).send("Not Found");
            });
          }

          let i = 0;
          const next: Next = async (err) => {
            if (err) {
              console.error(err);
              if (!res.finished) res.status(500).json({ error: "Internal" });
              return;
            }
            const h = stack[i++];
            if (!h || res.finished) return;
            try {
              await h(req, res, next);
            } catch (e) {
              await next(e);
            }
          };
          await next();
          return res.toResponse();
        },
      });
    },
  };

  return api;
}

type User = { id: string; name: string };
const users: User[] = [{ id: "1", name: "ada" }];

const app = mini();

app.use(async (req, _res, next) => {
  const t = performance.now();
  await next();
  console.log(
    `${req.method} ${req.path} ${(performance.now() - t).toFixed(1)}ms`,
  );
});

app.get("/", (_req, res) => {
  res.json({ tip: ["GET /api/users", "POST /api/users", "GET /api/users/:id"] });
});

app.get("/api/users", (_req, res) => {
  res.json(users);
});

app.post("/api/users", async (req, res) => {
  // req.raw가 원래 Request 객체
  const body = (await req.raw.json()) as { name?: string };
  if (!body.name?.trim()) {
    res.status(400).json({ error: "name required" });
    return;
  }
  const user = { id: crypto.randomUUID().slice(0, 8), name: body.name.trim() };
  users.push(user);
  res.status(201).json(user);
});

app.get("/api/users/:id", (req, res) => {
  const user = users.find((u) => u.id === req.params.id);
  if (!user) {
    res.status(404).json({ error: "Not Found" });
    return;
  }
  res.json(user);
});

const server = app.listen(3089);
console.log(`89 mini_app → ${server.url}`);
}

// ========== [90] 90_production.ts ==========
// Level: Advanced. Everything together: REST + session + SQLite + WS.
{

const { Database } = await import("bun:sqlite");

// Give this example a separate directory for its files. A compiled binary
// writes under cwd because /$bunfs/root and ~BUN are read-only.
const compiled = import.meta.dir.startsWith("/$bunfs") || import.meta.dir.includes("~BUN");
const scriptDirectory = compiled ? process.cwd() : import.meta.dir;
const BASE_DIR = `${scriptDirectory}/_allblue_example_data/90_production`;

// 90. 실전 통합 — REST + 쿠키세션 + WS pub/sub + metrics
// 실행: bun --hot 90_production.ts
// 확인:
//   curl http://localhost:3090/health
//   curl -c /tmp/p.txt -b /tmp/p.txt -X POST http://localhost:3090/api/login \
//     -H 'Content-Type: application/json' -d '{"user":"ada"}'
//   curl -c /tmp/p.txt -b /tmp/p.txt http://localhost:3090/api/me
//   브라우저: http://localhost:3090/

type WsData = { user: string; room: string };

const dbPath = `${BASE_DIR}/_data/prod.db`;
await Bun.write(`${BASE_DIR}/_data/.keep`, "");
const db = new Database(dbPath);
db.exec(`
    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY,
      user TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `);

const sessions = new Map<string, string>(); // sid → user
const insertNote = db.query(
  `INSERT INTO notes (id, user, body, created_at) VALUES (?, ?, ?, ?)`,
);
const listNotes = db.query(
  `SELECT * FROM notes WHERE user = ? ORDER BY created_at DESC`,
);

const html = `<!DOCTYPE html>
  <html lang="ko"><head><meta charset="UTF-8" /><title>Prod Demo</title>
  <style>body{font-family:system-ui;padding:2rem}#log{background:#f4f4f5;padding:1rem;height:10rem;overflow:auto;white-space:pre-wrap}</style>
  </head><body>
  <h1>통합 데모</h1>
  <p>REST + session cookie + WS room</p>
  <pre id="log"></pre>
  <input id="msg" /><button id="send">WS send</button>
  <script>
    const log=document.getElementById("log");
    // FIXED: the socket now needs a session, so the page logs in first.
    let ws;
    fetch("/api/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({user:"guest"})}).then(()=>{
    ws=new WebSocket("ws://"+location.host+"/ws?room=lobby");
    ws.onmessage=e=>{log.textContent+=e.data+"\\n"};
    });
    document.getElementById("send").onclick=()=>ws.send(document.getElementById("msg").value);
  </script>
  </body></html>`;

const server = Bun.serve({
  port: 3090,
  development: false,
  maxRequestBodySize: 1024 * 1024, // 1MB — 초과 시 자동 413
  routes: {
    "/": () =>
      new Response(html, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }),
    "/health": Response.json({ ok: true }),
    "/metrics": (_req, srv) =>
      Response.json({
        pendingRequests: srv.pendingRequests,
        pendingWebSockets: srv.pendingWebSockets,
        sessions: sessions.size,
      }),
    "/api/login": {
      POST: async (req) => {
        const body = (await req.json()) as { user?: string };
        if (!body.user?.trim()) {
          return Response.json({ error: "user required" }, { status: 400 });
        }
        const sid = crypto.randomUUID();
        sessions.set(sid, body.user.trim());
        req.cookies.set("sid", sid, {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 3600,
        });
        return Response.json({ ok: true, user: body.user.trim() });
      },
    },
    "/api/me": (req) => {
      const sid = req.cookies.get("sid");
      const user = sid ? sessions.get(sid) : undefined;
      if (!user) return new Response("Unauthorized", { status: 401 });
      return Response.json({ user });
    },
    "/api/notes": {
      GET: (req) => {
        const sid = req.cookies.get("sid");
        const user = sid ? sessions.get(sid) : undefined;
        if (!user) return new Response("Unauthorized", { status: 401 });
        return Response.json(listNotes.all(user));
      },
      POST: async (req) => {
        const sid = req.cookies.get("sid");
        const user = sid ? sessions.get(sid) : undefined;
        if (!user) return new Response("Unauthorized", { status: 401 });
        const body = (await req.json()) as { body?: string };
        if (!body.body?.trim()) {
          return Response.json({ error: "body required" }, { status: 400 });
        }
        const id = crypto.randomUUID();
        const created_at = new Date().toISOString();
        insertNote.run(id, user, body.body.trim(), created_at);
        return Response.json(
          { id, user, body: body.body.trim(), created_at },
          { status: 201 },
        );
      },
    },
  },
  // FIXED (was: user and room taken from the query string, no session
  // check, so anyone could chat as anyone). The upgrade now reads the sid
  // cookie, looks up the session and uses THAT user name; no session ->
  // 401 before the upgrade. Browsers send cookies on the WebSocket
  // handshake automatically. The room name is validated too.
  fetch(req, srv) {
    const url = new URL(req.url);
    if (url.pathname === "/ws") {
      // fetch()로 온 요청에는 req.cookies가 없어서 Cookie 헤더를 직접 파싱한다
      const sid = new Bun.CookieMap(req.headers.get("cookie") ?? "").get("sid");
      const user = sid ? sessions.get(sid) : undefined;
      if (!user) return new Response("Unauthorized: POST /api/login first", { status: 401 });
      const room = url.searchParams.get("room") ?? "lobby";
      if (!/^[a-z0-9-]{1,32}$/.test(room)) return new Response("Bad room", { status: 400 });
      const ok = srv.upgrade(req, {
        data: { user, room } satisfies WsData,
      });
      return ok ? undefined : new Response("Upgrade failed", { status: 400 });
    }
    return new Response("Not Found", { status: 404 });
  },
  websocket: {
    data: {} as WsData,
    open(ws) {
      ws.subscribe(ws.data.room);
      server.publish(ws.data.room, `* ${ws.data.user} joined`);
    },
    message(ws, message) {
      server.publish(ws.data.room, `${ws.data.user}: ${message}`);
    },
    close(ws) {
      ws.unsubscribe(ws.data.room);
      server.publish(ws.data.room, `* ${ws.data.user} left`);
    },
  },
  error(err) {
    console.error(err);
    return new Response("Internal Server Error", { status: 500 });
  },
});

// Drain the listener before closing the database so active requests can finish.
console.log(`90 production → ${server.url}`);
// To stop only this example from code, use this sequence:
//   await server.stop();
//   db.close();
}

// ========== [91] 91_hardening.ts ==========
// Level: Advanced. Hardening switches.
// development: false disables Bun's HTML error page; maxRequestBodySize is
// enforced in native code while the body arrives, before any JS runs
// (the default is 128 MB).
{
// 91. maxRequestBodySize · development:false — 프로덕션 하드닝 포인트
// 실행: bun --hot 91_hardening.ts
// 확인:
//   curl -i -X POST http://localhost:3091/echo -H 'Content-Type: text/plain' -d 'hi'
//   # 큰 바디 → 413 (핸들러 도달 전 자동)
//   dd if=/dev/zero bs=1024 count=20 2>/dev/null | \
//     curl -i -X POST http://localhost:3091/echo \
//       -H 'Content-Type: application/octet-stream' --data-binary @-

const server = Bun.serve({
  port: 3091,
  development: false, // 내장 에러 페이지 비활성 (프로덕션 권장)
  maxRequestBodySize: 8 * 1024, // 8KB — 초과 시 자동 413
  routes: {
    "/": () =>
      new Response(
        [
          "POST /echo  (max body 8KB)",
          "development: false",
          "error() 커스텀 JSON",
          "",
        ].join("\n"),
      ),
    "/echo": {
      POST: async (req) => {
        const buf = await req.arrayBuffer();
        return Response.json({
          bytes: buf.byteLength,
          note: "8KB 넘기면 여기까지 도달하지 않음 (413)",
        });
      },
    },
    "/boom": () => {
      throw new Error("prod error");
    },
  },
  fetch() {
    return Response.json({ error: "Not Found" }, { status: 404 });
  },
  error(err) {
    // development:false 여도 error 콜백은 동작
    console.error("[error]", err);
    return Response.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  },
});

console.log(`91 hardening → ${server.url}`);
}

// ========== [92] 92_ws_publish.ts ==========
// Level: Advanced. server.publish vs ws.publish.
// server.publish -> every subscriber, sender included.
// ws.publish     -> every subscriber EXCEPT the sending socket (chat style).
{
// 92. ws.publish vs server.publish
// 실행: bun --hot 92_ws_publish.ts
// 확인: 브라우저 탭 2개
//   http://localhost:3092/?user=ada
//   http://localhost:3092/?user=bob
//
// | API | 수신자 |
// |---|---|
// | server.publish(topic, msg) | 토픽 구독자 **전원** (보낸 사람 포함) |
// | ws.publish(topic, msg)     | 토픽 구독자 중 **본인 제외** |

type WsData = { user: string };

const TOPIC = "demo";

const html = `<!DOCTYPE html>
  <html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <title>publish 비교</title>
    <style>
      body { font-family: ui-sans-serif, system-ui, sans-serif; padding: 2rem; max-width: 36rem; }
      #log { height: 14rem; overflow: auto; background: #f4f4f5; padding: 1rem; white-space: pre-wrap; }
      .row { display: flex; gap: 0.5rem; margin-top: 0.75rem; flex-wrap: wrap; }
      button { padding: 0.5rem 0.75rem; cursor: pointer; }
      code { background: #e4e4e7; padding: 0.1rem 0.35rem; }
    </style>
  </head>
  <body>
    <h1>publish 비교</h1>
    <p id="meta"></p>
    <p>
      <code>server</code> = 전원(나 포함) ·
      <code>ws</code> = 남만(나는 안 받음)
    </p>
    <pre id="log"></pre>
    <div class="row">
      <button id="serverPub">server.publish</button>
      <button id="wsPub">ws.publish</button>
    </div>
    <script>
      const user = new URLSearchParams(location.search).get("user") || "anon";
      document.getElementById("meta").textContent = "나: " + user + "  (다른 탭을 하나 더 여세요)";
      const log = document.getElementById("log");
      const ws = new WebSocket("ws://" + location.host + "/ws?user=" + encodeURIComponent(user));
      ws.onmessage = (e) => {
        log.textContent += e.data + "\\n";
        log.scrollTop = log.scrollHeight;
      };
      document.getElementById("serverPub").onclick = () => ws.send(JSON.stringify({ mode: "server" }));
      document.getElementById("wsPub").onclick = () => ws.send(JSON.stringify({ mode: "ws" }));
    </script>
  </body>
  </html>`;

const server = Bun.serve({
  port: 3092,
  routes: {
    "/": () =>
      new Response(html, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }),
  },
  fetch(req, srv) {
    const url = new URL(req.url);
    if (url.pathname === "/ws") {
      const ok = srv.upgrade(req, {
        data: { user: url.searchParams.get("user") ?? "anon" } satisfies WsData,
      });
      return ok ? undefined : new Response("Upgrade failed", { status: 400 });
    }
    return new Response("Not Found", { status: 404 });
  },
  websocket: {
    data: {} as WsData,
    open(ws) {
      ws.subscribe(TOPIC);
      // 입장 알림은 전원에게 (본인 포함)
      server.publish(TOPIC, `* ${ws.data.user} joined (subscribers=${server.subscriberCount(TOPIC)})`);
    },
    message(ws, raw) {
      let mode = "server";
      try {
        mode = (JSON.parse(String(raw)) as { mode?: string }).mode ?? "server";
      } catch {
        /* plain text → server */
      }

      if (mode === "ws") {
        // 본인 제외 → 보낸 탭 로그에는 안 뜸 (다른 탭만)
        ws.publish(TOPIC, `[ws.publish] ${ws.data.user} → others only`);
        // 보낸 사람에게만 로컬 확인용
        ws.send(`[local] ws.publish 호출함 (나는 토픽으로 안 받음)`);
      } else {
        // 전원 → 보낸 탭에도 동일 메시지 수신
        server.publish(TOPIC, `[server.publish] ${ws.data.user} → everyone`);
      }
    },
    close(ws) {
      ws.unsubscribe(TOPIC);
      server.publish(TOPIC, `* ${ws.data.user} left`);
    },
  },
});

console.log(`92 ws_publish → ${server.url}?user=ada`);
console.log(`  Open in another tab: ${server.url}?user=bob`);
}

// ========== [93] 93_jobs_sse.ts ==========
{
// Level: Advanced. Background jobs: 202 Accepted + polling + SSE push.
// Some work is too slow for one request. The asynchronous pattern:
//   POST /jobs        -> 202 Accepted + Location: /jobs/<id>  ("not done yet")
//   the work runs in a queue in the background
//   GET  /jobs/<id>   -> poll the status (Retry-After hints how long to wait)
//   GET  /events      -> or get PUSHED every status change over SSE
// The queue runs at most CONCURRENCY jobs at a time; the rest wait.
// That stops 100 simultaneous requests from starting 100 CPU-heavy
// jobs at once. `void promise.finally(...)` = start it, do not await
// it here, but always free the slot, even if the job throws.
// The job hashes a string `rounds` times (SHA-256 chain) and yields to
// the event loop every 5 000 rounds with `await Bun.sleep(0)`, so the
// server keeps answering other requests while it works.
// SSE cleanup: when the client disconnects, req.signal fires and the
// listener is removed; otherwise every closed tab leaks one listener.
// Try:
//   curl -N localhost:3093/events &
//   curl -X POST localhost:3093/jobs -H 'Content-Type: application/json' -d '{"rounds":200000}'

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

/**
 * Read a JSON body safely:
 *   415 if Content-Type is not JSON (so a form post is not misread),
 *   413 if bigger than `limit` (checked while the bytes ARRIVE: the body
 *       stream is read chunk by chunk and abandoned as soon as it is too big,
 *       so a 1 GB body costs `limit` bytes of memory, not 1 GB),
 *   400 if it is not valid JSON.
 * Compare with `await req.json()` in [05]/[37], which does none of this.
 */
async function readJsonCapped(req: Request, limit = 64 * 1024): Promise<unknown> {
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) {
    throw new HttpError(415, "send Content-Type: application/json");
  }
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limit) throw new HttpError(413, `body is larger than ${limit} bytes`);
  if (!req.body) throw new HttpError(400, "request has no body");
  const sink = new Bun.ArrayBufferSink(); // a growable native byte buffer
  sink.start({ asUint8Array: true });
  let total = 0;
  for await (const chunk of req.body) {
    total += chunk.byteLength;
    if (total > limit) throw new HttpError(413, `body is larger than ${limit} bytes`);
    sink.write(chunk);
  }
  try {
    return JSON.parse(new TextDecoder().decode(sink.end() as Uint8Array));
  } catch {
    throw new HttpError(400, "body is not valid JSON");
  }
}

/** SHA-256 as hex. Bun.CryptoHasher is native (BoringSSL) and incremental. */
const sha256hex = (data: string | Uint8Array) => new Bun.CryptoHasher("sha256").update(data).digest("hex");

type Job = { id: string; status: "queued" | "running" | "done" | "failed"; rounds: number; result?: string; error?: string; createdAt: string; finishedAt?: string };
const CONCURRENCY = 2;
const jobs = new Map<string, Job>();
const queue: Job[] = [];
let running = 0;
const listeners = new Set<(job: Job) => void>();
const update = (job: Job, patch: Partial<Job>) => {
  Object.assign(job, patch);
  // 복사본을 넘겨서 리스너가 원본 job을 못 건드리게
  for (const fn of listeners) fn({ ...job });
};

async function work(job: Job) {
  update(job, { status: "running" });
  try {
    let h = job.id;
    for (let i = 0; i < job.rounds; i++) {
      h = sha256hex(h);
      if (i % 5000 === 4999) await Bun.sleep(0); // let other requests in
    }
    update(job, { status: "done", result: h, finishedAt: new Date().toISOString() });
  } catch (err) {
    update(job, { status: "failed", error: (err as Error).message, finishedAt: new Date().toISOString() });
  }
}
function pump() {
  while (running < CONCURRENCY && queue.length) {
    const job = queue.shift()!;
    running++;
    void work(job).finally(() => {
      running--;
      pump();
    });
  }
}

const server = Bun.serve({
  port: 3093,
  routes: {
    "/jobs": {
      POST: async (req) => {
        const body = (await readJsonCapped(req, 1024)) as { rounds?: unknown };
        const rounds = body.rounds ?? 10_000;
        if (!Number.isInteger(rounds) || (rounds as number) < 1 || (rounds as number) > 2_000_000) {
          throw new HttpError(422, "validation failed", [{ field: "rounds", message: "integer 1..2000000" }]);
        }
        const job: Job = { id: Bun.randomUUIDv7(), status: "queued", rounds: rounds as number, createdAt: new Date().toISOString() };
        jobs.set(job.id, job);
        queue.push(job);
        for (const fn of listeners) fn({ ...job });
        pump();
        // 202: 접수는 했고 아직 안 끝났다는 뜻
        return Response.json(job, { status: 202, headers: { Location: `/jobs/${job.id}` } });
      },
    },
    "/jobs/:id": (req) => {
      const job = jobs.get(req.params.id);
      if (!job) throw new HttpError(404, "job not found");
      const pending = job.status === "queued" || job.status === "running";
      return Response.json(job, { headers: pending ? { "Retry-After": "1" } : {} });
    },
    "/events": (req, srv) => {
      srv.timeout(req, 0); // a quiet SSE stream must not hit idleTimeout
      const enc = new TextEncoder();
      let cleanup = () => {};
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          const send = (event: string, data: unknown) => controller.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
          const onJob = (job: Job) => send("job", job);
          // ':'로 시작하는 줄은 SSE 주석. 연결이 끊기지 않게 가끔 보낸다
          const heartbeat = setInterval(() => controller.enqueue(enc.encode(": keep-alive\n\n")), 15_000);
          listeners.add(onJob);
          cleanup = () => {
            listeners.delete(onJob);
            clearInterval(heartbeat);
            try {
              controller.close();
            } catch {}
          };
          req.signal.addEventListener("abort", () => cleanup(), { once: true });
          send("hello", { listeners: listeners.size });
        },
        cancel: () => cleanup(),
      });
      return new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store" } });
    },
    "/stats": () => Response.json({ queued: queue.length, running, known: jobs.size, sseListeners: listeners.size }),
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`93 jobs_sse → ${server.url}`);
}

// ========== [94] 94_ws_rpc.ts ==========
{
// Level: Advanced. A real protocol on top of WebSocket.
// (a) RPC WITH IDS. Replies, pushes and other replies share one socket
//     and can arrive in any order, so each request carries an id:
//       -> {"id":7,"method":"add","params":{"a":1,"b":2}}
//       <- {"type":"rpc","id":7,"ok":true,"result":3}
//     The client resolves the matching promise by id ([101] shows it).
// (b) ROOMS. A room is a topic "room:<name>". room.say uses
//     ws.publish, which skips the sender ([92] explains the difference).
// (c) BINARY FRAMES arrive as Buffer instead of string; the server
//     answers with their size and SHA-256 (no base64, no +33%).
// (d) RATE LIMIT with a token bucket per socket: up to 10 tokens,
//     refilled 10 per second, one per message. Bursts are fine, floods get
//     429. The refill is computed lazily on each message: no timers.
//     Compare with the fixed window in [43].
// Errors reuse HTTP status codes (400, 404, 422, 429) so HTTP and WS
// clients speak the same language.

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** SHA-256 as hex. Bun.CryptoHasher is native (BoringSSL) and incremental. */
const sha256hex = (data: string | Uint8Array) => new Bun.CryptoHasher("sha256").update(data).digest("hex");

type D = { id: string; tokens: number; refilledAt: number; rooms: Set<string> };
const RATE = { capacity: 10, perSecond: 10 };
const ROOM = /^[a-z0-9-]{1,32}$/;

function takeToken(d: D): boolean {
  const now = performance.now(); // monotonic clock
  // 지난번 이후 흐른 시간만큼 토큰을 채운다 (capacity까지만)
  d.tokens = Math.min(RATE.capacity, d.tokens + ((now - d.refilledAt) / 1000) * RATE.perSecond);
  d.refilledAt = now;
  if (d.tokens < 1) return false;
  d.tokens -= 1;
  return true;
}
const room = (p: Record<string, unknown>) => {
  if (typeof p.room !== "string" || !ROOM.test(p.room)) throw new HttpError(422, "room: [a-z0-9-]{1,32}");
  return p.room;
};

const methods: Record<string, (ws: Bun.ServerWebSocket<D>, p: Record<string, unknown>) => unknown> = {
  ping: () => ({ pong: Date.now() }),
  add: (_ws, p) => {
    if (typeof p.a !== "number" || typeof p.b !== "number") throw new HttpError(422, "a and b must be numbers");
    return p.a + p.b;
  },
  "room.join": (ws, p) => {
    const r = room(p);
    ws.subscribe(`room:${r}`);
    ws.data.rooms.add(r);
    return { room: r, members: server.subscriberCount(`room:${r}`) };
  },
  "room.say": (ws, p) => {
    const r = room(p);
    if (!ws.data.rooms.has(r)) throw new HttpError(403, `join ${r} first`);
    if (typeof p.text !== "string" || !p.text || p.text.length > 500) throw new HttpError(422, "text: 1..500 characters");
    ws.publish(`room:${r}`, JSON.stringify({ type: "chat", room: r, from: ws.data.id, text: p.text }));
    // 보낸 사람은 못 받으니 1을 뺀다
    return { delivered: server.subscriberCount(`room:${r}`) - 1 };
  },
};

const reply = (ws: Bun.ServerWebSocket<D>, data: unknown) => void ws.send(JSON.stringify(data));

const server = Bun.serve({
  port: 3094,
  routes: {
    "/": () => new Response(`WebSocket at /ws. Methods: ${Object.keys(methods).join(", ")}. Binary frames -> sha256.\n`),
    "/ws": (req, srv) =>
      srv.upgrade(req, { data: { id: Bun.randomUUIDv7(), tokens: RATE.capacity, refilledAt: performance.now(), rooms: new Set<string>() } })
        ? undefined
        : new Response("expected a WebSocket upgrade", { status: 426 }),
  },
  fetch: () => new Response("Not Found", { status: 404 }),
  websocket: {
    data: {} as D,
    maxPayloadLength: 1024 * 1024,
    open(ws) {
      reply(ws, { type: "hello", id: ws.data.id, methods: Object.keys(methods) });
    },
    async message(ws, message) {
      if (typeof message !== "string") {
        if (!takeToken(ws.data)) return reply(ws, { type: "error", status: 429, error: "rate limited" });
        // Buffer가 가리키는 구간만 보는 뷰. 복사가 없다
        const bytes = new Uint8Array(message.buffer, message.byteOffset, message.byteLength);
        return reply(ws, { type: "binary", size: bytes.byteLength, sha256: sha256hex(bytes) });
      }
      let msg: { id?: unknown; method?: unknown; params?: unknown };
      try {
        msg = JSON.parse(message);
      } catch {
        return reply(ws, { type: "error", status: 400, error: "send JSON" });
      }
      const id = typeof msg.id === "number" || typeof msg.id === "string" ? msg.id : null;
      if (!takeToken(ws.data)) return reply(ws, { type: "rpc", id, ok: false, error: { status: 429, message: "rate limited" } });
      try {
        if (id === null || typeof msg.method !== "string") throw new HttpError(400, 'send {"id":1,"method":"...","params":{}}');
        const fn = methods[msg.method];
        if (!fn) throw new HttpError(404, `unknown method ${msg.method}`);
        const params = msg.params && typeof msg.params === "object" && !Array.isArray(msg.params) ? (msg.params as Record<string, unknown>) : {};
        reply(ws, { type: "rpc", id, ok: true, result: await fn(ws, params) });
      } catch (err) {
        const e = err instanceof HttpError ? err : new HttpError(500, "internal error");
        reply(ws, { type: "rpc", id, ok: false, error: { status: e.status, message: e.message } });
      }
    },
  },
});

console.log(`94 ws_rpc → ${server.url.href.replace("http", "ws")}ws`);
}

// ========== [95] 95_image_service.ts ==========
{
// Level: Advanced. Image processing with Bun.Image (no sharp, no npm).
// Bun.Image is lazy: new Bun.Image(bytes).resize(...).webp() only records
// steps; `await .bytes()` runs decode -> resize -> encode once, on a
// background thread, so the JS thread keeps serving requests.
//   metadata()   reads only the header: width, height, format. Cheap.
//   maxPixels    refuses "decompression bombs" (a tiny file that declares
//                50000 x 50000 pixels would need ~10 GB to decode).
// Never trust the extension or Content-Type: the format is detected
// from the bytes, and anything that is not an image gets 415.
// /image/strip decodes and RE-ENCODES the image. The new file contains
// only pixels + minimal headers, so EXIF (GPS, camera, time), text chunks
// and data appended after the image end are all gone. Verified on 1.4.4:
// the EXIF Orientation is APPLIED to the pixels first, so photos do not
// end up sideways. GIF cannot be re-encoded (Bun.Image has no gif()).
// Try:
//   curl --data-binary @photo.jpg localhost:3095/image/info
//   curl --data-binary @photo.jpg 'localhost:3095/image/thumb?w=128' -o thumb.webp

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

/** SHA-256 as hex. Bun.CryptoHasher is native (BoringSSL) and incremental. */
const sha256hex = (data: string | Uint8Array) => new Bun.CryptoHasher("sha256").update(data).digest("hex");

/** Read a query parameter. */
const qp = (req: Request, name: string) => new URL(req.url).searchParams.get(name);

const MAX_PIXELS = 25_000_000;
const hasExif = (b: Uint8Array) => Buffer.from(b).includes("Exif\0\0");

async function load(req: Request) {
  const bytes = await req.bytes();
  if (bytes.byteLength === 0) throw new HttpError(400, "send the image bytes as the request body");
  try {
    const meta = await new Bun.Image(bytes, { maxPixels: MAX_PIXELS }).metadata();
    return { bytes, meta };
  } catch (err) {
    throw new HttpError(415, `not a supported image: ${(err as Error).message}`);
  }
}

const server = Bun.serve({
  port: 3095,
  maxRequestBodySize: 8 * 1024 * 1024,
  routes: {
    "/image/info": {
      POST: async (req) => {
        const { bytes, meta } = await load(req);
        return Response.json({ ...meta, bytes: bytes.byteLength, hasExif: hasExif(bytes), sha256: sha256hex(bytes) });
      },
    },
    "/image/thumb": {
      POST: async (req) => {
        const { bytes } = await load(req);
        const w = Math.min(1024, Math.max(16, Number(qp(req, "w")) || 128));
        const format = qp(req, "format") ?? "webp";
        // inside: 비율 유지한 채 w×w 안에 맞추고, 작은 이미지는 키우지 않는다
        let img = new Bun.Image(bytes, { maxPixels: MAX_PIXELS }).resize(w, w, { fit: "inside", withoutEnlargement: true });
        if (format === "webp") img = img.webp({ quality: 75 });
        else if (format === "jpeg") img = img.jpeg({ quality: 80 });
        else if (format === "png") img = img.png();
        else throw new HttpError(400, "format: webp | jpeg | png");
        return new Response(await img.bytes(), { headers: { "Content-Type": `image/${format}` } });
      },
    },
    "/image/strip": {
      POST: async (req) => {
        const { bytes, meta } = await load(req);
        const img = new Bun.Image(bytes, { maxPixels: MAX_PIXELS });
        let out: Uint8Array;
        if (meta.format === "png") out = await img.png().bytes();
        else if (meta.format === "jpeg") out = await img.jpeg({ quality: 92 }).bytes();
        else if (meta.format === "webp") out = await img.webp({ quality: 90 }).bytes();
        else throw new HttpError(415, `cannot re-encode ${meta.format}`);
        return new Response(out, {
          headers: {
            "Content-Type": `image/${meta.format}`,
            "X-Had-Exif": String(hasExif(bytes)),
            "X-Has-Exif": String(hasExif(out)),
            "X-Original-Bytes": String(bytes.byteLength),
          },
        });
      },
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`95 image_service → ${server.url}`);
}

// ========== [96] 96_jpeg_budget.ts ==========
// ◇ Bun 1.5.0 edition. Level: Advanced.
// { maxBytes } lowers the JPEG quality until the file fits. It is a target,
// not a guarantee: a very small budget may be impossible, so check the size.
{
// 96. Bun.Image jpeg maxBytes — 용량 목표
// 확인: curl http://localhost:3096/

const PNG48 = "iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAIAAADYYG7QAAAAmUlEQVR42u2YQQrAIAwEtxDBh/dpfUqf0GMPPUhFpBUCoh4GQgghhxCXYXGTFGTrhCmYdEtxkZwWitIlmTS/zhdaJecLpTXPt8hbj+5XGppfoyGnhso4vprV2/efb3BoTh8NwSE4NJFDf7F7hhscMi+HopMrfebREByCQ/gh/BAcgkP4ocEx4H8IPwSH4BB+CD8Eh+AQGirzA8IXCH183FAbAAAAAElFTkSuQmCC";

  // A synthetic 48 x 48 PNG with no metadata.
  const source = Buffer.from(PNG48, "base64");
  const server = Bun.serve({
    port: 3096,
    async fetch() {
      const quality = 95;
      const maxBytes = 1000;
      const [original, limited] = await Promise.all([
        new Bun.Image(source).jpeg({ quality }).bytes(),
        new Bun.Image(source).jpeg({ quality, maxBytes }).bytes(),
      ]);
      return Response.json({
        maxBytes,
        originalBytes: original.byteLength,
        limitedBytes: limited.byteLength,
        fits: limited.byteLength <= maxBytes,
      });
    },
  });

console.log(`96 jpeg_budget → ${server.url}`);
}

// ========== [97] 97_vault.ts ==========
{
// Level: Advanced. A one-folder file exchange: the rules from
// ../server/server.ts, condensed into one example.
//   THE RULE: this example touches only its own flat _vault directory,
//   and only .log / .png / .jpg / .jpeg / .webp files may live there.
// How each rule is enforced:
//   - Names: ONE allow-list regex, no "/" in it, first char a letter or
//     digit (no "..", no hidden files). Allow-lists also block tricks
//     nobody thought of; deny-lists do not.
//   - Content, not extension: a .log must be valid UTF-8 (TextDecoder
//     fatal: true) with no control characters except tab/newline (blocks
//     binaries and terminal-escape injection); an image must decode and
//     its real format must match the extension.
//   - Images are re-encoded ([95]) so EXIF/GPS and hidden payloads are
//     never stored.
//   - Quota: total bytes. The check and the reservation happen in one
//     synchronous block (no await between them). JS is single-threaded,
//     so no other upload can sneak in between: no race.
//   - Downloads: ETag = SHA-256 (304 on If-None-Match), Content-Type set
//     by us, X-Content-Type-Options: nosniff so browsers never guess.
// Try:
//   curl -X PUT localhost:3097/files/app.log --data-binary $'line 1\nline 2\n'
//   curl -X PUT localhost:3097/files/evil.sh --data-binary 'x'     -> 400
//   curl -X PUT localhost:3097/files/fake.png --data-binary 'x'    -> 415

const { $ } = await import("bun");

// Give this example a separate directory for its files. A compiled binary
// writes under cwd because /$bunfs/root and ~BUN are read-only.
const compiled = import.meta.dir.startsWith("/$bunfs") || import.meta.dir.includes("~BUN");
const scriptDirectory = compiled ? process.cwd() : import.meta.dir;
const BASE_DIR = `${scriptDirectory}/_allblue_example_data/97_vault`;

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

/** SHA-256 as hex. Bun.CryptoHasher is native (BoringSSL) and incremental. */
const sha256hex = (data: string | Uint8Array) => new Bun.CryptoHasher("sha256").update(data).digest("hex");

const DIR = `${BASE_DIR}/_vault`;
await $`mkdir -p ${DIR}`.quiet();
const NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}\.(log|png|jpe?g|webp)$/;
const FORMAT: Record<string, string> = { png: "png", jpg: "jpeg", jpeg: "jpeg", webp: "webp" };
const LIMIT = { log: 1024 * 1024, image: 4 * 1024 * 1024 };
const QUOTA = 8 * 1024 * 1024;
const utf8 = new TextDecoder("utf-8", { fatal: true });
// 탭과 줄바꿈(\n, \r)만 빼고 나머지 제어 문자
// eslint-disable-next-line no-control-regex
const CONTROL = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/;
let pendingBytes = 0;

function check(name: string) {
  const m = NAME.exec(name);
  if (!m || name.includes("..")) throw new HttpError(400, `name "${name}" is not allowed`);
  const ext = m[1]!.toLowerCase();
  return { ext, kind: ext === "log" ? ("log" as const) : ("image" as const) };
}
async function usedBytes(): Promise<number> {
  let total = 0;
  for await (const n of new Bun.Glob("*").scan({ cwd: DIR, onlyFiles: true })) total += Bun.file(`${DIR}/${n}`).size;
  return total;
}

const server = Bun.serve({
  port: 3097,
  maxRequestBodySize: 6 * 1024 * 1024,
  routes: {
    "/files": async () => {
      const out = [];
      for await (const n of new Bun.Glob("*").scan({ cwd: DIR, onlyFiles: true, followSymlinks: false })) {
        if (NAME.test(n)) out.push({ name: n, size: Bun.file(`${DIR}/${n}`).size });
      }
      return Response.json({ files: out.sort((a, b) => a.name.localeCompare(b.name)), usedBytes: await usedBytes(), quota: QUOTA });
    },
    "/files/:name": {
      PUT: async (req) => {
        const name = req.params.name;
        const { ext, kind } = check(name);
        const bytes = await req.bytes();
        if (bytes.byteLength === 0) throw new HttpError(400, "empty file");
        if (bytes.byteLength > LIMIT[kind]) throw new HttpError(413, `${kind} limit is ${LIMIT[kind]} bytes`);

        let stored: Uint8Array = bytes;
        if (kind === "log") {
          let text: string;
          try {
            text = utf8.decode(bytes);
          } catch {
            throw new HttpError(415, "a .log must be valid UTF-8");
          }
          if (CONTROL.test(text)) throw new HttpError(415, "control characters are not allowed in a .log");
        } else {
          let format: string;
          try {
            format = (await new Bun.Image(bytes, { maxPixels: 25_000_000 }).metadata()).format;
          } catch {
            throw new HttpError(415, "not a valid image");
          }
          if (format !== FORMAT[ext]) throw new HttpError(415, `content is ${format}, extension says ${FORMAT[ext]}`);
          const img = new Bun.Image(bytes, { maxPixels: 25_000_000 });
          stored = format === "png" ? await img.png().bytes() : format === "jpeg" ? await img.jpeg({ quality: 92 }).bytes() : await img.webp({ quality: 90 }).bytes();
        }

        const path = `${DIR}/${name}`;
        const existing = (await Bun.file(path).exists()) ? Bun.file(path).size : 0;
        const used = await usedBytes();
        // ---- check and reserve: NO await between these two steps ----
        const add = stored.byteLength - existing;
        if (used + pendingBytes + add > QUOTA) throw new HttpError(507, `vault full: ${QUOTA - used - pendingBytes} bytes free`);
        pendingBytes += add;
        try {
          await Bun.write(path, stored);
        } finally {
          pendingBytes -= add;
        }
        return Response.json(
          { name, size: stored.byteLength, sha256: sha256hex(stored), originalSha256: sha256hex(bytes), reencoded: stored !== bytes },
          { status: existing ? 200 : 201 },
        );
      },
      GET: async (req) => {
        const name = req.params.name;
        const { kind, ext } = check(name);
        const file = Bun.file(`${DIR}/${name}`);
        if (!(await file.exists())) throw new HttpError(404, `${name} not found`);
        const etag = `"${sha256hex(await file.bytes())}"`;
        const headers = { ETag: etag, "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff" };
        if (req.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });
        const type = kind === "log" ? "text/plain; charset=utf-8" : `image/${FORMAT[ext]}`;
        return new Response(file, { headers: { ...headers, "Content-Type": type } });
      },
      DELETE: async (req) => {
        check(req.params.name);
        const file = Bun.file(`${DIR}/${req.params.name}`);
        if (!(await file.exists())) throw new HttpError(404, "not found");
        await file.delete();
        return new Response(null, { status: 204 });
      },
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`97 vault → ${server.url}files`);
}

// ========== [98] 98_workers.ts ==========
{
// Level: Advanced. CPU work on other threads with Worker.
// JavaScript runs your handlers on ONE thread. A CPU-heavy loop there
// blocks every other request until it finishes. A Worker is a second
// JS thread with its own event loop; postMessage() sends it data
// (structured clone), and it posts results back.
// The worker code is built from a Blob URL here so the example stays in
// one file; normally you write `new Worker(new URL("./w.ts", import.meta.url))`.
// A small pool (2 workers) is reused: starting a worker costs a few ms.
// Each request gets an id so replies can be matched (same idea as the
// WebSocket RPC in [94]).
// Try (two terminals):
//   curl 'localhost:3098/hash/main?rounds=300000'  & curl localhost:3098/ping   (ping waits)
//   curl 'localhost:3098/hash/worker?rounds=300000' & curl localhost:3098/ping  (ping is instant)

/** SHA-256 as hex. Bun.CryptoHasher is native (BoringSSL) and incremental. */
const sha256hex = (data: string | Uint8Array) => new Bun.CryptoHasher("sha256").update(data).digest("hex");

/** Read a query parameter. */
const qp = (req: Request, name: string) => new URL(req.url).searchParams.get(name);

const src = `
    self.onmessage = (e) => {
      const { id, seed, rounds } = e.data;
      let h = seed;
      for (let i = 0; i < rounds; i++) h = new Bun.CryptoHasher("sha256").update(h).digest("hex");
      postMessage({ id, hash: h });
    };`;
// 코드 문자열을 파일처럼 쓸 수 있는 blob: 주소로 만든다
const url = URL.createObjectURL(new Blob([src], { type: "application/javascript" }));
const pool = [new Worker(url), new Worker(url)];
const waiting = new Map<number, (hash: string) => void>();
let seq = 0;
// 답장에 붙은 id로 기다리던 Promise를 찾아 풀어 준다
for (const w of pool) w.onmessage = (e: MessageEvent<{ id: number; hash: string }>) => {
  waiting.get(e.data.id)?.(e.data.hash);
  waiting.delete(e.data.id);
};
const onWorker = (seed: string, rounds: number) =>
  new Promise<string>((resolve) => {
    const id = ++seq;
    waiting.set(id, resolve);
    // id로 번갈아 가며 워커에 나눠 준다 (라운드 로빈)
    pool[id % pool.length]!.postMessage({ id, seed, rounds });
  });
const onMain = (seed: string, rounds: number) => {
  let h = seed;
  for (let i = 0; i < rounds; i++) h = sha256hex(h);
  return h;
};
const roundsOf = (req: Request) => Math.min(2_000_000, Math.max(1, Number(qp(req, "rounds")) || 100_000));

const server = Bun.serve({
  port: 3098,
  routes: {
    "/ping": () => Response.json({ ok: true, at: Date.now() }),
    "/hash/main": (req) => {
      const t0 = performance.now();
      const hash = onMain("seed", roundsOf(req));
      return Response.json({ hash, ms: Math.round(performance.now() - t0), thread: "main (blocked everything)" });
    },
    "/hash/worker": async (req) => {
      const t0 = performance.now();
      const hash = await onWorker("seed", roundsOf(req));
      return Response.json({ hash, ms: Math.round(performance.now() - t0), thread: "worker" });
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
});

console.log(`98 workers → ${server.url}`);
// To stop only this example from code, use this sequence:
//   for (const w of pool) w.terminate();
//   URL.revokeObjectURL(url);
//   await server.stop();
}

// ========== [99] 99_worker_import.ts ==========
// ◇ Bun 1.5.0 edition. Level: Advanced.
// The Vite-style `?worker` suffix gives a constructor, so you do not build
// the Worker URL yourself.
{
// 99. ?worker import — Worker 생성자
// 확인: curl http://localhost:3099/

const SUM_SOURCE = `
export function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export async function readSamples(): Promise<readonly number[]> {
  return [3, 5];
}
`;

  const { tmpdir } = await import("node:os");
  const dir = `${tmpdir()}/allblue-worker`;
  await Bun.write(`${dir}/sum.ts`, SUM_SOURCE);
  await Bun.write(`${dir}/sum.worker.ts`, `
import { sum } from "./sum";

declare const self: Worker;
self.addEventListener("message", (event: MessageEvent<number[]>) => {
  self.postMessage(sum(event.data));
});
`);
  const specifier = `${Bun.pathToFileURL(`${dir}/sum.worker.ts`).href}?worker`;
  const { default: SumWorker }: { default: new () => Worker } = await import(specifier);
  const server = Bun.serve({
    port: 3099,
    async fetch() {
      const worker = new SumWorker();
      const done = Promise.withResolvers<number>();
      const timer = setTimeout(() => done.reject(new Error("Worker timed out")), 5000);
      try {
        worker.onmessage = (event: MessageEvent<number>) => done.resolve(event.data);
        worker.onerror = (event) => done.reject(new Error(event.message));
        worker.postMessage([12, 30]);
        return Response.json({ total: await done.promise });
      } finally {
        clearTimeout(timer);
        worker.terminate();
      }
    },
  });

console.log(`99 worker_import → ${server.url}`);
}

// ========== [100] 100_tcp_udp.ts ==========
{
// Level: Advanced. Raw TCP and UDP (no HTTP): Bun.listen / Bun.udpSocket.
// TCP is a STREAM of bytes with no message boundaries: one write("ab")
// may arrive as "a" + "b", and two writes may arrive glued together. So
// a protocol needs framing; here: one message per line ("\n"). Each
// socket keeps its own unfinished line in socket.data.
// UDP sends separate DATAGRAMS: boundaries are kept, but delivery and
// order are not guaranteed, and there is no connection.
// Both listen on port 3100 (TCP and UDP ports are separate spaces).
// Try:
//   printf 'hello\nquit\n' | nc 127.0.0.1 3100        (TCP: uppercased lines)
//   echo -n ping | nc -u -w1 127.0.0.1 3100           (UDP echo)

const tcp = Bun.listen<{ buf: string }>({
  hostname: "127.0.0.1",
  port: 3100,
  socket: {
    open(socket) {
      socket.data = { buf: "" };
      socket.write("hello from the TCP line server\n");
    },
    data(socket, chunk) {
      socket.data.buf += chunk.toString();
      let nl: number;
      while ((nl = socket.data.buf.indexOf("\n")) >= 0) {
        const line = socket.data.buf.slice(0, nl).replace(/\r$/, "");
        socket.data.buf = socket.data.buf.slice(nl + 1);
        if (line === "quit") {
          socket.end("bye\n");
          return;
        }
        socket.write(line.toUpperCase() + "\n");
      }
      if (socket.data.buf.length > 64 * 1024) socket.end("line too long\n"); // framing needs a limit too
    },
    error(_socket, err) {
      console.error("[100] tcp error", err.message);
    },
  },
});

const udp = await Bun.udpSocket({
  hostname: "127.0.0.1",
  port: 3100,
  socket: {
    // UDP는 연결이 없어서 받을 때마다 보낸 쪽 주소가 같이 온다
    data(socket, buf, port, addr) {
      socket.send(`echo:${buf.toString()}`, port, addr);
    },
  },
});

console.log(`100 tcp_udp → tcp://127.0.0.1:${tcp.port} + udp://127.0.0.1:${udp.port}`);
// To stop only this example from code, use this sequence:
//   tcp.stop(true);
//   udp.close();
}

// ========== [101] 101_client_patterns.ts ==========
{

const { JSONL } = await import("bun");

// Level: Advanced. The CLIENT side: everything a program that calls
// APIs needs. GET /run exercises locally defined endpoints for each
// pattern and returns a JSON report.
//   parallel      Promise.all: total time = slowest, not the sum
//   allSettled    every outcome, never throws
//   timeout       AbortSignal.timeout(ms) -> "TimeoutError"
//   abort         AbortController -> "AbortError"; the server sees it ([51])
//   retry         exponential backoff + jitter, only for 5xx/429/network;
//                 only for idempotent requests (GET/PUT/DELETE)
//   paging        follow nextCursor with an async generator ([48])
//   ndjson        JSONL.parseChunk on a streamed body ([50]); keeps the
//                 unfinished tail of each chunk for the next one
//   sse           parse "event:/data:" blocks from a fetch stream ([93])
//   wsRpc         WebSocket calls matched to replies by id ([94])
// Important: fetch() does NOT throw on 404/500, only when there is no
// answer at all. Always look at res.ok / res.status.
// Try: curl localhost:3101/run

// Run the fixtures on the same listener as /run. Each pattern still uses
// the real HTTP or WebSocket client, so cancellation and streaming are observable.
const base = () => `http://127.0.0.1:${server.port}/_demo`;
let abortedRequests = 0;
const notes = Array.from({ length: 5 }, (_, i) => ({ id: i + 1 }));
const ndjson = Array.from({ length: 2000 }, (_, i) => JSON.stringify({ id: i + 1 }) + "\n").join("");
const encode = new TextEncoder();
type JobEvent = { id: string; status: "queued" | "running" | "done" };
const listeners = new Set<(job: JobEvent) => void>();

async function withRetry(attempt: () => Promise<Response>, retries = 4, baseMs = 30): Promise<{ res: Response; attempts: number }> {
  for (let n = 1; ; n++) {
    let res: Response | undefined;
    let error: unknown;
    try {
      res = await attempt();
    } catch (err) {
      error = err;
    }
    const temporary = error !== undefined || res!.status === 429 || res!.status >= 500;
    if (!temporary || n > retries) {
      if (error) throw error;
      return { res: res!, attempts: n };
    }
    await res?.body?.cancel(); // free the connection, we will not read it
    const retryAfter = Number(res?.headers.get("retry-after")) * 1000;
    // 기다리는 시간을 1, 2, 4배로 늘리고 랜덤을 섞어 재시도가 한꺼번에 몰리지 않게
    await Bun.sleep(retryAfter > 0 ? retryAfter : baseMs * 2 ** (n - 1) * (0.5 + Math.random()));
  }
}

// async 제너레이터: 페이지를 받아 오는 대로 하나씩 내보낸다
async function* pages(limit: number): AsyncGenerator<{ id: number }> {
  let cursor: number | null = 0;
  while (cursor !== null) {
    const r = (await (await fetch(`${base()}/api/notes?limit=${limit}&cursor=${cursor}`)).json()) as { items: { id: number }[]; nextCursor: number | null };
    // yield*: 배열 항목을 하나씩 꺼내서 내보낸다
    yield* r.items;
    cursor = r.nextCursor;
  }
}

async function* sse(res: Response): AsyncGenerator<{ event: string; data: string }> {
  let buf = "";
  // 바이트를 글자로 바꿔 주는 스트림. 한글이 청크 경계에서 잘려도 안전하다
  for await (const text of res.body!.pipeThrough(new TextDecoderStream())) {
    buf += text;
    let end: number;
    while ((end = buf.indexOf("\n\n")) >= 0) {
      const block = buf.slice(0, end);
      buf = buf.slice(end + 2);
      const ev = { event: "message", data: "" };
      for (const line of block.split("\n")) {
        if (line.startsWith("event:")) ev.event = line.slice(6).trim();
        else if (line.startsWith("data:")) ev.data += line.slice(5).trim();
      }
      if (ev.data) yield ev;
    }
  }
}

function rpcClient(url: string) {
  const ws = new WebSocket(url);
  let seq = 0;
  const pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(String(e.data)) as { type: string; id?: number; ok?: boolean; result?: unknown; error?: { message: string } };
    if (m.type !== "rpc" || m.id === undefined) return;
    const p = pending.get(m.id);
    pending.delete(m.id);
    if (m.ok) p?.resolve(m.result);
    else p?.reject(new Error(m.error?.message));
  });
  const opened = new Promise<void>((r, j) => {
    ws.addEventListener("open", () => r(), { once: true });
    ws.addEventListener("error", () => j(new Error("ws error")), { once: true });
  });
  return {
    opened,
    call: <T>(method: string, params: Record<string, unknown> = {}, timeoutMs = 2000) =>
      new Promise<T>((resolve, reject) => {
        const id = ++seq;
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error(`${method} timed out`));
        }, timeoutMs);
        pending.set(id, {
          resolve: (v) => {
            clearTimeout(timer);
            resolve(v as T);
          },
          reject: (e) => {
            clearTimeout(timer);
            reject(e);
          },
        });
        ws.send(JSON.stringify({ id, method, params }));
      }),
    close: () => ws.close(1000, "done"),
  };
}

const demos: Record<string, () => Promise<{ ok: boolean; detail: unknown }>> = {
  async parallel() {
    let t = performance.now();
    for (let i = 0; i < 4; i++) await fetch(`${base()}/slow?ms=80`);
    const sequential = Math.round(performance.now() - t);
    t = performance.now();
    await Promise.all(Array.from({ length: 4 }, () => fetch(`${base()}/slow?ms=80`)));
    const parallel = Math.round(performance.now() - t);
    return { ok: parallel < sequential / 2, detail: { sequential, parallel } };
  },
  async allSettled() {
    const r = await Promise.allSettled([
      fetch(`${base()}/slow?ms=1`),
      fetch(`${base()}/slow?ms=2000`, { signal: AbortSignal.timeout(50) }),
      fetch("http://127.0.0.1:1/", { signal: AbortSignal.timeout(1000) }), // nobody listens on port 1
    ]);
    const outcome = r.map((s) => (s.status === "fulfilled" ? "fulfilled" : (s.reason as Error).name));
    return { ok: outcome[0] === "fulfilled" && outcome[1] === "TimeoutError" && outcome[2] !== "fulfilled", detail: outcome };
  },
  async timeout() {
    const name = await fetch(`${base()}/slow?ms=2000`, { signal: AbortSignal.timeout(100) }).then(
      () => "no error",
      (e: Error) => e.name,
    );
    return { ok: name === "TimeoutError", detail: name };
  },
  async abort() {
    const before = ((await (await fetch(`${base()}/stats`)).json()) as { aborted: number }).aborted;
    const ac = new AbortController();
    const p = fetch(`${base()}/slow?ms=2000`, { signal: ac.signal }).catch((e: Error) => e.name);
    setTimeout(() => ac.abort(), 80);
    const name = await p;
    await Bun.sleep(80);
    const after = ((await (await fetch(`${base()}/stats`)).json()) as { aborted: number }).aborted;
    return { ok: name === "AbortError" && after > before, detail: { clientSaw: name, serverAbortedCount: after } };
  },
  async retry() {
    let attempt = 0;
    const { res, attempts } = await withRetry(() => fetch(`${base()}/flaky?attempt=${++attempt}`));
    return { ok: res.status === 200 && attempts === 3, detail: { status: res.status, attempts } };
  },
  async paging() {
    const ids: number[] = [];
    for await (const n of pages(2)) ids.push(n.id);
    return { ok: ids.length >= 5 && ids.every((id, i) => i === 0 || id > ids[i - 1]!), detail: { count: ids.length } };
  },
  async ndjson() {
    const res = await fetch(`${base()}/export.ndjson`);
    let rest = "";
    let rows = 0;
    let chunks = 0;
    for await (const text of res.body!.pipeThrough(new TextDecoderStream())) {
      chunks++;
      const parsed = JSONL.parseChunk(rest + text); // { values, read }
      rows += parsed.values.length;
      rest = (rest + text).slice(parsed.read); // keep the unfinished last line
    }
    return { ok: rows === 2000 && rest.trim() === "", detail: { rows, chunks } };
  },
  async sse() {
    const ac = new AbortController();
    const res = await fetch(`${base()}/events`, { signal: ac.signal });
    let jobId = "";
    const seen: string[] = [];
    for await (const ev of sse(res)) {
      if (ev.event === "hello") {
        const r = await fetch(`${base()}/jobs`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rounds: 2000 }) });
        jobId = ((await r.json()) as { id: string }).id;
        continue;
      }
      const job = JSON.parse(ev.data) as { id: string; status: string };
      if (job.id !== jobId) continue;
      seen.push(job.status);
      if (job.status === "done" || job.status === "failed") break;
    }
    ac.abort();
    return { ok: seen.at(-1) === "done", detail: seen };
  },
  async wsRpc() {
    const c = rpcClient(`ws://127.0.0.1:${server.port}/_demo/ws`);
    await c.opened;
    const [sum, pong] = await Promise.all([c.call<number>("add", { a: 2, b: 40 }), c.call<{ pong: number }>("ping")]);
    const bad = await c.call<unknown>("nope").then(() => "no error", (e: Error) => e.message);
    c.close();
    return { ok: sum === 42 && typeof pong.pong === "number" && bad.includes("unknown method"), detail: { sum, bad } };
  },
};

const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 3101,
  routes: {
    "/_demo/slow": async (req) => {
      const ms = Math.min(2000, Math.max(0, Number(new URL(req.url).searchParams.get("ms")) || 0));
      await new Promise<void>((resolve) => {
        const elapsed = () => {
          req.signal.removeEventListener("abort", aborted);
          resolve();
        };
        const aborted = () => {
          clearTimeout(timer);
          abortedRequests++;
          resolve();
        };
        const timer = setTimeout(elapsed, ms);
        req.signal.addEventListener("abort", aborted, { once: true });
        if (req.signal.aborted) {
          req.signal.removeEventListener("abort", aborted);
          aborted();
        }
      });
      return Response.json({ waitedMs: ms });
    },
    "/_demo/stats": () => Response.json({ aborted: abortedRequests }),
    "/_demo/flaky": (req) => {
      // The client sends its attempt number so concurrent reports stay independent.
      const attempt = Number(new URL(req.url).searchParams.get("attempt"));
      if (attempt < 3) return new Response("Try again", { status: 503, headers: { "Retry-After": "0" } });
      return Response.json({ ok: true });
    },
    "/_demo/api/notes": (req) => {
      const query = new URL(req.url).searchParams;
      const cursor = Math.max(0, Number(query.get("cursor")) || 0);
      const limit = Math.max(1, Number(query.get("limit")) || 2);
      const next = cursor + limit;
      return Response.json({ items: notes.slice(cursor, next), nextCursor: next < notes.length ? next : null });
    },
    "/_demo/export.ndjson": () => {
      let offset = 0;
      return new Response(new ReadableStream({
        pull(controller) {
          // Chunk boundaries intentionally need not match JSONL line boundaries.
          const next = offset + 4093;
          controller.enqueue(encode.encode(ndjson.slice(offset, next)));
          offset = next;
          if (offset >= ndjson.length) controller.close();
        },
      }), { headers: { "Content-Type": "application/x-ndjson" } });
    },
    "/_demo/events": (req) => {
      let unsubscribe = () => {};
      return new Response(new ReadableStream({
        start(controller) {
          const listener = (job: JobEvent) => controller.enqueue(encode.encode(`event: job\ndata: ${JSON.stringify(job)}\n\n`));
          unsubscribe = () => {
            listeners.delete(listener);
            req.signal.removeEventListener("abort", unsubscribe);
          };
          listeners.add(listener);
          req.signal.addEventListener("abort", unsubscribe, { once: true });
          controller.enqueue(encode.encode("event: hello\ndata: ready\n\n"));
        },
        cancel() {
          unsubscribe();
        },
      }), { headers: { "Content-Type": "text/event-stream" } });
    },
    "/_demo/jobs": {
      POST: () => {
        const id = Bun.randomUUIDv7();
        // Let the client receive the accepted job ID before streaming its updates.
        setTimeout(() => {
          for (const status of ["queued", "running", "done"] as const) {
            for (const listener of listeners) listener({ id, status });
          }
        }, 10);
        return Response.json({ id }, { status: 202 });
      },
    },
    "/_demo/ws": (req, srv) => {
      if (srv.upgrade(req)) return;
      return new Response("WebSocket upgrade required", { status: 426 });
    },
    "/run": async (req, srv) => {
      srv.timeout(req, 30); // the demos take a few seconds in total
      const report: Array<{ name: string; ok: boolean; ms: number; detail: unknown }> = [];
      for (const [name, demo] of Object.entries(demos)) {
        const t = performance.now();
        try {
          report.push({ name, ...(await demo()), ms: Math.round(performance.now() - t) });
        } catch (err) {
          report.push({ name, ok: false, ms: Math.round(performance.now() - t), detail: (err as Error).message });
        }
      }
      return Response.json({ ok: report.every((r) => r.ok), report });
    },
  },
  websocket: {
    message(ws, message) {
      let request: { id?: number; method?: string; params?: { a?: number; b?: number } };
      try {
        request = JSON.parse(String(message));
        if (!request || typeof request.id !== "number") return;
      } catch {
        return;
      }
      const reply = { type: "rpc", id: request.id };
      if (request.method === "ping") {
        ws.send(JSON.stringify({ ...reply, ok: true, result: { pong: Date.now() } }));
      } else if (request.method === "add" && typeof request.params?.a === "number" && typeof request.params?.b === "number") {
        ws.send(JSON.stringify({ ...reply, ok: true, result: request.params.a + request.params.b }));
      } else {
        ws.send(JSON.stringify({ ...reply, ok: false, error: { message: "unknown method" } }));
      }
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
});

console.log(`101 client_patterns → ${server.url}run`);
}

// ========== [102] 102_spawn_ipc.ts ==========
{
// Level: Advanced. Bun.spawn with IPC: a supervised child PROCESS that
// exchanges messages with this one.
//
// Worker ([98]) vs child process (here)
//   Worker: a thread in the same process. Starts fast, can share memory
//           (SharedArrayBuffer), but a native crash or out-of-memory in
//           it takes the whole server down.
//   Child:  a separate process. Slower to start and no shared memory, but
//           fully isolated: it can crash, leak or be killed and the server
//           survives. It may also be a different program (Node, Python).
// How IPC works
//   Bun.spawn({ cmd, ipc(message) {...} }) opens a message channel to the
//   child. The parent sends with proc.send(value); the child receives
//   with process.on("message") and answers with process.send(value).
//   Values are copied with structuredClone ("advanced" serialization,
//   the default; use serialization: "json" when the child is Node).
//   Messages have no ids, so this example adds them to match each answer
//   to its request, plus a timeout per request.
// Supervision: onExit fires when the child dies; pending requests are
// failed (502) and a new child is started. POST /crash kills the child on
// purpose to show it.
// The child program is passed with `bun -e "<code>"`, so no extra file.
// Try:
//   curl 'localhost:3102/hash?text=hello'
//   curl localhost:3102/child
//   curl -X POST localhost:3102/crash

// UPDATED (compile): examples that start Bun as a child process use
// process.execPath. In a compiled binary that is the binary ITSELF, which
// would start a second copy of allblue.ts. BUN_BE_BUN=1 makes a compiled binary
// behave like the plain `bun` CLI instead; with normal bun it changes nothing.
const BUN_CHILD_ENV = { ...process.env, BUN_BE_BUN: "1" };

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

/** Read a query parameter. */
const qp = (req: Request, name: string) => new URL(req.url).searchParams.get(name);

const CHILD = `
    // Exit when the parent closes the IPC channel.
    process.on("disconnect", () => process.exit(0));
    process.on("message", (msg) => {
      if (msg.type === "hash") {
        const hash = new Bun.CryptoHasher("sha256").update(msg.text).digest("hex");
        process.send({ id: msg.id, ok: true, pid: process.pid, hash });
      } else if (msg.type === "sleep") {
        setTimeout(() => process.send({ id: msg.id, ok: true }), msg.ms);
      } else if (msg.type === "crash") {
        process.exit(1);
      } else {
        process.send({ id: msg.id, ok: false, error: "unknown type" });
      }
    });
    process.send({ type: "ready", pid: process.pid });
  `;
type Reply = { id: number; ok: boolean; pid?: number; hash?: string; error?: string };
type Pending = { resolve: (r: Reply) => void; reject: (e: Error) => void; timer: Timer };

let child: Bun.Subprocess | null = null;
let ready: Promise<number> = Promise.resolve(0);
let restarts = 0;
let stopping = false;
let nextId = 0;
const pending = new Map<number, Pending>();

function spawnChild() {
  let markReady!: (pid: number) => void;
  // resolve를 밖으로 빼 두고, 자식이 ready를 보내면 그때 푼다
  ready = new Promise((resolve) => (markReady = resolve));
  child = Bun.spawn([process.execPath, "-e", CHILD], {
    env: BUN_CHILD_ENV,
    stdin: "ignore",
    stdout: "inherit",
    stderr: "inherit",
    ipc(message) {
      const m = message as { type?: string; pid?: number } & Reply;
      if (m.type === "ready") return markReady(m.pid!);
      const p = pending.get(m.id);
      if (!p) return;
      pending.delete(m.id);
      clearTimeout(p.timer);
      p.resolve(m);
    },
    onExit(_proc, exitCode) {
      for (const p of pending.values()) {
        clearTimeout(p.timer);
        p.reject(new HttpError(502, `child exited with code ${exitCode}`));
      }
      pending.clear();
      if (!stopping) {
        restarts++;
        spawnChild();
      }
    },
  });
}

async function call(msg: Record<string, unknown>, timeoutMs = 2000): Promise<Reply> {
  await ready;
  const id = ++nextId;
  return new Promise<Reply>((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new HttpError(504, "child did not answer in time"));
    }, timeoutMs);
    pending.set(id, { resolve, reject, timer });
    child!.send({ ...msg, id });
  });
}

spawnChild();
// Stop supervising when the parent exits and signal the existing child.
process.once("exit", () => {
  stopping = true;
  child?.kill();
});
await ready;

const server = Bun.serve({
  port: 3102,
  routes: {
    "/hash": async (req) => {
      const text = (qp(req, "text") ?? "").slice(0, 10_000);
      const r = await call({ type: "hash", text });
      return Response.json({ text, hash: r.hash, childPid: r.pid, serverPid: process.pid });
    },
    "/slow": async (req) => {
      const ms = Math.min(Number(qp(req, "ms") ?? 100) || 100, 5000);
      await call({ type: "sleep", ms }, 1000); // > 1000 ms -> 504
      return Response.json({ slept: ms });
    },
    "/child": async () => Response.json({ pid: await ready, restarts, pending: pending.size }),
    "/crash": {
      POST: async () => {
        const oldPid = await ready;
        const before = restarts;
        child!.send({ type: "crash", id: 0 });
        const deadline = Date.now() + 5000;
        while (restarts === before && Date.now() < deadline) await Bun.sleep(10);
        const newPid = await ready;
        return Response.json({ oldPid, newPid, restarted: newPid !== oldPid, restarts });
      },
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`102 spawn_ipc → ${server.url}  (child pid ${await ready})`);
// To stop only this example from code, use this sequence:
//   stopping = true;
//   await server.stop();
//   // 자식을 끝내고 정말 종료될 때까지 기다린다
//   child?.kill();
//   await child?.exited;
}

// ========== [103] 103_aot_compile.ts ==========
// ◇ Bun 1.5.0 edition. Level: Advanced.
// The headline of 1.5.0: `bun compile app.ts` compiles JavaScript and
// TypeScript to machine code ahead of time and packs the runtime with it.
//   bun compile app.ts               type errors stop the build
//   bun compile --explain app.ts     why a piece of code stays slow
//   bun compile --trim app.ts        leave out runtime features you do not use
// It builds for the current platform, and the binary does not load .env or
// bunfig.toml by default. The first build takes a while.
{
// 103. bun compile — AOT 네이티브 실행 파일
// 확인: curl -X POST http://localhost:3103/

const SUM_SOURCE = `
export function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export async function readSamples(): Promise<readonly number[]> {
  return [3, 5];
}
`;

  const { tmpdir } = await import("node:os");
  const { mkdtemp, rm } = await import("node:fs/promises");
  const dir = `${tmpdir()}/allblue-aot`;
  await Bun.write(`${dir}/sum.ts`, SUM_SOURCE);
  await Bun.write(`${dir}/sum-cli.ts`, 'import { sum } from "./sum";\n\nconsole.log(sum([12, 30]));\n');
  const server = Bun.serve({
    port: 3103,
    idleTimeout: 120,
    routes: {
      "/": {
        async POST() {
          const out = await mkdtemp(`${dir}/out-`);
          try {
            const outfile = `${out}/${process.platform === "win32" ? "sum.exe" : "sum"}`;
            await Bun.build({ entrypoints: [`${dir}/sum-cli.ts`], compile: { aot: true, outfile } });
            const child = Bun.spawn([outfile], { stdout: "pipe", stderr: "ignore" });
            const [output, exitCode] = await Promise.all([new Response(child.stdout).text(), child.exited]);
            return Response.json({ output: output.trim(), exitCode }, { status: exitCode === 0 ? 200 : 500 });
          } finally {
            await rm(out, { recursive: true, force: true }).catch(() => {});
          }
        },
      },
    },
  });

console.log(`103 aot_compile → ${server.url}`);
}

// ========== [104] 104_frontend.ts ==========
// ★ IMPORTANT — official bun.com showcase sample "Frontend".
{
// Level: Advanced. A full-stack app: HTML imports for development and
// Bun.build() for production, in one server.
//
// The official sample imports index.html and dashboard.html and serves
// them with routes plus development: { hmr: true, console: true }.
// [85] shows a single page; this adds:
//   - two pages that share a stylesheet (the bundler emits the shared CSS
//     once and both pages link it);
//   - TSX WITHOUT React: the /** @jsx h */ pragma tells the transpiler to
//     call our own tiny h() instead of React.createElement;
//   - console: true streams the browser's console.log into this terminal;
//   - GET /build runs Bun.build() in memory (no outdir: outputs are Blobs)
//     and /dist/* serves the result: the production path, where HTML is
//     bundled ONCE, minified, with hashed file names you can cache forever.
// Dev vs prod
//   dev  (routes: { "/": homepage })  Bun bundles on the first request and
//        rebuilds on change; HMR swaps modules in the open browser tab.
//   prod `bun build ./index.html --production --outdir dist` (CLI) or
//        Bun.build({ entrypoints, minify: true }) (API), then serve the
//        files as static assets with Cache-Control: immutable.
// The source files are written to _frontend/ only if missing, so you can
// edit them while `bun --hot allblue.ts` runs and watch HMR update the page.
// Try:
//   open http://localhost:3104/ and http://localhost:3104/dashboard
//   curl localhost:3104/build
//   open http://localhost:3104/dist/index.html

// Give this example a separate directory for its files. A compiled binary
// writes under cwd because /$bunfs/root and ~BUN are read-only.
const compiled = import.meta.dir.startsWith("/$bunfs") || import.meta.dir.includes("~BUN");
const scriptDirectory = compiled ? process.cwd() : import.meta.dir;
const BASE_DIR = `${scriptDirectory}/_allblue_example_data/104_frontend`;

// Create missing fixture files without replacing an edited copy. Bun.write()
// creates the missing parent directories, and Bun.file().exists() does a stat.
async function writeIfMissing(path: string, content: string) {
  if (!(await Bun.file(path).exists())) await Bun.write(path, content);
}

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

const FE = `${BASE_DIR}/_frontend`;
await writeIfMissing(
  `${FE}/index.html`,
  `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Frontend ★</title>
  <link rel="stylesheet" href="./style.css" />
</head>
<body>
  <main id="app"></main>
  <p><a href="/dashboard">dashboard</a></p>
  <script type="module" src="./main.tsx"></script>
</body>
</html>
`,
);
await writeIfMissing(
  `${FE}/dashboard.html`,
  `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Dashboard ★</title>
  <link rel="stylesheet" href="./style.css" />
</head>
<body>
  <h1>Dashboard</h1>
  <pre id="stats">loading...</pre>
  <p><a href="/">home</a></p>
  <script type="module" src="./dashboard.ts"></script>
</body>
</html>
`,
);
await writeIfMissing(
  `${FE}/style.css`,
  `body { font-family: system-ui, sans-serif; max-width: 40rem; margin: 2rem auto; padding: 0 1rem; }
button { padding: 0.4rem 0.9rem; }
`,
);
await writeIfMissing(
  `${FE}/main.tsx`,
  `/** @jsxRuntime classic */
/** @jsx h */
// A 10-line JSX factory instead of React: JSX is only syntax, the
// transpiler turns <p>hi</p> into h("p", null, "hi").
function h(tag: string, props: Record<string, any> | null, ...children: any[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (k.startsWith("on")) el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, String(v));
  }
  el.append(...children.flat());
  return el;
}

let count = 0;
const label = <strong>0</strong>;
const app = (
  <section>
    <h1>Bun frontend</h1>
    <p>clicks: {label}</p>
    <button onClick={() => (label.textContent = String(++count))}>+1</button>
  </section>
);
document.getElementById("app")!.append(app);

const res = await fetch("/api/health");
console.log("health from the browser:", await res.json()); // shown in the terminal (console: true)
`,
);
await writeIfMissing(
  `${FE}/dashboard.ts`,
  `const res = await fetch("/api/stats");
document.getElementById("stats")!.textContent = JSON.stringify(await res.json(), null, 2);
`,
);

// Dynamic import of an HTML file returns the same HTMLBundle a static
// `import homepage from "./index.html"` would (see [85]).
const homepage = (await import(`${FE}/index.html`)).default;
const dashboard = (await import(`${FE}/dashboard.html`)).default;

let dist: Map<string, Blob> | null = null;
async function buildForProduction() {
  const result = await Bun.build({
    entrypoints: [`${FE}/index.html`, `${FE}/dashboard.html`],
    minify: true,
  });
  if (!result.success) throw new HttpError(500, "build failed", result.logs.map(String));
  // Output paths look like "./index.html", "./chunk-<hash>.js".
  // 메모리에만 있는 빌드 결과를 파일 이름으로 찾게 Map에 담는다
  dist = new Map(result.outputs.map((o) => [o.path.replace(/^\.\//, ""), o]));
  return result.outputs.map((o) => ({ path: o.path, kind: o.kind, type: o.type, bytes: o.size }));
}

const startedAt = Date.now();
const server = Bun.serve({
  port: 3104,
  routes: {
    "/": homepage,
    "/dashboard": dashboard,
    "/api/health": () => Response.json({ ok: true }),
    "/api/stats": () => Response.json({ uptimeSeconds: Math.round((Date.now() - startedAt) / 1000), bun: Bun.version }),
    "/build": async () => Response.json({ outputs: await buildForProduction() }),
    "/dist/*": async (req) => {
      if (!dist) await buildForProduction();
      const name = new URL(req.url).pathname.slice("/dist/".length) || "index.html";
      const file = dist!.get(name);
      if (!file) throw new HttpError(404, `not in the build: ${name}`);
      const immutable = /-[a-z0-9]{8}\.(js|css)$/.test(name); // hashed names never change content
      return new Response(file, {
        headers: { "Content-Type": file.type, "Cache-Control": immutable ? "public, max-age=31536000, immutable" : "no-cache" },
      });
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
  development: { hmr: true, console: true },
});

console.log(`104 frontend ★ → ${server.url}  (edit _frontend/main.tsx under bun --hot)`);
}

// ========== [105] 105_runtime_plugin.ts ==========
// ◇ Bun 1.5.0 edition. Level: Advanced.
// Bun.plugin() hooks the runtime's module loader: onResolve claims a
// specifier, onLoad produces the module. An onLoad that returns undefined
// now passes to the next one.
{
// 105. Bun.plugin — 가상 모듈
// 확인: curl http://localhost:3105/

  const specifier = "allblue-example-settings";
  const filter = /^allblue-example-settings$/;
  Bun.plugin({
    name: "Allblue settings",
    setup(build) {
      const namespace = "allblue-settings";
      build.onResolve({ filter }, ({ path }) => ({ path, namespace }));
      build.onLoad({ filter, namespace }, () => undefined);
      build.onLoad({ filter, namespace }, () => ({ loader: "object", exports: { unit: "Wh", batchSize: 4 } }));
    },
  });
  const { unit, batchSize } = await import(specifier);
  const server = Bun.serve({
    port: 3105,
    fetch() {
      return Response.json({ unit, batchSize });
    },
  });

console.log(`105 runtime_plugin → ${server.url}`);
}

// ========== [106] 106_bun_ffi.ts ==========
// ★ IMPORTANT — official bun.com showcase sample "FFI".
{
// Level: Advanced. bun:ffi: call C functions in shared libraries (and
// libraries written in Rust or Zig with a C ABI) without writing a
// native addon.
//
// The official sample: dlopen(`libsqlite3.${suffix}`, { sqlite3_libversion:
// { args: [], returns: FFIType.cstring } }) and prints the version.
// `suffix` is "dylib" on macOS, "so" on Linux, "dll" on Windows.
//
// How it works
//   dlopen(path, symbols) loads the library and, for each symbol, compiles
//   a small trampoline that converts JS values to C values and back. The
//   signature you declare is TRUSTED: there is no header file to check it
//   against. A wrong type does not throw, it crashes or corrupts memory.
//   Types: i32/u32/f64 -> number, i64/u64 -> bigint (that is why strlen
//   returns 5n), cstring -> JS string (copied), ptr -> a number address.
//   ptr(typedArray) gives the address of a buffer's memory. Keep the
//   buffer referenced while C uses it: if it is garbage-collected, C reads
//   freed memory. Strings for C must end with "\0".
//   cc({ source, symbols }) compiles C source AT RUNTIME with the bundled
//   TinyCC and links it immediately: handy for small hot loops. A typed
//   array can be passed directly where the C code expects a pointer.
//   lib.close() unloads the library; calling its symbols afterwards crashes.
// When to use it: to reach an existing C library (sqlite, libgit2, a GPU
// or hardware SDK). It is not faster than JS for small calls: each call
// crosses the JS/C boundary.
// Try:
//   curl localhost:3106/ffi

// bun:ffi is built in and requires no npm package.
const { cc, dlopen, FFIType, ptr, suffix } = await import("bun:ffi");
const { tmpdir } = await import("node:os");

/**
 * An Error that carries an HTTP status and optional machine-readable
 * details. Handlers `throw new HttpError(422, ...)`; the server's `error()`
 * callback turns it into a JSON response with errorResponse(). This keeps
 * handlers short: no `if (bad) return Response.json(...)` chains.
 */
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Turn anything thrown into a JSON response. Unknown errors never leak details. */
function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(err.details === undefined ? { error: err.message } : { error: err.message, details: err.details }, { status: err.status });
  }
  console.error("[extended] unhandled:", err);
  return Response.json({ error: "Internal Server Error" }, { status: 500 });
}

const C_SOURCE = `${tmpdir()}/bun-all-ts-ffi.c`;
await Bun.write(
  C_SOURCE,
  `int sum_i32(int *xs, int n) { int s = 0; for (int i = 0; i < n; i++) s += xs[i]; return s; }
const char *greeting(void) { return "hello from C, compiled by TinyCC at runtime"; }
`,
);

const server = Bun.serve({
  port: 3106,
  routes: {
    "/ffi": () => {
      const report: Record<string, unknown> = { platform: process.platform, suffix };
      const attempt = (name: string, fn: () => unknown) => {
        try {
          report[name] = fn();
        } catch (err) {
          report[name] = { error: (err as Error).message };
        }
      };
      attempt("sqliteVersion", () => {
        // Linux distributions usually ship only the versioned file name.
        const names = process.platform === "linux" ? ["libsqlite3.so.0", `libsqlite3.${suffix}`]
          : process.platform === "win32" ? ["sqlite3.dll", "winsqlite3.dll"] : [`libsqlite3.${suffix}`];
        let lastError: unknown;
        for (const name of names) {
          try {
            const lib = dlopen(name, { sqlite3_libversion: { args: [], returns: FFIType.cstring } });
            const version = String(lib.symbols.sqlite3_libversion());
            lib.close();
            return version;
          } catch (err) {
            lastError = err;
          }
        }
        throw lastError;
      });
      attempt("libc", () => {
        // The C library has a different file name on each OS. Windows ships
        // msvcrt.dll, where getpid is spelled _getpid.
        const win = process.platform === "win32";
        const libcName = win ? "msvcrt.dll" : process.platform === "darwin" ? "libc.dylib" : "libc.so.6";
        const raw = dlopen(libcName, {
          // OS마다 함수 이름이 달라서 키를 계산해서 넣는다
          [win ? "_getpid" : "getpid"]: { args: [], returns: FFIType.i32 },
          strlen: { args: [FFIType.ptr], returns: FFIType.u64 },
          abs: { args: [FFIType.i32], returns: FFIType.i32 },
        } as const);
        const sym = raw.symbols as unknown as Record<string, (...a: unknown[]) => number | bigint>;
        const libc = { symbols: { getpid: sym[win ? "_getpid" : "getpid"]!, strlen: sym.strlen!, abs: sym.abs! }, close: () => raw.close() };
        const text = Buffer.from("hello\0"); // NUL-terminated for C
        const out = {
          getpid: libc.symbols.getpid(),
          sameAsProcessPid: libc.symbols.getpid() === process.pid,
          strlen: Number(libc.symbols.strlen(ptr(text))), // u64 arrives as bigint
          abs: libc.symbols.abs(-42),
        };
        libc.close();
        return out;
      });
      attempt("tinycc", () => {
        const { symbols, close } = cc({
          source: C_SOURCE,
          symbols: {
            sum_i32: { args: [FFIType.ptr, FFIType.i32], returns: FFIType.i32 },
            greeting: { args: [], returns: FFIType.cstring },
          },
        });
        const numbers = new Int32Array([1, 2, 3, 4]);
        const out = { sum: symbols.sum_i32(numbers, numbers.length), greeting: String(symbols.greeting()) };
        close();
        return out;
      });
      return Response.json(report);
    },
  },
  fetch: () => Response.json({ error: "Not Found" }, { status: 404 }),
  error: errorResponse,
});

console.log(`106 bun_ffi ★ → ${server.url}ffi`);
}

// ========== [107] 107_wasm_source.ts ==========
// ◇ Bun 1.5.0 edition. Level: Advanced.
// `import.source()` (source phase import) returns the compiled
// WebAssembly.Module, not an instance: you choose the imports and when to
// instantiate. The inline module exports add(i32, i32).
{
// 107. import source — WebAssembly.Module
// 확인: curl http://localhost:3107/

  const module = await import.source("data:application/wasm;base64,AGFzbQEAAAABBwFgAn9/AX8DAgEABwcBA2FkZAAACgkBBwAgACABags=");
  const instance = new WebAssembly.Instance(module);
  const add = instance.exports.add as (a: number, b: number) => number;
  const server = Bun.serve({
    port: 3107,
    fetch() {
      return Response.json({ a: 19, b: 23, sum: add(19, 23) });
    },
  });

console.log(`107 wasm_source → ${server.url}`);
}
