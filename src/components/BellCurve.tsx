import { motion } from "motion/react";
import { useMemo } from "react";

interface BellCurveProps {
  harmonyScore: number;
}

const gaussian = (x: number, mean: number, sigma: number) =>
  Math.exp(-0.5 * Math.pow((x - mean) / sigma, 2));

// Derive percentile from harmony score directly
const scoreToPercentile = (score: number): number => {
  if (score < 40) return (score / 40) * 15;
  if (score < 50) return 15 + ((score - 40) / 10) * 10;
  if (score < 75) return 25 + ((score - 50) / 25) * 50;
  if (score < 87) return 75 + ((score - 75) / 12) * 20;
  if (score < 96) return 95 + ((score - 87) / 9) * 4;
  return Math.min(99.9, 99 + ((Math.min(score, 100) - 96) / 4) * 0.9);
};

const TICKS = [
  { p: 10, label: "Low" },
  { p: 30, label: "30th" },
  { p: 50, label: "50th" },
  { p: 70, label: "70th" },
  { p: 90, label: "High" },
];

const SCORE_DISTRIBUTION = [
  { tier: "Below Average", percentile: "Bottom 25%", count: "2 Billion", color: "text-foreground/70", scoreMin: 0, scoreMax: 49.99 },
  { tier: "Average", percentile: "25th – 75th", count: "4 Billion", color: "text-muted-foreground", scoreMin: 50, scoreMax: 74.99 },
  { tier: "Good", percentile: "75th – 95th", count: "1.6 Billion", color: "text-foreground", scoreMin: 75, scoreMax: 89.99 },
  { tier: "Great", percentile: "Top 5% – 1%", count: "320 Million", color: "text-foreground", scoreMin: 90, scoreMax: 94.99 },
  { tier: "Excellent", percentile: "Top 1% – 0.1%", count: "72 Million", color: "text-foreground", scoreMin: 95, scoreMax: 98.99 },
  { tier: "Elite", percentile: "Top 0.1%", count: "8 Million", color: "text-foreground", scoreMin: 99, scoreMax: 99.89 },
  { tier: "Apex", percentile: "Top 0.01%", count: "< 1 Million", color: "text-foreground", scoreMin: 99.9, scoreMax: 100 },
];

const SVG_W = 360;
const SVG_H = 140;
const PAD_X = 24;
const PAD_TOP = 24;
const BASE_Y = SVG_H - 24;
const CURVE_W = SVG_W - PAD_X * 2;
const CURVE_H = BASE_Y - PAD_TOP;
const MEAN = 0.5;
const SIGMA = 0.18;

const BellCurve = ({ harmonyScore }: BellCurveProps) => {
  const percentile = scoreToPercentile(harmonyScore);

  const { curvePath, areaPath, userX, userY } = useMemo(() => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 100; i++) {
      const t = i / 100;
      const x = PAD_X + t * CURVE_W;
      const y = BASE_Y - gaussian(t, MEAN, SIGMA) * CURVE_H;
      pts.push([x, y]);
    }

    const curve = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
    const area = `${curve} L${PAD_X + CURVE_W},${BASE_Y} L${PAD_X},${BASE_Y} Z`;

    const ut = percentile / 100;
    const ux = PAD_X + ut * CURVE_W;
    const uy = BASE_Y - gaussian(ut, MEAN, SIGMA) * CURVE_H;

    return { curvePath: curve, areaPath: area, userX: ux, userY: uy };
  }, [percentile]);

  return (
    <div className="w-full max-w-lg mx-auto">
      <div className="flex items-baseline justify-between mb-1">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Population Curve
        </h3>
        <p className="text-xs text-muted-foreground">
          Better than <span className="font-bold text-foreground">{percentile.toFixed(0)}%</span>
        </p>
      </div>

      <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full h-auto" role="img" aria-label="Bell curve showing your position in the population">
        <defs>
          <linearGradient id="bellFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="white" stopOpacity="0.1" />
            <stop offset="100%" stopColor="white" stopOpacity="0.02" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="2.5" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        <motion.path d={areaPath} fill="url(#bellFill)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }} />
        <motion.path d={curvePath} fill="none" stroke="white" strokeWidth="2" strokeOpacity="0.8" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1, ease: "easeInOut" }} />
        <line x1={PAD_X} y1={BASE_Y} x2={PAD_X + CURVE_W} y2={BASE_Y} stroke="hsl(var(--border))" strokeWidth="1" />

        {TICKS.map(({ p, label }) => {
          const x = PAD_X + (p / 100) * CURVE_W;
          return (
            <g key={p}>
              <line x1={x} y1={BASE_Y} x2={x} y2={BASE_Y + 4} stroke="hsl(var(--muted-foreground))" strokeWidth="0.8" opacity="0.4" />
              <text x={x} y={BASE_Y + 14} textAnchor="middle" fill="hsl(var(--muted-foreground))" fontSize="8" opacity="0.6">{label}</text>
            </g>
          );
        })}

        <motion.line x1={userX} y1={userY + 6} x2={userX} y2={BASE_Y} stroke="white" strokeWidth="1" strokeDasharray="3 2" opacity="0.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.9, duration: 0.3 }} />
        <motion.circle cx={userX} cy={userY} r="5" fill="white" filter="url(#glow)" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.8, type: "spring", stiffness: 200 }} />
        <motion.circle cx={userX} cy={userY} r="2.5" fill="black" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1, duration: 0.2 }} />

        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }}>
          <rect x={userX - 14} y={userY - 22} width="28" height="14" rx="3" fill="white" opacity="0.9" />
          <text x={userX} y={userY - 12} textAnchor="middle" fill="black" fontSize="8" fontWeight="bold">You</text>
        </motion.g>
      </svg>

      {/* Score Distribution Table */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="mt-4"
      >
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
          Score Tier Distribution
        </h4>
        <div className="rounded-lg border border-border/45 overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-muted/30">
                <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Category</th>
                <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Percentile</th>
                <th className="text-right px-3 py-2 font-semibold text-muted-foreground">Est. Global</th>
              </tr>
            </thead>
            <tbody>
              {SCORE_DISTRIBUTION.map((row, i) => {
                const isActive = harmonyScore >= row.scoreMin && harmonyScore <= row.scoreMax;
                return (
                  <tr
                    key={row.tier}
                    className={`border-t border-border/20 transition-colors ${isActive ? "ring-1 ring-inset" : i % 2 === 0 ? "bg-muted/10" : ""}`}
                    style={isActive ? { backgroundColor: "rgba(255, 255, 255, 0.08)", boxShadow: "inset 0 0 0 1px rgba(255, 255, 255, 0.2)" } : undefined}
                  >
                    <td
                      className={`px-3 py-1.5 font-medium ${row.color}`}
                      style={isActive ? { color: "hsl(var(--primary))" } : undefined}
                    >
                      {isActive && <span className="mr-1">&gt;</span>}{row.tier}
                    </td>
                    <td className={`px-3 py-1.5 ${isActive ? "text-foreground font-medium" : "text-muted-foreground"}`}>{row.percentile}</td>
                    <td className={`px-3 py-1.5 text-right ${isActive ? "text-foreground font-medium" : "text-muted-foreground"}`}>{row.count}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
};

export default BellCurve;
