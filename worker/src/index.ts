import { PokerRoom } from "./PokerRoom";
export { PokerRoom };

export interface Env {
  POKER_ROOM: DurableObjectNamespace;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const pathParts = url.pathname.split("/").filter(Boolean);

    // Handle CORS preflight
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }

    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
    };

    if (pathParts[0] === "api") {
      const statsId = env.POKER_ROOM.idFromName("__global_stats__");
      const statsStub = env.POKER_ROOM.get(statsId);

      if (pathParts[1] === "stats" && request.method === "GET") {
        const res = await statsStub.fetch(new Request("http://internal/stats"));
        return new Response(res.body, { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
    }

    if (pathParts[0] === "ws" && pathParts[1]) {
      const roomId = pathParts[1];
      const name = url.searchParams.get("name");
      const playerId = url.searchParams.get("playerId");

      if (!name || !playerId) {
        return new Response("Missing name or playerId", { status: 400 });
      }

      const id = env.POKER_ROOM.idFromName(roomId);
      const stub = env.POKER_ROOM.get(id);
      return stub.fetch(request);
    }

    return new Response("Not found", { status: 404 });
  },
};
