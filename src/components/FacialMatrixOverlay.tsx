import React, { useEffect, useRef, useState } from "react";

const TRIANGULATION = [
  // Lips
  61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185,
  // Eyes
  33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246,
  263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466,
  // Face contour
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378,
  400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21,
  54, 103, 67, 109
];

export const FacialMatrixOverlay = ({ imageSrc, landmarks }: { imageSrc: string, landmarks: any[] }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [imgDims, setImgDims] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      setImgDims({ w: img.naturalWidth, h: img.naturalHeight });
      setReady(true);
    };
    img.src = imageSrc;
  }, [imageSrc]);

  useEffect(() => {
    if (!ready || !canvasRef.current || !containerRef.current || landmarks.length === 0) return;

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

    // object-cover math
    const imgAspect = imgDims.w / imgDims.h;
    const containerAspect = displayW / displayH;
    let drawW: number, drawH: number, offX: number, offY: number;
    
    if (imgAspect > containerAspect) {
      // Image is wider than container -> crop sides
      drawH = displayH;
      drawW = displayH * imgAspect;
      offX = (displayW - drawW) / 2;
      offY = 0;
    } else {
      // Image is taller than container -> crop top/bottom
      drawW = displayW;
      drawH = displayW / imgAspect;
      offX = 0;
      offY = (displayH - drawH) / 2;
    }

    const toX = (lm: any) => offX + lm.x * drawW;
    const toY = (lm: any) => offY + lm.y * drawH;

    // Draw the mesh
    ctx.strokeStyle = "rgba(139, 92, 246, 0.4)"; // Violet glow
    ctx.lineWidth = 1;
    ctx.shadowBlur = 8;
    ctx.shadowColor = "rgba(139, 92, 246, 0.8)";
    
    // Connect consecutive points in the contour subsets
    ctx.beginPath();
    for (let i = 0; i < TRIANGULATION.length; i++) {
      const pt = landmarks[TRIANGULATION[i]];
      if (!pt) continue;
      if (i === 0 || i === 20 || i === 36 || i === 68) {
        ctx.moveTo(toX(pt), toY(pt));
      } else {
        ctx.lineTo(toX(pt), toY(pt));
      }
    }
    ctx.stroke();

    // Draw key points
    ctx.fillStyle = "rgba(139, 92, 246, 0.8)";
    landmarks.forEach((pt, i) => {
      if (TRIANGULATION.includes(i)) {
        ctx.beginPath();
        ctx.arc(toX(pt), toY(pt), 1.5, 0, 2 * Math.PI);
        ctx.fill();
      }
    });

  }, [ready, landmarks, imgDims]);

  return (
    <div ref={containerRef} className="absolute inset-0 w-full h-full pointer-events-none">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
};
