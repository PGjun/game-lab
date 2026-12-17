import { DurableObject } from "cloudflare:workers";
import { freshSave, loadedSave } from "@party/fish/economy";
import { loadDecos } from "@party/fish/decos";
import type { Vec, WorldIn } from "@party/fish/types";
import { createVillage, type Cast, type Out, type Village, type VillageData } from "@party/fish/village";
import { ROOM_SIZE, type ClientMsg, type ServerMsg } from "@party/net/protocol";
import type { Env } from "./index";
import { MAX_MSG, newBucket, spend, type Bucket } from "./limit";
import { claimed, makeSpot, readSpot, SPOT_GAP, SPOT_REFRESH, spotKey, type Spot } from "./spot";

type Boat = NonNullable<ReturnType<Village["rideOf"]>>;
const send = (ws: WebSocket, msg: ServerMsg) => ws.send(JSON.stringify(msg));
/** 소켓마다 붙여 둔 것 (잠들었다 깨도 남는다): 자리, 들어온 때, 사람 id·열쇠, 마을의 마지막 위치, 타고 있던 배, 물에 있던 찌 */
type Tag = { seat: number; at: number; pid: string; key: string; x?: number; y?: number; ride?: Boat | null; cast?: Cast | null };
const tagOf = (ws: WebSocket) => (ws.deserializeAttachment() as Tag | null) ?? { seat: -1, at: Infinity, pid: "", key: "" };
export const ID_RE = /^[0-9a-f-]{36}$/;
export const KEY_RE = /^[0-9a-f]{32,64}$/;
/** 바뀐 저장은 이만큼 모았다가 한 번에 쓴다 (ms). 그동안은 서버가 잠들지 않아 잃어버리지 않는다 */
const FLUSH_MS = 3000;
/** 다시 들어올 때 기기가 보여 주는 자리 쪽지와 지금 자리 (WorldIn join) */
type Back = { spot?: unknown; at?: unknown; boat?: unknown };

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
  private spotSent = new WeakMap<WebSocket, { at: number; key: string }>();
  /** 닉네임을 이름 목록에 묻는 중인 자리 (두 번 눌러도 이름을 하나만 잡게) */
  private naming = new Set<number>();

  private members() {
    return this.ctx.getWebSockets().filter((m) => !this.gone.has(m));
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
    const members = this.members();
    const owned = (await this.ctx.storage.get<string>("owner")) !== undefined;
    // 접속 인원만 묻기 (없는 방이면 -1)
    if (mode === "count") return Response.json({ n: owned ? members.length : -1 });
    if (!ID_RE.test(pid) || !KEY_RE.test(key)) return new Response(null, { status: 400 });

    // 이미 주인이 있는 번호는 새 방으로 쓰지 않는다 (남의 마을을 덮지 않게)
    if (mode === "create" && (members.length > 0 || owned)) return new Response(null, { status: 409 });

    const [client, server] = Object.values(new WebSocketPair());
    if (mode === "join" && (!owned || members.length >= ROOM_SIZE)) {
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
    if (verdict === "kick") return ws.close(1008, "flood");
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
    if (this.gone.has(ws)) return;
    this.gone.add(ws);
    const seat = tagOf(ws).seat;
    await this.leaveVillage(seat);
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
      const v = createVillage(data, caught, loadDecos(await this.ctx.storage.get("decos")));
      this.village = v;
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
    if (m.k === "leave") return this.leaveVillage(tag.seat);
    if (!v.has(tag.seat)) {
      await this.joinVillage(ws, tag, v, m.k === "join" ? m : null);
      if (!v.has(tag.seat)) return;
      if (m.k === "join") return this.sendSpots(v);
    } else if (m.k === "join") return;
    if (m.k === "nick") return this.nick(ws, tag, v, m.name);
    this.dispatch(v.take(tag.seat, m, Date.now()), tag.seat);
    this.keepPos(ws, v);
    if (m.k !== "me") this.keepRides(v);
    this.scheduleFlush();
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
   * 자리 쪽지 주기: 움직였거나 탄 배가 바뀐 사람에게 SPOT_GAP 마다 한 번까지 (배는 키 잡은 사람이 몰아도 탄 사람 모두 바뀐다).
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
      const last = this.spotSent.get(m);
      if (last && now - last.at < (last.key === key ? SPOT_REFRESH : SPOT_GAP)) continue;
      this.spotSent.set(m, { at: now, key });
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
        if (!r) {
          this.leases.delete(tag.seat);
          return ws.close(4001, "auth");
        }
        if (this.gone.has(ws) || this.leases.get(tag.seat)?.lease !== lease) return;
        const save = r.save ? loadedSave(JSON.parse(r.save)) : freshSave();
        const now = Date.now();
        if (spot) {
          // 찌는 기기가 잊었으니 다시 던진다. 배는 그때 자리 번호로 기억한다
          const c = claimed(spot, back?.at, back?.boat);
          this.dispatch(v.join(tag.seat, save, r.fresh, now, c.at, c.ride, null, spot.s), tag.seat);
        } else {
          const at: Vec | null = tag.x !== undefined && tag.y !== undefined ? { x: tag.x, y: tag.y } : null;
          this.dispatch(v.join(tag.seat, save, r.fresh, now, at, tag.ride, tag.cast), tag.seat);
        }
        this.keepRides(v);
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
   * 한 사람 일로 같은 배 사람 모두가 바뀌니 마을 사람 모두 본다 (8명까지, 저장소 쓰기 아님)
   */
  private keepRides(v: Village) {
    for (const m of this.members()) {
      const tag = tagOf(m);
      if (!v.has(tag.seat)) continue;
      const ride = v.rideOf(tag.seat);
      if (JSON.stringify(ride) !== JSON.stringify(tag.ride ?? null)) m.serializeAttachment({ ...tag, ride } satisfies Tag);
    }
  }

  private async leaveVillage(seat: number) {
    const v = this.village;
    if (!v?.has(seat)) {
      // 여는 중에 나갔으면 권리만 버린다 (마을엔 아직 없음)
      this.leases.delete(seat);
      return;
    }
    await this.storeSave(seat);
    this.leases.delete(seat);
    this.dispatch(v.leave(seat), seat);
    this.keepRides(v);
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
    if (decos) await this.ctx.storage.put("decos", decos);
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
      await this.leave(m);
      m.close(4002, "elsewhere");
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
    for (const m of this.members()) if (tagOf(m).seat === seat) m.close(4002, "elsewhere");
    return true;
  }
}
