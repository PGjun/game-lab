# 지도 (기능 → 파일)

패키지 구조는 `AGENTS.md`에. 여기는 이름만 봐선 모르는 곳과 함정만. 파일을 옮기거나 이름을 바꾸면 여기도 고친다. 지금은 안 하지만 나중에 할 것은 `docs/LATER.md`에.

**끝내기 전에 `pnpm check`** (타입 검사 + 맵 검사 `games/fish/tools/check-map.ts`). 실패하면 고치고 끝낸다. 지킬 것이 새로 생기면 그 파일에 한 줄 늘린다.

**밸런스 표: `pnpm balance`** (`games/fish/tools/balance`, 1분쯤). 하나 값·시간당 수입·숙련 랭크 효과·미끼 손익·농사·의뢰·살 것이 몇 시간 일감인지 표로 나온다. 값·확률·나오는 수·입질·의뢰 보상·상점 값을 바꾸면 바꾸기 전과 후를 돌려 보고에 넣는다. 게임 값을 복사하지 않고 가져다 쓰니, 새 종류·새 돈벌이를 넣으면 표에도 넣는다. 물고기 값은 `fishes.ts`의 등급 값 × `FISH_PRICE` × 때 배율(`timePrice`, 짧게 나올수록) × 크기이고 곳과 상관없다 (곳마다 수입은 등급 몫·나오는 때로 맞춘다). 가방·창고에 든 물고기 값도 같이 바뀌니 밸런스 때문에 올리고 내리는 건 되지만 한 번에 크게 흔들리지 않게 한다 (바꾸기 전·후 값을 보고에 넣는다). 물고기는 등급 몫(`FISH_TIER_SHARE`)이 정해져 있어 새 물고기를 넣어도 같은 등급이면 수입이 그대로다. `odds`는 같은 등급 안에서 더·덜 나오게만 한다. 크기가 같은 등급 물고기와 많이 다른 새 물고기는 큰 것 위주·미끼 수입을 움직이니 표를 돌려 본다.

**밸런스 기준**: 하루(24분) 내내 한 곳에서 미끼 없이, 조용한 입질 없이(찾아서만) "큰 것 위주"로 낚는 시간당 수입을 **걸어서 낚시**와 **배낚시** 둘로 본다 (`pnpm balance`의 찾아서만 표). 조용한 입질·다 잡기·미끼는 덤. 땅 낚시(강·연못·바닷가·깊은 바다)는 서로 비슷하게(2만 중후반~3만 초반, 줍기·곤충보다 조금 위), 먼바다는 배 값 보상으로 땅의 1.3~1.5배쯤이고 4만을 넘지 않게. 숫자를 딱 맞추는 "황금밸런스"는 노리지 않는다: 꼭 너프·버프할 곳만 고친다.

**물고기 데이터: `pnpm fish-data`** (몇 초). 물고기 숫자(등급 몫·크기 구간·변종 확률·곳마다 리스폰·값 배율·한 마리 기대값·곳·때 등급 몫과 빈 칸 ✗·물고기마다 확률·값)가 필요하면 스크립트를 새로 짜지 말고 이것부터 본다. 표는 `games/fish/tools/data/tables.ts` 한 곳에서 만들고, 데이터 페이지(`app/fish-data.html`)도 같은 표를 그린다. 새 지표가 필요하면 여기에 늘린다. 곳·때마다 흔함(깊은 바다·먼바다는 보통)~아주 귀함은 비지 않게 둔다 (빈 칸은 몫이 가장 흔한 등급으로 넘어가 수입이 흔들린다).

## 낚시 마을 (`games/fish/src`)

