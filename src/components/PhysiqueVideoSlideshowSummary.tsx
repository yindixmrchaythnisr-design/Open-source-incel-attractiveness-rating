import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Pause, Play, Award, Settings2 } from "lucide-react";
import { createPortal } from "react-dom";
import { drawPhysiqueMetricCustom } from "../lib/physiqueDrawing";

interface PhysiqueVideoSlideshowSummaryProps {
  metrics: any;
  finalScore: number;
  division: "classic" | "mens";
  analysisImage: string | null;
  analysisLandmarks: any[] | null;
  onComplete: () => void;
  onClose: () => void;
  onAdjustLandmarks?: () => void;
  frameMs?: number;
}

const JOINT_NAMES: Record<number, string> = {
  0: "Nose",
  11: "Left Shoulder",
  12: "Right Shoulder",
  13: "Left Elbow",
  14: "Right Elbow",
  15: "Left Wrist",
  16: "Right Wrist",
  23: "Left Hip",
  24: "Right Hip",
  25: "Left Knee",
  26: "Right Knee",
  27: "Left Ankle",
  28: "Right Ankle"
};

const METRIC_DETAILS: Record<string, { label: string; lines: [number, number][]; description: string }> = {
  vTaper: {
    label: "Total V-Taper",
    lines: [[11, 12], [23, 24]],
    description: "Measures total shoulder width (deltoid to deltoid) relative to waist width. Ideal range: 1.85 - 1.95."
  },
  latWidthToChest: {
    label: "Lat Width to Chest",
    lines: [[11, 12], [23, 24]],
    description: "Measures maximum lat flare width relative to chest width. Ideal range: 1.15 - 1.20."
  },
  chestHeightToWidth: {
    label: "Chest Height to Width",
    lines: [[11, 12], [11, 23]],
    description: "Measures chest box width relative to vertical chest height. Ideal range: 1.20 - 1.25."
  },
  clavicleWidthToWaist: {
    label: "Clavicle Width to Waist",
    lines: [[11, 12], [23, 24]],
    description: "Evaluates bone-to-bone shoulder span relative to anatomical waist width. Ideal range: 0.96 - 1.00."
  },
  latInsertionHeightFromWaist: {
    label: "Lat Insertion Height from Waist",
    lines: [[11, 23], [12, 24]],
    description: "Determines vertical lat insertion height relative to waist width. Ideal range: 0.46 - 0.50."
  },
  shoulderWidthToChest: {
    label: "Shoulder Width to Chest",
    lines: [[11, 12], [11, 13], [12, 14]],
    description: "Measures individual deltoid lateral width compared to chest width. Ideal range: 0.55 - 0.60."
  },
  totalThighWidthToWaist: {
    label: "Total Thigh Width to Waist",
    lines: [[23, 24], [25, 26]],
    description: "Compares maximum upper leg quad sweep width to narrow waist. Ideal range: 1.34 - 1.40."
  },
  bicepToForearm: {
    label: "Bicep - Forearm",
    lines: [[11, 13], [13, 15], [12, 14], [14, 16]],
    description: "Compares upper arm length (bicep-tricep sweep) against lower arm forearm length. Ideal range: 1.34 - 1.40."
  },
  bicepToShoulder: {
    label: "Bicep - Shoulder",
    lines: [[11, 13], [11, 12]],
    description: "Compares upper arm bicep length to clavicle/shoulder width. Ideal range: 0.96 - 1.00."
  },
  clavicleToNeckWidth: {
    label: "Neck Width - Clavicle",
    lines: [[11, 12], [0, 11]],
    description: "Compares broad bone clavicle width relative to neck width. Ideal range: 2.45 - 2.50."
  }
};

