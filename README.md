[![allblue: Bun's built-in APIs in one TypeScript file](logo.svg)](https://d5g8xqucumtpg.cloudfront.net/)

![Bun 1.5.0](https://img.shields.io/badge/Bun-1.5.0-f6dcae?logo=bun&logoColor=white&labelColor=14151a)![TypeScript](https://img.shields.io/badge/TypeScript-one%20file-3178c6?logo=typescript&logoColor=white)![Dependencies: 0](https://img.shields.io/badge/dependencies-0-2f80ed)![Platforms: macOS, Linux, Windows](https://img.shields.io/badge/platforms-macOS%20%7C%20Linux%20%7C%20Windows-555)![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue)

**allblue** is a single TypeScript file, [`allblue.ts`](allblue.ts), that runs **small Bun servers**, one per port, and teaches Bun's built-in APIs from "hello world" to FFI. Every example uses only what ships with Bun 1.5.0: no `npm install`, no framework, no `node_modules`.

- **Read it top to bottom.** The 107 examples go from beginner (01-25) through intermediate (26-75) to advanced (76-107). Every example is a self-contained block with long English comments that explain *how* the API works, not just how to call it.
- **Run all of it, or copy one block.** Each block has its own listener, helpers and fixture data.
- **It reports what it found.** The surprising Bun behaviours found along the way are listed at the top of `allblue.ts`.

## Platforms

`allblue.ts` runs wherever Bun runs:

| OS | CPU | Minimum |
|---|---|---|
| macOS | arm64 (Apple Silicon), x64 (Intel) | macOS 13 |
| Linux | x64, arm64 — glibc or musl (Alpine, Void) | glibc 2.17; kernel 5.6 recommended, 3.10 works |
| Windows | x64, arm64 | Windows 10 version 1809 |

x64 CPUs need SSE4.2 (Intel Nehalem, AMD Bulldozer or newer). Install Bun with:

```bash
curl -fsSL https://bun.com/install | bash         # macOS, Linux (Linux also needs unzip)
```

```powershell
powershell -c "irm bun.sh/install.ps1|iex"        # Windows
```

Homebrew (`brew install oven-sh/bun/bun`), npm (`npm install -g bun`), Scoop (`scoop install bun`) and Docker (`docker pull oven/bun`) work too.

The OS-specific parts of `allblue.ts` adapt by themselves: the unix socket path, the C library names in the FFI example, and Bun Shell builtins (`cat`, `echo`, `ls`) instead of external programs. Examples that need a program that may be missing (`gzip`, `git`) skip that step. It was developed on macOS (arm64); the 1.5.0 edition was run on Windows 11 (x64).

## Quick start

You need [Bun](https://bun.com) **1.5.0** or newer.

```bash
bun --version          # 1.5.0
bun allblue.ts         # start all 107 examples (port 3000 + example number)
```

Then open any example in a browser or with curl:

```bash
curl localhost:3018/api/users/1        # ★ HTTP server
open http://localhost:3064/            # ★ WebSockets chat (open two tabs)
curl localhost:3106/ffi                # ★ calling C from TypeScript
```

Press Ctrl+C to stop. Example [77] listens on a Unix socket (it prints the path) and [100] speaks raw TCP/UDP, so neither answers a plain HTTP request on a port.

Each example's header comment lists the exact commands to try. Search the file for `[18]`, `[64]`, and so on to jump straight to it. To run one example alone, copy its block into the file named in its header and run that file.

A few examples need a real server and answer 503 until you set it: [66] `BUN_DEMO_PG_URL`, [68] and [69] `BUN_DEMO_REDIS_URL` ([69] needs Redis 8.8+).

## New for Bun 1.5.0

| Level | Examples |
|---|---|
| Beginner | [09] CSS modules, [19] serve defaults, [22] `util.diff`, [23] `Bun.diff`, [24] `Promise.allKeyed` |
| Intermediate | [29] ZIP + patch, [30] `node:zlib` ZIP, [40] `node:sqlite` close, [41] SQLite functions, [56] shell env, [57] exit code 13, [59] Vitest, [60] `bun lint` / `bun fmt`, [62] `import.meta.glob`, [63] `.d.ts` build, [66] COPY and cancel, [68] Redis bytes, [69] Redis INCREX, [73] `Bun.FetchSession` |
| Advanced | [83] HTTP/2, [87] WebSocket pause/resume, [96] JPEG `maxBytes`, [99] `?worker`, [103] `bun compile`, [105] `Bun.plugin`, [107] Wasm `import source` |

Some of these (`Bun.diff`, SQLite functions, HTTP/2, `FetchSession`, pause/resume) are built-ins that the file did not cover before; a few of them first shipped in 1.4.x. Many of the 1.5.0 examples were adapted from the [KETI Spatial AI Hub](https://github.com/KETI-spatial-ai/hub) edition of allblue.

Upgrading from 1.4.5, check these first: `Bun.serve` and `bun build` now default to production, async assertions (`.resolves`, `.rejects`) must be awaited, and a top-level `await` that can never settle exits with code 13.

## License

[Apache License 2.0](LICENSE).

The logo is original artwork made for this project. It is not the official Bun logo, and this project is not affiliated with Oven or the Bun project.
