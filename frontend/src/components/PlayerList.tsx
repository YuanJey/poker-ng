import { PlayerView } from "../types";

type Props = { players: PlayerView[]; flipped: boolean };

function voteDisplay(vote: PlayerView["vote"], flipped: boolean): string {
  if (!flipped) return "🚀";
  if (vote === null) return "—";
  return String(vote);
}

export function PlayerList({ players, flipped }: Props) {
  return (
    <div className="flex gap-4 flex-wrap justify-center">
      {players.map((player) => {
        const hasVoted = player.vote !== null;
        const showBack = !flipped;
        return (
          <div
            key={player.id}
            className="flex flex-col items-center gap-2"
          >
            <div 
              className={`w-[80px] h-[112px] sm:w-[100px] sm:h-[140px] md:w-[120px] md:h-[168px] rounded-xl flex items-center justify-center font-bold transition-all duration-300 ease-in-out ${
                hasVoted 
                  ? `border opacity-100 ${showBack ? "bg-white/10 backdrop-blur-md border-white-400/30 shadow-[0_0_15px_rgba(0, 0, 0, 0.3)] text-3xl sm:text-4xl md:text-[2.8rem] text-white" : "bg-white/20 backdrop-blur-md border-white/40 shadow-lg text-3xl sm:text-4xl md:text-[2.8rem] text-white drop-shadow-md"}` 
                  : "border-2 border-white/60 opacity-40 bg-white/10 backdrop-blur-md text-2xl sm:text-3xl md:text-[2.2rem] text-white/70 shadow-none"
              }`}
            >
              {voteDisplay(player.vote, flipped)}
            </div>
            <span className="text-base text-white font-medium drop-shadow-sm">{player.name}</span>
          </div>
        );
      })}
    </div>
  );
}