const PhysiqueVideoSlideshowSummary = ({
  metrics,
  finalScore,
  division,
  analysisImage,
  analysisLandmarks,
  onComplete,
  onClose,
  onAdjustLandmarks,
  frameMs = 3800,
}: PhysiqueVideoSlideshowSummaryProps) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [imageAspect, setImageAspect] = useState<number | null>(null);
  const [viewport, setViewport] = useState({ w: window.innerWidth, h: window.innerHeight });
  const [animationProgress, setAnimationProgress] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Filter keys according to division constraints
  const orderedKeys = Object.keys(metrics).filter((key) => {
    if (division === "mens") {
      return key !== "totalThighWidthToWaist";
    }
    return true;
  });

  // Derived aspect ratio of source image
  useEffect(() => {
    if (!analysisImage) return;
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        setImageAspect(img.naturalWidth / img.naturalHeight);
      }
    };
    img.src = analysisImage;
  }, [analysisImage]);

  // Window resizing
  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Frame transition loop
  useEffect(() => {
    if (paused) return;
    if (index > orderedKeys.length) {
      const t = window.setTimeout(onComplete, 300);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => setIndex((i) => i + 1), index === orderedKeys.length ? 3000 : frameMs);
    return () => window.clearTimeout(t);
  }, [index, paused, orderedKeys.length, frameMs, onComplete]);

  // Handle local frame animation for scanning sweeps
  useEffect(() => {
    if (index >= orderedKeys.length) return;
    setAnimationProgress(0);
    let startTime: number | null = null;
    const duration = 1200; // 1.2s scan line duration
    let frameId: number;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1.0);
      setAnimationProgress(progress);

      if (progress < 1.0) {
        frameId = requestAnimationFrame(animate);
      }
    };

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [index, orderedKeys.length]);

  const currentKey = index < orderedKeys.length ? orderedKeys[index] : null;
  const item = currentKey ? metrics[currentKey] : null;
  const viz = currentKey ? METRIC_DETAILS[currentKey] : null;
  const progress = Math.min(100, ((index + 1) / orderedKeys.length) * 100);

  // Render canvas overlay on the image
  useEffect(() => {
    if (!canvasRef.current || !analysisImage || !analysisLandmarks || !currentKey || !viz) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      canvas.width = img.naturalWidth || 640;
      canvas.height = img.naturalHeight || 480;
      const scaleFactor = Math.max(1, canvas.width / 640);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 0.5; // Dim the background
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1.0;

      // Draw horizontal and vertical caliper overlays
      drawPhysiqueMetricCustom(
        ctx,
        currentKey,
        analysisLandmarks,
        "#6b26d9",
        scaleFactor,
        canvas.width,
        canvas.height,
        animationProgress,
        true
      );

      // Draw active joint circles (filter out Nose/index 0 as it shouldn't be rendered as a body joint dot)
      const activeJoints = Array.from(new Set((viz.lines || []).flat() as number[])).filter(idx => idx !== 0);
      activeJoints.forEach(idx => {
        const pt = analysisLandmarks[idx];
        if (pt) {
          const radius = 5 * scaleFactor;
          const x = pt.x * canvas.width;
          const y = pt.y * canvas.height;

          ctx.beginPath();
          ctx.arc(x, y, radius, 0, 2 * Math.PI);
          ctx.fillStyle = "#ffffff";
          ctx.strokeStyle = "#6b26d9";
          ctx.lineWidth = 2 * scaleFactor;
          ctx.shadowColor = "#6b26d9";
          ctx.shadowBlur = 8 * scaleFactor;
          ctx.fill();
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
      });

      // Drawing horizontal sweep line
      if (animationProgress < 1.0) {
        const scanY = animationProgress * canvas.height;
        ctx.save();
        ctx.strokeStyle = "rgba(107, 38, 217, 0.8)";
        ctx.lineWidth = 2.5 * scaleFactor;
        ctx.shadowColor = "rgb(107, 38, 217)";
        ctx.shadowBlur = 15 * scaleFactor;
        ctx.beginPath();
        ctx.moveTo(0, scanY);
        ctx.lineTo(canvas.width, scanY);
        ctx.stroke();

        const grad = ctx.createLinearGradient(0, scanY - 40 * scaleFactor, 0, scanY);
        grad.addColorStop(0, "rgba(107, 38, 217, 0.0)");
        grad.addColorStop(1, "rgba(107, 38, 217, 0.25)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, scanY - 40 * scaleFactor, canvas.width, 40 * scaleFactor);
        ctx.restore();
      }
    };
    img.src = analysisImage;
  }, [analysisImage, analysisLandmarks, index, currentKey, animationProgress]);

  // Scaling setup
  const PURPLE = "hsl(263 70% 50%)";
  const PURPLE_55 = "hsl(263 70% 50% / 0.55)";
  const PURPLE_35 = "hsl(263 70% 50% / 0.35)";
  const maxW = viewport.w * 0.95;
  const maxH = viewport.h * 0.82;
  const minH = 280;
  const aspect = imageAspect ?? 3 / 4;
  let stageW = maxW;
  let stageH = stageW / aspect;
  if (stageH > maxH) {
    stageH = maxH;
    stageW = stageH * aspect;
  }
  if (stageH < minH) {
    stageH = minH;
    stageW = Math.min(maxW, stageH * aspect);
  }

  return createPortal(
    <div className="fixed inset-0 z-[99999] bg-black/90 backdrop-blur-md flex flex-col justify-between">
      {/* Top progress line */}
      <div className="fixed top-0 inset-x-0 p-4 flex items-center gap-3 z-20 bg-gradient-to-b from-black/80 to-transparent">
        <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
          <motion.div
            className="h-full bg-purple-600"
            style={{ width: `${progress}%` }}
            transition={{ duration: frameMs / 1000, ease: "linear" }}
          />
        </div>
        <span className="text-xs font-mono text-white/70 tabular-nums">
          {Math.min(index + 1, orderedKeys.length)} / {orderedKeys.length}
        </span>
        {onAdjustLandmarks && (
          <button
            onClick={() => {
              setPaused(true);
              onAdjustLandmarks();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 text-xs font-semibold border border-purple-500/30 transition-all active:scale-95 cursor-pointer"
            title="Adjust points"
          >
            <Settings2 className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden sm:inline">Adjust Points</span>
          </button>
        )}
        <button
          onClick={() => setPaused((p) => !p)}
          className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
        >
          {paused ? <Play className="w-4 h-4 fill-white" /> : <Pause className="w-4 h-4 fill-white" />}
        </button>
        <button
          onClick={onClose}
          className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main stage */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div
          className="relative pointer-events-auto overflow-hidden rounded-2xl border-2 flex flex-col bg-slate-950"
          style={{
            width: `${stageW}px`,
            height: `${stageH + 110}px`, // extra space for details at bottom
            borderColor: PURPLE,
            boxShadow: `0 0 40px 4px ${PURPLE_55}, 0 0 80px 10px ${PURPLE_35}`,
          }}
        >
          <AnimatePresence mode="wait">
            {index < orderedKeys.length && currentKey && item && viz ? (
              <motion.div
                key={currentKey}
                className="absolute inset-0 flex flex-col justify-between bg-black"
                initial={{ opacity: 0, filter: "blur(6px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, filter: "blur(6px)" }}
                transition={{ duration: 0.2 }}
              >
                <div className="relative flex-1 w-full bg-black/50">
                  <canvas ref={canvasRef} className="absolute inset-0 w-full h-full object-contain pointer-events-none" />
                </div>

                <div className="p-5 bg-slate-950 border-t border-white/10 flex flex-col shrink-0">
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-extrabold text-white text-base leading-tight tracking-wide">{viz.label}</span>
                    <span className="text-sm font-mono font-bold text-purple-400">{item.score.toFixed(0)}%</span>
                  </div>
                  <p className="text-xs text-slate-400 mb-3">
                    Actual: <span className="text-white font-medium">{item.val.toFixed(2)}</span> | Ideal: <span className="text-white font-medium">{item.ideal}</span>
                  </p>
                  <p className="text-[11px] text-slate-300 leading-relaxed border-t border-white/5 pt-2">
                    {viz.description}
                  </p>
                </div>
              </motion.div>
            ) : index === orderedKeys.length ? (
              <motion.div
                key="final-score"
                className="absolute inset-0 flex flex-col items-center justify-center bg-black/95 text-white p-8"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.2 }}
                transition={{ duration: 0.5 }}
              >
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="text-center space-y-6"
                >
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center animate-bounce">
                    <Award className="w-8 h-8 text-purple-400" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold tracking-[0.2em] text-white/50 uppercase mb-3">
                      IFBB Physique Score
                    </h2>
                    <div className="text-7xl md:text-8xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-fuchsia-400" style={{ textShadow: `0 0 40px ${PURPLE_35}` }}>
                      {finalScore.toFixed(1)}<span className="text-4xl text-white/40">%</span>
                    </div>
                    <div className="mt-6">
                      <span className={`inline-block px-4 py-2 text-sm font-extrabold uppercase tracking-[0.15em] rounded-xl border ${
                        finalScore < 50 
                          ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                          : finalScore <= 70
                          ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                          : finalScore <= 80
                          ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20"
                          : "bg-purple-500/15 text-purple-400 border-purple-500/30 animate-pulse"
                      }`}>
                        {finalScore < 50 
                          ? "gymcel" 
                          : finalScore <= 70 
                          ? "gymbro" 
                          : finalScore <= 80 
                          ? "bodybuilder" 
                          : "genetic lottery winner"}
                      </span>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      <p className="fixed bottom-6 inset-x-0 text-center text-[10px] text-white/40 font-mono tracking-widest uppercase z-20">
        IFBB Pro Physique Scanner · Auto Summary
      </p>
    </div>,
    document.body
  );
};

export default PhysiqueVideoSlideshowSummary;
