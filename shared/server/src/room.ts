import { DurableObject } from "cloudflare:workers";
import { BOAT_WAIT } from "@party/fish/boats";
import { freshSave, loadedSave } from "@party/fish/economy";
import { loadDecos } from "@party/fish/decos";
import { loadSnow } from "@party/fish/snowballs";
import type { Letter } from "@party/fish/mail";
import type { Vec, WorldIn } from "@party/fish/types";
import { createVillage, type Cast, type Out, type Village, type VillageData } from "@party/fish/village";
import { PING, PING_DEAD, PONG, ROOM_SEATS, ROOM_SIZE, type ClientMsg, type ServerMsg } from "@party/net/protocol";
import type { Env } from "./index";
import { MAX_MSG, newBucket, spend, type Bucket } from "./limit";
import { MAIL_OFFICE, type Claim } from "./mail";
import { claimed, makeSpot, readSpot, SPOT_GAP, SPOT_REFRESH, spotKey, type Spot } from "./spot";

type Boat = NonNullable<ReturnType<Village["rideOf"]>>;
const send = (ws: WebSocket, msg: ServerMsg) => {
  try {
    ws.send(JSON.stringify(msg));
  } catch {
    // 닫히는 중
  }
};
/**
 * 소켓마다 붙여 둔 것 (잠들었다 깨도 남는다): 자리, 들어온 때, 사람 id·열쇠, 마을의 마지막 위치, 타고 있던 배, 두고 다른 배에 탄 내 배(left), 물에 있던 찌,
 * 방에서 나감(out: 닫힘 답이 아직 없어 방이 쥐고 있어도 잠들었다 깨서 다시 세지 않게)
 */
type Tag = { seat: number; at: number; pid: string; key: string; x?: number; y?: number; ride?: Boat | null; left?: Boat | null; cast?: Cast | null; out?: true };
const tagOf = (ws: WebSocket) => (ws.deserializeAttachment() as Tag | null) ?? { seat: -1, at: Infinity, pid: "", key: "" };
export const ID_RE = /^[0-9a-f-]{36}$/;
export const KEY_RE = /^[0-9a-f]{32,64}$/;
/** 바뀐 저장은 이만큼 모았다가 한 번에 쓴다 (ms). 그동안은 서버가 잠들지 않아 잃어버리지 않는다 */
const FLUSH_MS = 3000;
/** 전체 우편을 다시 묻는 간격 (ms): 누가 들어올 때 · 메시지가 오는 동안 (타이머 없이 온 김에) */
const MAIL_JOIN = 60_000;
const MAIL_FRESH = 10 * 60_000;
/** 우편국에 아직 못 알린 받은 우편 수 상한 (우편국이 오래 안 받으면 오래된 것부터 잊는다: 운영자가 보는 수만 준다) */
const CLAIMS_MAX = 1000;
/** 다시 들어올 때 기기가 보여 주는 자리 쪽지와 지금 자리 (WorldIn join) */
type Back = { spot?: unknown; at?: unknown; boat?: unknown };
/**
 * 배에 탄 채(띄워 둔 채) 나간 사람: 그때 자리 번호·나간 때·자리·배. 방 저장소 "aways" 한 키에 사람 id 마다 (나갈 때 한 번 쓴다).
 * 앱을 껐다 켜서 자리 쪽지가 없어도 BOAT_WAIT 안에 돌아오면 그 배로 (배는 그동안 주인 없이 기다린다)
 */
type Away = { s: number; a: number; x: number; y: number; b: Boat };
/** 적어 두는 사람 수 상한 (넘치면 먼저 나간 사람부터 버린다) */
const AWAY_MAX = 20;

/**
 * 방 번호 하나 = Room 하나. 들어온 소켓끼리 메시지를 중계하고, 마을 심판(@party/fish/village)을 둔다.
 * 반복 계산(타이머)이 없다: 메시지가 없으면 Cloudflare 가 재워서 돈이 거의 안 든다.
 * 방장은 가장 먼저 들어온 사람: 나가면 그다음 사람이 물려받고 방은 그대로 남는다.
 * 마을 주인은 방 만든 사람으로 고정: 마을 씨앗은 그 사람 저장(Player)에, 잡혀서 없는 것·놓인 장식품은 이 방 저장소에 둔다.
 * 방은 지워지지 않는다: 다 나가도 번호로 다시 들어오면 같은 마을 (잠든 방은 저장 용량만 든다).
 */
