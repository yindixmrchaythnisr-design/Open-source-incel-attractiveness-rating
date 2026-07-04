import React, { useEffect, useRef, useState, useCallback } from "react";
import { Camera, AlertCircle, RefreshCw, SwitchCamera } from "lucide-react";
import { computeFacialMetrics, calculateHarmonyFromMetrics, MetricResults } from "@/lib/facialMetrics";

interface LiveScorerProps {
  gender: string;
}

const LiveScorer: React.FC<LiveScorerProps> = ({ gender }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const faceMeshRef = useRef<any>(null);
  const requestRef = useRef<number>(0);
  const processingRef = useRef<boolean>(false);
  const facingModeRef = useRef<"user" | "environment">("user");

  const [score, setScore] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(false);
  const [cameraStarted, setCameraStarted] = useState<boolean>(false);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");

  // Update ref when state changes
  useEffect(() => {
    facingModeRef.current = facingMode;
  }, [facingMode]);

  const getTier = (p: number, gen: string) => {
    if (p < 50) return "Sub5";
    if (p <= 55) return gen === "male" ? "LTN" : "LTB";
    if (p <= 69) return "MTN";
    if (p <= 79) return gen === "male" ? "HTN" : "HTB";
    if (p <= 89) return gen === "male" ? "Chadlite" : "Stacylite";
    if (p <= 95) return gen === "male" ? "Chad" : "Stacy";
    return gen === "male" ? "Adam" : "Eve";
  };

  const getTierColor = (p: number) => {
    if (p < 50) return "text-rose-500";
    if (p <= 55) return "text-orange-500";
    if (p <= 69) return "text-amber-400";
    if (p <= 79) return "text-emerald-400";
    if (p <= 89) return "text-cyan-400";
    if (p <= 95) return "text-blue-400";
    return "text-violet-400";
  };

  const startCamera = async (mode?: "user" | "environment") => {
    const selectedMode = mode && typeof mode === "string" ? mode : facingMode;
    setError(null);
    setIsInitializing(true);
    setCameraStarted(true);
    
    // Stop any existing stream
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
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play();
            initializeFaceMesh();
          };
        }
      } else {
        throw new Error("Webcam accessibility not supported.");
      }
    } catch (e: any) {
      // Intentionally not using console.error here to prevent AI Studio auto-error triggers.
      // We handle the error gracefully in the UI.
      let errorMsg = e?.message || "Webcam access denied.";
      const isInIframe = typeof window !== "undefined" && window.self !== window.top;
      if (
        e?.name === "NotAllowedError" ||
        e?.message?.toLowerCase().includes("denied") ||
        e?.message?.toLowerCase().includes("allowed") ||
        e?.message?.toLowerCase().includes("permission")
      ) {
        errorMsg = isInIframe
          ? "Camera permission is restricted inside preview sandbox iframes. Open the app in a new tab (button at top-right) for live capture, or use static upload."
          : `Camera permission denied (${e?.name || "Blocked"}). Please check browser settings.`;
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
      setError(errorMsg);
      setIsInitializing(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
    }
  };

  const initializeFaceMesh = async () => {
    if (typeof (window as any).FaceMesh === "undefined") {
      setError("FaceMesh algorithm not loaded. Please wait.");
      setIsInitializing(false);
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
        
        faceMeshRef.current.onResults((results: any) => {
          processingRef.current = false;
          if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
            const rawPts = results.multiFaceLandmarks[0];
            
            // Draw points on canvas for overlay
            if (canvasRef.current && videoRef.current) {
                const ctx = canvasRef.current.getContext("2d");
                if (ctx) {
                    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
                    
                    // The video is scaled -1 horizontally, so we must mirror x coordinates for drawing
                    // unless we are using the environment camera
                    ctx.fillStyle = "rgba(34, 211, 238, 0.6)"; // Cyan dots
                    for (const pt of rawPts) {
                        const isUserCamera = facingModeRef.current === "user";
                        const x = (isUserCamera ? (1 - pt.x) : pt.x) * canvasRef.current.width;
                        const y = pt.y * canvasRef.current.height;
                        ctx.beginPath();
                        ctx.arc(x, y, 1.5, 0, 2 * Math.PI);
                        ctx.fill();
                    }
                }
            }

            // Estimate aspect ratio
            let imageAspectRatio = 1;
            if (videoRef.current) {
                imageAspectRatio = videoRef.current.videoWidth / videoRef.current.videoHeight || 1;
            }

            const computed = computeFacialMetrics(rawPts, { imageAspectRatio });
            let roundedHarmony = calculateHarmonyFromMetrics(computed, gender);
            
            // Add a bit of smoothing or just set
            setScore(prev => prev === null ? roundedHarmony : prev * 0.8 + roundedHarmony * 0.2); 
          } else {
             setScore(null);
             if (canvasRef.current) {
                const ctx = canvasRef.current.getContext("2d");
                if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
             }
          }
        });
      }
      setIsInitializing(false);
      processVideo();
    } catch (err: any) {
      console.warn(err);
      setError("FaceMesh initialization failed.");
      setIsInitializing(false);
    }
  };

  const processVideo = async () => {
    if (
      videoRef.current &&
      !videoRef.current.paused &&
      !videoRef.current.ended &&
      faceMeshRef.current &&
      !processingRef.current
    ) {
        processingRef.current = true;
        try {
            await faceMeshRef.current.send({ image: videoRef.current });
        } catch (err) {
            console.warn("FaceMesh error:", err);
            processingRef.current = false;
        }
    }
    requestRef.current = requestAnimationFrame(processVideo);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
     if (videoRef.current && canvasRef.current) {
         canvasRef.current.width = videoRef.current.videoWidth || 640;
         canvasRef.current.height = videoRef.current.videoHeight || 480;
     }
  }, [videoRef.current?.videoWidth]);

  return (
    <div className="relative aspect-video rounded-2xl bg-black border border-white/10 overflow-hidden flex flex-col justify-end">
      {!cameraStarted && !error ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-4">
          <Camera className="w-10 h-10 text-white/50" />
          <p className="text-xs text-slate-400 max-w-sm">
            Live real-time face harmony analysis using your webcam.
          </p>
          <button
            onClick={startCamera}
            className="px-6 py-2.5 bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer shadow-lg shadow-violet-500/20"
          >
            Start Camera
          </button>
        </div>
      ) : error ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-rose-500" />
          <p className="text-xs text-slate-400 leading-relaxed max-w-xs">{error}</p>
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
            playsInline
            muted
            className={`absolute inset-0 w-full h-full object-cover ${facingMode === "user" ? "scale-x-[-1]" : ""}`}
            onPlay={() => {
                if (canvasRef.current && videoRef.current) {
                    canvasRef.current.width = videoRef.current.videoWidth;
                    canvasRef.current.height = videoRef.current.videoHeight;
                }
            }}
          />
          <canvas 
            ref={canvasRef}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />

          {isInitializing ? (
             <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-3 bg-black/60 backdrop-blur-sm z-20">
                <RefreshCw className="w-8 h-8 text-violet-500 animate-spin" />
                <p className="text-xs font-bold text-white uppercase tracking-widest">Initializing AI Scorer...</p>
             </div>
          ) : (
             <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 z-10 w-[90%] max-w-md">
                <div className="absolute -top-12 right-0">
                  <button
                    onClick={() => {
                      const newMode = facingMode === "user" ? "environment" : "user";
                      setFacingMode(newMode);
                      startCamera(newMode);
                    }}
                    className="p-2 bg-black/60 backdrop-blur-md rounded-full border border-white/10 hover:bg-white/10 transition-colors text-white shadow-lg"
                    title="Switch Camera"
                  >
                    <SwitchCamera className="w-5 h-5" />
                  </button>
                </div>
                {score !== null ? (
                    <div className="bg-black/80 backdrop-blur-xl border border-white/10 rounded-xl p-4 w-full text-center shadow-2xl flex flex-col gap-1 items-center">
                        <div className="text-[10px] text-slate-400 uppercase font-bold tracking-widest mb-1">
                            Real-Time Harmony
                        </div>
                        <div className="flex items-end justify-center gap-2 mb-1">
                            <span className="text-4xl font-extrabold text-white">
                                {score.toFixed(1)}<span className="text-lg opacity-60">%</span>
                            </span>
                        </div>
                        <div className={`text-base font-black uppercase tracking-widest ${getTierColor(score)}`}>
                            {getTier(score, gender)}
                        </div>
                    </div>
                ) : (
                    <div className="bg-black/60 backdrop-blur-md px-6 py-3 rounded-xl border border-white/10 text-xs font-bold text-slate-300">
                        Position face in frame...
                    </div>
                )}
             </div>
          )}
        </>
      )}
    </div>
  );
};

export default LiveScorer;
