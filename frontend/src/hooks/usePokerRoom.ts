import { useState, useEffect, useRef, useCallback } from "react";
import { ServerMessage, ClientMessage, VoteValue } from "../types";

export type RoomState = {
  players: ServerMessage["players"];
  flipped: boolean;
  flipCount: number;
};

type Options = { roomId: string; name: string; playerId: string };

export type UsePokerRoomReturn = {
  state: RoomState | null;
  connected: boolean;
  vote: (value: VoteValue) => void;
  flip: () => void;
  reset: () => void;
};

function buildWsUrl(roomId: string, name: string, playerId: string): string {
  const base = (import.meta as any).env?.VITE_WS_URL
    ?? `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}`;
  return `${base}/ws/${roomId}?name=${encodeURIComponent(name)}&playerId=${encodeURIComponent(playerId)}`;
}

export function usePokerRoom({ roomId, name, playerId }: Options): UsePokerRoomReturn {
  const [state, setState] = useState<RoomState | null>(null);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unmountedRef = useRef(false);

  const send = useCallback((msg: ClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const connect = useCallback(() => {
    if (unmountedRef.current || !name) return;
    const ws = new WebSocket(buildWsUrl(roomId, name, playerId));
    wsRef.current = ws;

    ws.onopen = () => {
      retryCountRef.current = 0;
      setConnected(true);
      ws.send(JSON.stringify({ type: "JOIN" }));
    };

    ws.onmessage = (e: MessageEvent) => {
      const msg = JSON.parse(e.data as string) as ServerMessage;
      if (msg.type === "STATE_UPDATE") {
        setState({ players: msg.players, flipped: msg.flipped, flipCount: msg.flipCount });
      }
    };

    ws.onclose = () => {
      setConnected(false);
      if (unmountedRef.current) return;
      if (retryCountRef.current >= 5) return;
      const delay = Math.pow(2, retryCountRef.current) * 1000;
      retryCountRef.current += 1;
      retryTimerRef.current = setTimeout(connect, delay);
    };

    ws.onerror = () => { ws.close(); };
  }, [roomId, name, playerId]);

  useEffect(() => {
    unmountedRef.current = false;
    connect();
    return () => {
      unmountedRef.current = true;
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      wsRef.current?.close();
    };
  }, [connect]);

  return {
    state,
    connected,
    vote: useCallback((value: VoteValue) => send({ type: "VOTE", value }), [send]),
    flip: useCallback(() => send({ type: "FLIP" }), [send]),
    reset: useCallback(() => send({ type: "RESET" }), [send]),
  };
}
