# 3014 · [14] 해시·ID·비밀번호

> **목적에 맞는 해시와 ID 도구를 고릅니다.**

| 항목 | 내용 |
| --- | --- |
| 난이도 | 초급 |
| 포트 | 3014 |
| 원본 | [`allblue.ts` 744~889줄](../../../allblue.ts#L744-L889) |
| 표시 | ★ bun.com 공식 샘플 관련 |

## 핵심 코드

```ts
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
```

## 코드 읽기

| 코드 | 하는 일 |
| --- | --- |
| `Bun.hash`, `xxHash3` | 매우 빠르지만 **보안용이 아닙니다**. 캐시 키, 샤딩, 중복 제거에 씁니다. |
| `Bun.hash.crc32` | PNG, ZIP 같은 파일 형식의 체크섬입니다. |
| `CryptoHasher("sha256")` | 안전한 지문입니다. 키를 주면 HMAC이 됩니다. |
| `Bun.password.hash` | **비밀번호 전용**입니다. 일부러 느리고(argon2id) 솔트를 씁니다. |
| `Bun.randomUUIDv7()` | 시간으로 시작해 생성 순서대로 정렬됩니다. DB 키에 좋습니다. |

## 경로와 응답

| 요청 | 결과 |
| --- | --- |
| `GET /hash?text=` | wyhash, xxHash3, crc32, sha256, HMAC |
| `GET /ids` | UUID v4, v7 3개, v5(같은 이름이면 같은 값) |
| `POST /password/hash` | argon2id 해시와 걸린 시간 |
| `POST /password/verify` | `{"ok":true\|false}` |

## 해보기

원본의 `[14]` 블록 전체를 `14_hash_ids_passwords.ts`로 저장한 뒤 실행합니다.

```bash
bun --hot 14_hash_ids_passwords.ts
```

다른 터미널에서 확인합니다.

```bash
curl 'localhost:3014/hash?text=hello'
curl localhost:3014/ids
H=$(curl -s -X POST localhost:3014/password/hash -H 'Content-Type: application/json' -d '{"password":"pw"}' | bun -e 'console.log((await Bun.stdin.json()).hash)')
curl -X POST localhost:3014/password/verify -H 'Content-Type: application/json' -d "{\"password\":\"pw\",\"hash\":\"$H\"}"
```

## 알아둘 점

- 비밀번호를 sha256으로 저장하면 안 됩니다. 로그인 전체 흐름은 [20]에 있습니다.
- JSON이 아니면 415, 4KB를 넘으면 413, 비밀번호가 1~200자가 아니면 422입니다.

---

[← 3013](261230_2100_3013_data_formats.md) · [목록](README.md) · [3015 →](261230_2100_3015_file_api.md)
