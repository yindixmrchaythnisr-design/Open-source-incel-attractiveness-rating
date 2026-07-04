import { useEffect, useRef, useState } from "react";
import { MetricResults, METRIC_RANGES, getMetricScore, getScoreColor, getGenderRanges } from "@/lib/facialMetrics";

interface Landmark {
  x: number;
  y: number;
  z?: number;
}

// Category colors: { horizontal, vertical } glow pairs
const CATEGORY_COLORS: Record<string, { h: string; v: string }> = {
  "Vertical Proportions": { h: "#60a5fa", v: "#34d399" },
  "Face Shape & Widths": { h: "#818cf8", v: "#fbbf24" },
  "Eyes & Brows":        { h: "#e879f9", v: "#60a5fa" },
  "Nose Metrics":        { h: "#f87171", v: "#34d399" }, 
  "Mouth & Chin":        { h: "#c084fc", v: "#fbbf24" }, 
};

export interface MetricVisualization {
  key: keyof MetricResults;
  category: string;
  label: string;
  /** Default landmark pairs for simple line drawing. Ignored if customDraw exists. */
  lines: [number, number][];
  labelAnchor: number;
}

export const METRIC_VISUALIZATIONS: MetricVisualization[] = [
  // Vertical Proportions — brow boundary is the higher of landmarks 105/334
  { key: "top_third_percent", category: "Vertical Proportions", label: "Top Third",
    lines: [], labelAnchor: 10 },
  { key: "middle_third_percent", category: "Vertical Proportions", label: "Middle Third",
    lines: [], labelAnchor: 105 },
  { key: "lower_third_percent", category: "Vertical Proportions", label: "Lower Third",
    lines: [], labelAnchor: 2 },

  // Face Shape & Widths
  { key: "face_width_to_height_ratio", category: "Face Shape & Widths", label: "Face Width-to-Height",
    lines: [], labelAnchor: 454 },
  { key: "total_facial_width_to_height_ratio", category: "Face Shape & Widths", label: "Total Facial Ratio",
    lines: [[234, 454], [10, 152]], labelAnchor: 10 },
  // Bigonial: custom draw — cheekbone horizontal + jaw horizontal at lip gap
  { key: "bigonial_width_percent", category: "Face Shape & Widths", label: "Bigonial Width",
    lines: [], labelAnchor: 397 },
  // Bitemporal vs cheekbone
  { key: "bitemporal_width_percent", category: "Face Shape & Widths", label: "Bitemporal Width",
    lines: [[21, 251], [234, 454]], labelAnchor: 251 },
  // Cheekbone height: vertical from zygion down to jaw angle (not chin)
  { key: "cheekbone_height_percent", category: "Face Shape & Widths", label: "Cheekbone Height",
    lines: [], labelAnchor: 234 },
  // Mid-face ratio: pupil-to-pupil horizontal + nasion-to-subnasale vertical
  { key: "mid_face_ratio", category: "Face Shape & Widths", label: "Mid-Face Ratio",
    lines: [], labelAnchor: 468 },

  // Eyes & Brows
  { key: "lateral_canthal_tilt_deg", category: "Eyes & Brows", label: "Canthal Tilt",
    lines: [[33, 133], [263, 362]], labelAnchor: 263 },
  // Brow tilt: from brow tail (outer) to brow head (inner) — ref shows medial-to-lateral line
  { key: "eye_brow_tilt_deg", category: "Eyes & Brows", label: "Brow Tilt",
    lines: [], labelAnchor: 300 },
  // Eye aspect ratio: horizontal width + vertical height of each eye
  { key: "eye_aspect_ratio", category: "Eyes & Brows", label: "Eye Aspect Ratio",
    lines: [], labelAnchor: 159 },
  { key: "eye_separation_ratio", category: "Eyes & Brows", label: "Eye Separation",
    lines: [], labelAnchor: 468 },
  // One eye apart: medial canthus to medial canthus (intercanthal)
  { key: "one_eye_apart_ratio", category: "Eyes & Brows", label: "One Eye Apart",
    lines: [[133, 362]], labelAnchor: 133 },
  // Brow setedness: horizontal brow line + horizontal pupil line, vertical gap
  { key: "eyebrow_low_setedness", category: "Eyes & Brows", label: "Brow Setedness",
    lines: [], labelAnchor: 107 },
  // Brow length ratio
  { key: "brow_length_to_face_width_ratio", category: "Eyes & Brows", label: "Brow Length Ratio",
    lines: [[107, 70], [336, 300], [234, 454]], labelAnchor: 70 },
  // IPD-mouth ratio
  { key: "interpupillary_mouth_width_ratio", category: "Eyes & Brows", label: "IPD-Mouth Ratio",
    lines: [[468, 473], [61, 291]], labelAnchor: 468 },

  // Nose Metrics
  // Nose bridge ratio
  { key: "nose_bridge_to_nose_width_ratio", category: "Nose Metrics", label: "Nose Bridge Ratio",
    lines: [[168, 2], [102, 331]], labelAnchor: 168 },
  // Alar angle: V from outer canthi to subnasale (ref: outer part of eyes to nose base, ~90°)
  { key: "ipsilateral_alar_angle_deg", category: "Nose Metrics", label: "Alar Angle",
    lines: [], labelAnchor: 2 },
  // Intercanthal-nasal ratio
  { key: "intercanthal_nosal_width_ratio", category: "Nose Metrics", label: "Intercanthal-Nasal",
    lines: [[133, 362], [102, 331]], labelAnchor: 362 },
  // Nose tip position: vertical distance from alar base line to nose tip
  { key: "nose_tip_position_mm", category: "Nose Metrics", label: "Nose Tip Position",
    lines: [], labelAnchor: 1 },

  // Mouth & Chin
  { key: "lower_lip_to_upper_lip_ratio", category: "Mouth & Chin", label: "Lip Ratio",
    lines: [[0, 13], [14, 17]], labelAnchor: 17 },
  // Mouth-nose ratio
  { key: "mouth_to_nose_width_ratio", category: "Mouth & Chin", label: "Mouth-Nose Ratio",
    lines: [[61, 291], [102, 331]], labelAnchor: 291 },
  { key: "mouth_corner_position_mm", category: "Mouth & Chin", label: "Mouth Corner Pos",
    lines: [[61, 61], [291, 291]], labelAnchor: 61 },
  // Cupid's bow depth: vertical gap from bow peaks to center dip
  { key: "cupid_bow_depth_mm", category: "Mouth & Chin", label: "Cupid's Bow Depth",
    lines: [], labelAnchor: 0 },
  // Jaw angle: V from gonion points to chin, following jaw contour
  { key: "jaw_frontal_angle_deg", category: "Mouth & Chin", label: "Jaw Angle",
    lines: [], labelAnchor: 152 },
  { key: "chin_to_mouth_width_ratio", category: "Mouth & Chin", label: "Chin-Mouth Ratio",
    lines: [[149, 378], [61, 291]], labelAnchor: 149 },

  // Nose-Face Width
  { key: "nose_width_to_face_width_ratio", category: "Nose Metrics", label: "Nose-Face Width",
    lines: [[102, 331], [234, 454]], labelAnchor: 102 },

  // Nasal Index (nose width / nose height)
  { key: "nasal_index", category: "Nose Metrics", label: "Nasal Index",
    lines: [[102, 331], [168, 2]], labelAnchor: 331 },

  // Orbital Width Ratio (eye width / face width)
  { key: "orbital_width_ratio", category: "Eyes & Brows", label: "Orbital Width",
    lines: [[33, 133], [234, 454]], labelAnchor: 33 },

  // Philtrum Ratio (philtrum height / chin height)
  { key: "philtrum_ratio", category: "Mouth & Chin", label: "Philtrum Ratio",
    lines: [[2, 0], [17, 152]], labelAnchor: 0 },

  // Lip Fullness Index (total lip height / lower face height)
  { key: "lip_fullness_index", category: "Mouth & Chin", label: "Lip Fullness",
    lines: [[0, 17], [2, 152]], labelAnchor: 17 },
];

