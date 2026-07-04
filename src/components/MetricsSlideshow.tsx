import { useState, useMemo, useEffect } from "react";
import { ChevronLeft, ChevronRight, Play, Pause, Sliders } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import MetricImageCard, { METRIC_VISUALIZATIONS } from "./MetricImageCard";
import LandmarkReferenceGuide from "./LandmarkReferenceGuide";
import { MetricResults } from "@/lib/facialMetrics";

interface MetricsSlideshowProps {
  imageSrc: string;
  landmarks: any[];
  metrics: MetricResults;
  gender?: string;
  onAdjustLandmarks?: () => void;
}

const CATEGORIES = [
  "All",
  "Vertical Proportions",
  "Face Shape & Widths",
  "Eyes & Brows",
  "Nose Metrics",
  "Mouth & Chin",
];

const MetricsSlideshow = ({
  imageSrc,
  landmarks,
  metrics,
  gender,
  onAdjustLandmarks,
}: MetricsSlideshowProps) => {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  // Filter metrics based on category selection
  const filteredMetrics = useMemo(() => {
    if (selectedCategory === "All") return METRIC_VISUALIZATIONS;
    return METRIC_VISUALIZATIONS.filter((m) => m.category === selectedCategory);
  }, [selectedCategory]);

  // Handle active slide boundaries
  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? filteredMetrics.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === filteredMetrics.length - 1 ? 0 : prev + 1));
  };

  // Autoplay intervals
  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      handleNext();
    }, 4500); // Transitions slide every 4.5 seconds

    return () => clearInterval(interval);
  }, [isPlaying, filteredMetrics.length, activeIndex]);

  // Reset index when changing template categories
  useEffect(() => {
    setActiveIndex(0);
  }, [selectedCategory]);

  // Safe active selection
  const activeMetric = filteredMetrics[activeIndex] || filteredMetrics[0] || METRIC_VISUALIZATIONS[0];

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 justify-center border-b border-border/20 pb-4">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => {
              setSelectedCategory(cat);
              setIsPlaying(false); // pause auto-showcase on user manual change
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all border cursor-pointer select-none ${
              selectedCategory === cat
                ? "bg-primary border-primary text-primary-foreground shadow-sm shadow-primary/30"
                : "bg-muted/10 border-border/40 hover:bg-muted/20 text-muted-foreground"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Main Slideshow and Explanations split layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Metric visual card slider */}
        <div className="md:col-span-7 flex flex-col items-center space-y-5">
          <div className="relative w-full max-w-sm flex items-center justify-center">
            {/* Nav Arrows */}
            <button
              onClick={() => {
                handlePrev();
                setIsPlaying(false);
              }}
              className="absolute -left-12 z-20 p-2.5 rounded-full border border-border/60 bg-background/80 hover:bg-background shadow-lg hover:scale-105 transition-all text-foreground cursor-pointer focus:outline-none"
              aria-label="Previous metric"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <AnimatePresence mode="popLayout">
              <motion.div
                key={activeMetric.key}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.3 }}
                className="w-full max-w-md"
              >
                <MetricImageCard
                  imageSrc={imageSrc}
                  landmarks={landmarks}
                  viz={activeMetric}
                  metrics={metrics}
                  gender={gender}
                />
              </motion.div>
            </AnimatePresence>

            <button
              onClick={() => {
                handleNext();
                setIsPlaying(false);
              }}
              className="absolute -right-12 z-20 p-2.5 rounded-full border border-border/60 bg-background/80 hover:bg-background shadow-lg hover:scale-105 transition-all text-foreground cursor-pointer focus:outline-none"
              aria-label="Next metric"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Player controls */}
          <div className="flex items-center gap-4 bg-muted/10 px-4 py-2 rounded-2xl border border-white/5 shadow-md">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border flex items-center gap-1.5 transition-all select-none cursor-pointer ${
                isPlaying
                  ? "bg-amber-500/15 border-amber-500/40 text-amber-400 hover:bg-amber-500/25"
                  : "bg-violet-600/90 border-violet-500/50 hover:bg-violet-500 text-white shadow-lg glow-primary"
              }`}
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" /> Pause Auto-Scan
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" /> Play Showcase
                </>
              )}
            </button>
            <div className="text-xs text-muted-foreground select-none font-mono">
              {activeIndex + 1} / {filteredMetrics.length}
            </div>
          </div>
        </div>

        {/* Dynamic help & landmark mapping guide */}
        <div className="md:col-span-5 bg-card/40 border border-border/30 rounded-xl p-5 space-y-4 shadow-xl flex flex-col h-full justify-between">
          <div className="space-y-3">
            <div className="space-y-1">
              <span className="text-[10px] font-bold tracking-wider text-primary uppercase bg-primary/10 px-2.5 py-0.5 rounded-full">
                {activeMetric.category}
              </span>
              <h3 className="text-lg font-bold text-foreground mt-1.5">{activeMetric.label}</h3>
            </div>

            <p className="text-sm text-muted-foreground leading-relaxed">
              This metric identifies localized ratios on your facial contour, calibrated dynamically against custom settings or gender parameters. Hover over and analyze values relative to the population target distribution bounds.
            </p>

            <div className="border-t border-border/20 pt-4">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">
                Anatomical Landmarks Mapping
              </h4>
              <LandmarkReferenceGuide
                activeIndex={activeMetric.labelAnchor}
                label={activeMetric.label}
              />
            </div>
          </div>

          {/* Laser Calibration Point Adjusters triggers */}
          {onAdjustLandmarks && (
            <div className="border-t border-border/20 pt-4 space-y-2">
              <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1">
                <Sliders className="w-3 h-3" /> Manual Point Adjuster
              </h4>
              <div className="grid grid-cols-1 gap-2">
                <button
                  onClick={onAdjustLandmarks}
                  className="px-2.5 py-2 border border-violet-500/30 text-[10px] text-violet-300 font-extrabold rounded-xl bg-violet-950/20 hover:bg-violet-900/30 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  Refine Landmarks
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MetricsSlideshow;
