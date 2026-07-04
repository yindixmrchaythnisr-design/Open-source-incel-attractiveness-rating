import React, { useRef, useState, useCallback, useEffect } from "react";
import { Check, Settings2, RefreshCw, Eye, EyeOff, Sliders, Info, Sparkles, Compass } from "lucide-react";
import MagnifierLoupe from "./MagnifierLoupe";

interface Point2D {
  x: number;
  y: number;
}

interface PhysiquePointsAdjusterProps {
  imageSrc: string;
  initialLandmarks: any[]; // Pose landmarks
  onConfirm: (adjustedLandmarks: any[]) => void;
}

// 0: nose, 11: left shoulder, 12: right shoulder, 13: left elbow, 14: right elbow
// 15: left wrist, 16: right wrist, 23: left hip, 24: right hip
// 25: left knee, 26: right knee, 27: left ankle, 28: right ankle
const KEY_LANDMARKS = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];

const LANDMARK_NAMES: Record<number, string> = {
  0: "Nose Tip / Head Center",
  11: "Left Shoulder Pivot",
  12: "Right Shoulder Pivot",
  13: "Left Elbow Joint",
  14: "Right Elbow Joint",
  15: "Left Wrist Joint",
  16: "Right Wrist Joint",
  23: "Left Hip Joint",
  24: "Right Hip Joint",
  25: "Left Knee Joint",
  26: "Right Knee Joint",
  27: "Left Ankle Joint",
  28: "Right Ankle Joint"
};

const LANDMARK_DESCRIPTIONS: Record<number, string> = {
  0: "Position at the center tip of the nose for midline alignment.",
  11: "Place on the outermost bony shoulder prominence (acromion) on the left.",
  12: "Place on the outermost bony shoulder prominence (acromion) on the right.",
  13: "Align with the hinge center of the left elbow joint.",
  14: "Align with the hinge center of the right elbow joint.",
  15: "Place directly on the left wrist joint center.",
  16: "Place directly on the right wrist joint center.",
  23: "Align with the left hip crest or upper femur articulation.",
  24: "Align with the right hip crest or upper femur articulation.",
  25: "Place in the middle of the left knee cap (patella).",
  26: "Place in the middle of the right knee cap (patella).",
  27: "Position on the outer bony protrusion of the left ankle.",
  28: "Position on the outer bony protrusion of the right ankle."
};

const CONNECTIONS = [
  // Upper body (Shoulders)
  { from: 11, to: 12, label: "Shoulder Span" },
  
  // Arms
  { from: 11, to: 13, label: "Left Bicep/Tricep" },
  { from: 13, to: 15, label: "Left Forearm" },
  { from: 12, to: 14, label: "Right Bicep/Tricep" },
  { from: 14, to: 16, label: "Right Forearm" },
  
  // Torso / Sides (V-Taper paths)
  { from: 11, to: 23, label: "Left Lateral Torso" },
  { from: 12, to: 24, label: "Right Lateral Torso" },
  
  // Hips / Waist base
  { from: 23, to: 24, label: "Pelvis Span" },
  
  // Legs
  { from: 23, to: 25, label: "Left Quad/Hamstring" },
  { from: 25, to: 27, label: "Left Calf" },
  { from: 24, to: 26, label: "Right Quad/Hamstring" },
  { from: 26, to: 28, label: "Right Calf" },
  
  // Neck guidelines
  { from: 0, to: 11, label: "Neck L" },
  { from: 0, to: 12, label: "Neck R" }
];

const LANDMARK_GROUPS = [
  {
    name: "Head & Neck",
    color: "from-cyan-500 to-blue-500",
    textClass: "text-cyan-400",
    borderClass: "border-cyan-500/20",
    bgClass: "bg-cyan-500/10",
    indices: [0]
  },
  {
    name: "Upper Body & Arms",
    color: "from-violet-500 to-purple-500",
    textClass: "text-violet-400",
    borderClass: "border-violet-500/20",
    bgClass: "bg-violet-500/10",
    indices: [11, 12, 13, 14, 15, 16]
  },
  {
    name: "Pelvis & Hips",
    color: "from-fuchsia-500 to-pink-500",
    textClass: "text-fuchsia-400",
    borderClass: "border-fuchsia-500/20",
    bgClass: "bg-fuchsia-500/10",
    indices: [23, 24]
  },
  {
    name: "Lower Limbs",
    color: "from-emerald-500 to-teal-500",
    textClass: "text-emerald-400",
    borderClass: "border-emerald-500/20",
    bgClass: "bg-emerald-500/10",
    indices: [25, 26, 27, 28]
  }
];

