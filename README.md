# game-party

같이 하는 웹 게임 모음. 한 사이트(`app/`)에서 방(최대 8명)을 만들고, 친구가 들어오면 게임 목록에서 골라 한다.
게임들은 기능·그림을 같이 쓴다.

## 구조

```
app/         @party/app    메인 화면: 방 만들기·입장 → 게임 목록 → 게임 (배포되는 사이트)
shared/
  core/      @party/core   게임 루프, 키 입력
  art/       @party/art    같이 쓰는 그림 (잔디·울타리·캐릭터·밤송이·효과)
  ui/        @party/ui     테마 CSS, 언어(한/日), 아이콘, 설정, 조이스틱, 도움말 조각, 게임 모듈 규격
  assets/    @party/assets 공용 에셋 (images/, sounds/ …)
  net/       @party/net    방 만들기·입장 (브라우저 쪽)
  server/    @party/server 방 서버 (Cloudflare Worker + Durable Object): 중계 + 마을 진행. 방장이 나가면 다음 사람이 물려받음
games/
  rope/      한 줄 — 둘이 줄로 밤송이를 자르는 협동 게임
  bike/      두 바퀴 — 한 명은 핸들, 한 명은 페달 (협동)
  dodge/     도토리 피구 — 한 명은 던지고 한 명은 피하는 게임
  boss/      용사와 보스 — 한 명은 보스, 한 명은 용사
  fish/      느긋한 낚시 — 끝 없이 같이 낚고, 곤충 잡고, 팔고, 자랑 (힐링, 1~8명)
  example/   예전 예시 (사이트에는 안 들어감)
```

## 명령

```
pnpm install       # 처음 한 번
pnpm dev:server    # 방 서버 (localhost:8787)
pnpm dev           # 메인 화면 개발 서버 (같은 와이파이 폰에서도 접속 가능)
pnpm typecheck     # 전체 타입 검사
pnpm build         # 배포용 빌드 → dist/
pnpm deploy        # 빌드 + Cloudflare 배포
```

Cloudflare 자동 배포 설정: 빌드 `pnpm build:site`, 배포 `npx wrangler deploy`, `NODE_VERSION=22`.

## 새 게임 추가

1. `games/<이름>/` 에 `package.json`(`"name": "@party/<이름>"`, `exports: ./src/index.ts`)을 만든다.
2. `src/index.ts` 에서 `GameModule`(`@party/ui`)을 내보낸다:
   - `id`, `name`·`desc`(ko/ja), `icon`(lucide), `color`
   - `help(el)`: 도움말 창 내용
   - `minPlayers`·`maxPlayers`: 이 인원일 때만 시작 (기본 2~2). 최대가 2를 넘으면 게임 중에 들어올 수 있다.
   - `onServer`: 진행을 방 서버가 맡는 게임 (지금은 낚시 마을, `games/fish/src/village.ts`). `ctx.world` 로 주고받고, 방장이 나가도 계속된다. 아니면 방장이 나갈 때 목록으로.
   - `start(ctx)`: `ctx.root` 에 화면을 그리고, `ctx.send(d, to?)` / `ctx.onMessage((d, from) => …)` 로 주고받는다. 내 자리는 `ctx.me` (방장 0), 방에 있는 다른 자리는 `ctx.peers()`. 끝낼 때 부를 함수를 돌려준다.
3. `app/package.json` 의존성과 `app/src/games.ts` 목록에 넣고 `pnpm install`.

화면 CSS는 게임 루트 클래스(예: `.g-dodge`) 아래로만 쓴다.