// Cache to prevent flickers/blinking on slide transitions due to async loader
const dimsCache: Record<string, { w: number; h: number }> = {};

export const SingleMetricImage = ({ imageSrc, landmarks, viz, metrics, className = "aspect-[3/4]", hideHoverOverlay = false }: SingleMetricImageProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(() => !!dimsCache[imageSrc]);
  const [imgDims, setImgDims] = useState(() => dimsCache[imageSrc] || { w: 0, h: 0 });
  const [animationProgress, setAnimationProgress] = useState(0);
  const [animationKey, setAnimationKey] = useState(0);

  useEffect(() => {
    if (dimsCache[imageSrc]) {
      setImgDims(dimsCache[imageSrc]);
      setReady(true);
      return;
    }
    const img = new Image();
    img.onload = () => {
      const gDims = { w: img.naturalWidth, h: img.naturalHeight };
      dimsCache[imageSrc] = gDims;
      setImgDims(gDims);
      setReady(true);
    };
    img.src = imageSrc;
  }, [imageSrc]);

    // RequestAnimationFrame scan player
  useEffect(() => {
    setAnimationProgress(0);
    let startTime: number | null = null;
    const duration = 1000; // 1.0s sweep animation duration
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
  }, [viz.key, imageSrc, animationKey]);

  useEffect(() => {
    if (!ready || !canvasRef.current || !containerRef.current) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = container.getBoundingClientRect();
    const displayW = rect.width;
    const displayH = rect.height;
    const dpr = window.devicePixelRatio || 1;

    canvas.width = displayW * dpr;
    canvas.height = displayH * dpr;
    canvas.style.width = `${displayW}px`;
    canvas.style.height = `${displayH}px`;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, displayW, displayH);

    // object-contain math
    const imgAspect = imgDims.w / imgDims.h;
    const containerAspect = displayW / displayH;
    let drawW: number, drawH: number, offX: number, offY: number;
    if (imgAspect > containerAspect) {
      drawW = displayW; drawH = displayW / imgAspect;
      offX = 0; offY = (displayH - drawH) / 2;
    } else {
      drawH = displayH; drawW = displayH * imgAspect;
      offX = (displayW - drawW) / 2; offY = 0;
    }

    const toX = (lm: Landmark) => offX + lm.x * drawW;
    const toY = (lm: Landmark) => offY + lm.y * drawH;

    const catColors = CATEGORY_COLORS[viz.category] || { h: "#ffffff", v: "#ffffff" };
    const color = catColors.h; // default to horizontal color
    const vColor = catColors.v; // vertical color
    const range = METRIC_RANGES[viz.key];
    const value = metrics[viz.key];
    const score = getMetricScore(value, range.min, range.max, viz.key);
    const scoreColorName = getScoreColor(score);
    // Keep this one as #fbbf24 since it determines the UI pill/badge color
    const scoreColor = scoreColorName === "green" ? "#34d399" : scoreColorName === "yellow" ? "#fbbf24" : "#f87171";

    const setupStroke = (c?: string) => {
      const col = c || color;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = col;
      ctx.shadowBlur = 14;
      // Double-draw for stronger glow
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.shadowBlur = 28;
      ctx.shadowColor = col;
      ctx.lineWidth = 5;
      ctx.restore();
    };

    const drawLine = (x1: number, y1: number, x2: number, y2: number) => {
      // Trace line drawing based on animationProgress
      const currentX2 = x1 + (x2 - x1) * animationProgress;
      const currentY2 = y1 + (y2 - y1) * animationProgress;

      // Outer glow pass
      ctx.save();
      ctx.globalAlpha = 0.3 * animationProgress;
      ctx.lineWidth = 6;
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(currentX2, currentY2);
      ctx.stroke();
      ctx.restore();
      // Sharp inner line
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(currentX2, currentY2);
      ctx.stroke();
    };

    const drawDot = (x: number, y: number, r = 3.5, c?: string) => {
      if (animationProgress < 0.2) return;
      const col = c || color;
      const currentR = r * Math.min(1.0, (animationProgress - 0.2) / 0.8);

      // Outer glow
      ctx.save();
      ctx.shadowColor = col;
      ctx.shadowBlur = 18;
      ctx.globalAlpha = 0.5 * animationProgress;
      ctx.beginPath();
      ctx.arc(x, y, currentR + 2, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.restore();
      // Inner dot
      ctx.beginPath();
      ctx.arc(x, y, currentR, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 10;
      ctx.fill();
    };

    // Glowing value pill — reusable
    const drawGlowPill = (cx: number, cy: number, text: string, sc: string) => {
      if (animationProgress < 0.6) return;
      const fade = Math.min(1.0, (animationProgress - 0.6) / 0.4);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.font = "bold 13px system-ui, sans-serif";
      const tw = ctx.measureText(text).width;
      const pw = tw + 20, ph = 26;
      const px = cx - pw / 2, py = cy - ph / 2;
      // Outer glow
      ctx.shadowColor = sc;
      ctx.shadowBlur = 16;
      ctx.fillStyle = "rgba(0,0,0,0.85)";
      ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 10); ctx.fill();
      // Second pass for stronger glow
      ctx.shadowBlur = 8;
      ctx.strokeStyle = sc;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 10); ctx.stroke();
      // Text
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ffffff";
      ctx.fillText(text, px + 10, py + 17);
      ctx.restore();
    };

    setupStroke();

    // ===== Custom drawing per metric key =====
    let customHandled = false;
    // Helper: brow boundary = higher of left/right brow peaks (105, 334)
    const browBoundary = landmarks[105].y < landmarks[334].y ? landmarks[105] : landmarks[334];

    if (viz.key === "top_third_percent" || viz.key === "middle_third_percent" || viz.key === "lower_third_percent") {
      customHandled = true;
      const top = landmarks[10];
      const sub = landmarks[2];
      const chin = landmarks[152];
      const midX = (toX(landmarks[168]) + toX(landmarks[1])) / 2;

      const topY = toY(top);
      const browY = toY(browBoundary);
      const subY = toY(sub);
      const chinY = toY(chin);

      const segTop = viz.key === "top_third_percent" ? topY : viz.key === "middle_third_percent" ? browY : subY;
      const segBot = viz.key === "top_third_percent" ? browY : viz.key === "middle_third_percent" ? subY : chinY;

      drawLine(midX, segTop, midX, segBot);
      drawDot(midX, segTop); drawDot(midX, segBot);
    }

    if (viz.key === "face_width_to_height_ratio") {
      customHandled = true;
      // Horizontal: left cheekbone to right cheekbone (234, 454)
      const lf = landmarks[234], rf = landmarks[454];
      drawLine(toX(lf), toY(lf), toX(rf), toY(rf));
      drawDot(toX(lf), toY(lf)); drawDot(toX(rf), toY(rf));
      // Vertical: glabella (168) to upper lip (0) along face midline
      const midX = (toX(lf) + toX(rf)) / 2;
      const glab = landmarks[168], ulip = landmarks[0];
      setupStroke("#ffffb5");
      drawLine(midX, toY(glab), midX, toY(ulip));
      drawDot(midX, toY(glab), 3.5, "#ffffb5");
      drawDot(midX, toY(ulip), 3.5, "#ffffb5");
    }

    if (viz.key === "bigonial_width_percent") {
      customHandled = true;
      // Cheekbone width: horizontal line at zygion level
      const lz = landmarks[234], rz = landmarks[454];
      const zyY = (toY(lz) + toY(rz)) / 2;
      drawLine(toX(lz), zyY, toX(rz), zyY);
      drawDot(toX(lz), zyY); drawDot(toX(rz), zyY);

      // Jaw width: dots at gonion (true mandibular angle); line passes through lip gap
      const lj = landmarks[172] ?? landmarks[147];
      const rj = landmarks[397] ?? landmarks[361];
      const lipGapY = (toY(landmarks[13]) + toY(landmarks[14])) / 2;
      setupStroke("#ffffb5");
      drawLine(toX(lj), lipGapY, toX(rj), lipGapY);
      drawDot(toX(lj), lipGapY, 3.5, "#ffffb5");
      drawDot(toX(rj), lipGapY, 3.5, "#ffffb5");
    }

    if (viz.key === "cheekbone_height_percent") {
      customHandled = true;
      // Vertical line from zygion (234) straight down to jaw angle (172) — same X
      const zy = landmarks[234];
      const jaw = landmarks[172];
      const x = toX(zy);
      drawLine(x, toY(zy), x, toY(jaw));
      drawDot(x, toY(zy)); drawDot(x, toY(jaw));
    }

    if (viz.key === "mid_face_ratio") {
      customHandled = true;
      // Horizontal line between pupils (468, 473) — interpupillary distance
      const lp = landmarks[468] || landmarks[133];
      const rp = landmarks[473] || landmarks[362];
      const lpx = toX(lp), lpy = toY(lp), rpx = toX(rp), rpy = toY(rp);
      drawLine(lpx, lpy, rpx, rpy);
      drawDot(lpx, lpy); drawDot(rpx, rpy);
      // Vertical line from glabella (168) to upper lip center (0) — mid-face height
      const nasion = landmarks[168], upperLip = landmarks[0];
      const nx = toX(nasion), ny = toY(nasion), ulx = toX(upperLip), uly = toY(upperLip);
      setupStroke("#ffffb5");
      // Draw vertical at the midpoint X of the face
      const midX = (lpx + rpx) / 2;
      drawLine(midX, ny, midX, uly);
      drawDot(midX, ny, 3.5, "#ffffb5");
      drawDot(midX, uly, 3.5, "#ffffb5");
      // Small horizontal ticks at top and bottom of vertical line
      const tickW = 6;
      ctx.lineWidth = 1.5;
      drawLine(midX - tickW, ny, midX + tickW, ny);
      drawLine(midX - tickW, uly, midX + tickW, uly);
    }

    if (viz.key === "brow_length_to_face_width_ratio") {
      customHandled = true;
      // Left brow: inner(107) → outer(70)
      const lbi = landmarks[107], lbo = landmarks[70];
      // Right brow: inner(336) → outer(300)
      const rbi = landmarks[336], rbo = landmarks[300];
      // Face width: left(234) → right(454)
      const fl = landmarks[234], fr = landmarks[454];
      // Draw brow lines (cyan)
      drawLine(toX(lbo), toY(lbo), toX(lbi), toY(lbi));
      drawDot(toX(lbo), toY(lbo)); drawDot(toX(lbi), toY(lbi));
      drawLine(toX(rbo), toY(rbo), toX(rbi), toY(rbi));
      drawDot(toX(rbo), toY(rbo)); drawDot(toX(rbi), toY(rbi));
      // Draw face width line (light yellow, slightly below brows)
      setupStroke("#ffffb5");
      const fwy = Math.max(toY(lbo), toY(rbo)) + 12;
      drawLine(toX(fl), fwy, toX(fr), fwy);
      drawDot(toX(fl), fwy, 3.5, "#ffffb5");
      drawDot(toX(fr), fwy, 3.5, "#ffffb5");
      // Tick marks at face width endpoints
      ctx.lineWidth = 1.5;
      drawLine(toX(fl), fwy - 5, toX(fl), fwy + 5);
      drawLine(toX(fr), fwy - 5, toX(fr), fwy + 5);
    }

    if (viz.key === "eye_brow_tilt_deg") {
      customHandled = true;
      const lbi = landmarks[107], lbo = landmarks[70];
      const rbi = landmarks[336], rbo = landmarks[300];
      drawLine(toX(lbo), toY(lbo), toX(lbi), toY(lbi));
      drawDot(toX(lbo), toY(lbo)); drawDot(toX(lbi), toY(lbi));
      drawLine(toX(rbo), toY(rbo), toX(rbi), toY(rbi));
      drawDot(toX(rbo), toY(rbo)); drawDot(toX(rbi), toY(rbi));
      // Dashed horizontal reference
      const avgY = (toY(lbo) + toY(rbo)) / 2;
      ctx.setLineDash([4, 4]); ctx.globalAlpha = 0.5;
      drawLine(toX(lbo), avgY, toX(rbo), avgY);
      ctx.setLineDash([]); ctx.globalAlpha = 1;
    }

    if (viz.key === "eye_aspect_ratio") {
      customHandled = true;
      // Left eye: horizontal width line + vertical height line (centered)
      const lo = landmarks[33], li = landmarks[133];
      const lt = landmarks[159], lb = landmarks[145];
      // Horizontal (width)
      drawLine(toX(lo), toY(lo), toX(li), toY(li));
      drawDot(toX(lo), toY(lo)); drawDot(toX(li), toY(li));
      // Vertical (height) — at the horizontal midpoint of the eye, strictly vertical
      const midX = (toX(lo) + toX(li)) / 2;
      setupStroke("#ffffb5");
      drawLine(midX, toY(lt), midX, toY(lb));
      drawDot(midX, toY(lt), 3.5, "#ffffb5"); drawDot(midX, toY(lb), 3.5, "#ffffb5");

      // Right eye
      const ro = landmarks[263], ri = landmarks[362];
      const rt = landmarks[386], rb = landmarks[374];
      setupStroke(color);
      drawLine(toX(ro), toY(ro), toX(ri), toY(ri));
      drawDot(toX(ro), toY(ro)); drawDot(toX(ri), toY(ri));
      const midX2 = (toX(ro) + toX(ri)) / 2;
      setupStroke("#ffffb5");
      drawLine(midX2, toY(rt), midX2, toY(rb));
      drawDot(midX2, toY(rt), 3.5, "#ffffb5"); drawDot(midX2, toY(rb), 3.5, "#ffffb5");
    }

    if (viz.key === "lateral_canthal_tilt_deg") {
      customHandled = true;
      const lo = landmarks[33], li = landmarks[133];
      const ro = landmarks[263], ri = landmarks[362];
      drawLine(toX(lo), toY(lo), toX(li), toY(li));
      drawDot(toX(lo), toY(lo)); drawDot(toX(li), toY(li));
      drawLine(toX(ro), toY(ro), toX(ri), toY(ri));
      drawDot(toX(ro), toY(ro)); drawDot(toX(ri), toY(ri));
      // Dashed horizontal reference
      ctx.setLineDash([4, 4]); ctx.globalAlpha = 0.5;
      const refY = (toY(lo) + toY(ro)) / 2;
      drawLine(toX(lo), refY, toX(ri), refY);
      ctx.setLineDash([]); ctx.globalAlpha = 1;
    }

    if (viz.key === "eye_separation_ratio") {
      customHandled = true;
      // Pupil-to-pupil line (IPD)
      const lp = landmarks[468], rp = landmarks[473];
      const pupilY = (toY(lp) + toY(rp)) / 2;
      drawLine(toX(lp), pupilY, toX(rp), pupilY);
      drawDot(toX(lp), pupilY); drawDot(toX(rp), pupilY);
      // Bizygomatic line (face width)
      const lf = landmarks[234], rf = landmarks[454];
      const faceY = (toY(lf) + toY(rf)) / 2;
      setupStroke("#ffffb5");
      drawLine(toX(lf), faceY, toX(rf), faceY);
      drawDot(toX(lf), faceY, 3.5, "#ffffb5"); drawDot(toX(rf), faceY, 3.5, "#ffffb5");
    }

    if (viz.key === "mouth_corner_position_mm") {
      customHandled = true;
      const ml = landmarks[61], mr = landmarks[291];
      drawDot(toX(ml), toY(ml), 6); drawDot(toX(mr), toY(mr), 6);
    }

    if (viz.key === "eyebrow_low_setedness") {
      customHandled = true;
      // Inner brow landmarks for the horizontal brow line
      const lb = landmarks[107], rb = landmarks[336];
      const browY = (toY(lb) + toY(rb)) / 2;
      drawLine(toX(lb), browY, toX(rb), browY);
      drawDot(toX(lb), browY); drawDot(toX(rb), browY);
      // Pupil line
      const lp = landmarks[468], rp = landmarks[473];
      const pupilY = (toY(lp) + toY(rp)) / 2;
      setupStroke("#d30000");
      drawLine(toX(lp), pupilY, toX(rp), pupilY);
      drawDot(toX(lp), pupilY, 3.5, "#d30000"); drawDot(toX(rp), pupilY, 3.5, "#d30000");
      // Vertical gap indicator in center
      const cx = (toX(lp) + toX(rp)) / 2;
      setupStroke("#ffffb5");
      drawLine(cx, browY, cx, pupilY);
    }

    if (viz.key === "ipsilateral_alar_angle_deg") {
      customHandled = true;
      // V from outer canthi (33, 263) meeting at subnasale (2)
      const lc = landmarks[33], rc = landmarks[263], sub = landmarks[2];
      const sx = toX(sub), sy = toY(sub);
      const lx = toX(lc), ly = toY(lc);
      const rx = toX(rc), ry = toY(rc);

      // Draw V lines
      drawLine(lx, ly, sx, sy);
      drawLine(rx, ry, sx, sy);
      drawDot(lx, ly); drawDot(rx, ry); drawDot(sx, sy, 5);

      // Compute individual angles from horizontal, then final = 180 - left - right
      const leftAngleDeg = Math.abs(Math.atan2(Math.abs(ly - sy), Math.abs(lx - sx))) * (180 / Math.PI);
      const rightAngleDeg = Math.abs(Math.atan2(Math.abs(ry - sy), Math.abs(rx - sx))) * (180 / Math.PI);
      const finalAngle = 180 - leftAngleDeg - rightAngleDeg;

      // Arc on the inward (upper) side between the two lines
      const leftAngleRad = Math.atan2(ly - sy, lx - sx);
      const rightAngleRad = Math.atan2(ry - sy, rx - sx);
      const arcRadius = 22;

      ctx.shadowBlur = 0;
      ctx.strokeStyle = scoreColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, arcRadius, leftAngleRad, rightAngleRad, false);
      ctx.stroke();

      // Tick marks at arc ends
      const tickLen = 5;
      for (const angle of [leftAngleRad, rightAngleRad]) {
        const tx = sx + Math.cos(angle) * arcRadius;
        const ty = sy + Math.sin(angle) * arcRadius;
        const ox = Math.cos(angle) * tickLen;
        const oy = Math.sin(angle) * tickLen;
        ctx.beginPath();
        ctx.moveTo(tx - ox, ty - oy);
        ctx.lineTo(tx + ox, ty + oy);
        ctx.stroke();
      }

      // Pill badge with final angle
      const label = `${finalAngle.toFixed(1)}°`;
      ctx.font = "bold 13px system-ui, sans-serif";
      const labelW = ctx.measureText(label).width;
      const pillW = labelW + 16;
      const pillH = 22;
      const pillX = sx - pillW / 2;
      const pillY = sy + arcRadius + 6;

      ctx.fillStyle = "rgba(0,0,0,0.75)";
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 8);
      ctx.fill();

      ctx.strokeStyle = scoreColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 8);
      ctx.stroke();

      ctx.fillStyle = scoreColor;
      ctx.fillText(label, pillX + 8, pillY + 16);
    }

    if (viz.key === "nose_tip_position_mm") {
      customHandled = true;
      // Nose tip protrusion: horizontal line at alar base + vertical down from nose tip
      const lw = landmarks[102], rw = landmarks[331], tip = landmarks[1];
      // Horizontal alar base line
      const alarY = (toY(lw) + toY(rw)) / 2;
      drawLine(toX(lw), alarY, toX(rw), alarY);
      drawDot(toX(lw), alarY); drawDot(toX(rw), alarY);
      // Vertical line from nose tip down to alar base line
      const tipX = toX(tip);
      setupStroke("#ffffb5");
      drawLine(tipX, toY(tip), tipX, alarY);
      drawDot(tipX, toY(tip), 4, "#ffffb5");
    }

    if (viz.key === "cupid_bow_depth_mm") {
      customHandled = true;
      // Ref: vertical gap from cupid's bow peaks (37, 267) to center dip (0)
      const lp = landmarks[37], rp = landmarks[267], dip = landmarks[0];
      // Horizontal line through peaks
      const peakY = (toY(lp) + toY(rp)) / 2;
      drawLine(toX(lp), peakY, toX(rp), peakY);
      drawDot(toX(lp), peakY); drawDot(toX(rp), peakY);
      // Vertical line from peak level to dip
      const cx = toX(dip);
      setupStroke("#ffffb5");
      drawLine(cx, peakY, cx, toY(dip));
      drawDot(cx, toY(dip), 4, "#ffffb5");
    }

    if (viz.key === "jaw_frontal_angle_deg") {
      customHandled = true;

      // Use more jaw contour points for accurate best-fit per side
      // Left jaw body: 172 (gonion) → 136 → 150 → 149 → 148
      // Right jaw body: 397 → 365 → 379 → 378 → 377
      const leftJawPts = [172, 136, 150, 149, 148]
        .map((idx) => landmarks[idx])
        .filter(Boolean)
        .map((lm) => ({ x: toX(lm), y: toY(lm) }));

      const rightJawPts = [397, 365, 379, 378, 377]
        .map((idx) => landmarks[idx])
        .filter(Boolean)
        .map((lm) => ({ x: toX(lm), y: toY(lm) }));

      // Least-squares best-fit line through jaw contour points
      const fitLine = (pts: Array<{ x: number; y: number }>) => {
        const n = pts.length;
        const meanX = pts.reduce((s, p) => s + p.x, 0) / n;
        const meanY = pts.reduce((s, p) => s + p.y, 0) / n;
        const num = pts.reduce((s, p) => s + (p.x - meanX) * (p.y - meanY), 0);
        const den = pts.reduce((s, p) => s + (p.x - meanX) ** 2, 0);
        const m = den === 0 ? 0 : num / den;
        const b = meanY - m * meanX;
        return { m, b, pts };
      };

      const leftLine = fitLine(leftJawPts);
      const rightLine = fitLine(rightJawPts);

      // Intersection of the two best-fit lines
      const denom = leftLine.m - rightLine.m;
      let ix: number, iy: number;
      if (Math.abs(denom) < 0.001) {
        ix = toX(landmarks[152]); iy = toY(landmarks[152]);
      } else {
        ix = (rightLine.b - leftLine.b) / denom;
        iy = leftLine.m * ix + leftLine.b;
      }

      // Project gonion start points onto the best-fit line for accurate start
      const projectOnLine = (px: number, py: number, m: number, b: number) => {
        const x = (px + m * (py - b)) / (1 + m * m);
        const y = m * x + b;
        return { x, y };
      };

      const leftGonion = { x: toX(landmarks[172]), y: toY(landmarks[172]) };
      const rightGonion = { x: toX(landmarks[397]), y: toY(landmarks[397]) };
      const lStart = projectOnLine(leftGonion.x, leftGonion.y, leftLine.m, leftLine.b);
      const rStart = projectOnLine(rightGonion.x, rightGonion.y, rightLine.m, rightLine.b);

      // Extend lines well past the intersection (longer lines)
      const extendPx = 30;
      const lLen = Math.sqrt((ix - lStart.x) ** 2 + (iy - lStart.y) ** 2) || 1;
      const rLen = Math.sqrt((ix - rStart.x) ** 2 + (iy - rStart.y) ** 2) || 1;
      const lEx = ix + ((ix - lStart.x) / lLen) * extendPx;
      const lEy = iy + ((iy - lStart.y) / lLen) * extendPx;
      const rEx = ix + ((ix - rStart.x) / rLen) * extendPx;
      const rEy = iy + ((iy - rStart.y) / rLen) * extendPx;

      // Also extend start points backward past the gonion
      const lSx = lStart.x - ((ix - lStart.x) / lLen) * 15;
      const lSy = lStart.y - ((iy - lStart.y) / lLen) * 15;
      const rSx = rStart.x - ((ix - rStart.x) / rLen) * 15;
      const rSy = rStart.y - ((iy - rStart.y) / rLen) * 15;

      drawLine(lSx, lSy, lEx, lEy);
      drawLine(rSx, rSy, rEx, rEy);

      // Compute angles
      const leftAngleDeg = Math.abs(Math.atan2(Math.abs(lStart.y - iy), Math.abs(lStart.x - ix))) * (180 / Math.PI);
      const rightAngleDeg = Math.abs(Math.atan2(Math.abs(rStart.y - iy), Math.abs(rStart.x - ix))) * (180 / Math.PI);
      const finalAngle = 180 - leftAngleDeg - rightAngleDeg;

      // Draw arc showing the angle between the two jaw lines
      const leftAngleRad = Math.atan2(lStart.y - iy, lStart.x - ix);
      const rightAngleRad = Math.atan2(rStart.y - iy, rStart.x - ix);
      const arcRadius = 22;

      ctx.shadowBlur = 0;
      ctx.strokeStyle = scoreColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ix, iy, arcRadius, leftAngleRad, rightAngleRad, false);
      ctx.stroke();

      // Small tick marks at arc ends
      const tickLen = 5;
      for (const angle of [leftAngleRad, rightAngleRad]) {
        const tx = ix + Math.cos(angle) * arcRadius;
        const ty = iy + Math.sin(angle) * arcRadius;
        const ox = Math.cos(angle) * tickLen;
        const oy = Math.sin(angle) * tickLen;
        ctx.beginPath();
        ctx.moveTo(tx - ox, ty - oy);
        ctx.lineTo(tx + ox, ty + oy);
        ctx.stroke();
      }

      // Label pill with angle value
      const label = `${finalAngle.toFixed(1)}°`;
      ctx.font = "bold 13px system-ui, sans-serif";
      const labelW = ctx.measureText(label).width;
      const pillW = labelW + 16;
      const pillH = 22;
      const pillX = ix - pillW / 2;
      const pillY = iy - arcRadius - pillH - 6;

      // Pill background
      ctx.fillStyle = "rgba(0,0,0,0.75)";
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 8);
      ctx.fill();

      // Pill border matching score color
      ctx.strokeStyle = scoreColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 8);
      ctx.stroke();

      // Angle text
      ctx.fillStyle = scoreColor;
      ctx.fillText(label, pillX + 8, pillY + 16);
    }

    if (viz.key === "chin_to_mouth_width_ratio") {
      customHandled = true;

      // Mouth corners
      const mL = landmarks[61];
      const mR = landmarks[291];
      const mLx = toX(mL), mLy = toY(mL);
      const mRx = toX(mR), mRy = toY(mR);

      // Chin width landmarks
      const cL = landmarks[149];
      const cR = landmarks[378];
      const cLx = toX(cL), cLy = toY(cL);
      const cRx = toX(cR), cRy = toY(cR);

      // Draw horizontal comparison lines (reference style)
      const mouthY = (mLy + mRy) / 2;
      const chinY = (cLy + cRy) / 2;

      // Draw mouth width line 
      setupStroke("#d30000");
      drawLine(mLx, mouthY, mRx, mouthY);
      drawDot(mLx, mouthY, 4, "#d30000");
      drawDot(mRx, mouthY, 4, "#d30000");

      // Draw chin width line 
      setupStroke("#305BB0");
      drawLine(cLx, chinY, cRx, chinY);
      drawDot(cLx, chinY, 4, "#305BB0");
      drawDot(cRx, chinY, 4, "#305BB0");

      // Vertical connectors (dashed)
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "rgba(255,255,255,0.4)";
      ctx.lineWidth = 1.5;
      ctx.shadowBlur = 0;
      drawLine(mLx, mouthY, cLx, chinY);
      drawLine(mRx, mouthY, cRx, chinY);
      ctx.setLineDash([]);

      // Labels 
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#d30000";
      ctx.fillText("Mouth", (mLx + mRx) / 2 - 18, mouthY - 8);
      ctx.fillStyle = "#305BB0"; 
      ctx.fillText("Chin", (cLx + cRx) / 2 - 14, chinY + 16);
    }

    // ===== Default line drawing for non-custom metrics =====
    if (!customHandled) {
      const altColors = [color, vColor, "#e879f9", "#ffffff"];
      viz.lines.forEach(([i1, i2], idx) => {
        const p1 = landmarks[i1];
        const p2 = landmarks[i2];
        if (!p1 || !p2) return;
        const c = viz.lines.length > 1 ? altColors[idx % altColors.length] : color;
        setupStroke(c);
        if (i1 === i2) {
          drawDot(toX(p1), toY(p1), 6, c);
        } else {
          drawLine(toX(p1), toY(p1), toX(p2), toY(p2));
          drawDot(toX(p1), toY(p1), 3.5, c);
          drawDot(toX(p2), toY(p2), 3.5, c);
        }
      });
    }

    // Reset shadow
    ctx.shadowBlur = 0;

    // ===== Draw scanning laser sweep line overlay =====
    if (animationProgress < 1.0) {
      const scanY = offY + animationProgress * drawH;
      ctx.save();
      ctx.strokeStyle = "rgba(139, 92, 246, 0.8)"; // dynamic neon violet scanner
      ctx.lineWidth = 2.5;
      ctx.shadowColor = "rgb(139, 92, 246)";
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.moveTo(offX, scanY);
      ctx.lineTo(offX + drawW, scanY);
      ctx.stroke();

      // Scan light sweep trailing gradient
      const grad = ctx.createLinearGradient(0, scanY - 40, 0, scanY);
      grad.addColorStop(0, "rgba(139, 92, 246, 0.0)");
      grad.addColorStop(1, "rgba(139, 92, 246, 0.25)");
      ctx.fillStyle = grad;
      ctx.fillRect(offX, scanY - 40, drawW, 40);
      ctx.restore();
    }

    // ===== Glowing value box at bottom center =====
    const valueText = `${value.toFixed(range.unit === "%" || range.unit === "°" ? 1 : 2)}${range.unit}`;
    drawGlowPill(displayW / 2, displayH - 18, valueText, scoreColor);

  }, [ready, landmarks, metrics, viz, imgDims, animationProgress]);

  return (
    <div
      ref={containerRef}
      onClick={() => setAnimationKey((k) => k + 1)}
      className={`relative w-full bg-card rounded-lg overflow-hidden border border-border/20 shadow-lg cursor-pointer group select-none ${className}`}
      title="Click image to run scanning laser animation"
    >
      <img
        src={imageSrc}
        alt={viz.label}
        className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        draggable={false}
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />
      {/* Invisible hover scan invitation overlay */}
      {!hideHoverOverlay && (
        <div className="absolute inset-0 bg-black/0 hover:bg-black/10 transition-colors flex items-center justify-center pointer-events-none">
          <div className="bg-black/75 backdrop-blur-sm text-[10px] text-white px-2.5 py-1.5 rounded-xl border border-white/5 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5 shadow-xl">
            <span className="w-2 h-2 rounded-full bg-violet-500 animate-ping" />
            Click to Scan
          </div>
        </div>
      )}
    </div>
  );
};