export class Room extends DurableObject<Env> {
  /** 나간 소켓 (닫힘·오류가 둘 다 와도 한 번만) */
  private gone = new WeakSet<WebSocket>();
  private buckets = new WeakMap<WebSocket, Bucket>();
  private village: Village | null = null;
  private loading: Promise<Village> | null = null;
  /** 자리마다 저장을 쓸 권리 (열 때 이 방이 정해 Player 에 맡긴 것) */
  private leases = new Map<number, { pid: string; lease: string }>();
  private joining = new Map<number, Promise<void>>();
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  /** 자리 쪽지 도장 열쇠 (방 저장소) · 연결마다 마지막으로 준 쪽지 */
  private spotKeyLoad: Promise<CryptoKey> | null = null;
  private spotSent = new WeakMap<WebSocket, { at: number; key: string; ride: string }>();
  /** 닉네임을 이름 목록에 묻는 중인 자리 (두 번 눌러도 이름을 하나만 잡게) */
  private naming = new Set<number>();
  /** 전체 우편을 우편국에 마지막으로 물은 때 */
  private mailAt = -Infinity;
  private asking: Promise<void> = Promise.resolve();
  /** 받은 우편 중 우편국에 아직 안 알린 것 (저장을 쓸 때 모아서 알린다) */
  private claims: Claim[] = [];
  /** 배에 탄 채 나간 사람들 (방 저장소에서 한 번 읽어 둔다) */
  private awaysLoad: Promise<Map<string, Away>> | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // 기기의 ping 에 방이 깨지 않고 답한다 (답한 때는 getWebSocketAutoResponseTimestamp 로 본다)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
  }

  /** 방에 있는 연결: 나간 것·닫는 중인 것(Cloudflare 는 닫힘 답이 올 때까지 돌려준다)은 뺀다 */
  private members() {
    return this.ctx.getWebSockets().filter((m) => !this.gone.has(m) && m.readyState === WebSocket.OPEN && !tagOf(m).out);
  }

  /**
   * 끊긴 연결 치우기 (들어오거나 인원을 물을 때): 닫힘 없이 사라진 연결(폰이 꺼짐·통신 끊김)은 Cloudflare 가 알려 주지 않아
   * PING_DEAD 동안 ping 이 없으면 내보낸다. 안 치우면 유령이 자리를 쥐고 남아 방이 꽉 찬다
   */
  private async prune() {
    const now = Date.now();
    for (const m of this.ctx.getWebSockets()) {
      const tag = tagOf(m);
      if (this.gone.has(m) || tag.out) continue;
      const last = this.ctx.getWebSocketAutoResponseTimestamp(m)?.getTime() ?? tag.at;
      if (m.readyState === WebSocket.OPEN && now - last <= PING_DEAD) continue;
      await this.kick(m, 4003, "dead");
    }
  }

  /** 서버가 내보내기: 방에서 먼저 빼고 닫는다 (닫힘 답이 안 와도 자리·인원에 남지 않게) */
  private async kick(ws: WebSocket, code: number, reason: string) {
    await this.leave(ws);
    try {
      ws.close(code, reason);
    } catch {
      // 이미 닫힘
    }
  }

  /** 지금 방장 자리 (가장 먼저 들어온 사람) */
  private host(members = this.members()): number {
    let best = { seat: -1, at: Infinity };
    for (const m of members) {
      const tag = tagOf(m);
      if (tag.at < best.at) best = tag;
    }
    return best.seat;
  }

  private player(pid: string) {
    return this.env.PLAYERS.get(this.env.PLAYERS.idFromName(pid));
  }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const mode = url.searchParams.get("mode");
    const code = url.searchParams.get("code") ?? "";
    const pid = url.searchParams.get("pid") ?? "";
    const key = url.searchParams.get("key") ?? "";
    const owned = (await this.ctx.storage.get<string>("owner")) !== undefined;
    await this.prune();
    // 인원·자리는 기다림 없이 바로 이어서 센다 (사이에 다른 사람이 들어와 같은 자리를 받지 않게)
    const members = this.members();
    // 접속 인원만 묻기 (없는 방이면 -1)
    if (mode === "count") return Response.json({ n: owned ? members.length : -1 });
    if (!ID_RE.test(pid) || !KEY_RE.test(key)) return new Response(null, { status: 400 });

    // 이미 주인이 있는 번호는 새 방으로 쓰지 않는다 (남의 마을을 덮지 않게)
    if (mode === "create" && (members.length > 0 || owned)) return new Response(null, { status: 409 });

    const [client, server] = Object.values(new WebSocketPair());
    // 정원은 나 말고 센다: 새로고침하면 예전 연결이 닫히기 전에 새 연결이 오는데, 예전 것은 열 때 "elsewhere"로 내보낸다
    const others = members.filter((m) => tagOf(m).pid !== pid).length;
    if (mode === "join" && (!owned || others >= ROOM_SIZE || members.length >= ROOM_SEATS)) {
      // 방에 넣지 않고(acceptWebSocket X) 이유만 알리고 닫는다
      server.accept();
      send(server, { t: "error", reason: owned ? "full" : "no-room" });
      server.close(1000, "rejected");
      return new Response(null, { status: 101, webSocket: client });
    }

    if (mode === "create") {
      // 새 방: 만든 사람 마을로
      this.village = null;
      this.loading = null;
      await this.ctx.storage.put("owner", pid);
    }
    const taken = members.map((m) => tagOf(m).seat);
    let seat = 0;
    while (taken.includes(seat)) seat++;
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ seat, at: Date.now(), pid, key } satisfies Tag);
    if (mode === "create") {
      send(server, { t: "created", code, seat });
    } else {
      // 빈 방에 다시 들어왔으면 내가 방장
      send(server, { t: "joined", code, seat, peers: taken, host: members.length ? this.host(members) : seat });
      for (const m of members) send(m, { t: "peer-join", seat });
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== "string" || this.gone.has(ws)) return;
    // 양 제한: 넘치면 버리고, 계속 넘치면 끊는다
    const now = Date.now();
    let b = this.buckets.get(ws);
    if (!b) this.buckets.set(ws, (b = newBucket(now)));
    const verdict = raw.length > MAX_MSG ? "drop" : spend(b, now);
    if (verdict === "kick") return this.kick(ws, 1008, "flood");
    if (verdict === "drop") return;

    let msg: ClientMsg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    const tag = tagOf(ws);
    if (msg.t === "world") return this.world(ws, tag, msg.data as WorldIn);
    if (msg.t !== "relay") return;
    const to = msg.to;
    const out = JSON.stringify({ t: "relay", from: tag.seat, data: msg.data } satisfies ServerMsg);
    for (const m of this.members()) {
      if (m === ws) continue;
      const seat = tagOf(m).seat;
      if (to === undefined || (Array.isArray(to) ? to.includes(seat) : seat === to)) m.send(out);
    }
  }

  async webSocketClose(ws: WebSocket, code: number, reason: string) {
    await this.leave(ws);
    try {
      ws.close(code, reason);
    } catch {
      // 이미 닫힘
    }
  }

  async webSocketError(ws: WebSocket) {
    await this.leave(ws);
  }

  private async leave(ws: WebSocket) {
    const tag = tagOf(ws);
    if (this.gone.has(ws) || tag.out) return;
    this.gone.add(ws);
    try {
      ws.serializeAttachment({ ...tag, out: true } satisfies Tag);
    } catch {
      // 이미 닫힘: 방도 곧 놓는다
    }
    const seat = tag.seat;
    await this.leaveVillage(tag);
    const rest = this.members();
    const host = this.host(rest);
    for (const m of rest) send(m, { t: "peer-leave", seat, host });
  }

  // ---------- 마을 ----------
  /** 마을 심판 (잠들었다 깼으면 다시 만든다) */
  private ensureVillage(): Promise<Village> {
    if (this.village) return Promise.resolve(this.village);
    this.loading ??= (async () => {
      const owner = await this.ctx.storage.get<string>("owner");
      const data: VillageData = owner
        ? await this.player(owner).village()
        : { seed: crypto.getRandomValues(new Uint32Array(1))[0], born: Date.now() };
      const caught = new Map(await this.ctx.storage.get<[string, number][]>("caught") ?? []);
      // 새 섬(2026-12)부터 "decos2": 예전 섬 자리에 놓인 "decos" 는 읽지 않고 그대로 남겨 둔다 (되돌릴 수 있게)
      const v = createVillage(data, caught, loadDecos(await this.ctx.storage.get("decos2")), loadSnow(await this.ctx.storage.get("snow")));
      this.village = v;
      this.mailAt = -Infinity;
      // 잊은 마을: 들어와 있던 사람들은 다시 들어와 달라 (처음이면 아무도 마을에 없어서 무시된다)
      for (const m of this.members()) send(m, { t: "world", data: { k: "rejoin" } });
      return v;
    })();
    return this.loading;
  }

  private async world(ws: WebSocket, tag: Tag, m: WorldIn) {
    if (!m || typeof m !== "object" || tag.seat < 0) return;
    const v = await this.ensureVillage();
    // 기다리는 사이 내보내졌으면(다른 곳에서 열림) 받지 않는다
    if (this.gone.has(ws)) return;
    if (m.k === "leave") return this.leaveVillage(tag);
    if (!v.has(tag.seat)) {
      await this.joinVillage(ws, tag, v, m.k === "join" ? m : null);
      if (!v.has(tag.seat)) return;
      if (m.k === "join") return this.sendSpots(v);
    } else if (m.k === "join") return;
    if (m.k === "nick") return this.nick(ws, tag, v, m.name);
    if (m.k === "mail") {
      // 막 깨어난 방은 전체 우편을 아직 모른다: 받아 온 뒤에 심판한다 (안 그러면 있는 우편을 없다고 거절한다)
      await this.askMail(v, MAIL_FRESH);
      if (this.gone.has(ws) || !v.has(tag.seat)) return;
    }
    const had = m.k === "mail" ? new Set(this.mailDone(v, tag.seat)) : null;
    this.dispatch(v.take(tag.seat, m, Date.now()), tag.seat);
    if (had) for (const id of this.mailDone(v, tag.seat)) if (!had.has(id)) this.claims.push({ id, pid: tag.pid, at: Date.now() });
    this.keepPos(ws, v);
    if (m.k !== "me") this.keepRides(v);
    this.scheduleFlush();
    void this.askMail(v, MAIL_FRESH);
    await this.sendSpots(v);
  }

  /**
   * 닉네임 정하기·바꾸기: 규칙은 마을 심판이 보고, 남과 겹치는지는 이름 목록(Nick, 이름마다 하나)에 묻는다.
   * 바꿨으면 저장을 바로 쓴 뒤에 예전 이름을 놓는다 (저장이 예전 이름인 채로 남이 그 이름을 잡는 일이 없게)
   */
  private async nick(ws: WebSocket, tag: Tag, v: Village, raw: unknown) {
    if (this.naming.has(tag.seat)) return;
    const want = v.nickWant(tag.seat, raw, Date.now());
    if (Array.isArray(want)) return this.dispatch(want, tag.seat);
    this.naming.add(tag.seat);
    try {
      let free: boolean | null = null;
      try {
        free = await this.nicks(want.key).claim(tag.pid);
      } catch {
        // 잠깐 오류: 다시 누르게
      }
      if (this.gone.has(ws)) return;
      if (!free) return send(ws, { t: "world", data: { k: "no", why: free === false ? "taken" : "bad", key: "nick" } });
      this.dispatch(v.nickSet(tag.seat, want.name), tag.seat);
      this.scheduleFlush();
      if (want.old && want.old !== want.key && (await this.storeSave(tag.seat))) await this.nicks(want.old).release(tag.pid).catch(() => {});
    } finally {
      this.naming.delete(tag.seat);
    }
  }

  /** 전체 우편을 물은 지 gap 이 지났으면 우편국에 다시 물어 바뀐 것을 알린다. 이미 묻는 중이면 그 답을 같이 기다린다 */
  private askMail(v: Village, gap: number): Promise<void> {
    const now = Date.now();
    if (now - this.mailAt >= gap) {
      this.mailAt = now;
      this.asking = this.fetchMail(v, now);
    }
    return this.asking;
  }

  private async fetchMail(v: Village, now: number): Promise<void> {
    try {
      const list = await this.env.MAILS.get(this.env.MAILS.idFromName(MAIL_OFFICE)).list();
      if (this.village === v) this.dispatch(v.mailAll(list, Date.now()), -1);
    } catch {
      // 잠깐 오류: MAIL_JOIN 뒤에 다시
      this.mailAt = now - MAIL_FRESH + MAIL_JOIN;
    }
  }

  /** Player 가 부른다: 이 권리(lease)로 맡은 사람에게만 온 우편이 바뀌었다 */
  async mailed(lease: string, list: Letter[]): Promise<void> {
    // 방이 잠들어 있었으면 깨우기만: 사람마다 다시 들어오면서(rejoin) 우편을 받는다
    if (!this.village) {
      if (this.members().length) await this.ensureVillage();
      return;
    }
    const seat = [...this.leases].find(([, l]) => l.lease === lease)?.[0];
    if (seat !== undefined) this.dispatch(this.village.mailMine(seat, list, Date.now()), seat);
  }

  /** 이 사람이 받은 우편 번호들 */
  private mailDone = (v: Village, seat: number) => Object.keys(v.saveOf(seat)?.mail ?? {});

  private nicks(key: string) {
    return this.env.NICKS.get(this.env.NICKS.idFromName(key));
  }

  private spotKey(): Promise<CryptoKey> {
    this.spotKeyLoad ??= spotKey(this.ctx.storage).catch((e) => {
      this.spotKeyLoad = null;
      throw e;
    });
    return this.spotKeyLoad;
  }

  /**
   * 자리 쪽지 주기: 움직인 사람에게 SPOT_GAP 마다 한 번까지 (배는 키 잡은 사람이 몰아도 탄 사람 모두 바뀐다).
   * 탄 배·띄운 배 자체가 바뀌면(타기·내리기·띄우기·주인) 바로: 쪽지가 예전 배로 남으면 돌아올 때 배에 못 탄다.
   * 기기에만 두니 저장소 쓰기가 없다
   */
  private async sendSpots(v: Village) {
    const now = Date.now();
    const room = this.ctx.id.toString();
    for (const m of this.members()) {
      const seat = tagOf(m).seat;
      const p = v.posOf(seat);
      if (!p) continue;
      const ride = v.rideOf(seat);
      const key = JSON.stringify([p.x, p.y, ride]);
      const which = JSON.stringify(ride && [ride.id, ride.owner, ride.helm, ride.riders]);
      const last = this.spotSent.get(m);
      if (last && last.ride === which && now - last.at < (last.key === key ? SPOT_REFRESH : SPOT_GAP)) continue;
      this.spotSent.set(m, { at: now, key, ride: which });
      const spot: Spot = { r: room, a: now, s: seat, x: p.x, y: p.y, b: ride };
      try {
        m.send(JSON.stringify({ t: "world", data: { k: "spot", t: await makeSpot(await this.spotKey(), spot) } } satisfies ServerMsg));
      } catch {
        // 닫히는 중 · 열쇠를 못 읽음 (다음에 다시)
      }
    }
  }

  /** 저장을 불러 와 마을에 넣는다 (같은 자리가 겹쳐 와도 한 번만). back: 다시 들어오며 보여 준 자리 쪽지 */
  private joinVillage(ws: WebSocket, tag: Tag, v: Village, back: Back | null): Promise<void> {
    let p = this.joining.get(tag.seat);
    if (!p) {
      p = (async () => {
        if (!tag.pid) return;
        // 이 연결이 기억한 자리가 없으면(새로 들어옴) 쪽지 자리로: 1분 안에 끊겼던 것만 기기가 보여 준다
        const spot = tag.x === undefined && back?.spot !== undefined ? await readSpot(await this.spotKey(), back.spot, this.ctx.id.toString(), Date.now()).catch(() => null) : null;
        // 쓰기 권리를 열기 전에 적어 둔다: 여는 사이에 다른 곳이 이 사람을 열어 release 가 와도 이 자리를 찾아 내보낸다
        const lease = crypto.randomUUID();
        this.leases.set(tag.seat, { pid: tag.pid, lease });
        const r = await this.player(tag.pid).open(tag.key, this.ctx.id.toString(), lease);
        if (!r || r === "banned") {
          this.leases.delete(tag.seat);
          return r ? this.kick(ws, 4004, r) : this.kick(ws, 4001, "auth");
        }
        // 배에 탄 채 나간 기록 (여는 사이 같은 사람의 예전 연결이 나가며 적었을 수 있어 연 뒤에 본다). 새로 들어올 때 한 번 꺼낸다
        const away = tag.x === undefined ? await this.takeAway(tag.pid) : null;
        if (this.gone.has(ws) || this.leases.get(tag.seat)?.lease !== lease) return;
        const save = r.save ? loadedSave(JSON.parse(r.save)) : freshSave();
        const now = Date.now();
        if (away) {
          // 1분 안에 돌아옴: 나갈 때 방이 적어 둔 자리·배가 가장 정확하다 (기기의 쪽지는 그보다 앞선 것일 수 있다)
          this.dispatch(v.join(tag.seat, save, r.fresh, now, { x: away.x, y: away.y }, away.b, null, away.s), tag.seat);
        } else if (spot) {
          // 배포처럼 방이 못 적고 끊겼으면 쪽지로. 찌는 기기가 잊었으니 다시 던진다. 배는 그때 자리 번호로 기억한다
          const c = claimed(spot, back?.at, back?.boat);
          this.dispatch(v.join(tag.seat, save, r.fresh, now, c.at, c.ride, null, spot.s), tag.seat);
        } else {
          const at: Vec | null = tag.x !== undefined && tag.y !== undefined ? { x: tag.x, y: tag.y } : null;
          this.dispatch(v.join(tag.seat, save, r.fresh, now, at, this.ownerless(tag.ride, tag.seat, now), tag.cast, undefined, tag.left), tag.seat);
        }
        this.keepRides(v);
        // 우편: 이 사람 것은 바로, 전체 우편은 물어보고 바뀌었으면 (기다리지 않는다: 늦거나 못 받아도 들어오는 것은 그대로)
        this.dispatch(v.mailMine(tag.seat, r.mail, now), tag.seat);
        void this.askMail(v, MAIL_JOIN);
      })().finally(() => this.joining.delete(tag.seat));
      this.joining.set(tag.seat, p);
    }
    return p;
  }

  /**
   * 받아 준 위치와 물에 있는 찌를 소켓에 붙여 둔다 (바뀌었을 때만): 오래 가만히 있어 서버가 잠들었다 깨도
   * 그 자리에서 다시 들어오고, 찌를 놓은 때도 그대로라 조용한 입질·찌 곁에 남은 물고기를 받아 준다
   * (저장소 쓰기가 아니라 소켓에 딸린 것)
   */
  private keepPos(ws: WebSocket, v: Village) {
    const tag = tagOf(ws);
    const p = v.posOf(tag.seat);
    const cast = v.castOf(tag.seat);
    const moved = !!p && (p.x !== tag.x || p.y !== tag.y);
    const recast = JSON.stringify(cast) !== JSON.stringify(tag.cast ?? null);
    if (moved || recast) ws.serializeAttachment({ ...tag, ...(p && { x: p.x, y: p.y }), cast } satisfies Tag);
  }

  /**
   * 탄 배를 소켓에 붙여 둔다 (배가 바뀐 사람만): 서버가 잠들었다 깨도 배와 탄 자리가 그대로 돌아온다.
   * 한 사람 일로 같은 배 사람 모두가 바뀌니 마을 사람 모두 본다 (20명까지, 저장소 쓰기 아님).
   * 배가 움직이면 탄 사람 자리도 움직이니 자리도 같이 붙인다: 깨어날 때 자리와 배로 갑판 어디에 섰는지 되찾는다
   */
  private keepRides(v: Village) {
    for (const m of this.members()) {
      const tag = tagOf(m);
      if (!v.has(tag.seat)) continue;
      const ride = v.rideOf(tag.seat);
      const left = v.leftOf(tag.seat);
      if (JSON.stringify([ride, left]) !== JSON.stringify([tag.ride ?? null, tag.left ?? null])) m.serializeAttachment({ ...tag, ...v.posOf(tag.seat), ride, left } satisfies Tag);
    }
  }

  private async leaveVillage(tag: Tag) {
    const seat = tag.seat;
    const v = this.village;
    if (!v?.has(seat)) {
      // 여는 중에 나갔으면 권리만 버린다 (마을엔 아직 없음). 서버가 잠든 사이 나갔으면 마을은 몰라도 소켓에 붙여 둔 배를 적어 둔다
      this.leases.delete(seat);
      if (!v && tag.ride) await this.noteAway(tag.pid, seat, tag.ride, tag.x !== undefined && tag.y !== undefined ? { x: tag.x, y: tag.y } : null);
      return;
    }
    v.goingOut(seat, Date.now());
    await this.storeSave(seat);
    this.leases.delete(seat);
    const ride = v.rideOf(seat);
    const at = v.posOf(seat);
    this.dispatch(v.leave(seat, Date.now()), seat);
    this.keepRides(v);
    await this.noteAway(tag.pid, seat, ride, at);
  }

  /**
   * 서버가 잠들었다 깨서 되살리는 배의 주인이 그사이 나갔으면 (그 자리에 같은 배를 붙인 연결이 없으면) 주인이 나간 배로:
   * 손님만 다시 타고, 1분 안에 주인이 돌아오지 않으면 구명보트로
   */
  private ownerless(ride: Boat | null | undefined, seat: number, now: number): Boat | null | undefined {
    if (!ride || ride.owner < 0 || ride.owner === seat) return ride;
    const here = this.members().some((m) => {
      const t = tagOf(m);
      return t.seat === ride.owner && (t.ride?.id === ride.id || t.left?.id === ride.id);
    });
    return here ? ride : { ...ride, owner: -1, was: ride.owner, away: ride.away ?? now };
  }

  private awayList(): Promise<Map<string, Away>> {
    this.awaysLoad ??= this.ctx.storage.get<[string, Away][]>("aways").then((v) => new Map(v ?? [])).catch((e) => {
      this.awaysLoad = null;
      throw e;
    });
    return this.awaysLoad;
  }

  /** 나간 사람의 배·자리를 적어 둔다 (배가 없으면 예전 기록만 지운다). 바뀌었을 때만 쓴다 */
  private async noteAway(pid: string, seat: number, ride: Boat | null, at: Vec | null) {
    if (!pid) return;
    const list = await this.awayList();
    const now = Date.now();
    let changed = false;
    for (const [k, w] of list) {
      if (now - w.a > BOAT_WAIT) changed = list.delete(k) || changed;
    }
    if (ride && at) {
      list.delete(pid);
      list.set(pid, { s: seat, a: now, x: at.x, y: at.y, b: ride });
      while (list.size > AWAY_MAX) list.delete(list.keys().next().value!);
      changed = true;
    } else changed = list.delete(pid) || changed;
    if (changed) await this.ctx.storage.put("aways", [...list]);
  }

  /** 돌아온 사람의 기록을 꺼낸다 (있으면 지운다, BOAT_WAIT 안인 것만 돌려준다) */
  private async takeAway(pid: string): Promise<Away | null> {
    if (!pid) return null;
    const list = await this.awayList();
    const w = list.get(pid);
    if (!w) return null;
    list.delete(pid);
    await this.ctx.storage.put("aways", [...list]);
    return Date.now() - w.a <= BOAT_WAIT ? w : null;
  }

  /** 마을에 있는 사람에게만 보낸다 (others: from 빼고) */
  private dispatch(outs: Out[], from: number) {
    const v = this.village;
    if (!v || !outs.length) return;
    const members = this.members();
    for (const o of outs) {
      const text = JSON.stringify({ t: "world", data: o.m } satisfies ServerMsg);
      for (const m of members) {
        const seat = tagOf(m).seat;
        if (!v.has(seat) || (typeof o.to === "number" ? seat !== o.to : o.to === "others" && seat === from)) continue;
        try {
          m.send(text);
        } catch {
          // 닫히는 중
        }
      }
    }
  }

  // ---------- 저장: 바뀐 것만 모았다가 ----------
  private scheduleFlush() {
    this.flushTimer ??= setTimeout(() => {
      this.flushTimer = null;
      void this.flush();
    }, FLUSH_MS);
  }

  private async flush() {
    const v = this.village;
    if (!v) return;
    // 사람 저장 먼저 (가방이 먼저 써져야 맵만 앞서 써져서 물건이 복사되는 일이 없다)
    for (const seat of v.takeDirty()) {
      // 못 썼으면(잠깐 오류) 다음 저장 때 다시. 다른 사람·맵 저장은 계속한다
      if (!(await this.storeSave(seat))) v.markDirty(seat);
    }
    const caught = v.takeCaught();
    if (caught) await this.ctx.storage.put("caught", caught);
    const decos = v.takeDecos();
    if (decos) await this.ctx.storage.put("decos2", decos);
    const snow = v.takeSnow();
    if (snow) await this.ctx.storage.put("snow", snow);
    await this.tellClaims();
  }

  /** 받은 우편을 우편국에 모아서 알린다 (운영자가 보는 받은 사람 수, 못 알리면 다음 저장 때 다시) */
  private async tellClaims() {
    if (!this.claims.length) return;
    const list = this.claims;
    this.claims = [];
    try {
      await this.env.MAILS.get(this.env.MAILS.idFromName(MAIL_OFFICE)).claimed(list);
    } catch {
      this.claims = [...list, ...this.claims].slice(-CLAIMS_MAX);
    }
  }

  /** Player 가 부른다 (운영자): 이 사람이 지금 이 방에 있나 */
  async here(pid: string): Promise<boolean> {
    await this.prune();
    return this.members().some((m) => tagOf(m).pid === pid);
  }

  /** Player 가 부른다 (운영자): 이 사람을 내보내고 남은 저장을 지금 쓴다 */
  async out(pid: string, code: number, reason: string): Promise<void> {
    const mine = this.members().filter((m) => tagOf(m).pid === pid);
    for (const m of mine) await this.kick(m, code, reason);
    if (mine.length) await this.flush();
  }

  /**
   * Player 가 부른다: 이 권리(lease)로 맡은 사람을 다른 곳(다른 방·이 방의 다른 탭)에서 열려 한다.
   * 남은 저장을 지금 쓰고 그 사람을 내보낸다 → 새 곳은 마지막 저장을 받는다
   */
  async release(lease: string): Promise<void> {
    let found = false;
    for (const m of this.members()) {
      if (this.leases.get(tagOf(m).seat)?.lease !== lease) continue;
      found = true;
      await this.kick(m, 4002, "elsewhere");
    }
    if (found) await this.flush();
  }

  /** 한 사람 저장 쓰기 (false: 잠깐 오류로 못 씀). 다른 곳에서 이 사람을 열었으면(새 탭) 여기선 내보낸다 */
  private async storeSave(seat: number): Promise<boolean> {
    const v = this.village;
    const lease = this.leases.get(seat);
    const save = v?.saveOf(seat);
    if (!v || !lease || !save) return true;
    let ok: boolean;
    try {
      ok = await this.player(lease.pid).store(lease.lease, JSON.stringify(save));
    } catch {
      return false;
    }
    if (ok) return true;
    this.leases.delete(seat);
    for (const m of this.members()) if (tagOf(m).seat === seat) await this.kick(m, 4002, "elsewhere");
    return true;
  }
}
