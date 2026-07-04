import { motion } from "motion/react";

// Approximate normalized positions of landmarks on a generic face schematic
const LANDMARK_POSITIONS: Record<number, { x: number; y: number; region: string; hint: string }> = {
  10:  { x: 0.50, y: 0.12, region: "forehead", hint: "Top center of the forehead, at the hairline" },
  168: { x: 0.50, y: 0.28, region: "forehead", hint: "Between the eyebrows (glabella)" },
  1:   { x: 0.50, y: 0.52, region: "nose", hint: "Tip of the nose" },
  2:   { x: 0.50, y: 0.57, region: "nose", hint: "Just below the nose tip, above the upper lip" },
  152: { x: 0.50, y: 0.92, region: "jaw", hint: "Bottom center of the chin" },
  234: { x: 0.12, y: 0.48, region: "face", hint: "Widest point of the left cheek" },
  454: { x: 0.88, y: 0.48, region: "face", hint: "Widest point of the right cheek" },
  147: { x: 0.20, y: 0.72, region: "jaw", hint: "Left jawline, near the jaw angle" },
  361: { x: 0.80, y: 0.72, region: "jaw", hint: "Right jawline, near the jaw angle" },
  21:  { x: 0.22, y: 0.26, region: "forehead", hint: "Left temple, side of the forehead" },
  251: { x: 0.78, y: 0.26, region: "forehead", hint: "Right temple, side of the forehead" },
  133: { x: 0.42, y: 0.38, region: "eye", hint: "Inner corner of the left eye (near nose)" },
  33:  { x: 0.28, y: 0.38, region: "eye", hint: "Outer corner of the left eye" },
  362: { x: 0.58, y: 0.38, region: "eye", hint: "Inner corner of the right eye (near nose)" },
  263: { x: 0.72, y: 0.38, region: "eye", hint: "Outer corner of the right eye" },
  159: { x: 0.35, y: 0.35, region: "eye", hint: "Top of the left eye (upper eyelid)" },
  145: { x: 0.35, y: 0.41, region: "eye", hint: "Bottom of the left eye (lower eyelid)" },
  107: { x: 0.40, y: 0.28, region: "brow", hint: "Inner end of the left eyebrow" },
  70:  { x: 0.24, y: 0.28, region: "brow", hint: "Outer end of the left eyebrow" },
  336: { x: 0.60, y: 0.28, region: "brow", hint: "Inner end of the right eyebrow" },
  300: { x: 0.76, y: 0.28, region: "brow", hint: "Outer end of the right eyebrow" },
  105: { x: 0.32, y: 0.26, region: "brow", hint: "Peak/arch of the left eyebrow" },
  334: { x: 0.68, y: 0.26, region: "brow", hint: "Peak/arch of the right eyebrow" },
  102: { x: 0.40, y: 0.55, region: "nose", hint: "Left side of the nose wing (nostril)" },
  331: { x: 0.60, y: 0.55, region: "nose", hint: "Right side of the nose wing (nostril)" },
  61:  { x: 0.38, y: 0.68, region: "mouth", hint: "Left corner of the mouth" },
  291: { x: 0.62, y: 0.68, region: "mouth", hint: "Right corner of the mouth" },
  0:   { x: 0.50, y: 0.64, region: "mouth", hint: "Center of the upper lip (top edge)" },
  13:  { x: 0.50, y: 0.67, region: "mouth", hint: "Bottom edge of the upper lip" },
  14:  { x: 0.50, y: 0.70, region: "mouth", hint: "Top edge of the lower lip" },
  17:  { x: 0.50, y: 0.75, region: "mouth", hint: "Bottom center of the lower lip" },
  82:  { x: 0.46, y: 0.63, region: "mouth", hint: "Left cupid's bow peak" },
  312: { x: 0.54, y: 0.63, region: "mouth", hint: "Right cupid's bow peak" },
  468: { x: 0.35, y: 0.38, region: "eye", hint: "Center of the left iris/pupil" },
  473: { x: 0.65, y: 0.38, region: "eye", hint: "Center of the right iris/pupil" },
  279: { x: 0.50, y: 0.54, region: "nose", hint: "Base of the nose (alar crease)" },
};

