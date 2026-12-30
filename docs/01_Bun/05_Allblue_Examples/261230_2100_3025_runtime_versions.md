# 3025 · [25] 런타임 버전 확인

> **지금 실행 중인 Bun과 내장 라이브러리 버전을 알려줍니다.**

| 항목 | 내용 |
| --- | --- |
| 난이도 | 초급 |
| 포트 | 3025 |
| 원본 | [`allblue.ts` 1718~1884줄](../../../allblue.ts#L1718-L1884) |
| 표시 | ◆ Bun 1.4.5 추가 |

## 핵심 코드

```ts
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
```

## 코드 읽기

| 코드 | 하는 일 |
| --- | --- |
| `Bun.version` / `Bun.revision` | 버전과 빌드 커밋입니다. |
| `process.versions` | Bun에 포함된 라이브러리 버전입니다. |
| `Bun.semver.satisfies` | 필요한 최소 버전인지 확인합니다. |

## 경로와 응답

| 요청 | 결과 |
| --- | --- |
| `GET /versions` | Bun과 내장 라이브러리, SQLite 버전 |
| `GET /require?min=` | 최소 버전 충족 여부. 형식이 `1.4.5` 꼴이 아니면 400 |
| `GET /changes` | 1.5.0과 1.4.5에서 달라진 점 정리 |

## 해보기

원본의 `[25]` 블록 전체를 `25_runtime_versions.ts`로 저장한 뒤 실행합니다.

```bash
bun --hot 25_runtime_versions.ts
```

다른 터미널에서 확인합니다.

```bash
curl http://localhost:3025/versions
curl 'http://localhost:3025/require?min=1.4.5'
curl http://localhost:3025/changes
```

## 알아둘 점

- 원본 주석: Bun 1.4.5는 새 API가 없는 보안 릴리스입니다.
- macOS는 시스템 SQLite를 쓰므로 버전이 다를 수 있습니다. `BUN_SQLITE_LIB`로 바꿀 수 있습니다.

---

[← 3024](261230_2100_3024_promise_keys.md) · [목록](README.md) · [3026 →](261230_2100_3026_websocket.md)