- 실행 연결·매 프레임 흐름: `play.ts` (입력 → 이동 → 그리기)
- 첫 입장 로딩창 (내 저장이 처음 올 때까지): 틀 `view.ts`(`.loading`), 걷기 `play.ts`(`hideLoading`), 시안 `app/loading-preview.html`
- 섬 모양·해안선·바다 띠·잔교·방파제·등대·난파선·야자 자리: `island.ts`
- 길·연못·강·나무 배치, 걷기 판정·충돌(`walkable`, `walk`), 낚시 던질 자리, 줍는 자리: `world.ts`
- 남(다른 사람·남이 모는 배)이 보일 자리: 받은 자리 사이를 고른 빠르기로 잇는다 `follow.ts`(`createTrail`, 사람 `crowd.ts`, 배 `boatctl.ts`)
- 벽 따라 미끄러지기: `slide.ts` (사람·펫·배 공용), 사람 걷기 `walkOn` (섬·선실 같이 씀, 걸을 수 있는 곳만 공간마다 넘긴다)
- 땅 그림 (미리 굽는 400px 칸 + 매 프레임 물결·거품): `terrain.ts`
- 깊은 숲 눈밭·눈송이·발자국·크리스마스트리: `winter.ts` (눈밭 경계와 나무 배치는 `world.ts`의 `SNOW_EDGE`, `inWinterForest`)
- 나무·야자·상점 그림: `props.ts` / 등대·난파선: `landmarks.ts` / 건물: `buildings.ts` (안 움직이는 부분은 `bake.ts`의 `drawBaked`로 한 번 구워 붙이고, 간판·깃발·고양이처럼 움직이는 것만 매 프레임. 나무는 종류마다 한 장 구워 흔들림만큼 옮기거나 기울인다)
- 그리는 순서·낮밤 빛: `render.ts` (불빛 자리마다 `glow`로 모아 `lights.ts`의 `drawNight`가 어둠에 구멍을 뚫는다: 불빛 아래는 원래 색, 노랗게 살짝 물들이고 주황빛 조금. 밤 진하기는 `render.ts`의 `TINTS`, 퍼짐·세기·노란빛은 `lights.ts`, 불빛·반딧불이·트리 반짝임은 `glow.ts`로 미리 구운 그림을 붙이고 어둠 한 장은 작게 그려 늘린다) / 카메라: `camera.ts` (마을 캔버스 해상도 상한 2배 `screenDpr`, 캔버스 배율은 `@party/art`의 `canvasDpr`로 읽는다)
- 물고기·곤충 (씨앗+시계로 정해짐): `ambient.ts`, 종류 표 `fishes.ts`·`bugs.ts`, 물고기 붙박이 자리·헤엄 길(자리마다 구역을 나눠 맡아 한곳에 안 몰린다) `world.ts`의 `fishStart`·`fishStep`
- 전설 쉼 (전설을 잡으면 그 곳은 `LEGEND_REST`(4분) 동안 새 전설이 안 생긴다. 이미 떠 있던 전설은 그대로): `ambient.ts`(`restKey`·`restingFish`), 서버는 잡힌 것 목록에 쉼 이름표를 적고(`village.ts`의 `awardFish`, 방이 잠들어도 남는다) 기기는 `caught`의 `rest`로 받는다(`life.ts`). 잡힌 물고기는 남은 생 + 찌 곁에 남는 시간만큼 기억한다(늦게 들어온 사람에게 다시 안 보이게)
- 물고기 변종 (`Catch.v`: 1~8 색변종 색 묶음 / `Catch.shine`: 빛나는 것, 색과 따로 굴려 겹칠 수 있다): 확률·종류·값 `fishes.ts`(`PALETTE_RATE`·드문 색 `RARE_PALETTES`·`VARIANT_KIND`·원래 값에 더하는 등급별 `VARIANT_BONUS`·`fishVariant`, 빛남 `SHINE_RATE`(색변종이면 `SHINE_RATE_COLOR`)·`SHINE_BONUS`·`fishShine`, 씨앗+이름표 해시라 rnd 순서와 상관없다), 서버가 잡을 때 넣는다(`village.ts`의 `awardFish`), 그림 `fishart.ts`(색 묶음 `PALETTES`, 빛남 `drawShine`), 표 `cards.ts`(`variantTags`)
- 조용한 입질: `quietbite.ts` / 찌·입질·챔질: `fisher.ts`, `fishing.ts`, `life.ts` / 던지기(톡: 가장 멀리, 꾹: 왔다 갔다 게이지만큼): 거리 셈 `fishing.ts`의 `castPower`·`castThrow`, 누름·뗌 `play.ts`(`letGo`), 게이지·떨어질 곳 그림 `sprites.ts`(`drawCastGauge`·`drawCastMark`) / 낚시 중 화면 안 꺼지게: `wakelock.ts`
- 줍는 것(사과·조개·낙지·코코넛·소라게 등): `finds.ts`, 그림 `findart.ts` (종류 번호 순서). 놓이는 곳은 과수원·모래사장·밤 물가(`world.ts`의 `findSpot`)와 야자수 밑·북서쪽 갯바위 바위 위(`finds.ts`의 `palmSpot`·`rockSpot`). 소라게·게처럼 `walk`가 있는 것은 처음 자리 둘레를 서성인다(`walkPath`, 기기·서버 같은 셈)
- 먼바다 새 떼(어군): 자리 `ambient.ts`의 `flocksAt`(많아야 `FLOCK_N`(3) 마리, 떼마다 8분 마디에 3~5분 아무 때나 떠 있어 보이는 수가 들쑥날쑥, 나타날 때마다 새 자리, 아래 찌는 입질 `FLOCK_BITE`배, 먼바다 무리 물고기 일부가 그 둘레에, 크기는 두 번 굴려 큰 쪽), 갈매기·물보라 그림 `flockart.ts`(구운 날갯짓 4장)
- 먼바다 나무 상자 (씨앗+시계로 자리·속 물건 1~4개가 정해진다. 배를 세우고 뱃전에서 열면 칸이 하나씩 저절로 드러나고, 눌러서 담는다): 규칙·나오는 몫 `crates.ts`(`CRATE_ODDS`, 물건은 `digs.ts` 표 뒤에 붙인 상자 전용 잡템·낡은 동전·낡은 은화 + 해적주화), 서버 심판 `villagecrate.ts`(연 상자·가라앉는 때·담은 칸은 잡힌 것 목록 `caught`에 적어 방이 잠들어도 남는다. 연 사람이 다 닫으면 `CRATE_STAY`초 뒤 가라앉는다), 내 화면 `cratectl.ts`, 창 `crateui.ts`, 바다 그림 `crateart.ts`, 물건 그림 `digart.ts`. 시안 `codex/design-preview`의 `drift-preview.ts`
- 배: 규칙 `boats.ts`, 서버 심판 `villageboat.ts` (`village.ts`가 부른다. 운전은 주인만. 주인이 내려도 배는 남는다. 주인이 회수·다른 물가에서 띄우기·바꾸기 하면 탄 손님은 곁의 땅, 없으면 구명보트로: `dropBoat`. 주인이 나가면 배는 주인 없이(`owner` -1, 예전 자리 `was`, 나간 때 `away`) `BOAT_WAIT`(1분) 멈춰 기다리고 끝 `BOAT_BLINK` 동안 깜빡인다(`render.ts`). 서버는 타이머 없이 다음 메시지 때 `expire`로 치우고 남은 손님은 그 자리 구명보트로. 마지막 손님이 스스로 떠나(구명보트·내리기) 비면 바로 없앤다(`dropEmpty`, 1분 안에 주인이 오면 `backBoat`가 그 자리에 다시 띄운다). 기기는 시간이 다 되면 `lifeboat`를 한 번 보내 깨운다(`play.ts`)), 조종 `boatctl.ts`, 그림 `boat.ts` / 구명보트(배에 탄 사람은 주인도 언제든 `탈출` 버튼, 주인의 배는 그 자리에 남는다, `boats.ts`의 `LIFEBOAT`, 종류 표 `BOAT_KINDS` 밖 번호라 가게·저장과 상관없다): 늘 키를 잡은 채 몰기·서 있으면 낚시(잡기·줍기·버리기 포함)·땅에 내리기·남의 배 타기만(`villageboat.ts`의 `RAFT_OK`, 내리거나 옮겨 타면 없어진다), 다른 배와 부딪힌다(나올 때 안 겹치는 바다가 없으면 땅으로 `lifeboatSpot`), 그림 `lifeboatart.ts`(시안 `app/src/lifeboat-preview.ts` 3번) / 없앤 배(고래호·대형 선박)는 `boats.ts`의 `RETIRED_BOATS`: 번호·그림 코드는 남기고 팔지 않으며, 가진 저장은 불러올 때 중형으로 / 중형·대형 선박 꾸미기 규칙(옵션·값·소장·속도 단계·선실 넓히기, 서버도 씀): `ships.ts` / 중형·대형 선박 그림(GPT 시안에서 옮김): 그리기 `shipart.ts`, 선체 `shiphull.ts`·선실 `shipcabin.ts`·돛 `shipsail.ts`·공용 도구 `shiputil.ts`, 크기·키 자리 `shipgeom.ts`(서버도 씀) / 배 적용·해제: 배 가게 창 `boatshopui.ts`, 꾸미기 창 `shipdressui.ts`(목록 칸 그림은 배 일부를 잘라 그린다 `shipthumb.ts`)(배 가게에서만 연다) / 선실(내 중형·대형 배에 타면 `선실` 버튼): 규칙 `cabin.ts`(서버도 씀), 걷는 방(섬 장식품 규칙 `decos.ts`를 그대로 씀, 마을 지도와 따로. 같은 선실 사람끼리는 `cabin-at`으로 걸음을 서로 보고, 서버는 저장 없이 전해 주기만) `cabinroom.ts`, 벽지·바닥·틀·문·계단 `cabinfinish.ts`, 선실 넓히기·2층(꾸미기 창 내부 탭 `넓히기`, 서버 `ship-room`): 층마다 단계 `ShipSave.rooms`, 바닥 네모 `ships.ts`의 `shipRoom`(오른쪽·아래로 늘어난다), 2층은 같은 장면 좌표에서 `FLOOR_DY` 아래라 가구 칸·걸음 자리에 층 번호가 없다(`floorAt`), 계단은 층마다 왼쪽 위 두 칸(`stairRect`, 2층이 있을 때만 비운다), 넓은 방은 내 자리를 따라 화면이 움직인다(`cabinroom.ts`의 `fitRoom`). 가구 크기가 바뀌어 예전 자리에 안 맞으면 불러올 때 빈 칸으로 옮기고 자리가 없으면 1층을 넓혀 준다(`settle`) / 어항 그림(GPT 시안) `aquariumart.ts`(속 물고기 길이는 실제 크기를 따른다 `tankFishLen`), 어항 창 `tankui.ts`, 가구(어항·창고)는 장식품 뒤 종류(`decos.ts`의 `FURN_DECO`)라서 가방·창고·팔기는 장식품과 같고, 배 가게 아저씨가 팔며(`boatshopui.ts`) 섬에는 못 놓는다. 가방 칸에서 골라 놓는다 (`bag.ts`, 그림 `furnart.ts`), 물가 띄우기 자리 `boats.ts`(`launchSpot`), 띄우기·회수 버튼 `play.ts`(`showBoatBar`)
- 금속탐지기 (펫샵 서쪽 큰길가 유물가게에서 산다 `Save.detector`, 배처럼 가게의 사기 탭에서 적용·해제 `det-use`(2 = 가졌지만 해제, 작은 버튼에 탐지기 모드가 안 나오고 못 판다), 작은 버튼이 일반 → 탐지기 → 배치로 돌고 다음 모드 아이콘을 보인다 `play.ts`의 `showModeBtn`. 탐지기를 들면 메인 버튼은 늘 파기, 낚시·줍기·가게·밭은 안 된다. 배·텐트·선실에서는 내려놓는다): 물건 표·나오는 몫·감정 상태 `digs.ts`(가방 `Catch.dig`, 유물은 감정 전 `cond` 없음 = 못 판다), 파는 곳(섬 전체 모래사장·잔디)·사람마다 하루치 묻힌 자리 `digfield.ts`(곳마다 하루 수 `ZONE_N`, 사람이 서서 머리를 댈 수 있는 자리만, `Save.buried`=x·y·닿는 거리만, 파낸 자리는 빈 칸으로 두고 한국·일본 자정 `Save.digDay`가 지나면 들어올 때·탐지기를 들 때·팔 때 `villagedig.ts`의 `fill`이 하루치를 새로 묻는다, 무엇이 나올지는 팔 때 서버가 굴린다. 메인 돈벌이가 아니라 하루 한 번 운을 보는 놀이: 하루 수·금괴 몫은 `pnpm balance`의 금속탐지 표로 본다), 서버 심판 `villagedig.ts`(`dig`·`appraise`, `village.ts`가 부른다), 내 화면(걸을 때도 삐·삽질·예고 반짝임·구멍) `detector.ts`, 소리 `digsound.ts`(게임 소리 `townSound.ts`의 `tone`·`noise`), 탐지기·삽·구멍 그림과 사람 손 `detectorart.ts`(`toolPose`, 남은 `Player.dg`로 본다 `crowd.ts`), 물건 그림 `digart.ts`, 가게 그림 `digshop.ts`(자리 `world.ts`의 `DIGSHOP`, 나무 배치가 안 바뀌게 `BLOCKS`에 안 넣는다), 가게 창(감정·팔기·사기, 산 순간·제목 옆 ? 로 여는 쓰는 법 창 `detguide-panel`) `digshopui.ts`·`digshop.css`. 팔기는 모든 가게에서. 시안은 `codex/design-preview`의 `detector-preview.ts`. 검사 `tools/check-dig.ts`
- 개인 창고: 규칙 `economy.ts`(`stashPut`·`stashTake`), 자리 `world.ts`(`STASH`), 그림 `stashart.ts`, 창 `stashui.ts`. 칸 수 `Save.stashMax`: 처음 30칸, 창고 창 칸 끝 + 칸으로 5칸에 5,000씩 돈으로 100칸까지(`STASH_BUY_MAX`, 사기는 창고 곁에서만 `village.ts`의 `atStash`). 100~200칸(`STASH_CAP`)은 나중에 과금으로 열 자리라 저장은 받아 둔다. 시안 `app/src/stash-grow-preview.ts`
- 가방 물건 (물고기·곤충·주운 것 + 장식품·씨앗·작물) 팔기·버리기·창고: 규칙 `economy.ts`(`sellItems`·`dropItem`, 칸 번호 순서 `slotOf`), 팔기 칸 `sellui.ts` (냥이 상점·잡화점·배 가게·유물가게 같이, 한 목록에 소모품은 맨 뒤, 아래 줄 모두 선택 · 빠른 선택(위로 뜨는 등급 색 점 메뉴, 누른 등급까지 아래를 다, 색변종·빛나는 것 빼고) · 팔기 버튼 안 합계)
- 가방 창 탭 일반 · 소모품: 소모품(씨앗·사료)은 가방 칸을 안 쓰고 따로 `USE_MAX`(10)칸 (`economy.ts`의 `USE_KEYS`·`useUsed`·`useFull`, 가방 칸 `bagUsed`는 물고기·곤충·주운 것 + 장식품·작물만). 서버 칸 번호(`slotOf`)는 두 탭이 같이 쓴다. 창 `bag.ts`(열거나 탭을 바꾸면 첫 칸을 고른다)
- 잠금 (상세 이름 줄 오른쪽 자물쇠, 잠그면 못 팔고 못 버린다): 물고기·곤충·주운 것은 `Catch.lock`(창고에 갔다 와도 남는다), 장식품·씨앗·작물·사료는 종류째 `Save.locks`("decos:3"). 규칙 `economy.ts`(`toggleLock`·`slotLocked`), 심판 `village.ts`(`lock`), 칸 자물쇠 표시 `bag.ts`의 `lockMark`. 시안 `design/bag-tabs` 브랜치의 `bag-tabs-preview.ts`
- 버린 것 다시 줍기 (뭍에서 버린 사람만 `DROP_BACK`초): 되돌리기 `economy.ts`(`undropItem`), 심판 `village.ts`(`undrop`, 방 메모리만, 주우면 평소 줍기와 같은 `found`로 손에 든다), 바닥 그림·줍는 자리 `dropback.ts` (물고기는 모두에게 보이는 바닥 물고기 `petctl.ts`)
- 펫: 규칙·값 `pets.ts`(이름 `shop.ts`의 `PETS`), 움직임 `petctl.ts`, 그림 `petart.ts`(종류 표 `looks`, 다리는 `step`을 거꾸로 돌린다)·새 개 3종 `petdogs.ts`·공용 조각 `petkit.ts`, 시안 `app/src/pet-preview.ts` / 장식 놓기: `decos.ts`
- 펫 돌보기: 사료(펫샵에서 한 봉투 `FOOD_SACK`번, 가방에는 씨앗처럼 겹치는 칸 `Save.food[0]`=남은 횟수, 팔 수 없다)는 `economy.ts`(`feedPet`, 심판 `village.ts`의 `pet-feed`), 그림 봉투·밥그릇 `petfoodart.ts`. 배고프면(`HUNGRY_AFTER`, 접속해 있는 시간만: 방이 나갈 때 `Save.away`를 적고 `goingOut`, 들어올 때 꺼져 있던 만큼 먹은 때를 민다 `shiftFed`) 기다려·산책해를 안 듣는다. 지시(기다려·산책해)는 주인 캐릭터의 `Player.po`에 실어 방 사람이 같은 모습을 보고(서버는 `parsePlayer`에서 모양만 본다), 말풍선·알아듣는 표시는 `NetMsg`의 `order`로 서버 없이. 버튼은 배 버튼 줄에 아이콘만(`play.ts`의 `petButtons`), 따라오던 펫은 주인 배 갑판에(`petctl.ts`의 `petDeck`, 그리기는 배 덩어리 안 `render.ts`), 머리 위 표시 `render.ts`의 `drawPetMark`. 친밀도(`Pet.bond` 점수, 단계 1~5, 값·확률은 `pets.ts`의 `BOND_NEED`·`OBEY`·`CALL_DELAY`): 서버가 먹이·쓰다듬기(`pet-pat`)·따른 지시(`me`의 `po`가 바뀔 때)·지시 없이 데리고 다닌 1분마다 쌓는다(`village.ts`의 `settleBond`·`bondFor`, 타이머 없이 메시지가 올 때 그동안을 센다). 따를지는 지시한 기기가 굴려 `order`의 `r`로 알리고, 낮으면 "…"(`sulk`), 호출은 머뭇거린 뒤 온다(`petctl.ts`). 펫샵 하트 `petshopui.ts`. 시안 `app/src/pet-care-preview.ts`
- 도감 (물고기·곤충·줍는 것, 사람 저장): 규칙 `dex.ts` (서버가 잡을 때 적고 처음·최고를 `rec`로 알린다), 창 `dexui.ts`(물고기·곤충 칸 아래 나오는 때 아이콘, 시계와 같은 `hud.ts`의 `DAY_ICONS`), 예전에 기기에만 남던 도감 옮기기 `save.ts`(`takeOldDex`)
- 기록 (숙련도·업적 바탕, 사람 저장 `Save.stats`): 종류마다 잡은 수·색변종(모두·변종 번호마다 `variant`)·빛남·초대물 수·판 돈·끝낸 의뢰 수·빙고 슬롯 돌린 수·건 돈·받은 돈 `stats.ts`. 서버만 센다(잡기 `village.ts`의 `noteStats`, 팔기 `economy.ts`의 `sellItems`, 의뢰 `questMsg`). 기록이 없던 저장은 도감에 있는 종류를 1마리로 쳐 준다(`loadStats`)
- 숙련도 (랭크 15개, 저장 없이 기록에서 늘 다시 셈): 점수·랭크·효과 표·등급업·크기 업 `rank.ts`(`RANK_NEED`·`SKILLS`, 서버도 씀). 효과는 이름마다 하나씩 열린다(견습 입질 → 숙련 큰 물고기 → 전문 귀한 물고기 → 명인 강화). 입질·끌림은 내 찌에 물고기가 올 때 `life.ts`, 등급업·크기 업은 서버가 잡을 때 `village.ts`의 `awardFish`(`rankCatch`, 물고기 이름표마다 정해진 운, 등급업이면 `caught`에 `up`). 내 정보 창(오른쪽 위 메뉴, 카드·칭호·랭크 보너스, 이름 바꾸기 연필, 칭호 고르기는 같은 창 안쪽 화면)·랭크 업 알림 `rankui.ts`·`rank.css`, 등급업 알림 `cards.ts`(`tierUpNotice`). 효과 수치를 바꾸면 `pnpm balance`의 숙련 표를 본다
- 업적 (37개, 보상은 냥·칭호·머리 장식 하나): 표·진행 셈 `feats.ts`(서버도 씀, 진행은 기록·도감·배·펫·선실에서 늘 다시 세고 받은 번호만 저장 `Save.feats`, 단 칭호 `Save.title`=칭호를 준 업적 번호, 새 업적은 맨 뒤에만, 종류가 늘어도 뜻이 같게 "전부 모으기" 없이 정한 수로, 같은 셈의 단계 업적 `chain`은 앞 단계를 받아야 다음이 보이고 받는다 `featShown`), 받기·칭호 달기 `economy.ts`(`takeFeat`·`wearTitle`), 심판 `village.ts`(`feat`·`title`), 창·빨간 점·"업적 달성!" 알림 `featsui.ts`·`feats.css`(잡은 것은 손에 들 때 `play.ts`의 `holdUp`, 나머지는 저장이 올 때), 메뉴 버튼 점은 `GameContext.menuDot`
- 빙고 슬롯 (블랙잭 탁자 왼편 풀밭 기계, 곁 자리가 블랙잭 손님 자리·게임장 문 앞과 안 겹치게, 같은 그림 3개가 가로·세로·대각선으로 이어지면 빙고): 규칙·띠·배당·건 돈 `slot.ts`(`SLOT_BETS`·`PAY`·`REEL_PLAN`, 서버도 씀, 환수율 약 94.5%), 자리 `world.ts`(`SLOT`·`nearSlot`), 서버 심판 `villagetable.ts`(`slot`: 곁에서만·`SLOT_GAP`·정한 돈만, 멈출 칸을 `Math.random`으로 뽑아 돈을 셈하고 `slot`으로 멈출 칸을 준다, 사람 기록에 돌린 수·건 돈·받은 돈 `stats.ts`의 `noteSlot`), 창 `slotui.ts`·`slot.css`(누르면 바로 돌고 서버 답에 멈춘다, 다 멈추기 전에는 받은 돈을 안 보인다: HUD도 `shownCoins`), 큰 기계 릴 `slotmachine.ts`, 그림(창 기계·광장 기계·그림 칸은 마을 그림을 그대로) `slotart.ts`, 소리 `slotsound.ts`, 검사 `tools/check-slot.ts`
- 블랙잭 (게임장 왼편 딜러 탁자, 두 자리가 딜러 패 하나로 같이. 한 장 더·그만만, 딜러는 17에 선다, 이기면 2배·블랙잭 2.5배, 끝없는 덱): 규칙·이론 환수율 `blackjack.ts`(`BJ_BETS`·`BJ_SEATS`·같이 걸 때 `BJ_BET_WAIT`(5초, 혼자면 바로)·정할 때 `BJ_TURN`(10초)·`bjBet`·`bjDealRound`·`bjHitHand`·`bjDealerPlay`·`bjResult`, 서버도 씀, 잘 치면 97.6%·딜러처럼 치면 94.3%), 자리 `world.ts`(`BLACKJACK`·손님 자리 `BJ_GUEST`·`nearBlackjack`, 탁자는 나무 배치가 안 바뀌게 `BLOCKS` 밖 `BJ_BLOCK`으로 걷기만 막는다), 서버 심판 `villagetable.ts`(`bj`·`bj-hit`·`bj-stand`·`bj-tick`: 곁에서만·걸기는 `BJ_GAP`·정한 돈만. 바뀔 때마다 탁자 모습 `bjt`(두 자리 사람·판 모습·남은 ms)를 모두에게). 서버는 시계를 안 돌린다: 정할 때는 저장에 적고, 지나면 기기가 `bj-tick`을 한 번 보내 그때 저절로 그만(`BJ_SLACK`만큼 늦은 것은 받는다), 다 정하면 딜러가 받고 같은 딜러 카드로 모두 셈한다(`advance`). 판 중인 것은 사람 저장 `Save.bj`(건 돈·내 카드·딜러 보이는 카드·판 이름표 `r`·정할 때 `t`·다 정함 `s`)라 방이 잠들어도 이어지고, 같은 판은 `r`로 모은다. 숨길 게 없게 딜러 엎은 카드는 저장하지 않고 돌릴 때 블랙잭인지만 굴려 보고, 펼칠 때 블랙잭이 안 되는 카드 중에서 새로 뽑는다. 같이 하던 판에서 창을 닫으면 바로 그만으로 친다(`quit`), 방을 나가면 남은 사람끼리 끝내고(남은 기기가 `bj-tick`) 나간 사람은 다시 와서 열면 때가 지나 혼자 끝난다. 사람 기록 `stats.ts`의 `noteBj`. 창 `blackjackui.ts`·`blackjack.css`(옆자리는 오른쪽에 작은 카드·합·이름표, 내 손패는 `DUO_DX`만큼 비킨다. 남은 시간 막대. 다 보이기 전에는 받은 돈을 안 보인다: HUD도 `shownCoins`), 탁자 카드 움직임 `blackjacktable.ts`(0 딜러·1 나·2 옆자리), 그림(창 탁자·카드·옆자리 `SIDE`·광장 탁자, 두 명이면 양옆) `blackjackart.ts`, 딜러(옷·챙 띠·얼굴, 옷가게 번호 없이 `drawKid`의 `draft`로) `dealerart.ts`, 소리 `blackjacksound.ts`, 검사 `tools/check-blackjack.ts`(게임장·잡화점 자리·두 자리·때·구경도)
- 슬롯·블랙잭 구경 (기계는 한 명·블랙잭 탁자는 두 명이 앉고 나머지는 구경): 자리 심판 `villagetable.ts`(`sit`·`unsit`, 창을 열면 앉고 닫으면 일어난다. 자리는 방 메모리만·타이머 없음: 나가면 비고, 멀어지거나 `SEAT_IDLE`(1분) 동안 가만히 있으면 다음 사람이 앉을 때 비켜 준다. 슬롯은 앉은 사람이 바뀌면 모두에게 `seat`, 돌린 것은 `slot-see`로 남에게. 블랙잭은 자리·판이 바뀌면 모두에게 `bjt`. 들어온 사람에게도). 내 화면: 자리가 다 남이면 행동 버튼이 `구경`(`hud.ts`의 `slotSee`·`bjSee`, `play.ts`의 `seats`), 창 아래 줄에 앉은 사람 이름만(`slotui.ts`의 `seat`·`see`, `blackjackui.ts`의 `table`: 첫 자리가 크게). 남의 판도 같은 기계·탁자로 돌아 광장 기계·탁자에 보이고, 창이 닫혀 있으면 소리 없이(`slotmachine.ts`의 `tick`)
- 수집가 의뢰: 표·하루 횟수 `quests.ts`, 심판 `village.ts`(`questMsg`), 창 `collectorui.ts`
- 서버 심판 (방 서버가 가져다 씀): `village.ts`, 배 `villageboat.ts`, 슬롯·블랙잭 `villagetable.ts`, 금속탐지기 `villagedig.ts`, 걸음 빠르기 셈 `villagemove.ts`, 돈·가방 셈 `economy.ts`
- 캐릭터 그림: `kid.ts`(흐린 몸 그림자는 모습마다 구워 두고 붙인다 `bodyShadow`), `kidface.ts`, `kidhair.ts` / 사람 한 명 그리기 (몸 + 든 것 + 찌 + 내 표시, 섬·선실 같이 씀): `chardraw.ts` / 보이는 사람 따라가기 (섬 또는 선실, 보는 곳이 바뀌면 `clear`): `crowd.ts`
- 옷가게 그림은 `kid.ts`(옷 0~7), `hats.ts`(장식 0~14), `costumeart.ts`(옷 8~18과 장식 15~20), `rewardhatart.ts`(장식 21~24 업적 보상, 티아라 반짝임은 구운 빛). 이름은 `shop.ts`, 가격은 `economy.ts`에서 같은 번호로 맞춘다. 장식 10~14는 선물 전용, 21~24는 업적 보상 전용이라 가격이 없다. `app/src/outfit-preview.ts`는 판매품·업적 보상 장식 그림을 공유한다.
- 닉네임 (처음 들어오면 자동 이름 `용감한수달4551`로 바로, 내 정보 창 카드의 이름(연필)을 눌러 바꾼다, 남과 겹치면 안 됨): 규칙·자동 이름 낱말 `nick.ts`(`randomNick`·`NICK_WORDS`)·금칙어 `nickban.ts`(기본만, 늘릴 땐 목록에 한 줄)(둘 다 서버도 씀), 저장 `Save.nick`, 심판 `village.ts`(`nickWant`·`nickSet`). 겹침은 방 서버가 이름마다 하나인 `shared/server/src/nick.ts`(`Nick`, 잡은 사람 것, 바꾸면 저장을 쓴 뒤 예전 이름을 `release`)에 묻는다(`room.ts`의 `nick`). 자동 이름 보내기·바꾸기 창 `nickui.ts`(`createNick`, 저장에 이름이 없으면 `saved`가 자동 이름을 보낸다, 겹치면 다른 이름으로 몇 번 더), 곁에 온 사람 머리 위 이름 `nametags.ts`(그리기 `sprites.ts`의 `drawNames`, 펫 이름과 같은 `drawNameTag`, 단 칭호는 이름 위에 작게: 서버가 `Player.title`로 알린다), 내 이름은 머리 위 대신 내 정보 창 카드(`rankui.ts`)
- 머리 위 말풍선·감정 그리기 (섬·선실 같이 씀): `sprites.ts`의 `drawTalk` / 보내기·받기 `play.ts` (`emote`·`say`, 서버 안 거치고 방 사람에게 바로)
- 뿅망치 (곁의 사람 머리를 때리는 장난, 돈·위치·낚시에 영향 없음): 거리·쉬는 시간·받은 것 확인·소리 `bonk.ts`, 망치 그림·자세·찌그러짐·별 `bonkart.ts`(사람 그리기 `chardraw.ts`, 별 `sprites.ts`의 `drawTalk`), 버튼(펫·배 버튼 줄)·때릴 수 있는 때 `play.ts`의 `bonkTarget`. 서버 심판 없이 `NetMsg`의 `bonk`로 방 사람에게 바로, 저마다 자기 화면에 보이는 두 사람으로 그린다
- 말풍선 창 (번개 탭: 기본 49개·고정한 말, 시계 탭: 최근에 한 말, 누르면 바로, 목록 우측 고정 연필·번개로 숏컷 삭제·추가 모드 / 한마디·누구·것·때·곳·하기·느낌 탭과 찾기: 단어를 최대 5개 이어 "나 오늘 밥 먹어"): 바로 쓰는 말·단어 표·받은 말 확인 `saywords.ts`(`PHRASES`·`WORDS`·`cleanSay`, 번호로 주고받아 받는 사람 언어로 보인다, 새 단어는 맨 뒤에), 찾기(한글 자모·초성, 가타카나=히라가나, 비슷한 말) `saysearch.ts`, 창·자리(말풍선 버튼 왼쪽, 폰 자판에 가리면 위로 올린다 `lift`)·최근(기기 `fish.say`)·숏컷(기기 `fish.say.shortcuts`), 검색 중에는 목록 한 줄과 아래 두 줄 입력창 `sayui.ts`
- 문구 (한국어·일본어): `texts.ts`