import { Info } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

const METRIC_REASONING: Record<string, string> = {
  "top_third_percent": "Symmetry in facial thirds indicates balanced craniofacial growth. The top third governs forehead dominance.",
  "middle_third_percent": "The middle third frames the eyes and nose. Harmony here is crucial for central facial attractiveness.",
  "lower_third_percent": "A strong lower third indicates robust jaw development and dimorphism, particularly important in masculine faces.",
  "face_width_to_height_ratio": "FWHR is associated with perceived dominance and robustness. Higher ratios suggest a more compact, broader facial structure.",
  "total_facial_width_to_height_ratio": "Overall facial bounding box ratio. Balances the perceived length versus width of the entire head.",
  "bigonial_width_percent": "Jaw width relative to cheekbones. A wider bigonial width indicates strong masseter muscle and jawbone development.",
  "bitemporal_width_percent": "Temporal width affects the perception of skull shape and upper face framing.",
  "cheekbone_height_percent": "High cheekbones are universally associated with youth and prominent bone structure.",
  "mid_face_ratio": "A compact mid-face (higher ratio) is strongly correlated with attractiveness and forward facial growth.",
  "lateral_canthal_tilt_deg": "Positive canthal tilt (outer eye corner higher than inner) signifies youth and orbital support.",
  "eye_brow_tilt_deg": "Eyebrow tilt frames the upper eye area. Neutral to slightly positive tilts are highly favored.",
  "eye_aspect_ratio": "Narrower, compact eyes (lower aspect ratio) are often perceived as more intense or 'hunter-like'.",
  "eye_separation_ratio": "Interpupillary distance should perfectly balance facial width to avoid eyes appearing too close or too far apart.",
  "one_eye_apart_ratio": "The golden rule of eye spacing: the distance between the eyes should ideally equal the width of one eye.",
  "eyebrow_low_setedness": "Low-set eyebrows reduce upper eyelid exposure, creating a more intense, deep-set orbital appearance.",
  "brow_length_to_face_width_ratio": "Longer, fuller brows provide a stronger frame for the eyes and upper face.",
  "interpupillary_mouth_width_ratio": "Aligns the width of the mouth with the spacing of the eyes. Harmony here indicates proportional transverse growth.",
  "nose_bridge_to_nose_width_ratio": "A streamlined nose bridge relative to base width signifies refined nasal cartilage structure.",
  "ipsilateral_alar_angle_deg": "The angle formed by the nose base and eyes. A wider angle indicates a proportional, compact mid-face.",
  "nasal_index": "Nose width relative to height. Narrower indices are typical of leptorrhine nasal structures.",
  "intercanthal_nosal_width_ratio": "The nose width should ideally align with the distance between the inner corners of the eyes.",
  "nose_width_to_face_width_ratio": "Nose width must be in perfect harmony with overall facial width to prevent central feature dominance.",
  "nose_tip_position_mm": "Nose tip projection and rotation influence the lateral profile and frontal nasal harmony.",
  "lower_lip_to_upper_lip_ratio": "The golden ratio for lips favors a slightly fuller lower lip (usually 1:1.6) for optimal aesthetics.",
  "mouth_to_nose_width_ratio": "Mouth width should generally be wider than the nose by a specific ratio to ensure lower face balance.",
  "mouth_corner_position_mm": "Mouth corners should ideally align vertically with the pupils for perfect transverse harmony.",
  "philtrum_ratio": "A shorter philtrum relative to chin height is a strong indicator of youth and forward maxilla growth.",
  "lip_fullness_index": "Total lip height relative to the lower third. Full lips indicate robust soft tissue health.",
  "cupid_bow_depth_mm": "A defined Cupid's bow adds structural definition and aesthetic appeal to the upper lip.",
  "jaw_frontal_angle_deg": "The gonial angle seen from the front. Sharper, more acute angles indicate a square, defined jawline.",
  "chin_to_mouth_width_ratio": "Chin width must balance mouth width. A wider chin provides a stronger, more dominant lower third.",
  "orbital_width_ratio": "Width of the eye orbit relative to the face. Wider orbits provide better eye support and aesthetics."
};

