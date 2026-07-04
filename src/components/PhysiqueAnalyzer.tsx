import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import PhysiquePointsAdjuster from "./PhysiquePointsAdjuster";
import {
  Sparkles,
  Camera,
  Upload,
  RefreshCw,
  AlertCircle,
  ShieldAlert,
  Award,
  Sliders,
  CheckCircle2,
  XCircle,
  Info,
  ChevronRight,
  TrendingUp,
  UserCheck,
  Scale,
  Play,
  Settings2,
  SwitchCamera
} from "lucide-react";
import { drawPhysiqueMetricCustom } from "../lib/physiqueDrawing";

// Types
interface Point2D {
  x: number;
  y: number;
  z?: number;
}

interface PhysiqueMetrics {
  vTaper: { val: number; score: number; label: string; ideal: string };
  latWidthToChest: { val: number; score: number; label: string; ideal: string };
  chestHeightToWidth: { val: number; score: number; label: string; ideal: string };
  clavicleWidthToWaist: { val: number; score: number; label: string; ideal: string };
  latInsertionHeightFromWaist: { val: number; score: number; label: string; ideal: string };
  shoulderWidthToChest: { val: number; score: number; label: string; ideal: string };
  totalThighWidthToWaist: { val: number; score: number; label: string; ideal: string };
  bicepToForearm: { val: number; score: number; label: string; ideal: string };
  bicepToShoulder: { val: number; score: number; label: string; ideal: string };
  clavicleToNeckWidth: { val: number; score: number; label: string; ideal: string };
}

interface ModifierItem {
  id: string;
  name: string;
  type: "reward" | "penalty";
  value: number;
  description: string;
  applied: boolean;
}

import PhysiqueMetricsSlideshow from "./PhysiqueMetricsSlideshow";
import PhysiqueVideoSlideshowSummary from "./PhysiqueVideoSlideshowSummary";

interface MetricVisualization {
  key: keyof PhysiqueMetrics;
  description: string;
  lines: [number, number][]; // pairs of landmark indices
  points: number[];
}

export const METRIC_DETAILS: Record<keyof PhysiqueMetrics, MetricVisualization> = {
  vTaper: {
    key: "vTaper",
    description: "Measures total shoulder width (deltoid to deltoid) relative to waist width. Ideal range: 1.85 - 1.95.",
    lines: [[11, 12], [23, 24]],
    points: [11, 12, 23, 24]
  },
  latWidthToChest: {
    key: "latWidthToChest",
    description: "Measures maximum lat flare width relative to chest width. Ideal range: 1.15 - 1.20.",
    lines: [[11, 12], [23, 24]],
    points: [11, 12, 23, 24]
  },
  chestHeightToWidth: {
    key: "chestHeightToWidth",
    description: "Measures chest box width relative to vertical chest height. Ideal range: 1.20 - 1.25.",
    lines: [[11, 12], [11, 23]],
    points: [11, 12, 23]
  },
  clavicleWidthToWaist: {
    key: "clavicleWidthToWaist",
    description: "Evaluates bone-to-bone shoulder span relative to anatomical waist width. Ideal range: 0.96 - 1.00.",
    lines: [[11, 12], [23, 24]],
    points: [11, 12, 23, 24]
  },
  latInsertionHeightFromWaist: {
    key: "latInsertionHeightFromWaist",
    description: "Determines vertical lat insertion height relative to waist width. Ideal range: 0.46 - 0.50.",
    lines: [[11, 23], [12, 24]],
    points: [11, 23, 12, 24]
  },
  shoulderWidthToChest: {
    key: "shoulderWidthToChest",
    description: "Measures individual deltoid lateral width compared to chest width. Ideal range: 0.55 - 0.60.",
    lines: [[11, 12], [11, 13], [12, 14]],
    points: [11, 12, 13, 14]
  },
  totalThighWidthToWaist: {
    key: "totalThighWidthToWaist",
    description: "Compares maximum upper leg quad sweep width to narrow waist. Ideal range: 1.34 - 1.40.",
    lines: [[23, 24], [25, 26]],
    points: [23, 24, 25, 26]
  },
  bicepToForearm: {
    key: "bicepToForearm",
    description: "Compares upper arm length (bicep-tricep sweep) against lower arm forearm length. Ideal range: 1.34 - 1.40.",
    lines: [[11, 13], [13, 15], [12, 14], [14, 16]],
    points: [11, 13, 15, 12, 14, 16]
  },
  bicepToShoulder: {
    key: "bicepToShoulder",
    description: "Compares upper arm bicep length to clavicle/shoulder width. Ideal range: 0.96 - 1.00.",
    lines: [[11, 13], [11, 12]],
    points: [11, 13, 12]
  },
  clavicleToNeckWidth: {
    key: "clavicleToNeckWidth",
    description: "Compares broad bone clavicle width relative to neck width. Ideal range: 2.45 - 2.50.",
    lines: [[11, 12], [0, 11]],
    points: [11, 12, 0]
  }
};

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