## 앱 틀 (`app`)

- 오른쪽 위 메뉴(가이드·설정): `index.html`의 `#corner`, 여닫기 `src/main.ts`, 받을 것이 있을 때 메뉴 버튼 빨간 점 `has-dot`(게임이 `GameContext.menuDot`으로 켠다, `src/town.ts`) / 설정 창: `shared/ui/src/settings.ts` (소리 조절은 한 단계 안쪽 화면, 머리의 ‹ 로 돌아온다)
- 프레임 시간 재기 (개발 서버에서 F2로 켜고 끄기): `shared/core/src/perf.ts` (재기는 `loop.ts`의 `startLoop`, 구간 나누기 `lap`, 마을 그리기 구간은 `render.ts`의 `draw`). 큰 기능·효과를 넣으면 한 번 켜서 "간격"이 16.7ms(1초 60장) 안인지 본다. 간격이 긴데 JS가 짧으면 그리기 명령 자체(그림 크기·흐림·빛)가 무거운 것
- 첫 화면 배경 (진짜 마을을 그대로 그려 천천히 훑는다, 페이지를 열 때마다 장소 하나): `src/title-backdrop.ts`, 돌아다니는·낚시하는 사람들 `src/title-cast.ts`, 차림(모자·옷 세트, 얼굴은 아무거나) `src/title-looks.ts`. 첫 화면에서만 그리고 마을에 들어가면 멈춘다 (`src/ui.ts`의 `show`)
- 계정 (기기에 남는 id·열쇠 `shared/net/src/identity.ts`): 첫 화면 "게스트로 시작"(계정 없는 기기만)·"계정 불러오기"·설정 창 계정 코드 줄 `src/accountui.ts`, 요청 `shared/net/src/account.ts`, 코드 글자 `shared/net/src/account-code.ts`(서버도 씀). 서버는 `shared/server/src/account.ts`(`/account/code`·`/account/redeem`), 코드→사람 찾아보기 `transfer.ts`, 기기 열쇠 목록(최대 8, 넘치면 가장 오래 안 쓴 기기가 빠짐)·코드 확인(한 번만, 새 코드면 예전 것 못 씀) `player.ts`
- 끊기면 다시 붙기 (배포·통신 끊김·폰에서 잠깐 다른 앱): `src/rejoin.ts` (서버가 방을 받아 주면 페이지를 새로 불러 같은 방에 바로 들어간다. 앱이 뒤로 가 있는 동안은 기다렸다가 돌아오면 바로. 끊긴 까닭은 `shared/net/src/room.ts`의 `DisconnectWhy`), 거는 곳 `src/town.ts`, 이어 들어가기 `src/main.ts`
- 끊겼다 1분 안에 같은 방에 돌아오면 있던 자리·탄 배로 (배포 때도): 방 서버가 움직일 때마다 도장 찍은 자리 쪽지를 기기에 주고(`shared/server/src/spot.ts`, 보내기 `room.ts`의 `sendSpots`, 탄 배·띄운 배가 바뀌면 바로, 저장 안 함), 기기는 이 탭에 두었다가 들어갈 때 지금 자리와 같이 보인다(`games/fish/src/spot.ts`). 서버는 쪽지 자리에서 몇 걸음 안만 받는다(`claimed`). 배 되돌리기 `villageboat.ts`(`backBoat`, 기다리던 배는 예전 자리 번호 `was`로 주인을 알아본다). 배에 탄 채(띄운 채) 나간 사람은 방이 나갈 때 적은 `aways`(방 저장소, 사람마다 1분, 20명까지, 나갈 때 한 번 씀)를 쪽지보다 먼저 쓴다(쪽지는 그보다 앞선 것일 수 있다, 앱을 껐다 켜 쪽지가 없어도 된다): `room.ts`의 `noteAway`·`takeAway`. 쪽지는 배포처럼 방이 못 적고 끊겼을 때. 서버가 잠든 사이 주인이 나간 배는 깨어날 때 기다리는 배로(`ownerless`)

