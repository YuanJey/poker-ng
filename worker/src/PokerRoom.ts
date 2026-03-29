import { VALID_VOTES, Player, ClientMessage, buildStateUpdate, VoteValue } from "./types";

export class PokerRoom implements DurableObject {
  private players: Map<string, Player> = new Map();
  private flipped = false;
  private flipCount = 0;

  constructor(private ctx: DurableObjectState, private env: unknown) {
    this.ctx.blockConcurrencyWhile(async () => {
      this.flipped = (await this.ctx.storage.get<boolean>("flipped")) || false;
      this.flipCount = (await this.ctx.storage.get<number>("flipCount")) || 0;
      const storedPlayers = await this.ctx.storage.get<Record<string, Player>>("players");
      if (storedPlayers) {
        this.players = new Map(Object.entries(storedPlayers));
      }

      // Update connected status based on active websockets
      for (const player of this.players.values()) {
        player.connected = false;
      }
      for (const ws of this.ctx.getWebSockets()) {
        const tags = this.ctx.getTags(ws);
        const playerId = tags[0];
        if (playerId) {
          const player = this.players.get(playerId);
          if (player) player.connected = true;
        }
      }
      for (const [id, player] of this.players.entries()) {
        if (!player.connected) {
          this.players.delete(id);
        }
      }
    });
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/stats") {
      const totalFlips = (await this.ctx.storage.get<number>("totalFlips")) || 0;
      return new Response(JSON.stringify({ totalFlips }), {
        headers: { "Content-Type": "application/json" }
      });
    }

    if (url.pathname === "/increment-flip" && request.method === "POST") {
      let totalFlips = (await this.ctx.storage.get<number>("totalFlips")) || 0;
      totalFlips += 1;
      await this.ctx.storage.put("totalFlips", totalFlips);
      return new Response(JSON.stringify({ totalFlips }), {
        headers: { "Content-Type": "application/json" }
      });
    }

    const name = url.searchParams.get("name");
    const playerId = url.searchParams.get("playerId");

    if (!name || !playerId) {
      return new Response("Missing name or playerId", { status: 400 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair) as [WebSocket, WebSocket];

    this.ctx.acceptWebSocket(server, [playerId]);

    const existing = this.players.get(playerId);
    if (existing) {
      existing.connected = true;
      existing.name = name;
    } else {
      this.players.set(playerId, { id: playerId, name, vote: null, connected: true });
    }
    
    this.ctx.storage.put("players", Object.fromEntries(this.players));
    this.broadcast();

    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): void {
    const tags = this.ctx.getTags(ws);
    const playerId = tags[0];
    if (!playerId) return;

    let msg: ClientMessage;
    try {
      msg = JSON.parse(message as string) as ClientMessage;
    } catch {
      return;
    }

    switch (msg.type) {
      case "JOIN": {
        this.broadcast();
        break;
      }
      case "VOTE": {
        if (this.flipped) return;
        if (!(VALID_VOTES as unknown[]).includes(msg.value)) return;
        const player = this.players.get(playerId);
        if (player) {
          player.vote = msg.value as VoteValue;
          this.ctx.storage.put("players", Object.fromEntries(this.players));
          this.broadcast();
        }
        break;
      }
      case "FLIP": {
        if (this.flipped) return;
        this.flipped = true;
        this.flipCount += 1;
        this.ctx.storage.put("flipped", this.flipped);
        this.ctx.storage.put("flipCount", this.flipCount);
        this.broadcast();

        // Increment global flip count
        try {
          const statsId = (this.env as any).POKER_ROOM.idFromName("__global_stats__");
          const statsStub = (this.env as any).POKER_ROOM.get(statsId);
          this.ctx.waitUntil(statsStub.fetch(new Request("http://internal/increment-flip", { method: "POST" })));
        } catch (e) {
          console.error("Failed to increment global flip count", e);
        }

        break;
      }
      case "RESET": {
        this.flipped = false;
        for (const [id, player] of this.players.entries()) {
          if (!player.connected) {
            this.players.delete(id); // 清理掉已经断开连接的用户
          } else {
            player.vote = null;
          }
        }
        this.ctx.storage.put("flipped", this.flipped);
        this.ctx.storage.put("players", Object.fromEntries(this.players));
        this.broadcast();
        break;
      }
    }
  }

  webSocketClose(ws: WebSocket, _code: number, _reason: string, _wasClean: boolean): void {
    const tags = this.ctx.getTags(ws);
    const playerId = tags[0];
    if (!playerId) return;
    const player = this.players.get(playerId);
    if (player) {
      this.players.delete(playerId);
      this.ctx.storage.put("players", Object.fromEntries(this.players));
      this.broadcast();
    }
  }

  webSocketError(ws: WebSocket, _error: unknown): void {
    this.webSocketClose(ws, 1011, "error", false);
  }

  private broadcast(): void {
    const msg = JSON.stringify(buildStateUpdate(this.players, this.flipped, this.flipCount));
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(msg);
      } catch {
        // ignore closed
      }
    }
  }
}