// Full card with image + info
const MetricImageCard = ({ imageSrc, landmarks, viz, metrics, gender, imageClassName }: MetricImageCardProps) => {
  const ranges = getGenderRanges(gender);
  const range = ranges[viz.key];
  const value = metrics[viz.key];
  const score = getMetricScore(value, range.min, range.max, viz.key);
  const scoreColorName = getScoreColor(score);
  const [isExpanded, setIsExpanded] = useState(false);

  const colorClasses = {
    green: "text-emerald-400 bg-emerald-500/20 border-emerald-500/30",
    yellow: "text-amber-400 bg-amber-500/20 border-amber-500/30",
    red: "text-rose-400 bg-rose-500/20 border-rose-500/30",
  };

  const progressClasses = {
    green: "bg-emerald-400",
    yellow: "bg-amber-400",
    red: "bg-rose-400",
  };

  const reasoning = METRIC_REASONING[viz.key as string] || "Analyzes structural proportions and symmetry based on golden ratios and dimorphic traits.";

  return (
    <div className={`rounded-xl border border-border/40 bg-card/60 backdrop-blur-md overflow-hidden shadow-xl flex flex-col h-full cursor-pointer hover:border-white/20 transition-colors`} onClick={() => setIsExpanded(!isExpanded)}>
      <div className="flex-1 min-h-0 bg-black/40 relative">
        <SingleMetricImage
          imageSrc={imageSrc}
          landmarks={landmarks}
          viz={viz}
          metrics={metrics}
          className={imageClassName}
        />
      </div>
      <div className="p-4 bg-muted/20 shrink-0">
        <div className="flex items-start justify-between mb-1.5">
          <p className="text-sm font-semibold text-foreground leading-tight">{viz.label}</p>
          <div className={`w-3 h-3 rounded-full flex-shrink-0 mt-0.5 ${progressClasses[scoreColorName]}`} />
        </div>
        <p className="text-xs text-muted-foreground mb-3">
          Ideal range: <span className="text-foreground/80 font-medium">{range.min}{range.unit} – {range.max}{range.unit}</span>
        </p>
        <div className="flex items-center justify-between mb-2">
          <span className={`text-base font-bold ${colorClasses[scoreColorName].split(" ")[0]}`}>
            {value.toFixed(range.unit === "%" || range.unit === "°" ? 1 : 2)}{range.unit}
          </span>
          <span className="text-xs text-muted-foreground font-semibold">
            Score: <span className="text-foreground">{(score * 100).toFixed(0)}%</span>
          </span>
        </div>
        <div className="h-1.5 bg-muted/60 rounded-full overflow-hidden mb-2">
          <div
            className={`h-full rounded-full transition-all duration-500 ${progressClasses[scoreColorName]}`}
            style={{ width: `${Math.min(100, score * 100)}%` }}
          />
        </div>
        
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="pt-2 mt-2 border-t border-white/10"
            >
              <div className="flex gap-2 text-[11px] text-slate-300 leading-relaxed">
                <Info className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white block mb-0.5">Judge's Criteria:</strong>
                  {reasoning}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

interface MetricImageCardProps {
  imageSrc: string;
  landmarks: Landmark[];
  viz: MetricVisualization;
  metrics: MetricResults;
  gender?: string;
  imageClassName?: string;
}

interface SingleMetricImageProps {
  imageSrc: string;
  landmarks: Landmark[];
  viz: MetricVisualization;
  metrics: MetricResults;
  className?: string;
  hideHoverOverlay?: boolean;
}

export default MetricImageCard;