## 개인 루팅

- `games/fish/src/personalLoot.ts`의 `LOOT_SOURCES`에 새 항목을 등록한다. 고유 ID(최대 48자), 활성 여부, 중심 좌표, 수령 거리, 시계(`real` 또는 `game`), 주기(일 단위 양의 정수), 서버 지급 함수 `grant(save)`를 정한다. 지급할 때만 개인 저장을 바꾸고 보상 번호를 반환한다. 모두 모았을 때는 변경 없이 `null`을 반환한다.
- 클라이언트는 `lootReady`와 `nearLoot`로 표시와 행동을 결정하고 `loot` 메시지로 ID만 보낸다. `village.ts`가 위치·탑승·빈도·수령 시각을 확인한다. `loot-result`는 본인에게만 보내며 수령한 경우 기존 개인 저장 경로를 쓴다. 공용 채집 목록과 서버 타이머를 쓰지 않는다.
- `Save.lootTimes[id]`는 다음 수령 가능 시각(ms)이다. 크리스마스 출석은 서버 시각 기준 한국·일본 자정에 갱신한다. 상자는 계속 표시하며 같은 날 다시 누르면 머리 위에 안내한다. 게임 시계 콘텐츠는 수령한 방의 자정을 기준으로 계산한다. `loadedSave`는 등록된 ID만 읽는다. 일시 중단할 때는 항목을 남기고 `enabled`를 끈다.
- 크리스마스 예시 `CHRISTMAS`를 끄면 원래 큰 나무가 표시되고 상자와 트리 장식이 사라진다. 눈밭은 별도다. 소장한 머리 장식은 유지한다. 그림은 `christmasArt.ts`, 배치와 입력·알림은 `render.ts`·`play.ts`, 옷가게는 `costumeui.ts`다. 장식 번호는 `shop.ts`와 `hats.ts`에서 유지하고 이벤트 장식은 판매 가격을 등록하지 않는다. 검사는 `games/fish/tools/check-map.ts`에 있다.

