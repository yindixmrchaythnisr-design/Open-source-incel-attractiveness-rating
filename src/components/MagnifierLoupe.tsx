import { useRef, useEffect } from "react";

interface MagnifierLoupeProps {
  /** The main image element to magnify from */
  sourceImage: HTMLImageElement | null;
  /** Current pointer/touch X relative to the container */
  pointerX: number;
  /** Current pointer/touch Y relative to the container */
  pointerY: number;
  /** Normalized X on image (0-1) */
  normalizedX: number;
  /** Normalized Y on image (0-1) */
  normalizedY: number;
  /** Whether the loupe is visible */
  visible: boolean;
  /** Zoom factor */
  zoom?: number;
  /** Loupe diameter in px */
  size?: number;
  /** Offset above/below the touch point */
  offsetY?: number;
  /** Border & highlight color (to match themed components) */
  color?: string;
}

const MagnifierLoupe = ({
  sourceImage,
  pointerX,
  pointerY,
  normalizedX,
  normalizedY,
  visible,
  zoom = 2.5,
  size = 130,
  offsetY = 60,
  color = "rgba(139, 92, 246, 0.8)",
}: MagnifierLoupeProps) => {
  const loupeCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!visible || !sourceImage || !loupeCanvasRef.current) return;

    const loupeCanvas = loupeCanvasRef.current;
    const ctx = loupeCanvas.getContext("2d");
    if (!ctx) return;

    const radius = size / 2;
    loupeCanvas.width = size;
    loupeCanvas.height = size;

    ctx.clearRect(0, 0, size, size);

    // Clip to circle
    ctx.save();
    ctx.beginPath();
    ctx.arc(radius, radius, radius, 0, Math.PI * 2);
    ctx.clip();

    // Get natural/intrinsic dimensions of the source image
    const imgW = sourceImage.naturalWidth || sourceImage.width || 0;
    const imgH = sourceImage.naturalHeight || sourceImage.height || 0;

    if (imgW > 0 && imgH > 0) {
      const sxCenter = normalizedX * imgW;
      const syCenter = normalizedY * imgH;

      const sourceSize = size / zoom;
      ctx.drawImage(
        sourceImage,
        sxCenter - sourceSize / 2,
        syCenter - sourceSize / 2,
        sourceSize,
        sourceSize,
        0,
        0,
        size,
        size
      );
    }

    ctx.restore();

    // Draw crosshair
    ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(radius - 10, radius);
    ctx.lineTo(radius + 10, radius);
    ctx.moveTo(radius, radius - 10);
    ctx.lineTo(radius, radius + 10);
    ctx.stroke();

    // Draw circle border (main brand/accent color)
    ctx.beginPath();
    ctx.arc(radius, radius, radius - 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Outer dark contrast boundary ring
    ctx.beginPath();
    ctx.arc(radius, radius, radius - 0.5, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(0, 0, 0, 0.4)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }, [visible, sourceImage, normalizedX, normalizedY, zoom, size, color]);

  if (!visible) return null;

  // Retrieve dimensions of the relative container to handle boundary clamping
  const parent = sourceImage?.parentElement;
  const containerW = parent?.clientWidth || 500;
  const containerH = parent?.clientHeight || 500;

  // Horizontally center the loupe above the finger, clamped to parent width
  let loupeX = pointerX - size / 2;
  loupeX = Math.max(4, Math.min(containerW - size - 4, loupeX));

  // Default placement is above the pointer point.
  // If the finger is too close to the top, flip loupe below the finger to avoid overflow-hidden clipping
  let loupeY = pointerY - offsetY - size;
  if (loupeY < 4) {
    loupeY = pointerY + offsetY;
  }
  // Clamp Y to parent height
  loupeY = Math.max(4, Math.min(containerH - size - 4, loupeY));

  return (
    <canvas
      ref={loupeCanvasRef}
      width={size}
      height={size}
      className="absolute pointer-events-none z-50 border border-black/40 rounded-full"
      style={{
        left: `${loupeX}px`,
        top: `${loupeY}px`,
        width: `${size}px`,
        height: `${size}px`,
        boxShadow: "0 8px 30px rgba(0, 0, 0, 0.7), inset 0 0 10px rgba(0,0,0,0.5)",
      }}
    />
  );
};

export default MagnifierLoupe;
