export type VoteValue = 0 | 0.5 | 1 | 2 | 3 | 5 | 8 | 13 | 21 | "?" | "☕";

export const VALID_VOTES: VoteValue[] = [0, 0.5, 1, 2, 3, 5, 8, 13, 21, "?", "☕"];

export type Player = {
  id: string;
  name: string;
  vote: VoteValue | null;
  connected: boolean;
};

export type PlayerView = {
  id: string;
  name: string;
  vote: null | VoteValue;
  connected: boolean;
};

export type ClientMessage =
  | { type: "JOIN" }
  | { type: "VOTE"; value: VoteValue }
  | { type: "FLIP" }
  | { type: "RESET" };

export type ServerMessage = {
  type: "STATE_UPDATE";
  players: PlayerView[];
  flipped: boolean;
  flipCount: number;
};

export function maskPlayer(player: Player, flipped: boolean): PlayerView {
  return {
    id: player.id,
    name: player.name,
    vote: flipped ? player.vote : player.vote,
    connected: player.connected,
  };
}

export function buildStateUpdate(
  players: Map<string, Player>,
  flipped: boolean,
  flipCount: number
): ServerMessage {
  return {
    type: "STATE_UPDATE",
    players: Array.from(players.values()).map((p) => maskPlayer(p, flipped)),
    flipped,
    flipCount,
  };
}