const REGION_COLORS: Record<string, string> = {
  forehead: "rgba(96, 165, 250, 1)",   // blue
  eye:      "rgba(52, 211, 153, 1)",    // green
  brow:     "rgba(251, 191, 36, 1)",    // amber
  nose:     "rgba(248, 113, 113, 1)",   // red
  mouth:    "rgba(232, 121, 249, 1)",   // pink
  jaw:      "rgba(129, 140, 248, 1)",   // indigo
  face:     "rgba(156, 163, 175, 1)",   // gray
};

interface LandmarkReferenceGuideProps {
  activeIndex: number | null;
  label: string;
}

const LandmarkReferenceGuide = ({ activeIndex, label }: LandmarkReferenceGuideProps) => {
  const size = 160;
  const cx = size / 2;
  const cy = size / 2;

  const info = activeIndex !== null ? LANDMARK_POSITIONS[activeIndex] : null;

  return (
    // Fixed min-height ensures layout doesn't shift when activeIndex changes to null
    <div className="flex flex-col items-center gap-2 min-h-[250px] w-full transition-opacity duration-300 select-none">
      <div className={`relative flex flex-col items-center ${!info ? "opacity-0" : "opacity-100"}`}>
        
        {/* SVG Face Guide */}
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="rounded-lg border border-border/20 bg-muted/25 p-1">
          {/* Base face features (dimmed) */}
          <g stroke="rgba(148, 130, 200, 0.4)" fill="none" strokeWidth={1.5}>
            {/* Face outline */}
            <ellipse cx={cx} cy={cy + 8} rx={52} ry={68} />
          </g>

          <g stroke="rgba(148, 130, 200, 0.25)" fill="none" strokeWidth={1}>
            {/* Eyes */}
            <ellipse cx={cx - 18} cy={cy - 8} rx={12} ry={5} />
            <ellipse cx={cx + 18} cy={cy - 8} rx={12} ry={5} />
            
            {/* Nose */}
            <path d={`M${cx},${cy - 2} L${cx - 8},${cy + 14} L${cx + 8},${cy + 14} Z`} />
            
            {/* Mouth */}
            <ellipse cx={cx} cy={cy + 26} rx={16} ry={6} />
            
            {/* Eyebrows */}
            <path d={`M${cx - 30},${cy - 16} Q${cx - 18},${cy - 22} ${cx - 6},${cy - 16}`} />
            <path d={`M${cx + 30},${cy - 16} Q${cx + 18},${cy - 22} ${cx + 6},${cy - 16}`} />
          </g>

          {/* Landmarks */}
          {Object.entries(LANDMARK_POSITIONS).map(([idxStr, pos]) => {
            const idx = Number(idxStr);
            const px = pos.x * size;
            const py = pos.y * size;
            const isActive = idx === activeIndex;
            const color = REGION_COLORS[pos.region] || "rgba(139, 92, 246, 1)";

            return (
              <g key={idx}>
                <circle
                  cx={px}
                  cy={py}
                  r={isActive ? 4 : 2}
                  fill={isActive ? color : "rgba(148, 130, 200, 0.3)"}
                  className="transition-all duration-300 ease-out"
                />
                
                {isActive && (
                  <motion.circle
                    cx={px}
                    cy={py}
                    r={8}
                    fill="none"
                    stroke={color}
                    strokeWidth={1.5}
                    initial={{ scale: 0.5, opacity: 1 }}
                    animate={{ scale: 1.5, opacity: 0 }}
                    transition={{
                      duration: 1.2,
                      repeat: Infinity,
                      ease: "easeOut",
                    }}
                  />
                )}
              </g>
            );
          })}
        </svg>

        {/* Info Text */}
        {info && (
          <div className="text-center space-y-1 px-1 mt-2">
            <p className="text-xs font-semibold text-primary">{label}</p>
            <p className="text-[11px] text-muted-foreground leading-snug max-w-[150px]">{info.hint}</p>
            <span
              className="inline-block text-[10px] font-medium px-2 py-0.5 rounded-full mt-1"
              style={{
                backgroundColor: REGION_COLORS[info.region]?.replace("1)", "0.15)") || "rgba(139,92,246,0.15)",
                color: REGION_COLORS[info.region] || "rgba(139,92,246,1)",
              }}
            >
              {info.region.charAt(0).toUpperCase() + info.region.slice(1)} region
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default LandmarkReferenceGuide;
