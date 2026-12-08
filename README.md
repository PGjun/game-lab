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
  server/    @party/server 방 서버 (Cloudflare Worker + Durable Object): 중계 + 마을 심판 + 저장. 방장이 나가면 다음 사람이 물려받음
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
   - `onServer`: 방 서버의 마을과 주고받는 게임 (지금은 낚시 마을, `games/fish/src/village.ts`). `ctx.world` 로 주고받고, 방장이 나가도 계속된다. 아니면 방장이 나갈 때 목록으로.
   - `start(ctx)`: `ctx.root` 에 화면을 그리고, `ctx.send(d, to?)` / `ctx.onMessage((d, from) => …)` 로 주고받는다. 내 자리는 `ctx.me` (방장 0), 방에 있는 다른 자리는 `ctx.peers()`. 끝낼 때 부를 함수를 돌려준다.
3. `app/package.json` 의존성과 `app/src/games.ts` 목록에 넣고 `pnpm install`.

화면 CSS는 게임 루트 클래스(예: `.g-dodge`) 아래로만 쓴다.

## 서버 (돈 적게 · 치트 막기)

- **계산은 기기에서**: 물고기·곤충은 마을 씨앗과 마을 시계만으로 정해진다 (`games/fish/src/ambient.ts`). 모든 기기와 서버가 같은 셈을 하니 서버가 매 순간 보내지 않는다. 찌에 다가오는 물고기, 달아나는 곤충은 내 화면에서만 (`life.ts`).
- **서버는 심판 + 저장만**: 잡았다·팔았다·샀다는 서버가 확인하고 계산한다 (`village.ts`, `economy.ts`). 순간이동·먼 것 잡기·너무 잦은 요청·돈 없이 사기는 거절. 물고기 종류·크기도 서버가 정한다.
- **타이머 없음**: 방 서버는 메시지가 올 때만 깬다. 저장은 바뀐 것만 3초 모았다가 한 번에, 나갈 때 한 번.
- **저장은 사람마다**: `Player` DO (기기 id + 열쇠, `shared/net/src/identity.ts`). 다른 탭·기기에서 열면 예전 쪽은 내보낸다 (복사 막기).
- **폭탄 막기** (`shared/server/src/limit.ts`): 소켓마다 초당 40개(한 번에 80)까지, 계속 넘치면 끊는다. 메시지 16KB, 방 8명까지. 위치는 움직일 때만 초당 10번까지 보낸다.