## 시안 페이지 (`app/src`)

- 목록 `app/tests.html`, 페이지 `app/*-preview.html`, 코드 `app/src/*-preview.ts`, 모양 `app/src/preview.css`. 스크롤은 `preview.css` 맨 위 공통 규칙이 모든 시안에서 연다(게임 테마가 막는다): 페이지마다 따로 열지 않는다.
- main에는 확정된 시안만 둔다. 정해지지 않은(작업 중) 시안은 `codex/design-preview` 브랜치의 작업 폴더(`C:\Users\GGjun\.codex\worktrees\design-preview\game-party`)에서 만들고 커밋한다. 그 브랜치의 `tests.html`은 확정 목록 아래 "작업 중" 칸에 둔다.
- 시안이 확정되면 그 페이지·코드만 main으로 옮기고(`git checkout codex/design-preview -- 파일들`) main 목록에 한 줄 넣는다. 탈락한 시안은 브랜치에서 지운다.
- 시안 때문에 게임 코드(`games/`·`shared/`)를 바꾸지 않는다(필요하면 시안 파일 안에 그린다). 게임 그림을 그대로 불러 쓰는 시안은 게임 코드가 main에 커밋되고 브랜치에 합쳐진 뒤에 보인다.
- 줍는 것 전체 그림과 해변·야자·갯바위 줍기 체험은 `find-preview.ts` (그림은 게임 `findart.ts`를 그대로 쓴다). 시안에서만 쓰는 번호는 본게임 저장에 넣지 않는다.
- 크리스마스 선물상자·개인 수령·옷가게 체험은 `gift-preview.ts`다. 그림은 실제 게임과 공유하고 시안의 수령 기록은 저장하지 않는다.
- 깊은 숲 크리스마스트리와 강 동쪽 눈 시안: `winter-preview.ts`
- 닉네임 시안 (첫 입장 자동 이름·설정 창 맨 위 내 이름과 연필로 바꾸기·곁에 가면 남의 머리 위 이름, 돌아다니는 사람 이름과 겹치면 거절): `nickname-preview.ts`. 창·이름표·규칙은 게임 `nickui.ts`·`nametags.ts`·`nick.ts`를 그대로, 마을·사람은 게임 `render.ts`·첫 화면 `title-cast.ts`, 설정 창은 공용 `mountSettings`. 저장하지 않는다.
- 말풍선 시안 (게임 말풍선 창 그대로, 마을 사람들도 조합한 말을 하고, 만든 문장이 다른 언어로 어떻게 보이는지 아래 줄에): `say-preview.ts`. 창·단어·찾기는 게임 `sayui.ts`·`saywords.ts`·`saysearch.ts`.
- 데이터 페이지 (시안 아님, `tests.html` 맨 위 "데이터" 칸): 물고기 데이터 `fish-data.ts` (그리기만, 표는 `pnpm fish-data`와 같은 `games/fish/tools/data/tables.ts`)
- 뿅망치 시안 (규칙·그림은 게임 `bonk.ts`·`bonkart.ts` 그대로, 맞은 친구가 한 번 되갚는다): `bonk-preview.ts`
- 빙고 슬롯 시안 (게임 창 `slotui.ts` 그대로, 서버 대신 페이지가 멈출 칸을 뽑는다, 광장 모습·이론값): `slot-preview.ts`
- 블랙잭 시안 (게임 창 `blackjackui.ts` 그대로, 서버 대신 페이지가 게임 마을 심판 `village.ts`를 그대로 돌린다, 친구·구경은 봇, 광장 모습·이론값): `blackjack-preview.ts`, 광장 그림 `blackjack-preview-plaza.ts`
- 섬 전체 보기: `island-view.ts` / 배 꾸미기·어항 창 UI 시안: `boat-ui-preview.ts`·`boat-tank-ui.ts`

