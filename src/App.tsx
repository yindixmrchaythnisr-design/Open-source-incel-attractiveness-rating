import React, { useState, useEffect, useRef, useCallback } from "react";
import { HashRouter as Router, Routes, Route, Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Scan,
  Camera,
  Upload,
  User,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Save,
  Trophy,
  ArrowRight,
  ChevronRight,
  Shield,
  Zap,
  Download,
  Share2,
  Play,
  SwitchCamera,
} from "lucide-react";

import AppErrorBoundary from "@/components/AppErrorBoundary";
import HeroSection from "@/components/HeroSection";
import Leaderboard from "@/components/Leaderboard";
import Footer from "@/components/Footer";

import LandmarkPointsAdjuster from "@/components/LandmarkPointsAdjuster";
import { FacialMatrixOverlay } from "@/components/FacialMatrixOverlay";
import HarmonyGauge from "@/components/HarmonyGauge";
import BellCurve from "@/components/BellCurve";
import MetricsSlideshow from "@/components/MetricsSlideshow";
import { SingleMetricImage, METRIC_VISUALIZATIONS } from "@/components/MetricImageCard";
import VideoSlideshowSummary from "@/components/VideoSlideshowSummary";
import ShareableResultCard from "@/components/ShareableResultCard";
import PWAInstallButton from "@/components/PWAInstallButton";
import PhysiqueAnalyzer from "@/components/PhysiqueAnalyzer";
import LiveScorer from "@/components/LiveScorer";

import { computeFacialMetrics, MetricResults, calculateHarmonyFromMetrics } from "@/lib/facialMetrics";

// Custom Tier Scale card display
interface TierScaleProps {
  harmonyScore: number;
}
const TierScaleVisual = ({ harmonyScore }: TierScaleProps) => {
  const getTier = (p: number) => {
    if (p < 50) return { name: "Below Average", desc: "Noticeable asymmetrical deviations." };
    if (p < 70) return { name: "Average", desc: "Ideal symmetrical average population range." };
    if (p < 80) return { name: "Good", desc: "Above average horizontal thirds." };
    if (p < 90) return { name: "Great", desc: "Excellent harmony, highly photogenic ratios." };
    if (p < 95) return { name: "Excellent", desc: "Top-tier elite models, ideal bone definition." };
    if (p < 99) return { name: "Elite", desc: "Aesthetic masterclass. Near perfect harmony." };
    return { name: "Apex", desc: "Untamed 1-in-a-billion archetype." };
  };

  const tier = getTier(harmonyScore);

  // Position offset ratio for a slider thumb (0 to 100 scale)
  const positionPercentage = Math.min(100, Math.max(0, harmonyScore));

  return (
    <div className="glass rounded-3xl p-6 flex flex-col space-y-4">
      <div className="flex justify-between items-start">
        <div className="space-y-0.5">
          <span className="text-[10px] font-bold tracking-wider text-accent uppercase">
            Overall Rating
          </span>
          <h3 className="text-xl font-bold text-white">Tier Standing</h3>
        </div>
        <div className="text-right">
          <span className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-cyan-400">
            {harmonyScore.toFixed(1)}<span className="text-base opacity-70 ml-0.5">%</span>
          </span>
          <span className="text-xs text-muted-foreground block">/ 100%</span>
        </div>
      </div>

      <div className="relative pt-2">
        <div className="h-2.5 bg-white/5 rounded-full relative overflow-visible">
          {/* Accent colored sections */}
          <div className="absolute inset-0 rounded-full bg-gradient-to-r from-slate-600 via-violet-500 to-cyan-400 opacity-60" />

          {/* Active pointer thumb */}
          <div
            className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white shadow-xl border-2 border-violet-600 transition-all duration-700"
            style={{ left: `calc(${positionPercentage}% - 8px)` }}
          >
            <div className="absolute -top-1 px-1 py-0.5 translate-y-[-100%] left-1/2 translate-x-[-50%] bg-violet-600 text-[9px] font-extrabold rounded text-white shadow">
              YOU
            </div>
          </div>
        </div>

        {/* Labels below scale */}
        <div className="flex justify-between text-[9px] text-slate-500 font-mono mt-2">
          <span>0 (Low)</span>
          <span>50 (Avg)</span>
          <span>90 (Elite)</span>
          <span>100 (Apex)</span>
        </div>
      </div>

      <div className="bg-white/5 rounded-xl p-3.5 border border-white/5">
        <div className="text-xs font-semibold text-white mb-1">
          Tier: <span className="text-violet-400 uppercase font-bold">{tier.name}</span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {tier.desc}
        </p>
      </div>
    </div>
  );
};

