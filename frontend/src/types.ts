export type VoteValue = 0 | 0.5 | 1 | 2 | 3 | 5 | 8 | 13 | 21 | "?" | "☕";
export const CARD_VALUES: VoteValue[] = [0, 0.5, 1, 2, 3, 5, 8, 13, 21, "?", "☕"];

export type PlayerView = {
  id: string;
  name: string;
  vote: null | VoteValue;
  connected: boolean;
};

export type ServerMessage = {
  type: "STATE_UPDATE";
  players: PlayerView[];
  flipped: boolean;
  flipCount: number;
};

export type ClientMessage =
  | { type: "JOIN" }
  | { type: "VOTE"; value: VoteValue }
  | { type: "FLIP" }
  | { type: "RESET" };