## 공용 UI (새로 만들지 말고 이걸 쓴다)

- 스크롤 영역: `panel-content` (나무색 스크롤바·터치, `shared/ui/src/theme.css`). 높이만 따로 준다
- 창: `view.ts`의 `sheet(...)` + 여닫기 `panels.ts` / 창 안 고정 줄: `sheet-fixed`, 위 줄 `shop-top`, 아래 줄 `sell-bar`
- 폰 키에서 아래 버튼 줄이 잘리지 않게: `sheet-fixed`는 줄지 않으니 목록(`panel-content`)·위 그림이 줄어들게 둔다(`flex: 0 1 …` + 한 줄 `min-height`, 배 꾸미기는 위 그림이 먼저 줄어든다). 어항 창은 폰에서 화면 높이를 다 쓴다(`max-height: 100%`). 바꾸면 375×550에서 아래 줄이 창 안인지 잰다
- 칸 목록: `slots` + `slot`(`empty`·`on`) / 가방 칸 만들기 `bag.ts`의 `slotEl`·`farmSlotEl` / 팔기 칸 `sellui.ts`
- 물건 그림·표: `cards.ts`(`itemCanvas`·`rarityTag`·`priceTag`) / 고른 물건 아래 칸: `bag-detail`(`detail-art`·`detail-info`·`detail-btns`)
- 사는 목록 한 줄: `shop-buy` 안 `buy-row`(`buy-icon`·`buy-text`), 예: `shopui.ts`
- 버튼: `btn`(`small`·`ghost`·`mint`), `icon-btn`. 버튼 줄은 부정(버리기·취소)을 왼쪽, 긍정을 오른쪽에 / 탭: `seg` / 돈: `pill coins` / 빈 목록 글: `slots-empty`
- 아이콘: `@party/ui`의 `iconEl`·`mountIcons` / 머리 위 짧은 알림: `fx.float` / 도움말: `index.ts`의 `helpSection`

