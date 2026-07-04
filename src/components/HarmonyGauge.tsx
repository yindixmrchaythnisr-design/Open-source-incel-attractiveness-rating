import { motion } from "motion/react";
import { useEffect, useState } from "react";

interface HarmonyGaugeProps {
  score: number;
}

const HarmonyGauge = ({ score }: HarmonyGaugeProps) => {
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedScore(score);
    }, 100);
    return () => clearTimeout(timer);
  }, [score]);

  const getScoreColor = (s: number) => {
    if (s >= 80) return "text-emerald-400";
    if (s >= 60) return "text-amber-400";
    return "text-rose-400";
  };

  const getGradientColor = (s: number) => {
    if (s >= 80) return "from-emerald-500 to-teal-400";
    if (s >= 60) return "from-amber-500 to-yellow-400";
    return "from-rose-500 to-red-400";
  };

  const circumference = 2 * Math.PI * 120;
  const strokeDashoffset = circumference - (animatedScore / 100) * circumference;

  return (
    <div className="relative w-64 h-64 mx-auto">
      {/* Background circle */}
      <svg className="w-full h-full transform -rotate-90">
        <circle
          cx="128"
          cy="128"
          r="120"
          fill="none"
          stroke="currentColor"
          strokeWidth="12"
          className="text-muted/30"
        />
        {/* Animated progress circle */}
        <motion.circle
          cx="128"
          cy="128"
          r="120"
          fill="none"
          strokeWidth="12"
          strokeLinecap="round"
          className={`${
            animatedScore >= 80 ? "text-emerald-400" :
            animatedScore >= 60 ? "text-amber-400" :
            "text-rose-400"
          }`}
          stroke="currentColor"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.5, ease: "easeOut" }}
        />
      </svg>

      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className={`text-5xl font-bold ${getScoreColor(animatedScore)}`}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.5 }}
        >
          {animatedScore.toFixed(1)}%
        </motion.span>
        <span className="text-muted-foreground text-sm mt-1 font-medium select-none">Harmony Score</span>
      </div>

      {/* Glow effect */}
      <div className={`absolute inset-0 rounded-full blur-2xl opacity-20 bg-gradient-to-br ${getGradientColor(animatedScore)}`} />
    </div>
  );
};

export default HarmonyGauge;
