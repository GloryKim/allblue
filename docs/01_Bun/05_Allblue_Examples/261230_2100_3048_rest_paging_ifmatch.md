# 3048 · [48] 페이지네이션과 동시 수정

> **실전 REST API에 필요한 세 가지를 담았습니다.**

| 항목 | 내용 |
| --- | --- |
| 난이도 | 중급 |
| 포트 | 3048 |
| 원본 | [`allblue.ts` 3598~3771줄](../../../allblue.ts#L3598-L3771) |

## 핵심 코드

```ts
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
```

## 코드 읽기

| 코드 | 하는 일 |
| --- | --- |
| `201` + `Location` | 새로 만든 항목의 주소를 알려줍니다. |
| 커서 페이지네이션 | `?limit=2&cursor=<마지막 id>`로 다음 쪽을 받습니다. 중간에 행이 늘어도 밀리지 않습니다. |
| `ETag` + `If-Match` | 버전이 맞을 때만 수정합니다. 다르면 `412`입니다. |
| `RETURNING *` | 쓴 행을 바로 돌려받습니다. |

## 경로와 응답

| 요청 | 결과 |
| --- | --- |
| `GET /api/notes?limit=&cursor=&tag=` | 목록과 `nextCursor` |
| `POST /api/notes` | 201, `Location`, `ETag` |
| `GET·PATCH·DELETE /api/notes/:id` | 조회(ETag), 수정, 삭제 |

## 해보기

원본의 `[48]` 블록 전체를 `48_rest_paging_ifmatch.ts`로 저장한 뒤 실행합니다.

```bash
bun --hot 48_rest_paging_ifmatch.ts
```

다른 터미널에서 확인합니다.

```bash
curl 'localhost:3048/api/notes?limit=2'
curl -i -X PATCH localhost:3048/api/notes/1 -H 'Content-Type: application/json' -H 'If-Match: "1"' -d '{"text":"edited"}'
curl -i -X POST localhost:3048/api/notes -H 'Content-Type: application/json' -d '{"text":"new","tags":["odd"]}'
curl 'localhost:3048/api/notes?tag=even'
```

## 알아둘 점

- PATCH를 두 번 실행하면 두 번째는 412가 납니다. 다른 사람의 수정을 몰래 덮어쓰지 않게 합니다.
- **`If-Match`를 보내지 않으면 현재 버전으로 간주해 그대로 수정합니다.** 충돌을 꼭 막으려면 헤더를 필수로 만들어야 합니다.
- 처음에 메모 5개가 들어 있고, 데이터는 메모리 SQLite라 재시작하면 초기화됩니다.

---

[← 3047](261230_2100_3047_validation.md) · [목록](README.md) · [3049 →](261230_2100_3049_etag_304.md)
