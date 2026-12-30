# 3041 · [41] SQLite 사용자 함수

> **JavaScript 함수를 SQL 안에서 씁니다.**

| 항목 | 내용 |
| --- | --- |
| 난이도 | 중급 |
| 포트 | 3041 |
| 원본 | [`allblue.ts` 3084~3121줄](../../../allblue.ts#L3084-L3121) |
| 표시 | ◇ Bun 1.5.0 추가 |

## 핵심 코드

```ts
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
```

## 코드 읽기

| 코드 | 하는 일 |
| --- | --- |
| `db.function()` | SQL에서 호출할 함수를 등록합니다. |
| `db.aggregate()` | `SUM` 같은 집계 함수를 만듭니다. |
| `db.onInsert` | 행이 들어갈 때마다 실행됩니다(`onUpdate`, `onDelete`도 있음). |

## 해보기

원본의 `[41]` 블록 전체를 `41_sqlite_functions.ts`로 저장한 뒤 실행합니다.

```bash
bun --hot 41_sqlite_functions.ts
```

다른 터미널에서 확인합니다.

```bash
curl http://localhost:3041/
```

## 예상 결과

코드를 읽고 정리한 것이며 실행해 확인한 출력은 아닙니다.

- `inserted: 2`, `rows`에 세금 10%를 더한 값(pen 1100, cup 5500), `names`는 `pen+cup`

---

[← 3040](261230_2100_3040_sqlite_statement.md) · [목록](README.md) · [3042 →](261230_2100_3042_metrics.md)
