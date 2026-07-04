export interface Point2D {
  x: number;
  y: number;
}

export const drawCaliperLine = (
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  scaleFactor: number,
  animationProgress = 1.0,
  label?: string,
  hideTicks = false
) => {
  const currentX2 = x1 + (x2 - x1) * animationProgress;
  const currentY2 = y1 + (y2 - y1) * animationProgress;

  // Draw Main Dimension Line
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(currentX2, currentY2);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3 * scaleFactor;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12 * scaleFactor;
  ctx.stroke();
  ctx.restore();

  // Draw End Crossbars (Ticks)
  const drawCrossbar = (cx: number, cy: number, dx: number, dy: number) => {
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const px = (-dy / len) * 12 * scaleFactor;
    const py = (dx / len) * 12 * scaleFactor;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - px, cy - py);
    ctx.lineTo(cx + px, cy + py);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4 * scaleFactor;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12 * scaleFactor;
    ctx.stroke();
    ctx.restore();
  };

  if (!hideTicks) {
    const dx = x2 - x1;
    const dy = y2 - y1;

    drawCrossbar(x1, y1, dx, dy);
    if (animationProgress > 0.9) {
      drawCrossbar(x2, y2, dx, dy);
    }
  }

  // Draw Label Text centered along the line if provided
  if (label && animationProgress > 0.5) {
    const mx = (x1 + currentX2) / 2;
    const my = (y1 + currentY2) / 2 - 10 * scaleFactor;

    ctx.save();
    ctx.fillStyle = "#ffffff";
    ctx.font = `bold ${11 * scaleFactor}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(0,0,0,0.9)";
    ctx.shadowBlur = 4 * scaleFactor;
    ctx.fillText(label, mx, my);
    ctx.restore();
  }
};

const _drawCaliperLine = drawCaliperLine;

export const drawPhysiqueMetricCustom = (
  ctx: CanvasRenderingContext2D,
  key: string,
  landmarks: Point2D[],
  color: string,
  scaleFactor: number,
  canvasWidth: number,
  canvasHeight: number,
  animationProgress = 1.0,
  hideTicks = false
) => {
  if (!landmarks || landmarks.length === 0) return;

  // Lexically shadow drawCaliperLine to inject the hideTicks parameter
  const drawCaliperLine = (
    c: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    col: string,
    sf: number,
    ap = 1.0,
    lbl?: string
  ) => {
    _drawCaliperLine(c, x1, y1, x2, y2, col, sf, ap, lbl, hideTicks);
  };

  const getPt = (idx: number): Point2D => landmarks[idx] || { x: 0.5, y: 0.5 };

  const leftShoulder = getPt(11);
  const rightShoulder = getPt(12);
  const leftHip = getPt(23);
  const rightHip = getPt(24);
  const leftKnee = getPt(25);
  const rightKnee = getPt(26);
  const leftAnkle = getPt(27);
  const rightAnkle = getPt(28);
  const leftElbow = getPt(13);
  const rightElbow = getPt(14);
  const leftWrist = getPt(15);
  const rightWrist = getPt(16);
  const nose = getPt(0);

  // Convert to absolute pixel coordinates
  const pX = (pt: Point2D) => pt.x * canvasWidth;
  const pY = (pt: Point2D) => pt.y * canvasHeight;

  // Midpoints in pixel space
  const midShoulderY = (pY(leftShoulder) + pY(rightShoulder)) / 2;
  const midShoulderX = (pX(leftShoulder) + pX(rightShoulder)) / 2;
  
  const midHipY = (pY(leftHip) + pY(rightHip)) / 2;
  const midHipX = (pX(leftHip) + pX(rightHip)) / 2;

  // Widths
  const sWidthPix = Math.abs(pX(rightShoulder) - pX(leftShoulder)) || 160;
  const hWidthPix = Math.abs(pX(rightHip) - pX(leftHip)) || 110;
  const kWidthPix = Math.abs(pX(rightKnee) - pX(leftKnee)) || 90;

  // Waist anatomical points (35% from hip to shoulder)
  const leftWaistX = pX(leftHip) * 0.7 + pX(leftShoulder) * 0.3;
  const leftWaistY = pY(leftHip) * 0.7 + pY(leftShoulder) * 0.3;
  const rightWaistX = pX(rightHip) * 0.7 + pX(rightShoulder) * 0.3;
  const rightWaistY = pY(rightHip) * 0.7 + pY(rightShoulder) * 0.3;

  const midWaistX = (leftWaistX + rightWaistX) / 2;
  const midWaistY = (leftWaistY + rightWaistY) / 2;
  const waistWidthPix = Math.abs(rightWaistX - leftWaistX) || 100;

  const torsoLenPix = Math.abs(midHipY - midShoulderY) || 200;

  switch (key) {
    case "vTaper": {
      const totalSWidth = sWidthPix * 1.22;
      const shY = midShoulderY;
      const shX1 = midShoulderX - totalSWidth / 2;
      const shX2 = midShoulderX + totalSWidth / 2;
      
      const wY = midWaistY;
      const wX1 = midWaistX - waistWidthPix / 2;
      const wX2 = midWaistX + waistWidthPix / 2;

      drawCaliperLine(ctx, shX1, shY, shX2, shY, color, scaleFactor, animationProgress, "Total Deltoid Width");
      drawCaliperLine(ctx, wX1, wY, wX2, wY, color, scaleFactor, animationProgress, "Waist Width");

      // Dash indicators
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(shX1, shY);
      ctx.lineTo(wX1, wY);
      ctx.moveTo(shX2, shY);
      ctx.lineTo(wX2, wY);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5 * scaleFactor;
      ctx.setLineDash([5 * scaleFactor, 5 * scaleFactor]);
      ctx.globalAlpha = 0.5 * animationProgress;
      ctx.stroke();
      ctx.restore();
      break;
    }

    case "latWidthToChest": {
      const latY = midShoulderY + torsoLenPix * 0.4;
      const latWidthPix = sWidthPix * 0.94 * (1 + (1 - waistWidthPix / sWidthPix) * 0.18);
      const latX1 = midShoulderX - latWidthPix / 2;
      const latX2 = midShoulderX + latWidthPix / 2;

      const chestY = midShoulderY + torsoLenPix * 0.25;
      const chestWidthPix = sWidthPix * 0.86;
      const chestX1 = midShoulderX - chestWidthPix / 2;
      const chestX2 = midShoulderX + chestWidthPix / 2;

      drawCaliperLine(ctx, latX1, latY, latX2, latY, color, scaleFactor, animationProgress, "Maximum Lat Flare");
      drawCaliperLine(ctx, chestX1, chestY, chestX2, chestY, color, scaleFactor, animationProgress, "Pectoral Chest Width");

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(chestX1, chestY);
      ctx.lineTo(chestX1, latY);
      ctx.moveTo(chestX2, chestY);
      ctx.lineTo(chestX2, latY);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1 * scaleFactor;
      ctx.setLineDash([4 * scaleFactor, 4 * scaleFactor]);
      ctx.globalAlpha = 0.4 * animationProgress;
      ctx.stroke();
      ctx.restore();
      break;
    }

    case "chestHeightToWidth": {
      const chestWidthPix = sWidthPix * 0.86;
      const chestHeightPix = torsoLenPix * 0.55 * (1 + (pY(leftHip) - pY(leftShoulder)) / canvasHeight * 0.02);
      const topY = midShoulderY + torsoLenPix * 0.05;
      const bottomY = topY + chestHeightPix;

      const x1 = midShoulderX - chestWidthPix / 2;
      const x2 = midShoulderX + chestWidthPix / 2;

      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3 * scaleFactor;
      ctx.shadowColor = color;
      ctx.shadowBlur = 10 * scaleFactor;
      ctx.globalAlpha = animationProgress;

      ctx.beginPath();
      ctx.rect(x1, topY, chestWidthPix, chestHeightPix);
      ctx.stroke();

      const midBoxY = topY + chestHeightPix / 2;
      ctx.setLineDash([4 * scaleFactor, 4 * scaleFactor]);
      ctx.lineWidth = 1.5 * scaleFactor;
      ctx.beginPath();
      ctx.moveTo(x1, midBoxY);
      ctx.lineTo(x2, midBoxY);
      ctx.moveTo(midShoulderX, topY);
      ctx.lineTo(midShoulderX, bottomY);
      ctx.stroke();
      ctx.restore();

      if (animationProgress > 0.5) {
        ctx.save();
        ctx.fillStyle = "#ffffff";
        ctx.font = `bold ${11 * scaleFactor}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.shadowColor = "rgba(0,0,0,0.9)";
        ctx.shadowBlur = 4 * scaleFactor;
        ctx.fillText("Chest Width", midShoulderX, topY - 8 * scaleFactor);
        ctx.fillText("Chest Height", midShoulderX + chestWidthPix / 2 + 40 * scaleFactor, midBoxY + 3 * scaleFactor);
        ctx.restore();
      }
      break;
    }

    case "clavicleWidthToWaist": {
      const clavY = (pY(leftShoulder) + pY(rightShoulder)) / 2;
      const clavX1 = pX(leftShoulder);
      const clavX2 = pX(rightShoulder);

      const wY = midWaistY;
      const wX1 = leftWaistX;
      const wX2 = rightWaistX;

      drawCaliperLine(ctx, clavX1, clavY, clavX2, clavY, color, scaleFactor, animationProgress, "Clavicle Span");
      drawCaliperLine(ctx, wX1, wY, wX2, wY, color, scaleFactor, animationProgress, "Anatomical Waist");

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(clavX1, clavY);
      ctx.lineTo(clavX1, wY);
      ctx.moveTo(clavX2, clavY);
      ctx.lineTo(clavX2, wY);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1 * scaleFactor;
      ctx.setLineDash([4 * scaleFactor, 4 * scaleFactor]);
      ctx.globalAlpha = 0.4 * animationProgress;
      ctx.stroke();
      ctx.restore();
      break;
    }

    case "latInsertionHeightFromWaist": {
      const wY = midWaistY;
      const wX1 = leftWaistX - 25 * scaleFactor;
      const wX2 = rightWaistX + 25 * scaleFactor;

      const latY = midWaistY - torsoLenPix * 0.23;
      
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5 * scaleFactor;
      ctx.globalAlpha = 0.6 * animationProgress;
      ctx.beginPath();
      ctx.moveTo(wX1, wY);
      ctx.lineTo(wX2, wY);
      ctx.moveTo(wX1, latY);
      ctx.lineTo(wX2, latY);
      ctx.stroke();
      ctx.restore();

      drawCaliperLine(ctx, leftWaistX, wY, leftWaistX, latY, color, scaleFactor, animationProgress, "Lat Height (L)");
      drawCaliperLine(ctx, rightWaistX, wY, rightWaistX, latY, color, scaleFactor, animationProgress, "Lat Height (R)");
      break;
    }

    case "shoulderWidthToChest": {
      const chestWidthPix = sWidthPix * 0.86;
      const totalSWidth = sWidthPix * 1.22;
      
      const shY = midShoulderY;
      
      const outerLeftX = midShoulderX - totalSWidth / 2;
      const innerLeftX = midShoulderX - chestWidthPix / 2;
      const innerRightX = midShoulderX + chestWidthPix / 2;
      const outerRightX = midShoulderX + totalSWidth / 2;

      drawCaliperLine(ctx, innerLeftX, shY, innerRightX, shY, color, scaleFactor, animationProgress, "Chest Width");
      drawCaliperLine(ctx, outerLeftX, shY + 14 * scaleFactor, innerLeftX, shY + 14 * scaleFactor, color, scaleFactor, animationProgress, "L Deltoid Cap");
      drawCaliperLine(ctx, innerRightX, shY + 14 * scaleFactor, outerRightX, shY + 14 * scaleFactor, color, scaleFactor, animationProgress, "R Deltoid Cap");
      break;
    }

    case "totalThighWidthToWaist": {
      const thighY = (midHipY + (pY(leftKnee) + pY(rightKnee)) / 2) / 2;
      const thighWidthPix = hWidthPix * 1.20;
      const thighX1 = midHipX - thighWidthPix / 2;
      const thighX2 = midHipX + thighWidthPix / 2;

      const wY = midWaistY;
      const wX1 = midWaistX - waistWidthPix / 2;
      const wX2 = midWaistX + waistWidthPix / 2;

      drawCaliperLine(ctx, thighX1, thighY, thighX2, thighY, color, scaleFactor, animationProgress, "Thigh Sweep Width");
      drawCaliperLine(ctx, wX1, wY, wX2, wY, color, scaleFactor, animationProgress, "Anatomical Waist");

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(wX1, wY);
      ctx.lineTo(wX1, thighY);
      ctx.moveTo(wX2, wY);
      ctx.lineTo(wX2, thighY);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1 * scaleFactor;
      ctx.setLineDash([4 * scaleFactor, 4 * scaleFactor]);
      ctx.globalAlpha = 0.4 * animationProgress;
      ctx.stroke();
      ctx.restore();
      break;
    }

    case "bicepToForearm": {
      // Bicep is at the midpoint of the upper arm
      const leftBicepX = (pX(leftShoulder) + pX(leftElbow)) / 2;
      const leftBicepY = (pY(leftShoulder) + pY(leftElbow)) / 2;
      const rightBicepX = (pX(rightShoulder) + pX(rightElbow)) / 2;
      const rightBicepY = (pY(rightShoulder) + pY(rightElbow)) / 2;

      // Forearm is at the midpoint of the lower arm
      const leftForearmX = (pX(leftElbow) + pX(leftWrist)) / 2;
      const leftForearmY = (pY(leftElbow) + pY(leftWrist)) / 2;
      const rightForearmX = (pX(rightElbow) + pX(rightWrist)) / 2;
      const rightForearmY = (pY(rightElbow) + pY(rightWrist)) / 2;

      const bWidth = sWidthPix * 0.165;
      const fWidth = sWidthPix * 0.122;

      drawCaliperLine(ctx, leftBicepX - bWidth / 2, leftBicepY, leftBicepX + bWidth / 2, leftBicepY, color, scaleFactor, animationProgress, "Bicep Width (L)");
      drawCaliperLine(ctx, leftForearmX - fWidth / 2, leftForearmY, leftForearmX + fWidth / 2, leftForearmY, color, scaleFactor, animationProgress, "Forearm Width (L)");

      drawCaliperLine(ctx, rightBicepX - bWidth / 2, rightBicepY, rightBicepX + bWidth / 2, rightBicepY, color, scaleFactor, animationProgress, "Bicep Width (R)");
      drawCaliperLine(ctx, rightForearmX - fWidth / 2, rightForearmY, rightForearmX + fWidth / 2, rightForearmY, color, scaleFactor, animationProgress, "Forearm Width (R)");
      break;
    }

    case "bicepToShoulder": {
      const shY = midShoulderY;
      const totalSWidth = sWidthPix * 1.22;
      const chestWidthPix = sWidthPix * 0.86;

      const outerLeftX = midShoulderX - totalSWidth / 2;
      const innerLeftX = midShoulderX - chestWidthPix / 2;
      const innerRightX = midShoulderX + chestWidthPix / 2;
      const outerRightX = midShoulderX + totalSWidth / 2;

      // Draw deltoid cap caliper lines (single shoulder cap width)
      drawCaliperLine(ctx, outerLeftX, shY, innerLeftX, shY, color, scaleFactor, animationProgress, "Deltoid Cap (L)");
      drawCaliperLine(ctx, innerRightX, shY, outerRightX, shY, color, scaleFactor, animationProgress, "Deltoid Cap (R)");

      // Bicep is at the midpoint of the upper arm
      const leftBicepX = (pX(leftShoulder) + pX(leftElbow)) / 2;
      const leftBicepY = (pY(leftShoulder) + pY(leftElbow)) / 2;
      const rightBicepX = (pX(rightShoulder) + pX(rightElbow)) / 2;
      const rightBicepY = (pY(rightShoulder) + pY(rightElbow)) / 2;

      const bWidth = sWidthPix * 0.165;

      // Draw bicep width caliper lines
      drawCaliperLine(ctx, leftBicepX - bWidth / 2, leftBicepY, leftBicepX + bWidth / 2, leftBicepY, color, scaleFactor, animationProgress, "Bicep Width (L)");
      drawCaliperLine(ctx, rightBicepX - bWidth / 2, rightBicepY, rightBicepX + bWidth / 2, rightBicepY, color, scaleFactor, animationProgress, "Bicep Width (R)");
      break;
    }

    case "clavicleToNeckWidth": {
      const clavY = midShoulderY;
      const clavX1 = pX(leftShoulder);
      const clavX2 = pX(rightShoulder);
      drawCaliperLine(ctx, clavX1, clavY, clavX2, clavY, color, scaleFactor, animationProgress, "Clavicle Width");

      const noseY = pY(nose);
      const neckY = noseY + (midShoulderY - noseY) * 0.55;
      const neckWidthPix = sWidthPix * 0.402;
      const neckX1 = midShoulderX - neckWidthPix / 2;
      const neckX2 = midShoulderX + neckWidthPix / 2;
      drawCaliperLine(ctx, neckX1, neckY, neckX2, neckY, color, scaleFactor, animationProgress, "Neck Width");

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(neckX1, neckY);
      ctx.lineTo(neckX1, clavY);
      ctx.moveTo(neckX2, neckY);
      ctx.lineTo(neckX2, clavY);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1 * scaleFactor;
      ctx.setLineDash([4 * scaleFactor, 4 * scaleFactor]);
      ctx.globalAlpha = 0.4 * animationProgress;
      ctx.stroke();
      ctx.restore();
      break;
    }

    default:
      break;
  }
};