## 함정

- `village.ts`·`villageboat.ts`·`villagetable.ts`·`villagemove.ts`·`villagedig.ts`·`economy.ts`·`world.ts`·`island.ts`·`digs.ts`·`digfield.ts`는 서버도 가져다 쓴다: DOM·브라우저 전용 코드를 넣지 않는다.
- 방 서버는 닫힘 없이 사라진 연결(폰 꺼짐·통신 끊김)을 스스로 모르고, 서버가 닫은 연결도 답이 올 때까지 쥐고 있다: 안 치우면 유령이 자리를 쥐어 방이 꽉 찬다. 기기가 `PING_MS`마다 `ping`(서버는 깨지 않고 자동 `pong`, `shared/net/src/protocol.ts`), 들어오거나 인원을 물을 때 `room.ts`의 `prune`이 `PING_DEAD` 넘게 조용한 연결을 내보낸다. 서버가 내보낼 땐 `close` 대신 `kick`(방에서 먼저 빼고 닫는다)
- 방 서버는 메시지가 없으면 잠들어 마을 심판(`village.ts`) 메모리를 잊는다: 잠든 사이에도 이어져야 하는 것(위치·탄 배·물에 있는 찌)은 `room.ts`가 소켓에 붙여 두고 깨어날 때 `join`으로 돌려준다.
- 가방(사람 저장, `Player`)과 맵(잡힌 것·장식품, `Room` 저장소)은 따로 저장된다: 사람 저장을 먼저 쓴다. 다른 곳에서 열면 `Player.open`이 예전 방 `release`로 남은 저장을 받은 뒤 넘긴다 (`shared/server/src`).
- 물고기·곤충·줍는 것·나무 배치는 씨앗으로 모든 기기와 서버가 똑같이 계산한다: `Math.random` 금지, rnd 를 뽑는 순서를 바꾸면 배치가 바뀐다.
- 종류 표(물고기·곤충·펫·배·장식·의뢰 등)는 저장이 번호를 쓴다: 새 것은 맨 뒤에만 붙인다.
- `island.ts`의 `SAFE` 네모는 잔디 안에 있어야 한다: 모래 폭·해안선을 바꾸면 다시 계산한다.
- 크게 늘어나는 물체(잔교·방파제)는 화면에 보이는지를 전체 네모로 검사한다 (한 점으로 검사하면 끝에서 사라진다).
- 배가 물에 닿는 곳은 `boats.ts`의 `hullBox` 네모다 (큰 배는 그림이 위로 솟아 `cy`로 올린다). 띄우기·타기·회수 거리는 배 가운데가 아니라 이 네모 가장자리에서 잰다 (그래야 상하좌우가 같다).
- 땅 칸은 처음 볼 때 굽는다: 안 움직이는 것은 `bakeChunk`에, 움직이는 것은 매 프레임 쪽에 그린다.
- 사람 걷기는 `walk`·`walkOn` 한 곳에서만 셈하고, 기기·서버가 같은 결과가 나오게 둔다. 기기에만 있는 움직임(무작위 미끄러짐, 기기 전용 대시 등)을 넣지 않고, 새 이동 방식(달리기 등)은 속도까지 이 셈에 넣는다. 나중에 걷기 메시지를 "방향만 보내기"로 줄일 때 남의 걸음을 똑같이 다시 그리려면 이게 필요하다 (`docs/LATER.md`).
