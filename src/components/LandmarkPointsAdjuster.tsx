import React, { useRef, useState, useCallback, useEffect } from "react";
import { Check, Settings2 } from "lucide-react";
import MagnifierLoupe from "./MagnifierLoupe";

interface Point2D {
  x: number;
  y: number;
}

interface LandmarkPointsAdjusterProps {
  imageSrc: string;
  initialLandmarks: any[]; // The full 478 landmarks
  onConfirm: (adjustedLandmarks: any[]) => void;
}

const KEY_LANDMARKS = [
  10, 152, 168, 1, 2, 234, 454, 172, 397, 21, 251, 33, 133, 263, 362, 
  159, 145, 386, 374, 107, 70, 336, 300, 105, 334, 102, 331, 61, 291, 
  0, 13, 14, 17, 37, 267, 468, 473, 149, 378
];

const LANDMARK_NAMES: Record<number, string> = {
  10: "Forehead Center",
  152: "Chin Point",
  168: "Glabella (Between Eyebrows)",
  1: "Nose Tip",
  2: "Subnasale (Nose Base)",
  234: "Left Cheekbone",
  454: "Right Cheekbone",
  172: "Left Jaw Outer Angle",
  397: "Right Jaw Outer Angle",
  21: "Left Temple",
  251: "Right Temple",
  33: "Left Eye Outer Corner",
  133: "Left Eye Inner Corner",
  263: "Right Eye Outer Corner",
  362: "Right Eye Inner Corner",
  159: "Left Upper Eyelid",
  145: "Left Lower Eyelid",
  386: "Right Upper Eyelid",
  374: "Right Lower Eyelid",
  107: "Left Eyebrow Inner End",
  70: "Left Eyebrow Outer End",
  336: "Right Eyebrow Inner End",
  300: "Right Eyebrow Outer End",
  105: "Left Eyebrow Arch Peak",
  334: "Right Eyebrow Arch Peak",
  102: "Left Nostril Wing",
  331: "Right Nostril Wing",
  61: "Left Mouth Corner",
  291: "Right Mouth Corner",
  0: "Upper Lip Top Center",
  13: "Upper Lip Bottom Edge",
  14: "Lower Lip Top Edge",
  17: "Lower Lip Bottom Center",
  37: "Left Upper Lip Peak",
  267: "Right Upper Lip Peak",
  468: "Left Pupil Center",
  473: "Right Pupil Center",
  149: "Left Jaw Midpoint",
  378: "Right Jaw Midpoint"
};

const LandmarkPointsAdjuster = ({ imageSrc, initialLandmarks, onConfirm }: LandmarkPointsAdjusterProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [landmarks, setLandmarks] = useState<any[]>([...initialLandmarks]);
  const [imgBounds, setImgBounds] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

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

  const activePt = draggingIdx !== null ? landmarks[draggingIdx] : null;
  const pointerX = activePt && imgBounds ? imgBounds.left + activePt.x * imgBounds.width : 0;
  const pointerY = activePt && imgBounds ? imgBounds.top + activePt.y * imgBounds.height : 0;
  const activeIdx = draggingIdx !== null ? draggingIdx : hoveredIdx;

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="text-center space-y-2">
         <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 justify-center">
            <Settings2 className="w-4 h-4 text-violet-400" /> Refine Facial Landmarks
         </h3>
         <p className="text-xs text-muted-foreground w-full max-w-sm">
            Drag any of the highlighted keypoints to manually adjust their position. You can fine-tune the detection for better accuracy.
         </p>
         <div className="h-6 flex items-center justify-center mt-1">
           {activeIdx !== null ? (
             <span className="text-xs font-mono font-bold bg-violet-500/10 text-violet-400 border border-violet-500/20 px-3 py-0.5 rounded-full animate-pulse">
               Targeting: {LANDMARK_NAMES[activeIdx] || `Point ${activeIdx}`}
             </span>
           ) : (
             <span className="text-xs font-mono text-slate-500">
               Hover or drag a keypoint to identify its target location
             </span>
           )}
         </div>
      </div>
 
       <div
         ref={containerRef}
         className="relative w-full max-w-xl max-h-[70vh] aspect-[3/4] md:aspect-square lg:aspect-[4/3] rounded-2xl overflow-hidden select-none touch-none bg-black border border-white/10 shadow-2xl"
         onPointerMove={handlePointerMove}
         onPointerUp={handlePointerUp}
         onPointerLeave={handlePointerUp}
       >
         <img
           ref={imgRef}
           src={imageSrc}
           alt="Adjust landmarks"
           className="absolute inset-0 w-full h-full object-contain pointer-events-none"
           draggable={false}
           onLoad={computeBounds}
         />
 
         <MagnifierLoupe
           sourceImage={imgRef.current}
           pointerX={pointerX}
           pointerY={pointerY}
           normalizedX={activePt ? activePt.x : 0}
           normalizedY={activePt ? activePt.y : 0}
           visible={draggingIdx !== null}
           color="rgba(139, 92, 246, 0.85)"
         />
 
         {imgBounds && KEY_LANDMARKS.map(idx => {
           const pt = landmarks[idx];
           if (!pt) return null;
           
           const px = imgBounds.left + pt.x * imgBounds.width;
           const py = imgBounds.top + pt.y * imgBounds.height;
           const isDragging = draggingIdx === idx;
           const isHovered = hoveredIdx === idx;
           const name = LANDMARK_NAMES[idx] || `Point ${idx}`;
 
           return (
             <div
               key={idx}
               className="absolute z-10"
               style={{ left: px, top: py, transform: "translate(-50%, -50%)" }}
             >
               {/* Hit area larger than point for better ergonomics */}
               <div
                 className="w-6 h-6 flex items-center justify-center cursor-grab active:cursor-grabbing"
                 onPointerDown={(e) => handlePointerDown(e, idx)}
                 onPointerEnter={() => setHoveredIdx(idx)}
                 onPointerLeave={() => setHoveredIdx(null)}
               >
                 <div
                   className={`w-3 h-3 rounded-full border border-white transition-all ${
                     isDragging 
                       ? "bg-cyan-400 scale-150 ring-4 ring-cyan-400/30" 
                       : isHovered 
                         ? "bg-violet-400 scale-125 ring-2 ring-violet-400/20" 
                         : "bg-violet-500/80 hover:bg-violet-400"
                   }`}
                 />
               </div>

               {/* Floating Tooltip */}
               {(isHovered || isDragging) && (
                 <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-slate-950/95 backdrop-blur-md text-[10px] font-semibold text-violet-200 whitespace-nowrap rounded-md border border-violet-500/30 shadow-2xl pointer-events-none z-50 animate-in fade-in slide-in-from-bottom-1 duration-150">
                   {name}
                 </div>
               )}
             </div>
           );
         })}
       </div>
 
       <button
         onClick={() => onConfirm(landmarks)}
         className="px-6 py-2.5 bg-violet-600 hover:bg-violet-500 rounded-xl text-white font-bold text-xs flex items-center gap-2 glow-primary transition-all active:scale-95 shadow-md"
       >
         <Check className="w-4 h-4" />
         Confirm Points & Start Analysis
       </button>
     </div>
   );
 };

export default LandmarkPointsAdjuster;
