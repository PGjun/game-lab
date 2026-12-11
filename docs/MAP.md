# 지도 (기능 → 파일)

패키지 구조는 `AGENTS.md`에. 여기는 이름만 봐선 모르는 곳과 함정만. 파일을 옮기거나 이름을 바꾸면 여기도 고친다.

**끝내기 전에 `pnpm check`** (타입 검사 + 맵 검사 `games/fish/tools/check-map.ts`). 실패하면 고치고 끝낸다. 지킬 것이 새로 생기면 그 파일에 한 줄 늘린다.

## 낚시 마을 (`games/fish/src`)

- 실행 연결·매 프레임 흐름: `play.ts` (입력 → 이동 → 그리기)
- 섬 모양·해안선·바다 띠·잔교·방파제·등대·난파선·야자 자리: `island.ts`
- 길·연못·강·나무 배치, 걷기 판정·충돌(`walkable`, `walk`), 낚시 던질 자리, 줍는 자리: `world.ts`
- 벽 따라 미끄러지기: `slide.ts` (사람·펫·배 공용)
- 땅 그림 (미리 굽는 400px 칸 + 매 프레임 물결·거품): `terrain.ts`
- 나무·야자·상점 그림: `props.ts` / 등대·난파선: `landmarks.ts` / 건물: `buildings.ts`
- 그리는 순서·낮밤 빛: `render.ts` / 카메라: `camera.ts`
- 물고기·곤충 (씨앗+시계로 정해짐): `ambient.ts`, 종류 표 `fishes.ts`·`bugs.ts`
- 조용한 입질: `quietbite.ts` / 찌·입질·챔질: `fisher.ts`, `fishing.ts`, `life.ts`
- 줍는 것(사과·조개·낙지): `finds.ts`
- 배: 규칙 `boats.ts`, 조종 `boatctl.ts`, 그림 `boat.ts`
- 펫: 규칙 `pets.ts`, 움직임 `petctl.ts` / 장식 놓기: `decos.ts`
- 서버 심판 (방 서버가 가져다 씀): `village.ts`, 돈·가방 셈 `economy.ts`
- 캐릭터 그림: `kid.ts`, `kidface.ts`, `kidhair.ts` / 다른 사람 따라가기: `crowd.ts`
- 문구 (한국어·일본어): `texts.ts`

## 시안 페이지 (`app/src`)

- 섬 전체 보기: `island-view.ts` / 섬 시안: `island-preview.ts`

## 함정

- `village.ts`·`economy.ts`·`world.ts`·`island.ts`는 서버도 가져다 쓴다: DOM·브라우저 전용 코드를 넣지 않는다.
- 물고기·곤충·줍는 것·나무 배치는 씨앗으로 모든 기기와 서버가 똑같이 계산한다: `Math.random` 금지, rnd 를 뽑는 순서를 바꾸면 배치가 바뀐다.
- 종류 표(물고기·곤충·펫·배·장식·의뢰 등)는 저장이 번호를 쓴다: 새 것은 맨 뒤에만 붙인다.
- `island.ts`의 `SAFE` 네모는 잔디 안에 있어야 한다: 모래 폭·해안선을 바꾸면 다시 계산한다.
- 크게 늘어나는 물체(잔교·방파제)는 화면에 보이는지를 전체 네모로 검사한다 (한 점으로 검사하면 끝에서 사라진다).
- 땅 칸은 처음 볼 때 굽는다: 안 움직이는 것은 `bakeChunk`에, 움직이는 것은 매 프레임 쪽에 그린다.