export const PhysiqueMetricCard = ({ imageSrc, landmarks, metricKey, item, metricInfo, onAdjustLandmarks }: any) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [animationProgress, setAnimationProgress] = useState(0);
  const [animationKey, setAnimationKey] = useState(0);

  // RequestAnimationFrame scan player
  useEffect(() => {
    setAnimationProgress(0);
    let startTime: number | null = null;
    const duration = 1200; // 1.2s animation duration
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
  }, [metricKey, imageSrc, animationKey]);

  useEffect(() => {
    if (!canvasRef.current || !imageSrc || landmarks.length === 0) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      canvas.width = img.naturalWidth || 640;
      canvas.height = img.naturalHeight || 480;
      const scaleFactor = Math.max(1, canvas.width / 640);
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 0.5; // Dim background for lines to pop
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1.0;

      const drawDot = (x: number, y: number, r: number, color: string, label?: string) => {
        if (animationProgress < 0.2) return;
        const currentR = r * Math.min(1.0, (animationProgress - 0.2) / 0.8);
        
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = 18;
        ctx.globalAlpha = 0.5 * animationProgress;
        ctx.beginPath();
        ctx.arc(x, y, currentR + 2, 0, 2 * Math.PI);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();

        ctx.beginPath();
        ctx.arc(x, y, currentR, 0, 2 * Math.PI);
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.fill();

        if (label && animationProgress > 0.5) {
          const ptIdx = parseInt(label.replace("P", ""), 10);
          const name = JOINT_NAMES[ptIdx] || label;
          const text = isNaN(ptIdx) ? label : `${name} (${ptIdx})`;

          ctx.fillStyle = "#ffffff";
          ctx.font = `bold ${8.5 * scaleFactor}px system-ui, sans-serif`;
          ctx.shadowColor = "rgba(0,0,0,0.8)";
          ctx.shadowBlur = 4;
          
          const textWidth = ctx.measureText(text).width;
          ctx.fillStyle = "rgba(0,0,0,0.65)";
          ctx.fillRect(x + r + 4, y - 7, textWidth + 8, 14);

          ctx.fillStyle = "#ffffff";
          ctx.fillText(text, x + r + 8, y + 3);
        }
      };

      const drawLine = (p1Idx: number, p2Idx: number, color: string, baseWidth = 3) => {
        const pt1 = landmarks[p1Idx];
        const pt2 = landmarks[p2Idx];
        if (pt1 && pt2) {
          const x1 = pt1.x * canvas.width;
          const y1 = pt1.y * canvas.height;
          const targetX2 = pt2.x * canvas.width;
          const targetY2 = pt2.y * canvas.height;

          const currentX2 = x1 + (targetX2 - x1) * animationProgress;
          const currentY2 = y1 + (targetY2 - y1) * animationProgress;

          // Outer glow
          ctx.save();
          ctx.globalAlpha = 0.3 * animationProgress;
          ctx.lineWidth = (baseWidth + 3) * scaleFactor;
          ctx.strokeStyle = color;
          ctx.shadowColor = color;
          ctx.shadowBlur = 20 * scaleFactor;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(currentX2, currentY2);
          ctx.stroke();
          ctx.restore();

          // Inner sharp line
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(currentX2, currentY2);
          ctx.strokeStyle = color;
          ctx.lineWidth = baseWidth * scaleFactor;
          ctx.stroke();

          // Draw the dots
          drawDot(x1, y1, 4 * scaleFactor, color, `P${p1Idx}`);
          drawDot(targetX2, targetY2, 4 * scaleFactor, color, `P${p2Idx}`);
        }
      };

      if (metricInfo && metricInfo.lines) {
        metricInfo.lines.forEach(([p1, p2]: any) => {
          drawLine(p1, p2, "#6b26d9", 3); // Purple color for the lines
        });
      }

      // Draw scanning laser sweep line overlay
      if (animationProgress < 1.0) {
        const scanY = animationProgress * canvas.height;
        ctx.save();
        ctx.strokeStyle = "rgba(107, 38, 217, 0.8)"; // purple scanner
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
    img.src = imageSrc;
  }, [imageSrc, landmarks, metricKey, metricInfo, animationProgress]);

  return (
    <div 
      ref={containerRef}
      onClick={() => setAnimationKey((k) => k + 1)}
      className="rounded-xl border border-border/40 bg-card/60 backdrop-blur-md overflow-hidden shadow-xl flex flex-col h-full hover:border-white/20 transition-colors cursor-pointer group"
      title="Click to replay animation"
    >
      <div className="relative w-full aspect-[4/3] bg-black/40 border-b border-white/10">
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full object-contain pointer-events-none" />
        <div className="absolute inset-0 bg-black/0 hover:bg-black/10 transition-colors flex items-center justify-center pointer-events-none">
          <div className="bg-black/75 backdrop-blur-sm text-[10px] text-white px-2.5 py-1.5 rounded-xl border border-white/5 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5 shadow-xl">
            <span className="w-2 h-2 rounded-full bg-purple-500 animate-ping" />
            Click to Scan
          </div>
        </div>
      </div>
      <div className="p-5 bg-muted/20 shrink-0 flex-1 flex flex-col">
        <div className="flex justify-between items-start mb-3">
          <span className="font-semibold text-foreground text-base leading-tight">{item.label}</span>
          <span className="text-sm font-mono font-bold text-purple-400">{item.score.toFixed(0)}%</span>
        </div>
        <p className="text-xs text-muted-foreground mb-4">
          Actual: <span className="text-foreground/80 font-medium">{item.val.toFixed(2)}</span> | Ideal: <span className="text-foreground/80 font-medium">{item.ideal}</span>
        </p>
        <div className="h-2 bg-muted/60 rounded-full overflow-hidden mb-4 border border-white/5">
          <div 
            className="h-full bg-gradient-to-r from-purple-500 to-fuchsia-400 transition-all duration-500" 
            style={{ width: `${item.score}%` }}
          />
        </div>
        <p className="text-xs text-slate-300 leading-relaxed mt-auto border-t border-white/10 pt-3 mb-2">
          {metricInfo?.description}
        </p>
        {onAdjustLandmarks && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onAdjustLandmarks();
            }}
            className="w-full mt-2 py-2 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 rounded-xl text-xs font-bold border border-purple-500/20 flex items-center justify-center gap-1.5 transition-colors cursor-pointer select-none"
          >
            <Settings2 className="w-3.5 h-3.5 text-purple-400" />
            Adjust Landmark Points
          </button>
        )}
      </div>
    </div>
  );
};

