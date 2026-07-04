import React, { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { PhysiqueMetricCard } from "./PhysiqueAnalyzer"; // We'll export PhysiqueMetricCard or move it here

interface PhysiqueMetricsSlideshowProps {
  metrics: any;
  division: "classic" | "mens";
  imageSrc: string;
  landmarks: any[];
  METRIC_DETAILS: any;
  PhysiqueMetricCard: any;
  onAdjustLandmarks?: () => void;
}

const PhysiqueMetricsSlideshow = ({
  metrics,
  division,
  imageSrc,
  landmarks,
  METRIC_DETAILS,
  PhysiqueMetricCard,
  onAdjustLandmarks
}: PhysiqueMetricsSlideshowProps) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const filteredMetrics = (Object.entries(metrics) as [string, any][]).filter(([key]) => {
    if (division === "mens") {
      return key !== "totalThighWidthToWaist";
    }
    return true;
  });

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? filteredMetrics.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === filteredMetrics.length - 1 ? 0 : prev + 1));
  };

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      handleNext();
    }, 4500); // Transitions slide every 4.5 seconds

    return () => clearInterval(interval);
  }, [isPlaying, filteredMetrics.length, activeIndex]);

  if (filteredMetrics.length === 0) return null;

  const [currentKey, currentItem] = filteredMetrics[activeIndex];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-bold text-white flex items-center gap-2">
          Detailed Metric View
        </h3>
        
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-white transition-colors"
            title={isPlaying ? "Pause Slideshow" : "Play Slideshow"}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <div className="flex bg-white/5 rounded-full overflow-hidden border border-white/10">
            <button
              onClick={handlePrev}
              className="px-3 py-1.5 hover:bg-white/10 text-slate-300 transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="px-3 py-1.5 text-xs font-mono font-bold text-slate-400 flex items-center justify-center bg-black/20 min-w-[3.5rem]">
              {activeIndex + 1} / {filteredMetrics.length}
            </div>
            <button
              onClick={handleNext}
              className="px-3 py-1.5 hover:bg-white/10 text-slate-300 transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      <div className="relative max-w-xl mx-auto min-h-[500px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentKey}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="w-full h-full"
          >
            <PhysiqueMetricCard
              imageSrc={imageSrc}
              landmarks={landmarks}
              metricKey={currentKey}
              item={currentItem}
              metricInfo={METRIC_DETAILS[currentKey]}
              onAdjustLandmarks={onAdjustLandmarks}
            />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default PhysiqueMetricsSlideshow;
