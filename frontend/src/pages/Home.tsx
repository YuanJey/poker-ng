import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";

function generateId(): string {
  return Math.random().toString(36).slice(2, 8);
}

function getOrCreatePlayerId(): string {
  let id = localStorage.getItem("poker_player_id");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("poker_player_id", id);
  }
  return id;
}

export function Home() {
  const location = useLocation();
  const stateRoomId = (location.state as { roomId?: string } | null)?.roomId ?? "";
  const [roomId, setRoomId] = useState(stateRoomId);
  const [defaultRoomId] = useState(() => generateId());
  const [totalFlips, setTotalFlips] = useState<number | null>(null);
  const navigate = useNavigate();

  useEffect(() => { 
    getOrCreatePlayerId(); 

    const apiUrl = (import.meta as any).env?.VITE_API_URL ?? "";
    
    fetch(`${apiUrl}/api/stats`)
      .then(res => res.json())
      .then(data => setTotalFlips(data.totalFlips))
      .catch(console.error);
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const finalRoomId = roomId.trim() || defaultRoomId;
    navigate(`/room/${finalRoomId}`);
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-cover bg-center relative" style={{ backgroundImage: "url(/agile_poker.jpg)" }}>
      <div className="absolute inset-0 bg-black/45" />
      <div className="relative z-10 bg-white/43 rounded-[24px] p-16 w-[480px] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.6)] flex flex-col gap-0">
        <h1 className="m-0 mb-8 text-[2.2rem] font-extrabold text-blue-600 text-center drop-shadow-sm">
          CloudPoker
        </h1>
        
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="text" placeholder={`${defaultRoomId}`} value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            className="px-4 py-[14px] rounded-xl border border-slate-300/50 bg-white/90 text-slate-800 text-base outline-none shadow-[inset_0_2px_4px_rgba(0,0,0,0.02)] transition-all duration-200 focus:border-blue-500 focus:ring-[3px] focus:ring-blue-500/20"
          />
          <button type="submit"
            className="mt-2 p-[14px] rounded-xl border-none bg-gradient-to-br from-blue-500 to-blue-600 text-white text-[1.1rem] cursor-pointer font-semibold shadow-[0_4px_6px_-1px_rgba(59,130,246,0.4),0_2px_4px_-1px_rgba(59,130,246,0.2)] transition-all duration-100 active:scale-98"
          >
            Enter Room
          </button>
        </form>

        {totalFlips !== null && (
          <div className="mt-6 text-center text-slate-600/80 text-sm font-medium">
            <span className="text-blue-600 font-bold">{totalFlips}</span> rounds played on CloudPoker
          </div>
        )}
      </div>
    </div>
  );
}
