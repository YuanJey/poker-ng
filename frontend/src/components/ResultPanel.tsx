import { PlayerView } from "../types";

type Props = { players: PlayerView[] };

function calcStats(players: PlayerView[]) {
  const nums: number[] = players
    .map((p) => p.vote)
    .filter((v) => typeof v === "number") as number[];
  if (nums.length === 0) return { avg: "N/A", median: "N/A" };
  const avg = (nums.reduce((a: number, b: number) => a + b, 0) / nums.length).toFixed(1);
  const sorted = [...nums].sort((a: number, b: number) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 0
    ? (((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2).toFixed(1)
    : String(sorted[mid] as number);
  return { avg, median };
}

function calcDistribution(players: PlayerView[]) {
  const dist: Record<string, number> = {};
  let totalVotes = 0;
  players.forEach(p => {
    if (p.vote !== null) {
      const v = String(p.vote);
      dist[v] = (dist[v] || 0) + 1;
      totalVotes++;
    }
  });
  return { dist, totalVotes };
}

export function ResultPanel({ players }: Props) {
  const { avg, median } = calcStats(players);
  const { dist, totalVotes } = calcDistribution(players);
  
  const sortedEntries = Object.entries(dist).sort((a, b) => {
    const numA = Number(a[0]);
    const numB = Number(b[0]);
    if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
    return a[0].localeCompare(b[0]);
  });

  return (
    <div className="flex flex-col gap-6 bg-white/15 backdrop-blur-md border border-white/20 shadow-xl rounded-2xl py-6 px-8 text-white min-w-[300px]">
      <div className="flex gap-8 justify-center text-[1.1rem]">
        <span>Average: <strong className="text-blue-400 drop-shadow-sm">{avg}</strong></span>
        <span>Median: <strong className="text-blue-400 drop-shadow-sm">{median}</strong></span>
      </div>
      
      {totalVotes > 0 && (
        <div className="flex flex-col gap-3 border-t border-white/20 pt-4">
          <div className="text-[0.9rem] text-white/70 text-center mb-1">Distribution</div>
          {sortedEntries.map(([val, count]) => {
            const percentage = Math.round((count / totalVotes) * 100);
            return (
              <div key={val} className="flex items-center gap-3 text-[0.95rem]">
                <div className="w-[30px] font-bold text-right text-white">{val}</div>
                <div className="flex-1 h-3 bg-white/10 rounded-md overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-blue-400 to-blue-500 rounded-md transition-[width] duration-500 ease-out"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <div className="w-[60px] text-right text-white/70 text-[0.85rem] whitespace-nowrap">{count} votes</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
