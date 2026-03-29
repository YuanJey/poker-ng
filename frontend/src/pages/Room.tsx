import { useParams, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { usePokerRoom } from "../hooks/usePokerRoom";
import { PlayerList } from "../components/PlayerList";
import { CardDeck } from "../components/CardDeck";
import { ResultPanel } from "../components/ResultPanel";
import { VoteValue } from "../types";

function getOrCreatePlayerId(): string {
  let id = localStorage.getItem("poker_player_id");
  if (!id) { id = crypto.randomUUID(); localStorage.setItem("poker_player_id", id); }
  return id;
}

export function Room() {
  const { roomId } = useParams<{ roomId: string }>();
  const location = useLocation();
  const stateName = (location.state as { name?: string } | null)?.name ?? "";
  const [name, setName] = useState(() => stateName || localStorage.getItem("poker_last_name") || "");
  const [isNameSet, setIsNameSet] = useState(!!name);
  const [tempName, setTempName] = useState(name);
  const playerId = getOrCreatePlayerId();

  const { state, connected, vote, flip, reset } = usePokerRoom({ roomId: roomId!, name: isNameSet ? name : "", playerId });
  const [selectedValue, setSelectedValue] = useState<VoteValue | null>(null);
  const [copied, setCopied] = useState(false);
  const [isHoveredUrl, setIsHoveredUrl] = useState(false);

  function handleCopyUrl() {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  useEffect(() => {
    const currentPlayer = state?.players.find(p => p.id === playerId);
    if (currentPlayer && currentPlayer.vote === null) {
      setSelectedValue(null);
    } else if (currentPlayer && currentPlayer.vote !== undefined) {
      setSelectedValue(currentPlayer.vote as VoteValue);
    }
  }, [state, playerId]);

  function handleVote(value: VoteValue) { setSelectedValue(value); vote(value); }
  function handleReset() { setSelectedValue(null); reset(); }

  function handleNameSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!tempName.trim()) return;
    const finalName = tempName.trim();
    localStorage.setItem("poker_last_name", finalName);
    setName(finalName);
    setIsNameSet(true);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[url('/agile_poker.jpg')] bg-cover bg-center text-slate-50 relative">
      <div className="absolute inset-0 bg-black/60 z-0" />
      <div className="relative z-10 flex flex-col flex-1">
      
      {state && (
        <div className="absolute top-4 right-4 sm:top-6 sm:right-8 bg-white/10 backdrop-blur-md px-3 py-2 sm:px-4 sm:py-2 rounded-full border border-white/20 text-sm sm:text-base text-white font-bold shadow-lg">
          Round: {state.flipCount}
        </div>
      )}

      <div className="w-[90%] sm:w-4/5 mx-auto flex justify-start sm:justify-center items-center sm:px-6 py-4 sm:py-6 bg-transparent">
        <div 
          onClick={handleCopyUrl}
          onMouseEnter={() => setIsHoveredUrl(true)}
          onMouseLeave={() => setIsHoveredUrl(false)}
          className="text-sm sm:text-lg font-bold text-slate-50 cursor-pointer flex items-center relative w-fit max-w-full bg-white/10 backdrop-blur-md px-3 sm:px-4 py-2 rounded-full border border-white/20"
        >
          <span className="max-w-[150px] sm:max-w-none truncate">{window.location.href}</span>
          <span className={`absolute left-1/2 -translate-x-1/2 top-full mt-2 sm:left-full sm:translate-x-0 sm:top-auto sm:mt-0 sm:ml-3 text-xs sm:text-sm text-white font-normal bg-blue-500 px-2 py-1 rounded-md whitespace-nowrap pointer-events-none transition-opacity duration-200 ${isHoveredUrl || copied ? 'opacity-100' : 'opacity-0'}`}>
            {copied ? "Copied!" : "Copy URL to invite others"}
          </span>
        </div>
      </div>

      {!isNameSet && (
        <div className="w-[90%] sm:w-4/5 mx-auto mt-16 sm:mt-32 px-2 sm:px-6 pb-4 flex items-center justify-center">
          <form onSubmit={handleNameSubmit} className="flex flex-col sm:flex-row items-center gap-3 bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/20 shadow-xl">
            <input
              type="text" placeholder="Your Name" value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              className="px-4 py-2.5 border-none border-b border-white/30 bg-transparent text-white placeholder-white/50 text-base outline-none w-full sm:w-[200px]"
              autoFocus
            />
            <button type="submit"
              className="w-full sm:w-auto px-6 py-2.5 rounded-lg border-none bg-gradient-to-br from-blue-500 to-blue-600 hover:scale-95 text-white text-base cursor-pointer font-semibold shadow-[0_4px_6px_-1px_rgba(59,130,246,0.4),0_2px_4px_-1px_rgba(59,130,246,0.2)] transition-all duration-100"
            >
              Join
            </button>
          </form>
        </div>
      )}

      <div className={`flex-1 flex flex-col ${!isNameSet ? 'pointer-events-none opacity-60' : 'pointer-events-auto opacity-100'}`}>
        <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-8 w-full max-w-6xl mx-auto">
          <div className="bg-white/43 backdrop-blur-sm border border-white/20 rounded-3xl p-6 sm:p-12 w-full min-h-[400px] flex flex-col items-center justify-center gap-10 shadow-2xl">
            {state ? (
              <>
                <PlayerList players={state.players} flipped={state.flipped} />
                {state.flipped && <ResultPanel players={state.players} />}
              </>
            ) : (
              <PlayerList players={[]} flipped={false} />
            )}
          </div>
        </div>

        <div className="p-4 sm:p-6 pb-[6vh] flex flex-wrap items-center justify-center gap-x-8 sm:gap-x-16 gap-y-6">
          <CardDeck selectedValue={selectedValue} onSelect={handleVote} disabled={state?.flipped ?? false} />
          {isNameSet && (
            <div className="flex gap-4">
              {state?.flipped ? (
                <button onClick={handleReset}
                  className="w-24 h-[64px] text-lg sm:w-32 sm:h-[84px] sm:text-xl rounded-xl bg-white/20 backdrop-blur-md border border-white/30 text-white cursor-pointer font-bold shadow-xl transition-all duration-100 hover:scale-95 hover:bg-white/30">
                  Clear
                </button>
              ) : (
                <button onClick={flip}
                  className="w-24 h-[64px] text-lg sm:w-32 sm:h-[84px] sm:text-xl rounded-xl bg-white/20 backdrop-blur-md border border-white/30 text-white cursor-pointer font-bold shadow-xl transition-all duration-100 hover:scale-95 hover:bg-white/30">
                  Show
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
