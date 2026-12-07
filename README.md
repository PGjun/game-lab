# game-party

여러 개의 웹 게임을 한곳에서 만든다. 게임은 각각 따로 빌드·배포하고, 기능과 에셋은 공유한다.

## 구조

```
shared/
  core/      @party/core   공용 기능 (게임 루프, 입력 …)
  assets/    @party/assets 공용 에셋 (images/, sounds/ …)
  net/       @party/net    방 만들기·입장 (브라우저 쪽)
  server/    @party/server 방 서버 (둘을 이어 주는 중계)
games/
  example/   예시 게임 (게임 하나 = 폴더 하나)
  rope/      한 줄 — 둘이 줄로 적을 자르는 협동 게임
```

- 공용 기능 쓰기: `import { startLoop, isDown } from "@party/core";`
- 방 쓰기: `createRoom()` → 4자리 번호, `joinRoom("1234")` 로 입장, `room.send()` / `room.onMessage` 로 주고받기
- 공용 에셋 쓰기: `import starUrl from "@party/assets/images/star.svg";`
  - 게임이 실제로 import한 에셋만 그 게임 빌드에 들어간다.
- 게임 전용 에셋은 그 게임 폴더 안(`games/<이름>/src/assets/`)에 둔다.

## 명령

```
pnpm install                          # 처음 한 번
pnpm --filter @party/example dev      # 게임 하나 개발 서버
pnpm --filter @party/example build    # 게임 하나 빌드 → games/example/dist
pnpm build                            # 모든 게임 빌드
pnpm typecheck                        # 전체 타입 검사
pnpm dev:rope                         # 한 줄: 방 서버 + 게임 같이 켜기
```

## 둘이서 하기 (같은 와이파이)

1. 이 컴퓨터에서 `pnpm dev:rope`
2. 화면에 나오는 Network 주소(예: `http://192.168.0.5:5173`)를 두 기기에서 연다.
3. 한 명이 방 만들기 → 나온 4자리 번호를 다른 한 명이 입력.

처음 켤 때 Windows 방화벽 창이 뜨면 허용해야 다른 기기에서 들어올 수 있다.

## 새 게임 추가

1. `games/example` 폴더를 복사해 `games/<새이름>` 으로 만든다.
2. `package.json`의 `name`을 `@party/<새이름>` 으로 바꾼다.
3. `pnpm install` 을 실행한다.
