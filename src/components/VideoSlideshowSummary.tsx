import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Pause, Play } from "lucide-react";
import type { MetricResults } from "@/lib/facialMetrics";
import { SingleMetricImage, METRIC_VISUALIZATIONS } from "@/components/MetricImageCard";

import { createPortal } from "react-dom";

interface MetricsSlideshowProps {
  metrics: MetricResults;
  harmonyScore: number;
  gender?: string;
  analysisImage: string | null;
  analysisLandmarks: any[] | null;
  orderedKeys: string[];
  onComplete: () => void;
  onClose: () => void;
  frameMs?: number;
}

const VideoSlideshowSummary = ({
  metrics,
  harmonyScore,
  gender,
  analysisImage,
  analysisLandmarks,
  orderedKeys,
  onComplete,
  onClose,
  frameMs = 1000,
}: MetricsSlideshowProps) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [imageAspect, setImageAspect] = useState<number | null>(null);
  const [viewport, setViewport] = useState({ w: window.innerWidth, h: window.innerHeight });

  // Load source image once to derive aspect ratio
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

  // Track viewport so the stage rescales on rotate/resize
  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (paused) return;
    if (index > orderedKeys.length) {
      const t = window.setTimeout(onComplete, 300);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => setIndex((i) => i + 1), index === orderedKeys.length ? 3000 : frameMs);
    return () => window.clearTimeout(t);
  }, [index, paused, orderedKeys.length, frameMs, onComplete]);

  const currentKey = index < orderedKeys.length ? orderedKeys[index] : null;
  const viz = currentKey ? METRIC_VISUALIZATIONS.find((v) => v.key === currentKey) : undefined;
  const progress = Math.min(100, ((index + 1) / orderedKeys.length) * 100);

  // Compute adaptive stage dimensions that match the image aspect ratio,
  // clamped so portraits/landscapes both fit the viewport.
  // Dark purple — matches --primary (the Support page bug icon)
  const PURPLE = "hsl(263 70% 50%)";
  const PURPLE_55 = "hsl(263 70% 50% / 0.55)";
  const PURPLE_35 = "hsl(263 70% 50% / 0.35)";
  const maxW = viewport.w * 0.95;
  const maxH = viewport.h * 0.85;
  const minH = 280;
  const aspect = imageAspect ?? 3 / 4; // default portrait when no image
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
    <div className="fixed inset-0 z-[99999] bg-black/90 backdrop-blur-md">
      {/* Top bar — pinned to viewport, never moves */}
      <div className="fixed top-0 inset-x-0 p-4 flex items-center gap-3 z-20">
        <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
          <motion.div
            className="h-full"
            style={{ width: `${progress}%`, backgroundColor: PURPLE }}
            transition={{ duration: frameMs / 1000, ease: "linear" }}
          />
        </div>
        <span className="text-xs font-mono text-white/70 tabular-nums">
          {Math.min(index + 1, orderedKeys.length)} / {orderedKeys.length}
        </span>
        <button
          onClick={() => setPaused((p) => !p)}
          className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
          aria-label={paused ? "Play" : "Pause"}
        >
          {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
        </button>
        <button
          onClick={onClose}
          className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Slide stage — fixed-size container, perfectly centered, never resizes */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div
          className="relative pointer-events-auto overflow-hidden rounded-xl border-2"
          style={{
            width: `${stageW}px`,
            height: `${stageH}px`,
            borderColor: PURPLE,
            boxShadow: `0 0 40px 4px ${PURPLE_55}, 0 0 80px 10px ${PURPLE_35}`,
          }}
        >
          <AnimatePresence mode="wait">
            {index < orderedKeys.length && currentKey ? (
              <motion.div
                key={currentKey}
                className="absolute inset-0 flex items-center justify-center bg-black"
                initial={{ opacity: 0, filter: "blur(8px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, filter: "blur(8px)" }}
                transition={{ duration: 0.15, ease: "easeOut" }}
              >
                {/* Inner card fills the adaptive stage; image stays contained, never cropped */}
                <div className="absolute inset-0 [&>*]:!w-full [&>*]:!h-full [&_img]:!object-contain">
                  {viz && analysisImage && analysisLandmarks ? (
                    <SingleMetricImage
                      imageSrc={analysisImage}
                      landmarks={analysisLandmarks}
                      viz={viz}
                      metrics={metrics}
                      className="w-full h-full pb-0 bg-transparent rounded-none border-none shadow-none"
                      hideHoverOverlay={true}
                    />
                  ) : (
                    <div className="text-white text-center text-sm p-4 w-full h-full flex items-center justify-center">
                      Processing {currentKey}...
                    </div>
                  )}
                </div>
              </motion.div>
            ) : index === orderedKeys.length ? (
              <motion.div
                key="final-score"
                className="absolute inset-0 flex flex-col items-center justify-center bg-black/95 text-white p-8"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.2 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
              >
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="text-center"
                >
                  <h2 className="text-sm font-bold tracking-[0.2em] text-white/50 uppercase mb-8">
                    Facial Harmony Score
                  </h2>
                  <div className="text-7xl md:text-8xl font-black italic tracking-tighter" style={{ color: PURPLE, textShadow: `0 0 40px ${PURPLE}` }}>
                    {harmonyScore}<span className="text-4xl text-white/40">%</span>
                  </div>
                </motion.div>
              </motion.div>
            ) : null}
          </AnimatePresence>

        </div>
      </div>

      <p className="fixed bottom-6 inset-x-0 text-center text-xs text-white/50 font-mono tracking-wider uppercase z-20">
        Metric Reveal · Premium
      </p>
    </div>,
    document.body
  );
};

export default VideoSlideshowSummary;
