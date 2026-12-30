# 3040 · [40] node:sqlite 문장 해제

> **준비된 SQL 문장의 메모리를 바로 돌려줍니다.**

| 항목 | 내용 |
| --- | --- |
| 난이도 | 중급 |
| 포트 | 3040 |
| 원본 | [`allblue.ts` 3057~3083줄](../../../allblue.ts#L3057-L3083) |
| 표시 | ◇ Bun 1.5.0 추가 |

## 핵심 코드

```ts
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
```

## 코드 읽기

| 코드 | 하는 일 |
| --- | --- |
| prepared statement | 가비지 수집 전까지 네이티브 메모리를 잡고 있습니다. |
| `close()` | 즉시 해제합니다. |

## 해보기

원본의 `[40]` 블록 전체를 `40_sqlite_statement.ts`로 저장한 뒤 실행합니다.

```bash
bun --hot 40_sqlite_statement.ts
```

다른 터미널에서 확인합니다.

```bash
curl http://localhost:3040/
```

## 예상 결과

코드를 읽고 정리한 것이며 실행해 확인한 출력은 아닙니다.

- `{"total":42,"statementClosed":true}`

---

[← 3039](261230_2100_3039_sqlite_354.md) · [목록](README.md) · [3041 →](261230_2100_3041_sqlite_functions.md)
