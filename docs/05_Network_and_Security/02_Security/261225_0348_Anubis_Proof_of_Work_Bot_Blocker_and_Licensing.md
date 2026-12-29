# Anubis 검토: 봇에게 계산을 시키는 문지기, 무료인가 라이선스 조건은 무엇인가

### Anubis는 사람 대신 방문자의 브라우저에 계산 문제를 내는 오픈소스 봇 차단 도구다. 코드와 마스코트 그림까지 MIT 라이선스라 상업용으로도 무료다. 다만 "라이선스가 없는" 것은 아니어서 저작권 표시를 남겨야 하고, 계산 문제를 푸는 봇은 이미 나타났다.

웹사이트에 접속했는데 애니메이션 소녀가 "봇인지 확인 중"이라며 몇 초 기다리게 했다면 Anubis를 만난 것이다. 신호등 사진을 고를 필요는 없다. 컴퓨터가 대신 문제를 푼다.

이 글은 Jack Smith가 2026년 12월 25일 03시 48분(KST)에 낸 [The anime girl blocking bots from websites](https://www.keyspace.blog/p/the-anime-girl-protecting-websites)를 출발점으로, 소스와 운영 기록을 직접 대조해 정리했다. 국내에는 [GeekNews](https://news.hada.io/topic?id=39841)에 소개됐다.

![Anubis의 마스코트 캐릭터가 웃고 있는 그림](https://raw.githubusercontent.com/TecharoHQ/anubis/v1.29.1/web/static/img/happy.webp)

*Anubis 마스코트. 그림: CELPHASE, [저장소의 MIT 라이선스](https://github.com/TecharoHQ/anubis/blob/v1.29.1/web/static/img/ATTRIBUTIONS.txt)로 배포. Copyright (c) 2025 Xe Iaso.*

## 0. 먼저 결론: 무료인가

| 질문 | 답 |
| --- | --- |
| 돈을 내야 하나 | 아니다. MIT 라이선스다 |
| 회사 서비스에 써도 되나 | 된다. 이용자 수나 트래픽 제한이 없고 소스 공개 의무도 없다 |
| "라이선스 프리"인가 | 아니다. 복제·배포할 때 **저작권 표시와 허가문을 함께 남겨야 한다** |
| 마스코트를 바꿔도 되나 | 법적으로는 MIT 범위에서 가능하다. 프로젝트는 지우지 말아 달라고 **부탁**한다 |
| 유료 상품이 있나 | 브랜드를 바꾸는 BotStopper가 월 50달러다 |
| 보증은 있나 | 없다. MIT는 "있는 그대로" 제공한다 |

## 1. 라이선스를 하나씩

### 1.1 코드: MIT

[LICENSE](https://github.com/TecharoHQ/anubis/blob/v1.29.1/LICENSE)의 핵심 두 문장은 이렇다. 사용, 복사, 수정, 병합, 게시, 배포, 재허가, 판매를 제한 없이 허용한다. 그 조건은 다음 하나다.

```text
The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.
```

내 서버에서 돌리기만 하면 할 일이 거의 없다. 바이너리나 컨테이너 이미지, 포크를 **남에게 나눠 줄 때** 저작권 표시(`Copyright (c) 2025 Xe Iaso`)와 허가문을 넣으면 된다.

### 1.2 마스코트 그림: 같은 MIT

그림을 따로 제한하는 프로젝트도 있어서 확인이 필요한 부분이다. 저장소의 `ATTRIBUTIONS.txt`는 마스코트를 CELPHASE가 그렸고 저장소의 MIT 조건으로 쓸 수 있다고 적었다.

### 1.3 부탁과 의무는 다르다

[후원 안내 문서](https://github.com/TecharoHQ/anubis/blob/v1.29.1/docs/docs/funding.md)는 이렇게 말한다.

```text
In return, we ask (but not demand, these are words on the internet, not word of law)
that you not remove the Anubis character from your deployment.
```

"요청하지만 요구하지는 않는다. 법이 아니라 인터넷의 글일 뿐이다"라는 뜻이다. 브랜드 없는 버전을 원하면 계약을 문의하라고 안내하지만, 이것이 MIT의 권리를 없애지는 않는다. 그래도 무료로 쓰는 도구라면 마스코트를 남기거나 후원하는 것이 예의다.

### 1.4 유료 상품 BotStopper

[가격 페이지](https://techaro.lol/pricing)에 따르면 월 50달러이며 이미지, 색, 글꼴, 제목, 이름을 바꿀 수 있다. 가격 페이지는 "Coming soon"으로 표시하는 반면 [관리 문서](https://github.com/TecharoHQ/anubis/blob/main/docs/docs/admin/botstopper.mdx)는 신청 방법을 안내한다. 도입 전에 직접 확인해야 한다. BotStopper 자체의 이용 조건은 찾지 못했다.

### 1.5 놓치기 쉬운 것

- **글꼴.** 함께 들어 있는 Geist, Podkova, Iosevka 계열 글꼴은 원 배포처 기준으로 SIL Open Font License다. 글꼴을 다시 배포한다면 그 조건을 따로 확인한다. 저장소 안의 고지 파일로는 확인하지 못했다.
- **의존 라이브러리.** Go와 JavaScript 의존성의 라이선스는 이번에 점검하지 않았다. 회사에서 재배포한다면 도구로 훑어야 한다.
- **상표.** 상표 정책 문서는 찾지 못했고 상표 등록부는 검색하지 않았다. MIT는 상표권을 주지 않으므로, 공식 제품처럼 보이게 쓰지 않는다.
- **원문 글과 그림.** 위 Keyspace 글은 "© 2026 Jack Smith"이며 자유 이용 허락이 없다. 그래서 이 글은 원문 그림을 쓰지 않았다.

## 2. 어떻게 막는가

```mermaid
sequenceDiagram
    participant B as 브라우저
    participant A as Anubis
    participant S as 내 서비스
    B->>A: 페이지 요청
    A-->>B: 문제(임의 문자열, 난이도)
    B->>B: 조건에 맞는 숫자 찾기
    B->>A: 정답
    A-->>B: 서명한 쿠키(JWT)
    B->>A: 쿠키를 들고 다시 요청
    A->>S: 통과
    S-->>B: 페이지
```

### 2.1 작업 증명

서버가 임의의 문자열 $c$를 주면 브라우저는 다음을 만족하는 숫자 $n$을 찾는다. $d$는 난이도다.

$$
\text{SHA-256}(c \,\Vert\, n) \text{의 16진수 앞 } d \text{자리가 모두 } 0
$$

해시 결과는 예측할 수 없으므로 하나씩 넣어 보는 수밖에 없다. 16진수 한 자리가 0일 확률은 1/16이니 평균 시도 횟수는 $16^d$이다. 확인하는 쪽은 해시를 한 번만 계산하면 된다.

난이도가 시간에 주는 영향을 M1 Mac에서 재 봤다. 원리를 보이려고 따로 쓴 코드다.

```js
// pow.mjs
import { createHash, randomBytes } from 'node:crypto';

const solve = (challenge, difficulty) => {
  const prefix = '0'.repeat(difficulty);
  for (let nonce = 0; ; nonce++) {
    const hash = createHash('sha256').update(challenge + nonce).digest('hex');
    if (hash.startsWith(prefix)) return { nonce, tries: nonce + 1 };
  }
};

for (const [difficulty, rounds] of [[1, 200], [2, 200], [3, 100], [4, 50], [5, 10]]) {
  let tries = 0;
  const start = process.hrtime.bigint();
  for (let i = 0; i < rounds; i++) tries += solve(randomBytes(32).toString('hex'), difficulty).tries;
  const ms = Number(process.hrtime.bigint() - start) / 1e6 / rounds;
  console.log(`난이도 ${difficulty}: 기대 ${16 ** difficulty}회, 평균 ${Math.round(tries / rounds)}회, 평균 ${ms.toFixed(2)}ms (${rounds}번)`);
}
```

```text
난이도 1: 기대 16회, 평균 15회, 평균 0.06ms (200번)
난이도 2: 기대 256회, 평균 244회, 평균 0.31ms (200번)
난이도 3: 기대 4096회, 평균 3774회, 평균 4.34ms (100번)
난이도 4: 기대 65536회, 평균 53254회, 평균 64.07ms (50번)
난이도 5: 기대 1048576회, 평균 1899529회, 평균 1646.96ms (10번)
```

한 단계마다 일이 약 16배 늘어난다. 이 수치는 Node의 네이티브 SHA-256을 한 스레드로 잰 것이라 **브라우저의 대기 시간이 아니다.** 난이도 5는 10번만 재서 편차가 크다. 낡은 휴대폰에서는 훨씬 오래 걸릴 수 있다.

### 2.2 모두에게 같은 문제를 내지 않는다

기본 정책은 요청마다 점수(weight)를 매기고 점수에 따라 다르게 대응한다. [botPolicies.yaml](https://github.com/TecharoHQ/anubis/blob/v1.29.1/data/botPolicies.yaml)

| 점수 | 대응 |
| --- | --- |
| 0 이하 | 통과 |
| 1~9 | `metarefresh`, 난이도 1. JavaScript 없이 잠깐 기다림 |
| 10~19 | `fast`, 난이도 2 |
| 20~29 | `fast`, 난이도 4 |
| 30 이상 | `fast`, 난이도 6 |

```yaml
# botPolicies.yaml 발췌
- name: moderate-suspicion
  expression:
    all:
      - weight >= 10
      - weight < 20
  action: CHALLENGE
  challenge:
    algorithm: fast
    difficulty: 2
```

원문은 기본 난이도를 5로 적었지만 현재 릴리스의 정책은 위처럼 점수별로 다르며, 일반 브라우저는 대개 낮은 난이도를 받는다.

### 2.3 설치 모양

Anubis는 내 서비스 앞에 서는 리버스 프록시다. 공식 문서의 nginx 구성은 요청을 Anubis로 넘기고, 통과한 요청만 실제 사이트로 보낸다.

```nginx
upstream anubis {
  server unix:/run/anubis/nginx.sock;
  #server 127.0.0.1:8923;
}

location / {
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_set_header X-TLS-SNI-Name $ssl_server_name;
  proxy_pass http://anubis;
}
```

쿠키 서명 키(`ED25519_PRIVATE_KEY_HEX`)를 지정하지 않으면 시작할 때마다 새 키가 생긴다. 재시작 뒤에도 유지하거나 여러 대를 운영하려면 `openssl rand -hex 32`로 만든 값을 지정한다.

## 3. 효과: 리눅스 커널 저장소의 경우

kernel.org 운영자 Konstantin Ryabitsev의 [2026년 8월 29일 글](https://people.kernel.org/monsieuricon/creepy-crawlies)이 1차 자료다.

| 항목 | 운영자 글의 값 |
| --- | --- |
| 임의 커밋 요청 | 하루 약 600만 건 |
| 곧바로 차단 | 66% |
| 문제를 풀고 통과 | 33% |
| 실제 사람으로 보이는 트래픽 | git.kernel.org의 약 2% |

처음에는 IP 차단을 썼지만 크롤러가 가정용 주소를 바꿔 가며 들어와 소용이 없었다. Anubis가 한동안 잘 막았고, 봇이 난이도 4를 풀자 5로 올렸으며, 결국 5도 풀었다. 원문과 요약 기사에 나오는 "610만 건 중 400만 건 차단" 같은 건수는 이 비율과 대체로 맞지만, 운영자 글에서는 같은 숫자를 찾지 못했다.

**성공이냐 실패냐.** 3분의 2를 앞문에서 돌려보냈으니 서버 부담은 줄었다. 그러나 통과한 3분의 1이 여전히 크므로 혼자서는 충분하지 않다.

## 4. 한계와 비판

- **공격 비용이 크지 않을 수 있다.** 보안 연구자 Tavis Ormandy는 [난이도 4를 무료 가상 머신으로 쉽게 풀 수 있다](https://lock.cmpxchg8b.com/anubis.html)며 AI 업체에는 비용이 거의 들지 않는다고 봤다.
- **사람이 대신 낸다.** 오래된 기기에서는 느리고, JavaScript와 쿠키가 필요하다.
- **소프트웨어 자유 논쟁.** [FSF는](https://www.fsf.org/blogs/sysadmin/our-small-team-vs-millions-of-bots) 방문자에게 쓸모없는 계산을 강제하는 방식을 거부했다.
- **좋은 봇도 걸릴 수 있다.** 검색 엔진과 보관 서비스를 허용 목록에서 확인해야 한다. README도 둔탁한 도구라고 인정한다.

## 5. 다른 선택지

| 방법 | 비용·라이선스 | 특징 |
| --- | --- | --- |
| Anubis | 무료, MIT | 직접 운영. 외부 서비스에 의존하지 않는다 |
| [go-away](https://github.com/WeebDataHoarder/go-away) | 무료, MIT | JavaScript 없는 방식도 제공 |
| [Cerberus](https://github.com/SJTUG/cerberus) | 무료, MIT. LGPL 구성 요소 포함 | Caddy용 |
| [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/plans) | 무료 요금제와 기업 계약. 비공개 SaaS | 설치가 쉽지만 외부 서비스에 의존한다 |
| 속도 제한·캐시 | 대부분의 웹 서버 기본 기능 | 위 방법과 함께 쓴다 |

## 6. 도입 판단

- 크롤러 때문에 CPU를 쓰는 **동적 페이지**가 있고 직접 운영하고 싶다면 시험할 만하다.
- 먼저 **캐시와 속도 제한**으로 해결되는지 본다.
- API처럼 브라우저가 아닌 이용자가 있다면 허용 규칙을 반드시 설계한다.
- 통과율을 계속 재고, 난이도를 올리기 전에 실제 사용자의 대기 시간을 확인한다.

## 검토 범위

2026년 12월 29일에 원문, v1.29.1의 LICENSE·ATTRIBUTIONS·후원 문서·정책 파일, 운영자 글과 연결한 자료를 읽었다. **Anubis는 설치하거나 실행하지 않았다.** `pow.mjs`만 따로 작성해 실행했다. 라이선스 설명은 법률 자문이 아니다.

## 참고

- [TecharoHQ/anubis](https://github.com/TecharoHQ/anubis)
- [원문: The anime girl blocking bots from websites](https://www.keyspace.blog/p/the-anime-girl-protecting-websites)
- [GeekNews · Anubis](https://news.hada.io/topic?id=39841)
- [kernel.org 운영 기록: Creepy crawlies](https://people.kernel.org/monsieuricon/creepy-crawlies)
