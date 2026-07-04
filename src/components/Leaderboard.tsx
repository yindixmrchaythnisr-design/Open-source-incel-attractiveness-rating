import { useState, useEffect } from "react";
import { Trophy, ArrowLeft, Search, Medal, RotateCcw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "./ui/button";

interface LeaderboardEntry {
  id: string;
  username: string;
  gender: string;
  score: number;
  country: string;
  isCurrentUser?: boolean;
}

const DEFAULT_LEADERBOARD: LeaderboardEntry[] = [
  { id: "1", username: "Francisco Lachowski", gender: "male", score: 94.6, country: "BR" },
  { id: "2", username: "Sean O'Pry", gender: "male", score: 93.8, country: "US" },
  { id: "3", username: "Taylor Hill", gender: "female", score: 93.4, country: "US" },
  { id: "4", username: "Jordan Barrett", gender: "male", score: 92.5, country: "AU" },
  { id: "5", username: "Monika Jac Jagaciak", gender: "female", score: 91.8, country: "PL" },
  { id: "6", username: "Adriana Lima", gender: "female", score: 91.2, country: "BR" },
  { id: "7", username: "Vinnie Hacker", gender: "male", score: 87.2, country: "US" },
  { id: "8", username: "Lucky Blue Smith", gender: "male", score: 86.8, country: "US" },
  { id: "9", username: "Gigi Hadid", gender: "female", score: 85.5, country: "US" },
  { id: "10", username: "Jon Kortajarena", gender: "male", score: 84.9, country: "ES" }
];

const Leaderboard = () => {
  const navigate = useNavigate();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    // Load leaderboard merges from local storage
    const stored = localStorage.getItem("personality_leaderboard");
    let currentLeaderboard = [...DEFAULT_LEADERBOARD];

    if (stored) {
      try {
        const parsed = JSON.parse(stored) as LeaderboardEntry[];
        currentLeaderboard = [...parsed, ...currentLeaderboard];
      } catch (e) {
        console.error(e);
      }
    }

    // Sort descending by score
    currentLeaderboard.sort((a, b) => b.score - a.score);

    // Filter duplicates
    const unique: LeaderboardEntry[] = [];
    const seen = new Set<string>();
    currentLeaderboard.forEach((entry) => {
      const key = `${entry.username.toLowerCase()}_${entry.score}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(entry);
      }
    });

    setEntries(unique);
  }, []);

  const clearCustomEntries = () => {
    localStorage.removeItem("personality_leaderboard");
    localStorage.removeItem("user_pfp");
    setEntries(DEFAULT_LEADERBOARD);
  };

  const filteredEntries = entries.filter((e) =>
    e.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-8 select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border/40 pb-6">
        <div className="space-y-1">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors cursor-pointer focus:outline-none mb-2"
          >
            <ArrowLeft className="w-3 h-3" />
            Back to Home
          </button>
          <div className="flex items-center gap-3">
            <Trophy className="w-8 h-8 text-primary shadow-[0_0_15px_rgba(168,85,247,0.3)]" />
            <h1 className="text-3xl font-bold tracking-tight">Global Standing</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Facial harmony rankings calibrated against global aesthetic proportions.
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={clearCustomEntries} className="text-xs">
            <RotateCcw className="w-3.5 h-3.5 mr-1" />
            Reset Standings
          </Button>
          <Button size="sm" onClick={() => navigate("/analyze")} className="glow-primary text-xs">
            Analyze Me
          </Button>
        </div>
      </div>

      {/* Control panel */}
      <div className="relative w-full max-w-md">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search by candidate name..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-card/65 border border-border/50 text-foreground py-2.5 pl-10 pr-4 rounded-lg text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
        />
      </div>

      {/* Leaderboard Standings Table */}
      <div className="rounded-xl border border-border/45 overflow-hidden glass shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-muted/30 border-b border-border/45 font-semibold text-muted-foreground">
                <th className="px-5 py-3.5 w-16 text-center">Rank</th>
                <th className="px-5 py-3.5">Candidate</th>
                <th className="px-5 py-3.5 text-center">Gender</th>
                <th className="px-5 py-3.5 text-right w-24">Harmony</th>
              </tr>
            </thead>
            <tbody>
              {filteredEntries.map((entry, index) => {
                const rank = index + 1;
                return (
                  <tr
                    key={entry.id || `${entry.username}_${entry.score}`}
                    className={`border-b border-border/20 hover:bg-muted/10 transition-colors ${
                      entry.isCurrentUser ? "bg-primary/10 font-medium border-primary/20" : ""
                    }`}
                  >
                    <td className="px-5 py-4 text-center">
                      <div className="flex justify-center items-center">
                        {rank === 1 ? (
                          <Medal className="w-5 h-5 text-amber-400 drop-shadow-[0_0_6px_rgba(250,204,21,0.5)]" />
                        ) : rank === 2 ? (
                          <Medal className="w-5 h-5 text-slate-300 drop-shadow-[0_0_6px_rgba(203,213,225,0.4)]" />
                        ) : rank === 3 ? (
                          <Medal className="w-5 h-5 text-amber-700 drop-shadow-[0_0_6px_rgba(180,83,9,0.4)]" />
                        ) : (
                          <span className="text-muted-foreground/80 font-mono text-xs">{rank}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <span className="text-foreground">{entry.username}</span>
                        {entry.isCurrentUser && (
                          <span className="text-[9px] font-bold tracking-widest text-primary uppercase bg-primary/20 px-1.5 py-0.5 rounded-md border border-primary/20">
                            YOU
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-center capitalize text-muted-foreground text-xs">
                      {entry.gender}
                    </td>
                    <td className="px-5 py-4 text-right font-mono font-semibold">
                      {entry.score.toFixed(1)}%
                    </td>
                  </tr>
                );
              })}

              {filteredEntries.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-center py-12 text-muted-foreground text-sm">
                    No candidates found matches your term.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;