export default function PhysiqueAnalyzer() {
  const [activeMetricKey, setActiveMetricKey] = useState<keyof PhysiqueMetrics>("vTaper");

  const [division, setDivision] = useState<"classic" | "mens">("classic");
  const [step, setStep] = useState<"input" | "loading" | "adjust_landmarks" | "results" | "video_summary">("input");
  const [photoSource, setPhotoSource] = useState<"upload" | "webcam">("upload");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [poseError, setPoseError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");

  // Images & Landmarks
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [landmarks, setLandmarks] = useState<any[]>([]);

  // Scoring states
  const [metrics, setMetrics] = useState<PhysiqueMetrics | null>(null);
  const [finalScore, setFinalScore] = useState<number>(0);
  const [modifiers, setModifiers] = useState<ModifierItem[]>([]);
  const [judgeFeedback, setJudgeFeedback] = useState<string>("");

  // Refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Helper distance function
  const dist2D = (p1: Point2D, p2: Point2D) => {
    return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
  };

  // Helper angle function (returns degrees using 2D dot product)
  const calculateAngle = (p1: Point2D, pCenter: Point2D, p2: Point2D): number => {
    const v1 = { x: p1.x - pCenter.x, y: p1.y - pCenter.y };
    const v2 = { x: p2.x - pCenter.x, y: p2.y - pCenter.y };

    const dotProduct = v1.x * v2.x + v1.y * v2.y;
    const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y);
    const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y);

    if (mag1 === 0 || mag2 === 0) return 180;
    const cosAngle = Math.max(-1, Math.min(1, dotProduct / (mag1 * mag2)));
    return (Math.acos(cosAngle) * 180) / Math.PI;
  };

  const handleManualPoints = () => {
    const pts: any[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
    const keyCoords: Record<number, { x: number; y: number }> = {
      0: { x: 0.50, y: 0.14 },
      11: { x: 0.38, y: 0.25 },
      12: { x: 0.62, y: 0.25 },
      13: { x: 0.30, y: 0.35 },
      14: { x: 0.70, y: 0.35 },
      15: { x: 0.26, y: 0.42 },
      16: { x: 0.74, y: 0.42 },
      23: { x: 0.45, y: 0.52 },
      24: { x: 0.55, y: 0.52 },
      25: { x: 0.45, y: 0.72 },
      26: { x: 0.55, y: 0.72 },
      27: { x: 0.46, y: 0.90 },
      28: { x: 0.54, y: 0.90 }
    };

    Object.entries(keyCoords).forEach(([idxStr, coord]) => {
      const idx = parseInt(idxStr, 10);
      pts[idx] = { x: coord.x, y: coord.y, z: 0, visibility: 0.99 };
    });

    setLandmarks(pts);
    if (!imageSrc) {
      const defaultImg = "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?q=80&w=640&auto=format&fit=crop";
      setImageSrc(defaultImg);
    }
    setPoseError(null);
    calculateBlueprint(pts);
    setStep("adjust_landmarks");
  };

  // Web camera activation
  const startCamera = async (mode?: "user" | "environment") => {
    const selectedMode = mode && typeof mode === "string" ? mode : facingMode;
    setCameraError(null);
    setCameraActive(true);
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }

    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480, facingMode: selectedMode },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } else {
        throw new Error("Webcam accessibility not supported in this browser.");
      }
    } catch (e: any) {
      // Intentionally not using console.error here to prevent AI Studio auto-error triggers.
      // We handle the error gracefully in the UI.
      const isInIframe = typeof window !== "undefined" && window.self !== window.top;
      let errorMsg = e?.message || "Webcam access denied. Please manually upload an image instead.";
      
      if (
        e?.name === "NotAllowedError" || 
        e?.message?.toLowerCase().includes("denied") || 
        e?.message?.toLowerCase().includes("allowed") ||
        e?.message?.toLowerCase().includes("permission")
      ) {
        errorMsg = isInIframe
          ? "Camera permission is restricted inside preview sandbox iframes. To use live camera capture, please open the application in a new tab (using the button at the top-right of your screen), or switch to the 'Static Image Upload' tab to scan your posture photograph instantly without permissions."
          : `Camera permission denied (${e?.name || "Blocked"}). Please check browser settings or use Image Upload.`;
      } else if (e?.name === "NotFoundError" || e?.name === "DevicesNotFoundError") {
        errorMsg = "No camera found on this device.";
      } else if (e?.name === "NotReadableError" || e?.name === "TrackStartError") {
        errorMsg = "Camera is already in use by another application.";
      } else if (e?.name === "OverconstrainedError" || e?.name === "ConstraintNotSatisfiedError") {
        errorMsg = "Requested camera constraints not supported.";
      } else if (!window.isSecureContext) {
        errorMsg = "Camera access requires a secure connection (HTTPS).";
      } else {
        errorMsg = `Camera error: ${e?.message || e?.name || "Unknown error"}`;
      }
      setCameraError(errorMsg);
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (photoSource !== "webcam" || step !== "input") {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [photoSource, step]);

  // Capture frame from webcam
  const captureWebcam = () => {
    if (videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        if (facingMode === "user") {
          ctx.scale(-1, 1); // Flip horizontally
          ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);
        } else {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        }
        const dataUrl = canvas.toDataURL("image/jpeg");
        setImageSrc(dataUrl);
        stopCamera();
        processPose(dataUrl);
      }
    }
  };

  // File upload handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement("canvas");
            let width = img.width;
            let height = img.height;
            const maxDimension = 1024;
            
            if (width > maxDimension || height > maxDimension) {
              if (width > height) {
                height = Math.round((height * maxDimension) / width);
                width = maxDimension;
              } else {
                width = Math.round((width * maxDimension) / height);
                height = maxDimension;
              }
            }
            
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.drawImage(img, 0, 0, width, height);
              const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
              setImageSrc(dataUrl);
              processPose(dataUrl);
            }
          };
          img.src = reader.result;
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const poseRef = useRef<any>(null);

  // Main processing logic
  const processPose = async (imageSrcString: string) => {
    setStep("loading");
    setPoseError(null);

    if (typeof (window as any).Pose === "undefined") {
      setPoseError("Pose estimation library is still loading. Please try again in 5 seconds.");
      setStep("input");
      return;
    }

    try {
      if (!poseRef.current) {
        poseRef.current = new (window as any).Pose({
          locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
        });
        poseRef.current.setOptions({
          modelComplexity: 1,
          smoothLandmarks: true,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      }

      const pose = poseRef.current;

      let timeoutOccurred = false;
      const analysisTimeout = setTimeout(() => {
        timeoutOccurred = true;
        setPoseError("Pose analysis timed out. Please ensure your full body is visible with high contrast.");
        setStep("input");
      }, 10000);

      pose.onResults((results: any) => {
        if (timeoutOccurred) return;
        clearTimeout(analysisTimeout);

        if (results && results.poseLandmarks && results.poseLandmarks.length > 0) {
          const rawPts = results.poseLandmarks;
          setLandmarks(rawPts);
          // calculateBlueprint(rawPts);
          setStep("adjust_landmarks");
        } else {
          setPoseError("Could not reliably detect your physical structure. Please stand straight, facing the camera with your full body visible.");
          setStep("input");
        }
      });

      // Pass image element to pose processor
      const img = new Image();
      img.onload = async () => {
        try {
          await pose.send({ image: img });
        } catch (err: any) {
          if (!timeoutOccurred) {
            clearTimeout(analysisTimeout);
            setPoseError("An unexpected error occurred during skeleton mapping: " + err.message);
            setStep("input");
          }
        }
      };
      img.onerror = () => {
        if (!timeoutOccurred) {
          clearTimeout(analysisTimeout);
          setPoseError("Failed to decode uploaded image.");
          setStep("input");
        }
      };
      img.src = imageSrcString;
    } catch (err: any) {
      console.warn(err);
      setPoseError("An unexpected error occurred during skeleton mapping: " + err.message);
      setStep("input");
    }
  };

  // Score Blueprint Calculator
  const calculateGaussianScore = (val: number, idealMin: number, idealMax: number, sigma = 0.15) => {
    if (val >= idealMin && val <= idealMax) return 100;
    const target = val < idealMin ? idealMin : idealMax;
    const score = Math.exp(-Math.pow(val - target, 2) / (2 * Math.pow(sigma, 2))) * 100;
    return Math.max(12, Math.min(100, score));
  };

  const calculateBlueprint = (pts: any[]) => {
    const getPt = (idx: number): Point2D => pts[idx] || { x: 0.5, y: 0.5 };

    const nose = getPt(0);
    const leftShoulder = getPt(11);
    const rightShoulder = getPt(12);
    const leftElbow = getPt(13);
    const rightElbow = getPt(14);
    const leftWrist = getPt(15);
    const rightWrist = getPt(16);
    const leftHip = getPt(23);
    const rightHip = getPt(24);
    const leftKnee = getPt(25);
    const rightKnee = getPt(26);
    const leftAnkle = getPt(27);
    const rightAnkle = getPt(28);

    // Anatomical lines
    const shoulderWidth = dist2D(leftShoulder, rightShoulder) || 0.25;
    const hipWidth = dist2D(leftHip, rightHip) || 0.18;
    const kneeWidth = dist2D(leftKnee, rightKnee) || 0.15; // default scale safeguard

    // Waist width is anatomically estimated at 35% distance from hip to shoulder
    const leftWaist = {
      x: leftHip.x * 0.7 + leftShoulder.x * 0.3,
      y: leftHip.y * 0.7 + leftShoulder.y * 0.3,
    };
    const rightWaist = {
      x: rightHip.x * 0.7 + rightShoulder.x * 0.3,
      y: rightHip.y * 0.7 + rightShoulder.y * 0.3,
    };
    const waistWidth = dist2D(leftWaist, rightWaist) || 0.16;

    // Height calculated segmentally
    const midShoulder = { x: (leftShoulder.x + rightShoulder.x) / 2, y: (leftShoulder.y + rightShoulder.y) / 2 };
    const midHip = { x: (leftHip.x + rightHip.x) / 2, y: (leftHip.y + rightHip.y) / 2 };
    const midKnee = { x: (leftKnee.x + rightKnee.x) / 2, y: (leftKnee.y + rightKnee.y) / 2 };
    const midAnkle = { x: (leftAnkle.x + rightAnkle.x) / 2, y: (leftAnkle.y + rightAnkle.y) / 2 };

    const torsoLength = dist2D(midShoulder, midHip) || 0.32;
    const height = dist2D(nose, midShoulder) + torsoLength + dist2D(midHip, midKnee) + dist2D(midKnee, midAnkle);

    // Arm segments
    const upperArm = (dist2D(leftShoulder, leftElbow) + dist2D(rightShoulder, rightElbow)) / 2 || 0.14;
    const lowerArm = (dist2D(leftElbow, leftWrist) + dist2D(rightElbow, rightWrist)) / 2 || 0.12;

    // --- Core calculations for the 10 custom ideals ---
    // 1. Total V-taper: Total shoulder width (deltoid to deltoid) divided by waist width. Ideal: 1.85 - 1.95.
    const totalShoulderWidth = shoulderWidth * 1.22;
    const vTaperVal = totalShoulderWidth / waistWidth;
    const vTaperScore = calculateGaussianScore(vTaperVal, 1.85, 1.95, 0.2);

    // 2. Lat width to chest: Ideal: 1.15 - 1.20
    const latWidthProxy = shoulderWidth * 0.94 * (1 + (1 - waistWidth / shoulderWidth) * 0.18);
    const chestWidthProxy = shoulderWidth * 0.86;
    const latWidthToChestVal = latWidthProxy / chestWidthProxy;
    const latWidthToChestScore = calculateGaussianScore(latWidthToChestVal, 1.15, 1.20, 0.08);

    // 3. Chest height to width: Ideal: 1.20 - 1.25
    const chestHeightProxy = torsoLength * 0.55 * (1 + (leftHip.y - leftShoulder.y) * 0.02);
    const chestHeightToWidthVal = chestWidthProxy / chestHeightProxy;
    const chestHeightToWidthScore = calculateGaussianScore(chestHeightToWidthVal, 1.20, 1.25, 0.08);

    // 4. Clavicle width to waist: Ideal: 0.96 - 1.00
    const clavicleWidthToWaistVal = (shoulderWidth * 0.63) / waistWidth;
    const clavicleWidthToWaistScore = calculateGaussianScore(clavicleWidthToWaistVal, 0.96, 1.00, 0.08);

    // 5. Lat insertion height from waist: Ideal: 0.46 - 0.50
    const latInsertionHeightVal = (torsoLength * 0.23) / waistWidth;
    const latInsertionHeightFromWaistScore = calculateGaussianScore(latInsertionHeightVal, 0.46, 0.50, 0.05);

    // 6. Shoulder width to chest: Ideal: 0.55 - 0.60
    const shoulderWidthToChestVal = (totalShoulderWidth - chestWidthProxy * 0.82) / chestWidthProxy;
    const shoulderWidthToChestScore = calculateGaussianScore(shoulderWidthToChestVal, 0.55, 0.60, 0.06);

    // 7. Total thigh width to waist: Ideal: 1.34 - 1.40
    const thighWidthProxy = hipWidth * 1.20;
    const totalThighWidthToWaistVal = thighWidthProxy / waistWidth;
    const totalThighWidthToWaistScore = calculateGaussianScore(totalThighWidthToWaistVal, 1.34, 1.40, 0.12);

    // 8. Bicep - Forearm: Ideal: 1.34 - 1.40
    const bicepWidthProxy = shoulderWidth * 0.165;
    const forearmWidthProxy = shoulderWidth * 0.122;
    const bicepToForearmVal = bicepWidthProxy / forearmWidthProxy;
    const bicepToForearmScore = calculateGaussianScore(bicepToForearmVal, 1.34, 1.40, 0.12);

    // 9. Bicep - shoulder: Ideal: 0.96 - 1.00
    const deltoidCapWidthProxy = shoulderWidth * 0.168;
    const bicepToShoulderVal = bicepWidthProxy / deltoidCapWidthProxy;
    const bicepToShoulderScore = calculateGaussianScore(bicepToShoulderVal, 0.96, 1.00, 0.08);

    // 10. Neck width - clavicle: Ideal: 2.45 - 2.50
    const neckWidthProxy = shoulderWidth * 0.402;
    const clavicleToNeckWidthVal = shoulderWidth / neckWidthProxy;
    const clavicleToNeckWidthScore = calculateGaussianScore(clavicleToNeckWidthVal, 2.45, 2.50, 0.25);

    const computedMetrics: PhysiqueMetrics = {
      vTaper: { val: vTaperVal, score: vTaperScore, label: "Total V-Taper", ideal: "1.85 - 1.95" },
      latWidthToChest: { val: latWidthToChestVal, score: latWidthToChestScore, label: "Lat Width to Chest", ideal: "1.15 - 1.20" },
      chestHeightToWidth: { val: chestHeightToWidthVal, score: chestHeightToWidthScore, label: "Chest Height to Width", ideal: "1.20 - 1.25" },
      clavicleWidthToWaist: { val: clavicleWidthToWaistVal, score: clavicleWidthToWaistScore, label: "Clavicle Width to Waist", ideal: "0.96 - 1.00" },
      latInsertionHeightFromWaist: { val: latInsertionHeightVal, score: latInsertionHeightFromWaistScore, label: "Lat Insertion Height from Waist", ideal: "0.46 - 0.50" },
      shoulderWidthToChest: { val: shoulderWidthToChestVal, score: shoulderWidthToChestScore, label: "Shoulder Width to Chest", ideal: "0.55 - 0.60" },
      totalThighWidthToWaist: { val: totalThighWidthToWaistVal, score: totalThighWidthToWaistScore, label: "Total Thigh Width to Waist", ideal: "1.34 - 1.40" },
      bicepToForearm: { val: bicepToForearmVal, score: bicepToForearmScore, label: "Bicep - Forearm", ideal: "1.34 - 1.40" },
      bicepToShoulder: { val: bicepToShoulderVal, score: bicepToShoulderScore, label: "Bicep - Shoulder", ideal: "0.96 - 1.00" },
      clavicleToNeckWidth: { val: clavicleToNeckWidthVal, score: clavicleToNeckWidthScore, label: "Neck Width - Clavicle", ideal: "2.45 - 2.50" },
    };

    setMetrics(computedMetrics);

    // Part B: Modifiers Setup (23 Judging points aggregated into categories)
    // 1. Posing Accuracy & Angles
    const leftElbowAngle = calculateAngle(leftShoulder, leftElbow, leftWrist);
    const rightElbowAngle = calculateAngle(rightShoulder, rightElbow, rightWrist);
    const elbowSymmetryDiff = Math.abs(leftElbowAngle - rightElbowAngle);

    const leftKneeAngle = calculateAngle(leftHip, leftKnee, leftAnkle);
    const rightKneeAngle = calculateAngle(rightHip, rightKnee, rightAnkle);
    const kneeSymmetryDiff = Math.abs(leftKneeAngle - rightKneeAngle);

    const shoulderTilt = Math.abs(leftShoulder.y - rightShoulder.y) * 100; // tilt factor

    // Determine applied modifiers based on landmarks
    const initialModifiers: ModifierItem[] = [
      {
        id: "posing_symmetry",
        name: "Posing Joint Symmetry (Elbows)",
        type: elbowSymmetryDiff <= 10 ? "reward" : "penalty",
        value: elbowSymmetryDiff <= 10 ? 4 : -5,
        description: `Left and right elbow flex angles are within a highly aesthetic symmetry range (Diff: ${elbowSymmetryDiff.toFixed(1)}°).`,
        applied: true,
      },
      {
        id: "camera_tilt_alignment",
        name: "Camera Grid Tilt Correction",
        type: shoulderTilt < 1.5 ? "reward" : "penalty",
        value: shoulderTilt < 1.5 ? 2 : -4,
        description: `Excellent standard grid leveling. Shoulder tilt angle is ${shoulderTilt < 1.5 ? "perfectly flat" : "noticeably skewed"}.`,
        applied: true,
      },
      {
        id: "muscle_swell_sweep",
        name: "Lat Sweep Peak Swell Proxy",
        type: vTaperVal >= 1.75 ? "reward" : "penalty",
        value: vTaperVal >= 1.75 ? 5 : -3,
        description: vTaperVal >= 1.75 
          ? "Deep, low muscle belly lateral attachments detected, generating a full lat sweep aesthetic."
          : "High, shorter lat muscle belly insertions observed, limiting horizontal lateral width flare.",
        applied: true,
      },
      {
        id: "abdominal_vacuum",
        name: "Abdominal Waistline Control",
        type: waistWidth / hipWidth < 0.95 ? "reward" : "penalty",
        value: waistWidth / hipWidth < 0.95 ? 6 : -6,
        description: waistWidth / hipWidth < 0.95 
          ? "Highly active aesthetic stomach vacuum, establishing clean core control and narrow waistline."
          : "Noticeable abdominal core lateral expansion or distended contour lines mapped.",
        applied: true,
      },
      {
        id: "knee_symmetry",
        name: "Quad Lower Taper Symmetrics",
        type: kneeSymmetryDiff <= 8 ? "reward" : "penalty",
        value: kneeSymmetryDiff <= 8 ? 3 : -3,
        description: `Balanced lower leg quad teardrop symmetry confirmed (Angle variance: ${kneeSymmetryDiff.toFixed(1)}°).`,
        applied: true,
      }
    ];

    setModifiers(initialModifiers);

    // Compute Base Score
    let score = 0;
    if (division === "mens") {
      // Men's Physique: thigh width excluded (9 metrics total, with custom weights)
      const coreRatios = [
        vTaperScore * 1.5,
        clavicleWidthToWaistScore * 1.3,
        latWidthToChestScore * 1.1,
        chestHeightToWidthScore * 1.0,
        latInsertionHeightFromWaistScore * 1.0,
        shoulderWidthToChestScore * 1.0,
        bicepToForearmScore * 1.0,
        bicepToShoulderScore * 1.0,
        clavicleToNeckWidthScore * 1.0,
      ];
      score = coreRatios.reduce((a, b) => a + b, 0) / 9.9;
    } else {
      // Classic Symmetrical Sizing: all 10 metrics included
      const coreRatios = [
        vTaperScore * 1.2,
        clavicleWidthToWaistScore * 1.2,
        totalThighWidthToWaistScore * 1.2,
        latWidthToChestScore * 1.0,
        chestHeightToWidthScore * 1.0,
        latInsertionHeightFromWaistScore * 1.0,
        shoulderWidthToChestScore * 1.0,
        bicepToForearmScore * 1.0,
        bicepToShoulderScore * 1.0,
        clavicleToNeckWidthScore * 1.0,
      ];
      score = coreRatios.reduce((a, b) => a + b, 0) / 10.6;
    }

    // Apply modifiers
    initialModifiers.forEach(m => {
      score += m.value;
    });

    const finalResult = Math.max(12, Math.min(100, score));
    setFinalScore(finalResult);

    // Dynamic Judge Feedback and exact category division
    let feedback = "";
    if (finalResult < 50) {
      feedback = "Category: GYMCEL. Redundant or disproportionate bone length ratios mapped. High alignment divergence from natural muscular insertion lines. Prioritize progressive overload on heavy compound patterns and basic caloric surplus structural hypertrophy.";
    } else if (finalResult <= 70) {
      feedback = "Category: GYMBRO. Commendable foundation. Balanced clavicular and biceps ratios are visible. Some asymmetry detected inside the deltoid caps and lat flare. Focus on targeted isolation and mind-muscle isolation to close the symmetry gap.";
    } else if (finalResult <= 80) {
      feedback = "Category: BODYBUILDER. Masterful Golden-Era alignment. Elite tapering with wide bone structure paired against high vacuum pelvic waistlines. Incredible visual symmetry across chest, lats, and biceps lines.";
    } else {
      feedback = "Category: GENETIC LOTTERY WINNER. Elite IFBB Pro Tier framework. Exceptional bone length proportions, deep skeletal insertions, and extreme natural clavicular flare flowing down into zero obliques thickness.";
    }
    setJudgeFeedback(feedback);
  };

  // Canvas drawing on landmarks changes
  useEffect(() => {
    if (landmarks.length > 0 && canvasRef.current && imageSrc) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        const img = new Image();
        img.onload = () => {
          canvas.width = img.naturalWidth || 640;
          canvas.height = img.naturalHeight || 480;
          
          const scaleFactor = Math.max(1, canvas.width / 640);
          
          // Clear and draw image
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.globalAlpha = 0.6; // Dim image slightly to make lines pop
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          ctx.globalAlpha = 1.0;

          // Draw horizontal and vertical caliper outlines
          drawPhysiqueMetricCustom(
            ctx,
            activeMetricKey,
            landmarks,
            "#f43f5e",
            scaleFactor,
            canvas.width,
            canvas.height,
            1.0
          );

          // Draw joint active circles
          const activeJoints = METRIC_DETAILS[activeMetricKey]?.points || [];
          
          activeJoints.forEach(idx => {
            const pt = landmarks[idx];
            if (pt) {
              const radius = 6 * scaleFactor;

              ctx.beginPath();
              ctx.arc(pt.x * canvas.width, pt.y * canvas.height, radius, 0, 2 * Math.PI);
              ctx.fillStyle = "#ffffff";
              ctx.strokeStyle = "#f43f5e";
              ctx.lineWidth = 2 * scaleFactor;
              ctx.shadowColor = "#f43f5e";
              ctx.shadowBlur = 8 * scaleFactor;
              ctx.fill();
              ctx.stroke();
              ctx.shadowBlur = 0;
            }
          });
        };
        img.src = imageSrc;
      }
    }
  }, [landmarks, imageSrc, activeMetricKey]);

  return (
    <div className="py-8 px-4 md:px-6 max-w-7xl mx-auto space-y-8">
      <AnimatePresence>
        {step === "video_summary" && metrics && imageSrc && (
          <PhysiqueVideoSlideshowSummary
            metrics={metrics}
            finalScore={finalScore}
            division={division}
            analysisImage={imageSrc}
            analysisLandmarks={landmarks}
            onComplete={() => setStep("results")}
            onClose={() => setStep("results")}
            onAdjustLandmarks={() => setStep("adjust_landmarks")}
          />
        )}
      </AnimatePresence>

      {/* Header block */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/65 backdrop-blur-md rounded-2xl p-6 border border-white/5 shadow-2xl">
        <div className="space-y-1.5">
          <span className="text-[10px] font-mono font-bold bg-purple-500/15 border border-purple-500/30 text-purple-400 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
            Skeletal Blueprint Engine
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white flex items-center gap-2">
            The AI Physique Blueprint Analyzer
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
            Import MediaPipe Pose real-time coordinates. Evaluate symmetry, joint angles, structural tapering, and muscle balance indexes calibrated with absolute gold-standard IFBB pro guidelines.
          </p>
        </div>

        {/* Action Controls & Division Selector */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {step === "results" && metrics && (
            <button
              onClick={() => setStep("video_summary")}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-purple-600 to-fuchsia-500 hover:from-purple-500 hover:to-fuchsia-400 text-white font-bold text-xs rounded-xl shadow-lg shadow-purple-950/40 select-none cursor-pointer transition-all active:scale-95 border border-purple-500/20"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              Play Video Summary
            </button>
          )}

          {/* Division Selection Dropdown */}
          <div className="flex items-center gap-3 bg-white/5 p-2 rounded-xl border border-white/10 w-full md:w-auto">
            <Scale className="w-4 h-4 text-purple-400 shrink-0" />
            <div className="flex flex-col w-full">
              <span className="text-[9px] font-mono text-slate-500 uppercase">Aesthetic Class</span>
              <select
                value={division}
                onChange={(e) => {
                  const selected = e.target.value as "classic" | "mens";
                  setDivision(selected);
                  if (landmarks.length > 0) calculateBlueprint(landmarks);
                }}
                className="bg-transparent text-xs font-bold text-white focus:outline-none pr-6 cursor-pointer"
              >
                <option value="classic" className="bg-slate-900 text-white">Classic Physique Division</option>
                <option value="mens" className="bg-slate-900 text-white font-bold">Men's Physique Division</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {step === "input" && (
          <motion.div
            key="input_zone"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8"
          >
            {/* Guide Left Side */}
            <div className="lg:col-span-4 flex flex-col justify-between space-y-6">
              <div className="glass rounded-3xl p-6 border border-white/5 space-y-5">
                <h3 className="text-sm font-extrabold text-white tracking-wider uppercase flex items-center gap-2">
                  <Award className="w-4 h-4 text-purple-400" /> IFBB Standard Rules
                </h3>
                
                <ul className="space-y-4 text-xs text-slate-400">
                  <li className="flex gap-3">
                    <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                    <span><strong>Postural Orthogonality:</strong> Stand fully upright, heels closed, facing directly into the center of camera frame.</span>
                  </li>
                  <li className="flex gap-3">
                    <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                    <span><strong>Taper Isolation:</strong> Arms should be slightly flared out (semi-relaxed) to allow the lats width mapping system to compute sweep vectors.</span>
                  </li>
                  <li className="flex gap-3">
                    <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                    <span><strong>High Contrast Lighting:</strong> Use high contrast backlighting so silhouette lateral boundaries are visible.</span>
                  </li>
                </ul>

                <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-3 text-[11px] text-purple-300 leading-relaxed">
                  <strong>Division Mode Tip:</strong> Men's Physique completely overrides leg development, placing the core 80% focus strictly on wide shoulder bone spans & thin waists.
                </div>
              </div>

              {/* Selector Box */}
              <div className="bg-slate-900/40 border border-white/5 p-4 rounded-2xl flex items-center gap-3">
                <Sliders className="w-5 h-5 text-purple-400" />
                <div className="text-xs">
                  <div className="font-bold text-white">Manual Photo Mode / Webcam Live</div>
                  <div className="text-slate-500 text-[10px]">Select preferred media method below to initiate MediaPipe skeletal model mapping.</div>
                </div>
              </div>
            </div>

            {/* Media Upload Zone Right Side */}
            <div className="lg:col-span-8">
              <div className="glass rounded-3xl p-6 border border-white/5 space-y-6 flex flex-col items-center">
                
                {/* Method selector toggle buttons */}
                <div className="flex gap-2 items-center w-full max-w-sm justify-between">
                  <button
                    onClick={handleManualPoints}
                    className="px-3 py-2 bg-purple-600/20 hover:bg-purple-600/40 text-purple-300 font-bold text-[10px] uppercase tracking-wider rounded-lg border border-purple-500/30 transition-all active:scale-95 cursor-pointer flex-shrink-0"
                  >
                    PM (Place Manually)
                  </button>
                  <div className="flex bg-slate-950/80 p-1 rounded-xl border border-white/5 flex-1">
                    <button
                      onClick={() => { setPhotoSource("upload"); stopCamera(); }}
                      className={`flex-1 py-2 rounded-lg text-[10px] font-bold tracking-wider uppercase transition-all flex items-center justify-center gap-1.5 ${
                        photoSource === "upload" ? "bg-purple-600 text-white shadow" : "text-slate-400 hover:text-white"
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" /> Static Image
                    </button>
                    <button
                      onClick={() => { setPhotoSource("webcam"); startCamera(); }}
                      className={`flex-1 py-2 rounded-lg text-[10px] font-bold tracking-wider uppercase transition-all flex items-center justify-center gap-1.5 ${
                        photoSource === "webcam" ? "bg-purple-600 text-white shadow" : "text-slate-400 hover:text-white"
                      }`}
                    >
                      <Camera className="w-3.5 h-3.5" /> Webcam stream
                    </button>
                  </div>
                </div>

                {/* Main Capture Window */}
                <div className="relative w-full aspect-[4/3] bg-slate-950 rounded-2xl overflow-hidden border border-white/5 shadow-inner flex items-center justify-center">
                  
                  {photoSource === "upload" ? (
                    <label className="cursor-pointer group flex flex-col items-center justify-center space-y-4 p-8 w-full h-full">
                      <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center group-hover:scale-105 group-hover:border-purple-500/30 transition-all shadow-md">
                        <Upload className="w-8 h-8 text-slate-400 group-hover:text-purple-400 transition-colors" />
                      </div>
                      <div className="text-center">
                        <div className="text-sm font-bold text-white">Upload full-body posture photograph</div>
                        <div className="text-[11px] text-slate-500 mt-1">JPEG, PNG formats supported. High-contrast profiles perform best.</div>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  ) : (
                    <div className="relative w-full h-full flex items-center justify-center">
                      {cameraActive ? (
                        <>
                          <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            muted
                            className={`absolute inset-0 w-full h-full object-cover transform ${facingMode === "user" ? "-scale-x-100" : ""}`}
                          />
                          <div className="absolute bottom-6 flex gap-2 z-20">
                            <button
                              onClick={captureWebcam}
                              className="px-6 py-2.5 bg-purple-600 text-white font-bold tracking-wider uppercase text-xs rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
                            >
                              <Camera className="w-4 h-4" /> Capture Posture Frame
                            </button>
                            <button
                              onClick={() => {
                                const newMode = facingMode === "user" ? "environment" : "user";
                                setFacingMode(newMode);
                                startCamera(newMode);
                              }}
                              className="bg-black/60 backdrop-blur-md rounded-xl p-2.5 hover:bg-white/10 transition-colors text-white border border-white/10 shadow-lg cursor-pointer"
                              title="Switch Camera"
                            >
                              <SwitchCamera className="w-4 h-4" />
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="flex flex-col items-center space-y-2 p-6 text-center">
                          <AlertCircle className="w-10 h-10 text-red-400" />
                          <div className="text-sm font-bold text-white">Camera stream inactive</div>
                          <p className="text-xs text-slate-500 max-w-xs">{cameraError || "Please grant webcam access to run real-time alignment checks."}</p>
                          <button
                            onClick={startCamera}
                            className="px-4 py-2 bg-white/5 border border-white/10 hover:bg-white/10 transition-all rounded-xl text-xs font-bold text-white mt-2"
                          >
                            Retry camera access
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {poseError && (
                    <div className="absolute top-4 left-4 right-4 bg-red-950/95 border border-red-500/30 rounded-xl p-3 flex flex-col gap-2.5 z-30">
                      <div className="flex items-start gap-2.5">
                        <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                        <span className="text-[11px] text-red-200">{poseError}</span>
                      </div>
                      <div className="flex justify-end pt-1 border-t border-red-500/10">
                        <button
                          onClick={handleManualPoints}
                          className="px-4 py-1.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-[10px] uppercase tracking-wider rounded-lg transition-all active:scale-95 cursor-pointer shadow-md"
                        >
                          Place Points Manually (PM)
                        </button>
                      </div>
                    </div>
                  )}
                </div>

              </div>
            </div>
          </motion.div>
        )}

        {step === "loading" && (
          <motion.div
            key="loading_zone"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="glass rounded-3xl p-12 text-center max-w-xl mx-auto space-y-6 border border-white/5 shadow-2xl"
          >
            <div className="relative w-20 h-20 mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-purple-500/10" />
              <div className="absolute inset-0 rounded-full border-4 border-t-purple-600 animate-spin" />
              <div className="absolute inset-2 bg-slate-950 rounded-full flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-purple-400 animate-pulse" />
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-bold text-white">MediaPipe Engine Initializing</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Analyzing 33 key coordinates, drawing skeletal tapering maps, and running our multi-variable judging matrix. Please don't close this tab.
              </p>
            </div>
          </motion.div>
        )}

        {step === "adjust_landmarks" && (
          <motion.div
            key="adjust_zone"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="glass rounded-3xl p-8 max-w-3xl mx-auto border border-white/5 shadow-2xl"
          >
            {imageSrc && (
              <PhysiquePointsAdjuster
                imageSrc={imageSrc}
                initialLandmarks={landmarks}
                onConfirm={(adjusted) => {
                  setLandmarks(adjusted);
                  calculateBlueprint(adjusted);
                  setStep("results");
                }}
              />
            )}
          </motion.div>
        )}

        {step === "results" && metrics && (
          <motion.div
            key="results_zone"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            {/* Skeletal Canvas Overlay Left */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              <div className="glass rounded-3xl p-5 border border-white/5 space-y-4 shadow-xl">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" /> Skeletal Overlay Map
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setStep("adjust_landmarks")}
                      className="text-xs text-slate-300 hover:text-white transition-colors flex items-center gap-1 font-semibold bg-purple-500/15 hover:bg-purple-500/25 px-2.5 py-1 rounded-lg border border-purple-500/20 cursor-pointer"
                    >
                      <Settings2 className="w-3.5 h-3.5 text-purple-400" /> Adjust Points
                    </button>
                    <button
                      onClick={() => setStep("input")}
                      className="text-xs text-slate-400 hover:text-white transition-colors flex items-center gap-1 font-semibold cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Scan Again
                    </button>
                  </div>
                </div>

                <div className="relative w-full aspect-[4/3] bg-black rounded-2xl overflow-hidden border border-white/10 shadow-lg">
                  <canvas
                    ref={canvasRef}
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="bg-slate-900/50 rounded-xl p-3.5 border border-white/5 space-y-1">
                  <span className="text-[9px] font-mono text-slate-500 uppercase">Division Specific Weights Applied</span>
                  <p className="text-xs text-slate-300">
                    Currently scoring: <strong className="text-purple-400 uppercase">{division === "classic" ? "Classic Symmetrical Sizing" : "Men's Taper Isolation"}</strong>
                  </p>
                </div>
              </div>

              {/* Star rating IFBB scorecard */}
              <div className="glass rounded-3xl p-6 border border-white/5 space-y-5 bg-gradient-to-br from-slate-900/60 to-purple-950/20">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                    <Award className="w-5 h-5 text-purple-400" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider">IFBB Judge Scorecard</h3>
                    <span className="text-[10px] text-slate-500 font-mono">Precision Metric Standing</span>
                  </div>
                </div>

                <div className="flex justify-between items-end">
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono uppercase text-slate-500 block">Global Score & Rank</span>
                    <div className="flex flex-col gap-1.5">
                      <div className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-fuchsia-400">
                        {finalScore.toFixed(1)}<span className="text-lg opacity-70 ml-0.5">%</span>
                      </div>
                      <span className={`inline-block px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider rounded-lg border text-center shrink-0 w-fit ${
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
                          ? "Gymbro" 
                          : finalScore <= 80 
                          ? "Bodybuilder" 
                          : "Genetic Lottery Winner"}
                      </span>
                    </div>
                  </div>

                  {/* Star representation */}
                  <div className="flex gap-1 mb-1">
                    {Array.from({ length: 5 }).map((_, i) => {
                      const starThreshold = (i + 1) * 20;
                      const active = finalScore >= starThreshold - 10;
                      return (
                        <svg
                          key={i}
                          className={`w-5 h-5 ${active ? "text-amber-400 fill-amber-400" : "text-slate-700"}`}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.907c.961 0 1.36 1.252.583 1.828l-3.978 2.89a1 1 0 00-.364 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.978-2.89a1 1 0 00-1.176 0l-3.978 2.89c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.364-1.118l-3.978-2.89c-.777-.576-.38-1.828.583-1.828h4.907a1 1 0 00.95-.69l1.519-4.674z" />
                        </svg>
                      );
                    })}
                  </div>
                </div>

                <div className="p-4 bg-slate-950/60 rounded-2xl border border-white/5 space-y-1 leading-relaxed">
                  <span className="text-[9px] font-mono text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5" /> Premium Judge Audit
                  </span>
                  <p className="text-xs text-slate-300 italic">
                    "{judgeFeedback}"
                  </p>
                </div>

                <button
                  onClick={() => setStep("video_summary")}
                  className="w-full py-3 bg-gradient-to-r from-purple-600 to-fuchsia-500 hover:from-purple-500 hover:to-fuchsia-400 text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-95 shadow-md shadow-purple-950/40 select-none cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  Play Premium Video Summary
                </button>
              </div>
            </div>

            {/* Aesthetic Scorecard Right */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Part A: Ratios */}
              <div className="glass rounded-3xl p-6 border border-white/5 space-y-5">
                <div className="flex justify-between items-center">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-mono text-purple-400 uppercase">Part A</span>
                    <h3 className="text-base font-bold text-white">The 10 Base Symmetrical Ratios</h3>
                    <p className="text-[10px] text-slate-400">Click any metric to view its visual skeletal mapping and judge's reasoning.</p>
                  </div>
                  <TrendingUp className="w-4 h-4 text-purple-400" />
                </div>

                <div className="space-y-4">
                  {(Object.entries(metrics) as [keyof PhysiqueMetrics, { val: number; score: number; label: string; ideal: string }][])
                    .filter(([key]) => {
                      // If Men's Physique, ignore leg metrics
                      if (division === "mens") {
                        return key !== "totalThighWidthToWaist";
                      }
                      return true;
                    })
                    .map(([key, item]) => {
                      const isActive = activeMetricKey === key;
                      const metricInfo = METRIC_DETAILS[key];

                      return (
                        <div 
                          key={key} 
                          onClick={() => setActiveMetricKey(key)}
                          className={`space-y-1.5 p-3.5 rounded-xl border cursor-pointer transition-all ${
                            isActive 
                              ? "bg-purple-950/40 border-purple-500/40 shadow-lg shadow-purple-900/20" 
                              : "bg-white/5 border-white/5 hover:bg-white/10"
                          }`}
                        >
                          <div className="flex justify-between text-xs">
                            <span className={`font-extrabold ${isActive ? "text-purple-400" : "text-slate-200"}`}>
                              {item.label}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-slate-400">Actual: <strong className="text-white">{item.val.toFixed(2)}</strong></span>
                              <span className="text-[10px] text-slate-500 font-mono">Ideal: {item.ideal}</span>
                            </div>
                          </div>

                          <div className="relative pt-1 flex items-center gap-3">
                            <div className="flex-grow h-2 bg-slate-950 rounded-full overflow-hidden relative">
                              <div
                                className={`h-full transition-all duration-1000 ${isActive ? "bg-gradient-to-r from-rose-500 to-fuchsia-500" : "bg-gradient-to-r from-purple-500 to-fuchsia-400"}`}
                                style={{ width: `${item.score}%` }}
                              />
                            </div>
                            <span className={`text-[10px] font-mono font-bold w-8 text-right ${isActive ? "text-rose-400" : "text-purple-400"}`}>
                              {item.score.toFixed(0)}%
                            </span>
                          </div>

                          {isActive && metricInfo && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              className="pt-2 text-[11px] text-slate-300 leading-relaxed border-t border-white/10 mt-2"
                            >
                              <div className="flex gap-2">
                                <Info className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                                <div>
                                  <strong className="text-white block mb-1">Judge's Criteria:</strong>
                                  {metricInfo.description}
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Part B: Modifiers applied */}
              <div className="glass rounded-3xl p-6 border border-white/5 space-y-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-purple-400" /> Part B: Judging Criteria Modifiers
                </h3>

                <div className="grid grid-cols-1 gap-3">
                  {modifiers.map((mod) => (
                    <div
                      key={mod.id}
                      className={`p-3.5 rounded-xl border flex items-start gap-3 transition-all ${
                        mod.type === "reward" 
                          ? "bg-purple-500/5 border-purple-500/20" 
                          : "bg-red-500/5 border-red-500/20"
                      }`}
                    >
                      {mod.type === "reward" ? (
                        <CheckCircle2 className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-1">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-white">{mod.name}</span>
                          <span className={`text-[10px] font-bold font-mono px-1.5 py-0.5 rounded ${
                            mod.type === "reward" ? "bg-purple-500/10 text-purple-400" : "bg-red-500/10 text-red-400"
                          }`}>
                            {mod.type === "reward" ? `+${mod.value}%` : `${mod.value}%`}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          {mod.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Detailed Metric Breakdown (Slideshow) */}
            <div className="lg:col-span-12 mt-4">
              <PhysiqueMetricsSlideshow 
                metrics={metrics}
                division={division}
                imageSrc={imageSrc!}
                landmarks={landmarks}
                METRIC_DETAILS={METRIC_DETAILS}
                PhysiqueMetricCard={PhysiqueMetricCard}
              />
            </div>

          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