const PhysiquePointsAdjuster = ({ imageSrc, initialLandmarks, onConfirm }: PhysiquePointsAdjusterProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [landmarks, setLandmarks] = useState<any[]>([...initialLandmarks]);
  const [imgBounds, setImgBounds] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [showWireframe, setShowWireframe] = useState<boolean>(true);
  const [wireframeOpacity, setWireframeOpacity] = useState<number>(0.75);

  const computeBounds = useCallback(() => {
    const container = containerRef.current;
    const img = imgRef.current;
    if (!container || !img || !img.naturalWidth) return;

    const cw = container.clientWidth;
    const ch = container.clientHeight;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    const scale = Math.min(cw / iw, ch / ih);
    const rw = iw * scale;
    const rh = ih * scale;
    const left = (cw - rw) / 2;
    const top = (ch - rh) / 2;

    setImgBounds({ top, left, width: rw, height: rh });
  }, []);

  useEffect(() => {
    computeBounds();
    window.addEventListener("resize", computeBounds);
    return () => window.removeEventListener("resize", computeBounds);
  }, [computeBounds]);

  const handlePointerDown = (e: React.PointerEvent, idx: number) => {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setDraggingIdx(idx);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (draggingIdx === null || !containerRef.current || !imgBounds) return;
    const rect = containerRef.current.getBoundingClientRect();
    
    // Position relative to the rendered image bounds
    let px = e.clientX - rect.left - imgBounds.left;
    let py = e.clientY - rect.top - imgBounds.top;

    // Normalize to 0-1
    let nx = px / imgBounds.width;
    let ny = py / imgBounds.height;

    nx = Math.max(0, Math.min(1, nx));
    ny = Math.max(0, Math.min(1, ny));

    setLandmarks(prev => {
      const next = [...prev];
      next[draggingIdx] = { ...next[draggingIdx], x: nx, y: ny };
      return next;
    });
  };

  const handlePointerUp = () => {
    setDraggingIdx(null);
  };

  const handleReset = () => {
    if (window.confirm("Reset all manual point refinements to original detected layout?")) {
      setLandmarks([...initialLandmarks]);
    }
  };

  const handleSymmetrize = () => {
    setLandmarks(prev => {
      const next = [...prev];
      const bilateralPairs = [
        [11, 12], // shoulders
        [13, 14], // elbows
        [15, 16], // wrists
        [23, 24], // hips
        [25, 26], // knees
        [27, 28]  // ankles
      ];

      bilateralPairs.forEach(([l, r]) => {
        const ptL = next[l];
        const ptR = next[r];
        if (!ptL || !ptR) return;

        const centerX = (ptL.x + ptR.x) / 2;
        const centerY = (ptL.y + ptR.y) / 2;
        const halfWidth = Math.abs(ptL.x - ptR.x) / 2;

        // Balance left and right symmetrically around center-x and center-y
        next[l] = {
          ...ptL,
          x: ptL.x < ptR.x ? centerX - halfWidth : centerX + halfWidth,
          y: centerY
        };
        next[r] = {
          ...ptR,
          x: ptL.x < ptR.x ? centerX + halfWidth : centerX - halfWidth,
          y: centerY
        };
      });

      // Recenter Nose tip relative to shoulders
      const pt0 = next[0];
      const pt11 = next[11];
      const pt12 = next[12];
      if (pt0 && pt11 && pt12) {
        next[0] = {
          ...pt0,
          x: (pt11.x + pt12.x) / 2
        };
      }

      return next;
    });
  };

  const activePt = draggingIdx !== null ? landmarks[draggingIdx] : null;
  const pointerX = activePt && imgBounds ? imgBounds.left + activePt.x * imgBounds.width : 0;
  const pointerY = activePt && imgBounds ? imgBounds.top + activePt.y * imgBounds.height : 0;
  const activeIdx = draggingIdx !== null ? draggingIdx : hoveredIdx;

  const getScreenCoords = (idx: number) => {
    if (!imgBounds) return { x: 0, y: 0 };
    const pt = landmarks[idx];
    if (!pt) return { x: 0, y: 0 };
    return {
      x: imgBounds.left + pt.x * imgBounds.width,
      y: imgBounds.top + pt.y * imgBounds.height,
    };
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      
      {/* Dynamic Header & Instructions */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Compass className="w-5 h-5 text-purple-400" /> Biomechanical Landmark Adjuster
          </h3>
          <p className="text-xs text-muted-foreground max-w-xl">
            Drag structural skeletal points on the canvas or click a limb segment on the list.
            Utilize symmetrical calibration lines to perfectly capture muscle ratios.
          </p>
        </div>
        
        {/* Wireframe and alignment presets */}
        <div className="flex flex-wrap gap-2.5 items-center bg-slate-950/40 p-2 rounded-xl border border-white/5">
          <div className="flex items-center gap-2 border-r border-white/5 pr-3">
            <button
              onClick={() => setShowWireframe(!showWireframe)}
              title={showWireframe ? "Hide wireframe skeleton" : "Show wireframe skeleton"}
              className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                showWireframe 
                  ? "bg-purple-600/20 text-purple-400 border-purple-500/30" 
                  : "bg-white/5 text-slate-400 border-white/5 hover:text-white"
              }`}
            >
              {showWireframe ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
            <div className="flex flex-col text-[9px] text-slate-400">
              <span className="font-bold">Skeleton</span>
              <span>{showWireframe ? "Visible" : "Hidden"}</span>
            </div>
          </div>

          {showWireframe && (
            <div className="flex items-center gap-2 border-r border-white/5 pr-3">
              <input
                type="range"
                min="0.1"
                max="1.0"
                step="0.05"
                value={wireframeOpacity}
                onChange={(e) => setWireframeOpacity(parseFloat(e.target.value))}
                className="w-16 h-1 accent-purple-500 bg-white/10 rounded-lg cursor-pointer"
                title="Skeleton Opacity"
              />
              <div className="flex flex-col text-[9px] text-slate-400">
                <span className="font-bold">Opacity</span>
                <span>{Math.round(wireframeOpacity * 100)}%</span>
              </div>
            </div>
          )}

          <div className="flex gap-1.5">
            <button
              onClick={handleSymmetrize}
              title="Symmetrize: Mirror points left & right to align horizontal offsets evenly"
              className="px-3 py-1.5 bg-cyan-600/15 hover:bg-cyan-600/30 text-cyan-400 font-semibold text-[10px] uppercase tracking-wider rounded-lg border border-cyan-500/30 transition-all flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse" /> Symmetrize
            </button>
            <button
              onClick={handleReset}
              title="Reset all points to initial coordinates"
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-[10px] uppercase tracking-wider rounded-lg border border-white/5 transition-all flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
        </div>
      </div>

      {/* Grid Layout: Canvas & Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* Left Column: Interactive Canvas */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div
            ref={containerRef}
            className="relative w-full aspect-[3/4] md:aspect-square lg:aspect-[4/3] rounded-2xl overflow-hidden select-none touch-none bg-slate-950 border border-white/10 shadow-2xl flex items-center justify-center"
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
          >
            {/* Background texture or Grid for futuristic lab environment */}
            <div className="absolute inset-0 bg-[radial-gradient(#1e1b4b_1px,transparent_1px)] [background-size:16px_16px] opacity-25 pointer-events-none" />

            <img
              ref={imgRef}
              src={imageSrc}
              alt="Adjust landmarks"
              className="absolute inset-0 w-full h-full object-contain pointer-events-none z-0"
              draggable={false}
              onLoad={computeBounds}
            />

            {/* HIGH-FIDELITY ATHLETIC WIREFRAME / SKELETON */}
            {imgBounds && showWireframe && (
              <svg 
                className="absolute inset-0 w-full h-full pointer-events-none z-10"
                style={{ opacity: wireframeOpacity }}
              >
                {/* Underlay shadow lines for visual separation */}
                {CONNECTIONS.map(({ from: idxA, to: idxB }, i) => {
                  const pA = landmarks[idxA];
                  const pB = landmarks[idxB];
                  if (!pA || !pB) return null;

                  const sA = getScreenCoords(idxA);
                  const sB = getScreenCoords(idxB);

                  const isSegmentActive = activeIdx === idxA || activeIdx === idxB;

                  return (
                    <g key={`sh-${i}`}>
                      <line
                        x1={sA.x}
                        y1={sA.y}
                        x2={sB.x}
                        y2={sB.y}
                        stroke="black"
                        strokeWidth="4"
                        strokeLinecap="round"
                        opacity="0.6"
                      />
                      <line
                        x1={sA.x}
                        y1={sA.y}
                        x2={sB.x}
                        y2={sB.y}
                        stroke={isSegmentActive ? "rgba(34, 211, 238, 0.3)" : "rgba(168, 85, 247, 0.2)"}
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                    </g>
                  );
                })}

                {/* Clean, sharp colored lines */}
                {CONNECTIONS.map((conn, i) => {
                  const pA = landmarks[conn.from];
                  const pB = landmarks[conn.to];
                  if (!pA || !pB) return null;

                  const sA = getScreenCoords(conn.from);
                  const sB = getScreenCoords(conn.to);

                  const isSegmentActive = activeIdx === conn.from || activeIdx === conn.to;

                  return (
                    <line
                      key={`ln-${i}`}
                      x1={sA.x}
                      y1={sA.y}
                      x2={sB.x}
                      y2={sB.y}
                      stroke={
                        isSegmentActive 
                          ? "#22d3ee" // bright cyan for highlighted paths
                          : "rgba(168, 85, 247, 0.85)" // beautiful neon purple
                      }
                      strokeWidth={isSegmentActive ? "2" : "1.5"}
                      strokeLinecap="round"
                      strokeDasharray={conn.from === 0 ? "3,3" : undefined} // dashed lines for collar connections
                    />
                  );
                })}
              </svg>
            )}

            {/* REAL-TIME ALIGNMENT CROSSHAIRS */}
            {imgBounds && activeIdx !== null && (
              <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
                {/* Horizontal reference rule */}
                <line
                  x1={imgBounds.left}
                  y1={getScreenCoords(activeIdx).y}
                  x2={imgBounds.left + imgBounds.width}
                  y2={getScreenCoords(activeIdx).y}
                  stroke="rgba(34, 211, 238, 0.4)" // cyan reference lines
                  strokeWidth="1"
                  strokeDasharray="3,3"
                />
                {/* Vertical reference rule */}
                <line
                  x1={getScreenCoords(activeIdx).x}
                  y1={imgBounds.top}
                  x2={getScreenCoords(activeIdx).x}
                  y2={imgBounds.top + imgBounds.height}
                  stroke="rgba(34, 211, 238, 0.4)"
                  strokeWidth="1"
                  strokeDasharray="3,3"
                />
                {/* Intersect badge info */}
                <text
                  x={getScreenCoords(activeIdx).x + 12}
                  y={getScreenCoords(activeIdx).y - 12}
                  fill="#22d3ee"
                  fontSize="9px"
                  fontFamily="monospace"
                  className="font-bold drop-shadow-md select-none bg-black/80"
                >
                  X: {Math.round(landmarks[activeIdx].x * 100)}% | Y: {Math.round(landmarks[activeIdx].y * 100)}%
                </text>
              </svg>
            )}

            {/* LOUPE MAGNIFIER OVERLAY */}
            <MagnifierLoupe
              sourceImage={imgRef.current}
              pointerX={pointerX}
              pointerY={pointerY}
              normalizedX={activePt ? activePt.x : 0}
              normalizedY={activePt ? activePt.y : 0}
              visible={draggingIdx !== null}
              color="rgba(168, 85, 247, 0.85)"
            />

            {/* CALIBRATION TARGET PIN HANDLES */}
            {imgBounds && KEY_LANDMARKS.map(idx => {
              const pt = landmarks[idx];
              if (!pt) return null;
              
              const px = imgBounds.left + pt.x * imgBounds.width;
              const py = imgBounds.top + pt.y * imgBounds.height;
              const isDragging = draggingIdx === idx;
              const isHovered = hoveredIdx === idx;
              const isGroupHighlighted = activeIdx === idx;

              return (
                <div
                  key={`handle-${idx}`}
                  className="absolute z-20"
                  style={{ left: px, top: py, transform: "translate(-50%, -50%)" }}
                >
                  <div
                    className="w-8 h-8 flex items-center justify-center cursor-grab active:cursor-grabbing"
                    onPointerDown={(e) => handlePointerDown(e, idx)}
                    onPointerEnter={() => setHoveredIdx(idx)}
                    onPointerLeave={() => setHoveredIdx(null)}
                  >
                    {/* Ring animations */}
                    <div className="relative">
                      {isGroupHighlighted && (
                        <div className="absolute -inset-2.5 rounded-full border border-cyan-400/40 animate-ping duration-1000" />
                      )}
                      
                      {/* Interactive Point Core */}
                      <div
                        className={`w-3.5 h-3.5 rounded-full border-1.5 border-white shadow-lg transition-all ${
                          isDragging 
                            ? "bg-cyan-400 scale-150 ring-4 ring-cyan-400/30" 
                            : isHovered 
                              ? "bg-fuchsia-400 scale-125 ring-2 ring-fuchsia-400/20" 
                              : "bg-purple-600 hover:bg-purple-400"
                        }`}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick HUD for targeted item */}
          <div className="bg-slate-900/60 rounded-xl p-3 border border-white/5 flex items-center gap-3">
            <div className="p-2 bg-purple-500/10 rounded-lg border border-purple-500/20">
              <Info className="w-4 h-4 text-purple-400" />
            </div>
            <div className="text-left flex-1 min-w-0">
              {activeIdx !== null ? (
                <>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-white uppercase tracking-wider">
                      {LANDMARK_NAMES[activeIdx]}
                    </span>
                    <span className="text-[9px] font-mono font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-2 py-0.5 rounded-full">
                      Point {activeIdx}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">
                    {LANDMARK_DESCRIPTIONS[activeIdx] || "Fine-tune the horizontal and vertical placement of this marker."}
                  </p>
                </>
              ) : (
                <>
                  <span className="text-xs font-semibold text-slate-400">
                    Skeletal HUD Offline
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Hover or drag any target calibration handle on the image to preview details.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Categorized Point Selection and Biomechanics Panel */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="glass rounded-2xl border border-white/5 p-4 flex flex-col h-full bg-slate-900/40">
            
            <div className="flex items-center gap-2 mb-3">
              <Sliders className="w-4 h-4 text-purple-400" />
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                Anatomical Groups
              </span>
            </div>

            {/* Interactive list sorted by biomechanical zones */}
            <div className="flex-1 overflow-y-auto space-y-4 max-h-[50vh] pr-1 scrollbar-thin">
              {LANDMARK_GROUPS.map((group, groupIdx) => (
                <div key={groupIdx} className="space-y-1.5">
                  <div className="flex items-center gap-1.5 px-1">
                    <div className={`w-1.5 h-1.5 rounded-full bg-gradient-to-r ${group.color}`} />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {group.name}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-1">
                    {group.indices.map(idx => {
                      const isTargeted = activeIdx === idx;
                      const pt = landmarks[idx];
                      
                      return (
                        <div
                          key={idx}
                          onMouseEnter={() => setHoveredIdx(idx)}
                          onMouseLeave={() => setHoveredIdx(null)}
                          className={`flex items-center justify-between p-2 rounded-lg border text-left transition-all ${
                            isTargeted 
                              ? `bg-slate-950/80 border-cyan-500/30 ring-1 ring-cyan-500/15 shadow-md` 
                              : `bg-slate-950/20 hover:bg-slate-950/50 border-white/5`
                          }`}
                        >
                          <div className="min-w-0 flex-1 flex items-center gap-2">
                            <div className={`w-1.5 h-1.5 rounded-full ${isTargeted ? "bg-cyan-400" : "bg-purple-500/40"}`} />
                            <div className="truncate">
                              <div className={`text-[11px] font-bold ${isTargeted ? "text-cyan-300" : "text-slate-300"}`}>
                                {LANDMARK_NAMES[idx]?.split(" / ")[0]}
                              </div>
                              <div className="text-[9px] text-slate-500 font-mono truncate">
                                Point {idx}
                              </div>
                            </div>
                          </div>

                          {pt && (
                            <div className="text-right flex-shrink-0 pl-2">
                              <span className={`text-[9px] font-mono font-bold ${isTargeted ? "text-cyan-400" : "text-purple-400/80"}`}>
                                {Math.round(pt.x * 100)}%, {Math.round(pt.y * 100)}%
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick calibration tips */}
            <div className="mt-4 pt-3 border-t border-white/5 bg-purple-500/5 p-3 rounded-xl border border-purple-500/10 text-left space-y-1.5">
              <span className="text-[10px] font-bold text-purple-300 uppercase tracking-wider flex items-center gap-1">
                <Info className="w-3 h-3 text-purple-300" /> Pro Calibration Tip:
              </span>
              <p className="text-[10px] text-purple-200/80 leading-relaxed">
                Ensure your camera is aligned at chest height and your hands are placed naturally by your thighs. Symmetrical landmarks prevent distortion of the shoulder-to-waist ratio!
              </p>
            </div>
          </div>
        </div>

      </div>

      {/* Confirmation & Final Submit */}
      <div className="flex justify-center pt-2">
        <button
          onClick={() => onConfirm(landmarks)}
          className="px-10 py-3.5 bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 rounded-xl text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all active:scale-95 shadow-lg shadow-purple-500/10 hover:shadow-purple-500/20 shrink-0 cursor-pointer"
        >
          <Check className="w-4 h-4" />
          Lock In Calibration & Compute Physique Ratings
        </button>
      </div>

    </div>
  );
};

export default PhysiquePointsAdjuster;
