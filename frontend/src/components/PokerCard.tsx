import { VoteValue } from "../types";

type Props = { value: VoteValue; flipped: boolean };

export function PokerCard({ value, flipped }: Props) {
  return (
    <div className="card-wrapper">
      <div className={`card-inner${flipped ? " flipped" : ""}`}>
        <div className="card-face card-front">{String(value)}</div>
        <div className="card-face card-back" />
      </div>
    </div>
  );
}