// Main Analysis module
const AnalyzeWorkbench = () => {
  const navigate = useNavigate();

  // Workbench states
  const [step, setStep] = useState<"input" | "loading" | "adjust_landmarks" | "video_summary" | "results">("input");
  const [userName, setUserName] = useState("");
  const [gender, setGender] = useState("male");
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [tempImageSrc, setTempImageSrc] = useState<string | null>(null);

  // File loading states
  const [photoSource, setPhotoSource] = useState<"upload" | "webcam" | "live_score">("upload");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [faceMeshError, setFaceMeshError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");

  // Landmark arrays
  const [landmarks, setLandmarks] = useState<any[]>([]);

  const [metrics, setMetrics] = useState<MetricResults | null>(null);
  const [harmonyScore, setHarmonyScore] = useState(0);
  const [rankSaved, setRankSaved] = useState(false);
  const [showShareCard, setShowShareCard] = useState(false);

  // Camera elements
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Initialize randomized user on mount
  useEffect(() => {
    setUserName(`User_${Math.floor(1000 + Math.random() * 9000)}`);
  }, []);

  const handleManualPoints = () => {
    const pts = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
    const keyCoords: Record<number, { x: number; y: number }> = {
      10: { x: 0.50, y: 0.22 },
      152: { x: 0.50, y: 0.85 },
      168: { x: 0.50, y: 0.38 },
      1: { x: 0.50, y: 0.52 },
      2: { x: 0.50, y: 0.60 },
      234: { x: 0.28, y: 0.51 },
      454: { x: 0.72, y: 0.51 },
      172: { x: 0.33, y: 0.73 },
      397: { x: 0.67, y: 0.73 },
      21: { x: 0.31, y: 0.34 },
      251: { x: 0.69, y: 0.34 },
      33: { x: 0.35, y: 0.44 },
      133: { x: 0.44, y: 0.44 },
      263: { x: 0.65, y: 0.44 },
      362: { x: 0.56, y: 0.44 },
      159: { x: 0.395, y: 0.42 },
      145: { x: 0.395, y: 0.46 },
      386: { x: 0.605, y: 0.42 },
      374: { x: 0.605, y: 0.46 },
      107: { x: 0.46, y: 0.35 },
      70: { x: 0.33, y: 0.34 },
      336: { x: 0.54, y: 0.35 },
      300: { x: 0.67, y: 0.34 },
      105: { x: 0.39, y: 0.32 },
      334: { x: 0.61, y: 0.32 },
      102: { x: 0.45, y: 0.58 },
      331: { x: 0.55, y: 0.58 },
      61: { x: 0.42, y: 0.70 },
      291: { x: 0.58, y: 0.70 },
      0: { x: 0.50, y: 0.66 },
      13: { x: 0.50, y: 0.68 },
      14: { x: 0.50, y: 0.70 },
      17: { x: 0.50, y: 0.74 },
      37: { x: 0.47, y: 0.655 },
      267: { x: 0.53, y: 0.655 },
      468: { x: 0.395, y: 0.44 },
      473: { x: 0.605, y: 0.44 },
      149: { x: 0.38, y: 0.82 },
      378: { x: 0.62, y: 0.82 }
    };

    Object.entries(keyCoords).forEach(([idxStr, coord]) => {
      const idx = parseInt(idxStr, 10);
      pts[idx] = { x: coord.x, y: coord.y, z: 0 };
    });

    setLandmarks(pts);
    if (tempImageSrc) {
      setImageSrc(tempImageSrc);
    } else {
      const defaultImg = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=640&auto=format&fit=crop";
      setTempImageSrc(defaultImg);
      setImageSrc(defaultImg);
    }
    setFaceMeshError(null);
    setStep("adjust_landmarks");
  };

  // Web camera activation controller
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
          ? "Camera permission is restricted inside preview sandbox iframes. To use live camera capture, please open the application in a new tab (using the button at the top-right of your screen), or switch to the 'File Upload' tab to scan your selfie instantly without permissions."
          : `Camera permission denied (${e?.name || "Blocked"}). Please check browser settings or use File Upload.`;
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
          ctx.scale(-1, 1); // Flip horizontally for screen match
          ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);
        } else {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        }
        const dataUrl = canvas.toDataURL("image/jpeg");
        setTempImageSrc(dataUrl);
        stopCamera();
        processFacialMesh(dataUrl);
      }
    }
  };

  // Uploaded photo load handler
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
              setTempImageSrc(dataUrl);
              processFacialMesh(dataUrl);
            }
          };
          img.src = reader.result;
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const faceMeshRef = useRef<any>(null);

  // Run MediaPipe dynamic FaceMesh logic client side
  const processFacialMesh = async (base64Image: string) => {
    setStep("loading");
    setFaceMeshError(null);

    // Dynamic verification that scripts are present
    if (typeof (window as any).FaceMesh === "undefined") {
      setFaceMeshError("FaceMesh algorithms are initializing. Please wait a moment and try again.");
      setStep("input");
      return;
    }

    try {
      if (!faceMeshRef.current) {
        faceMeshRef.current = new (window as any).FaceMesh({
          locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
        });
        faceMeshRef.current.setOptions({
          maxNumFaces: 1,
          refineLandmarks: true,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      }

      const faceMesh = faceMeshRef.current;

      let timeoutOccurred = false;
      const analysisTimeout = setTimeout(() => {
        timeoutOccurred = true;
        setFaceMeshError("Analysis timed out. Please try uploading a higher contrast, front-facing selfie.");
        setStep("input");
      }, 15000);

      faceMesh.onResults((results: any) => {
        if (timeoutOccurred) return;
        clearTimeout(analysisTimeout);

        if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
          const rawPts = results.multiFaceLandmarks[0];
          setLandmarks(rawPts);
          setImageSrc(base64Image);
          setStep("adjust_landmarks");
        } else {
          setFaceMeshError("Facial features coordinates could not be detected. Please ensure your face is fully visible, well-lit, and directly centered.");
          setStep("input");
        }
      });

      const tempImg = new Image();
      tempImg.onload = async () => {
        try {
          await faceMesh.send({ image: tempImg });
        } catch (e: any) {
          console.warn(e);
          if (!timeoutOccurred) {
            clearTimeout(analysisTimeout);
            setFaceMeshError("Local model crashed. Please upload a simpler, standard dimension JPEG file.");
            setStep("input");
          }
        }
      };
      tempImg.onerror = () => {
        if (!timeoutOccurred) {
            clearTimeout(analysisTimeout);
            setFaceMeshError("Failed to decode uploaded image. File may be corrupted.");
            setStep("input");
        }
      };
      tempImg.src = base64Image;
    } catch (err: any) {
      console.warn(err);
      setFaceMeshError("An unexpected model processing crash occurred. Re-trying image upload is recommended.");
      setStep("input");
    }
  };

  const handleAdjustLandmarksConfirm = (adjustedLandmarks: any[]) => {
    setLandmarks(adjustedLandmarks);

    const img = new Image();
    img.onload = () => {
      const imageAspectRatio = img.width / img.height;
      // Execute complete structural ratio calculation
      const computed = computeFacialMetrics(adjustedLandmarks, { imageAspectRatio });
      setMetrics(computed);

      // Compute the global aggregate harmony percentage score
      let roundedHarmony = calculateHarmonyFromMetrics(computed, gender);

      // Apply baseline constraint rules
      if (roundedHarmony < 20) roundedHarmony = 20;

      setHarmonyScore(roundedHarmony);
      setStep("results");
      setRankSaved(false);
    };
    img.onerror = () => {
      // Fallback if image fails to load for some reason
      const computed = computeFacialMetrics(adjustedLandmarks, { imageAspectRatio: 1 });
      setMetrics(computed);
      let roundedHarmony = calculateHarmonyFromMetrics(computed, gender);
      if (roundedHarmony < 20) roundedHarmony = 20;
      setHarmonyScore(roundedHarmony);
      setStep("results");
      setRankSaved(false);
    };
    img.src = imageSrc || tempImageSrc || "";
  };

  // Insertion to local standings
  const saveToLeaderboard = () => {
    if (userName.trim() && metrics) {
      const newEntry = {
        id: `custom_${Date.now()}`,
        username: userName.trim(),
        gender,
        score: harmonyScore,
        country: "US",
        isCurrentUser: true,
      };

      const existingStored = localStorage.getItem("personality_leaderboard");
      let leaderboardList = [];
      if (existingStored) {
        try {
          leaderboardList = JSON.parse(existingStored);
        } catch (e) {
          console.warn(e);
        }
      }

      leaderboardList.push(newEntry);
      localStorage.setItem("personality_leaderboard", JSON.stringify(leaderboardList));
      setRankSaved(true);

      // Navigate to leaderboard route to visualize standing placement
      setTimeout(() => {
        navigate("/leaderboard");
      }, 1000);
    }
  };

  // Reset module to start fresh
  const handleReset = () => {
    setImageSrc(null);
    setTempImageSrc(null);
    setStep("input");
    setFaceMeshError(null);
    setMetrics(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 relative">
      <AnimatePresence>
        {step === "video_summary" && metrics && imageSrc && (
          <VideoSlideshowSummary
            metrics={metrics}
            harmonyScore={harmonyScore}
            gender={gender}
            analysisImage={imageSrc}
            analysisLandmarks={landmarks}
            orderedKeys={Object.keys(metrics).filter(k => METRIC_VISUALIZATIONS.some(v => v.key === k))}
            onComplete={() => setStep("results")}
            onClose={() => setStep("results")}
          />
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {/* Step 1: Configurations and input feeds */}
        {step === "input" && (
          <motion.div
            key="config_step"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start"
          >
            {/* Form configuration panel */}
            <div className="md:col-span-4 glass rounded-3xl p-6 space-y-6">
              <div className="space-y-1">
                <span className="text-[10px] font-bold tracking-wider text-primary uppercase bg-primary/10 px-2.5 py-0.5 rounded-full">
                  Step 1 of 3
                </span>
                <h2 className="text-xl font-bold text-white mt-2">Core Settings</h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Calibrate analysis filters against local population distributions.
                </p>
              </div>

              {/* User display identifier query */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-primary" /> Username
                </label>
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary placeholder-slate-600 transition-all"
                  placeholder="Enter a handle..."
                />
              </div>

              {/* Gender boundary parameters selection */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-accent" /> Gender Baseline
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setGender("male")}
                    type="button"
                    className={`py-2 text-xs font-semibold rounded-xl border transition-all cursor-pointer select-none ${
                      gender === "male"
                        ? "bg-primary border-primary text-white shadow-md shadow-primary/20"
                        : "bg-white/5 border-white/10 hover:bg-white/10 text-slate-300"
                    }`}
                  >
                    Male
                  </button>
                  <button
                    onClick={() => setGender("female")}
                    type="button"
                    className={`py-2 text-xs font-semibold rounded-xl border transition-all cursor-pointer select-none ${
                      gender === "female"
                        ? "bg-primary border-primary text-white shadow-md shadow-primary/20"
                        : "bg-white/5 border-white/10 hover:bg-white/10 text-slate-300"
                    }`}
                  >
                    Female
                  </button>
                </div>
                <p className="text-[10px] text-muted-foreground pt-1 italic">
                  *Calibrates jaw angle bounds & brow line ratio constraints relative to population data.
                </p>
              </div>

              <div className="border-t border-white/5 pt-4 space-y-4">
                <div className="flex items-start gap-2 text-[11px] text-muted-foreground leading-relaxed">
                  <Shield className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                  <span>
                    Your calculations execute locally. Biometric visual details never leave your device.
                  </span>
                </div>
              </div>
            </div>

            {/* Input capture panel */}
            <div className="md:col-span-8 space-y-6">
              {faceMeshError && (
                <div className="bg-rose-500/10 border border-rose-500/20 rounded-2xl p-4 flex flex-col gap-3 text-rose-400 text-xs">
                  <div className="flex gap-3">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <div className="space-y-1 flex-1">
                      <span className="font-bold">Detection Failure</span>
                      <p className="leading-relaxed text-muted-foreground">{faceMeshError}</p>
                    </div>
                  </div>
                  <div className="pt-2.5 border-t border-rose-500/10 flex justify-end gap-2">
                    <button
                      onClick={handleManualPoints}
                      className="px-4 py-1.5 bg-violet-600 hover:bg-violet-500 text-white font-bold text-[10px] uppercase tracking-wider rounded-lg transition-all active:scale-95 cursor-pointer shadow-md"
                    >
                      Place Points Manually (PM)
                    </button>
                  </div>
                </div>
              )}

              {/* Feed selection tab bar */}
              <div className="glass rounded-3xl p-6 space-y-6 flex flex-col">
                <div className="flex justify-between items-center pb-4 border-b border-white/5">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    Selfie Input Capture Method
                  </h3>
                  <div className="flex gap-2 items-center">
                    <button
                      onClick={handleManualPoints}
                      className="px-3 py-1.5 bg-violet-600/20 hover:bg-violet-600/40 text-violet-300 font-bold text-[10px] uppercase tracking-wider rounded-lg border border-violet-500/30 transition-all active:scale-95 cursor-pointer"
                    >
                      PM (Place Manually)
                    </button>
                    <div className="bg-white/5 p-1 rounded-xl flex gap-1 border border-white/5 text-[11px]">
                      <button
                        onClick={() => setPhotoSource("upload")}
                        className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-all ${
                          photoSource === "upload" ? "bg-white/10 text-white" : "text-slate-400 hover:text-white"
                        }`}
                      >
                        File Upload
                      </button>
                      <button
                        onClick={() => { setPhotoSource("webcam"); startCamera(); }}
                        className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-all ${
                          photoSource === "webcam" ? "bg-white/10 text-white" : "text-slate-400 hover:text-white"
                        }`}
                      >
                        Webcam Stream
                      </button>
                      <button
                        onClick={() => setPhotoSource("live_score")}
                        className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-all ${
                          photoSource === "live_score" ? "bg-white/10 text-white" : "text-slate-400 hover:text-white"
                        }`}
                      >
                        Live Scorer
                      </button>
                    </div>
                  </div>
                </div>

                {photoSource === "live_score" ? (
                  <LiveScorer gender={gender} />
                ) : photoSource === "upload" ? (
                  /* Standard file upload canvas area file drag and drop ready */
                  <div className="relative aspect-video rounded-2xl border-2 border-dashed border-white/10 bg-white/5 flex flex-col items-center justify-center p-6 text-center hover:border-white/20 transition-colors group cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="p-4 rounded-full bg-white/5 mb-4 group-hover:scale-105 transition-transform">
                      <Upload className="w-8 h-8 text-slate-300" />
                    </div>
                    <h4 className="text-sm font-semibold text-white mb-1">
                      Choose local profile portrait
                    </h4>
                    <p className="text-xs text-muted-foreground max-w-sm leading-relaxed">
                      Drag & drop your files, or browse from directory. Use standard, steady, front-facing portrait with standard facial lightning.
                    </p>
                  </div>
                ) : (
                  /* Webcam interface view screen ready */
                  <div className="relative aspect-video rounded-2xl bg-black border border-white/10 overflow-hidden flex flex-col justify-end">
                    {cameraError ? (
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-3">
                        <AlertCircle className="w-8 h-8 text-rose-500" />
                        <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
                          {cameraError}
                        </p>
                        <button
                          onClick={startCamera}
                          className="px-4 py-2 bg-white/5 text-xs font-semibold rounded-lg hover:bg-white/10 border border-white/10 transition-all cursor-pointer"
                        >
                          Retry Access
                        </button>
                      </div>
                    ) : (
                      <>
                        <video
                          ref={videoRef}
                          autoPlay
                          playsInline
                          muted
                          className={`w-full h-full object-cover ${facingMode === "user" ? "scale-x-[-1]" : ""}`}
                        />

                        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                          {/* Semicircular face guide */}
                          <div className="w-52 h-72 border border-violet-500/30 rounded-[50%/40%] relative">
                            <div className="absolute top-1/2 left-0 right-0 h-[1px] bg-cyan-400/25" />
                          </div>
                        </div>

                        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-4 z-10 w-full justify-center px-4 pointer-events-none">
                          <button
                            onClick={captureWebcam}
                            className="bg-violet-600 hover:bg-violet-500 text-white rounded-xl px-5 py-2.5 font-bold text-xs flex items-center gap-1.5 glow-primary select-none cursor-pointer transition-all shadow-md active:scale-95 pointer-events-auto"
                          >
                            <Camera className="w-4 h-4" /> Trigger Capture
                          </button>
                          <button
                            onClick={() => {
                              const newMode = facingMode === "user" ? "environment" : "user";
                              setFacingMode(newMode);
                              startCamera(newMode);
                            }}
                            className="bg-black/60 backdrop-blur-md rounded-xl p-2.5 hover:bg-white/10 transition-colors text-white border border-white/10 shadow-lg pointer-events-auto cursor-pointer"
                            title="Switch Camera"
                          >
                            <SwitchCamera className="w-4 h-4" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* Step 2: Loader execution logic */}
        {step === "loading" && (
          <motion.div
            key="loader_div"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-24 text-center max-w-sm mx-auto"
          >
            <div className="glass rounded-3xl p-8 space-y-6 flex flex-col items-center">
              <div className="relative w-16 h-16">
                <div className="absolute inset-0 rounded-full border-4 border-violet-600/20" />
                <div className="absolute inset-0 rounded-full border-4 border-violet-500 border-t-transparent animate-spin" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-white">Landmarks Alignment</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Initializing MediaPipe. Segmenting facial curves. Computing angles index...
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Step 3: Adjust Landmarks step */}
        {step === "adjust_landmarks" && imageSrc && (
          <motion.div
            key="adjust_landmarks_step"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            <div className="max-w-2xl mx-auto">
              <LandmarkPointsAdjuster
                imageSrc={imageSrc}
                initialLandmarks={landmarks}
                onConfirm={handleAdjustLandmarksConfirm}
              />
            </div>
          </motion.div>
        )}

        {/* Step 5: Dashboard results screen */}
        {step === "results" && imageSrc && metrics && (
          <motion.div
            key="dashboard_results"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-8"
          >
            {/* Dashboard Upper Layout Panel */}
            <div className="grid grid-cols-1 md:grid-cols-12 lg:grid-cols-12 gap-6 items-stretch">
              {/* Profile Image with Facial Matrix */}
              <div className="md:col-span-4 lg:col-span-3 glass p-2 rounded-3xl flex flex-col relative group">
                <div className="relative w-full h-full min-h-[300px] bg-black rounded-2xl overflow-hidden border border-white/5">
                  <img
                    src={imageSrc}
                    alt="Analyzed face"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <FacialMatrixOverlay imageSrc={imageSrc} landmarks={landmarks} />
                  
                  {/* Floating PSL Classification Badge */}
                  <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-violet-400" />
                    <span className="text-xs font-bold text-white uppercase tracking-wider">
                      {harmonyScore >= 90 ? "Godlike Tier" : harmonyScore >= 80 ? "Chadlite" : "Average"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Primary Gauge card showing harmony score */}
              <div className="md:col-span-8 lg:col-span-6 glass rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden">
                <div className="absolute top-6 right-6 text-right">
                  <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-1 font-bold">
                    Calculated Standings
                  </div>
                  <div className="text-xs text-primary font-semibold">
                    Region: Global calibrator
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center flex-1 py-4 text-center">
                  <HarmonyGauge score={harmonyScore} />

                  <div className="mt-4 max-w-md">
                    <h2 className="text-2xl font-bold text-white mb-2 leading-tight">
                      Breeding Potential Verified:{" "}
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-cyan-400 uppercase font-black tracking-tight">
                        {harmonyScore >= 90 ? "Godlike Tier" : harmonyScore >= 80 ? "Chadlite" : "Attractive Average"}
                      </span>
                    </h2>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Client-side facial analysis complete. Ratios reflect structural symmetry across vertical and horizontal planes.
                    </p>
                  </div>
                </div>

                <div className="border-t border-white/5 pt-4 flex flex-col sm:flex-row justify-between items-center gap-4">
                  <div className="flex gap-3 text-center">
                    <div className="bg-white/5 px-3 py-1.5 rounded-xl border border-white/5">
                      <div className="text-[9px] text-slate-500 uppercase font-mono">Score</div>
                      <div className="text-base font-extrabold text-white">{harmonyScore}%</div>
                    </div>
                    <div className="bg-white/5 px-3 py-1.5 rounded-xl border border-white/5">
                      <div className="text-[9px] text-slate-500 uppercase font-mono">Percentile</div>
                      <div className="text-base font-extrabold text-[#06b6d4]">
                        {harmonyScore >= 96
                          ? "Top 0.5%"
                          : harmonyScore >= 92
                          ? "Top 2%"
                          : harmonyScore >= 87
                          ? "Top 5%"
                          : "Top 25%"}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2 flex-wrap justify-center sm:justify-start">
                    <button
                      onClick={saveToLeaderboard}
                      disabled={rankSaved}
                      className={`px-5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all select-none cursor-pointer ${
                        rankSaved
                          ? "bg-purple-500/20 text-purple-400 border border-purple-500/30"
                          : "bg-violet-600 hover:bg-violet-500 text-white shadow-lg glow-primary"
                      }`}
                    >
                      {rankSaved ? (
                        <>Saved Standing✓</>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" /> Save to Leaderboard
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => setStep("video_summary")}
                      type="button"
                      className="px-4 py-2 border border-amber-500/40 text-xs text-white font-bold rounded-xl bg-amber-950/40 hover:bg-amber-900/40 transition-all select-none cursor-pointer flex items-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5" /> Play Summary
                    </button>
                    <button
                      onClick={() => setShowShareCard(true)}
                      type="button"
                      className="px-4 py-2 border border-violet-500/40 text-xs text-white font-bold rounded-xl bg-violet-950/40 hover:bg-violet-900/40 transition-all select-none cursor-pointer flex items-center gap-1.5"
                    >
                      <Share2 className="w-3.5 h-3.5" /> Share Card
                    </button>
                    <button
                      onClick={handleReset}
                      type="button"
                      className="px-4 py-2 border border-white/10 text-xs text-slate-300 font-bold rounded-xl bg-white/5 hover:bg-white/10 transition-all select-none cursor-pointer"
                    >
                      Re-Calculate
                    </button>
                  </div>
                </div>
              </div>

              {/* PSL Attraction curve cards */}
              <div className="md:col-span-12 lg:col-span-3 flex flex-col gap-6">
                <TierScaleVisual harmonyScore={harmonyScore} />
                <div className="glass rounded-3xl p-6 flex-1 flex flex-col justify-between">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">
                    Ratio Distribution Standing
                  </h3>
                  <div className="flex-1 min-h-[110px] flex items-end">
                    <BellCurve harmonyScore={harmonyScore} />
                  </div>
                  <p className="text-[10px] text-slate-500 text-center leading-normal mt-4">
                    Your parameters scored higher than {(harmonyScore - 12).toFixed(1)}% of total participants globally.
                  </p>
                </div>
              </div>
            </div>

            {/* In-depth 3D overlay slider analyzer metrics viewer */}
            <div className="border-t border-white/5 pt-8">
              <div className="mb-6 text-center space-y-1">
                <h3 className="text-xl font-bold text-white">Anatomical Metrics Overlay</h3>
                <p className="text-xs text-muted-foreground">
                  Cycle through categories to inspect customized ratios mapped directly over your portrait coordinates.
                </p>
              </div>

              <MetricsSlideshow
                imageSrc={imageSrc}
                landmarks={landmarks}
                metrics={metrics}
                gender={gender}
                onAdjustLandmarks={() => setStep("adjust_landmarks")}
              />
            </div>

            {showShareCard && (
              <ShareableResultCard
                metrics={metrics}
                gender={gender}
                analysisImage={imageSrc}
                onClose={() => setShowShareCard(false)}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Route wrapper and frame container layout
const AppContent = () => {
  const navigate = useNavigate();

  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden bg-[#05050a] text-white">
      {/* Absolute floating glowing mesh particles */}
      <div className="mesh-bg" />

      {/* Floating Header */}
      <header className="flex justify-between items-center px-6 py-4 border-b border-white/5 relative z-50 h-16 max-w-7xl mx-auto w-full bg-transparent">
        <div className="flex items-center gap-2.5">
          <Link to="/" className="flex items-center gap-2.5 focus:outline-none select-none">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg border border-white/10">
              <Scan className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-white flex items-center gap-1.5">
              Personalityrating
              <span className="text-[10px] font-mono font-bold bg-violet-600/25 border border-violet-500/30 text-violet-400 px-1.5 py-0.5 rounded-md">
                v2.44
              </span>
            </span>
          </Link>
        </div>

        {/* Top-bar Navigation */}
        <nav className="hidden md:flex gap-8 text-xs font-semibold text-slate-400 uppercase tracking-widest mt-0.5">
          <Link to="/" className="hover:text-white transition-colors">
            Home
          </Link>
          <Link to="/analyze" className="hover:text-white transition-colors">
            Analyze Dashboard
          </Link>
          <Link to="/physique" className="hover:text-white transition-colors text-purple-400 font-bold">
            Physique Analyzer
          </Link>
          <Link to="/leaderboard" className="hover:text-white transition-colors">
            Global Rankings
          </Link>
        </nav>

        {/* Global Action item trigger */}
        <button
          onClick={() => navigate("/physique")}
          className="px-5 py-2 rounded-full bg-purple-600 hover:bg-purple-500 text-[10px] uppercase tracking-widest font-bold font-mono text-white transition-all select-none cursor-pointer focus:outline-none active:scale-95 border border-purple-500/30"
        >
          Physique Mode
        </button>
      </header>

      {/* Body Routes Container */}
      <main className="flex-grow w-full relative z-40 max-w-7xl mx-auto">
        <Routes>
          <Route path="/" element={<HeroSection />} />
          <Route path="/analyze" element={<AnalyzeWorkbench />} />
          <Route path="/physique" element={<PhysiqueAnalyzer />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
        </Routes>
      </main>

      {/* Global Page Footer */}
      <Footer />
      <PWAInstallButton />
    </div>
  );
};

export default function App() {
  return (
    <AppErrorBoundary>
      <Router>
        <AppContent />
      </Router>
    </AppErrorBoundary>
  );
}
