// Facial Metrics Calculation Library
// Based on MediaPipe Face Mesh 468 landmarks with calibration

export interface MetricResults {
  // Vertical Proportions
  top_third_percent: number;
  middle_third_percent: number;
  lower_third_percent: number;
  
  // Face Shape & Widths
  face_width_to_height_ratio: number;
  total_facial_width_to_height_ratio: number;
  bigonial_width_percent: number;
  
  bitemporal_width_percent: number;
  cheekbone_height_percent: number;
  mid_face_ratio: number;
  
  // Eyes & Brows
  lateral_canthal_tilt_deg: number;
  eye_brow_tilt_deg: number;
  eye_aspect_ratio: number;
  eye_separation_ratio: number;
  one_eye_apart_ratio: number;
  brow_length_to_face_width_ratio: number;
  eyebrow_low_setedness: number;
  interpupillary_mouth_width_ratio: number;
  
  // Nose Metrics
  nose_bridge_to_nose_width_ratio: number;
  ipsilateral_alar_angle_deg: number;
  intercanthal_nosal_width_ratio: number;
  nose_tip_position_mm: number;
  nasal_index: number;
  
  // Mouth & Chin
  lower_lip_to_upper_lip_ratio: number;
  mouth_to_nose_width_ratio: number;
  mouth_corner_position_mm: number;
  cupid_bow_depth_mm: number;
  jaw_frontal_angle_deg: number;
  chin_to_mouth_width_ratio: number;
  nose_width_to_face_width_ratio: number;
  philtrum_ratio: number;
  lip_fullness_index: number;

  // Eyes (additional)
  orbital_width_ratio: number;
}

type MetricRange = { min: number; max: number; unit: string; name: string };
type MetricRangeMap = Record<keyof MetricResults, MetricRange>;

// Universal / fallback ideal ranges
export const METRIC_RANGES: MetricRangeMap = {
  top_third_percent: { min: 30, max: 35, unit: "%", name: "Top Third" },
  middle_third_percent: { min: 30, max: 35, unit: "%", name: "Middle Third" },
  lower_third_percent: { min: 30, max: 35, unit: "%", name: "Lower Third" },
  face_width_to_height_ratio: { min: 1.8, max: 2.1, unit: "", name: "Face Width-to-Height" },
  total_facial_width_to_height_ratio: { min: 0.65, max: 0.78, unit: "", name: "Total Facial Ratio" },
  bigonial_width_percent: { min: 85, max: 93, unit: "%", name: "Bigonial Width" },
  bitemporal_width_percent: { min: 84, max: 94, unit: "%", name: "Bitemporal Width" },
  cheekbone_height_percent: { min: 38, max: 52, unit: "%", name: "Cheekbone Height" },
  mid_face_ratio: { min: 0.93, max: 1.03, unit: "", name: "Mid-Face Ratio" },
  lateral_canthal_tilt_deg: { min: 4, max: 8, unit: "°", name: "Canthal Tilt" },
  eye_brow_tilt_deg: { min: 10, max: 18, unit: "°", name: "Eye-Brow Tilt" },
  eye_aspect_ratio: { min: 2.8, max: 3.5, unit: "", name: "Eye Aspect Ratio" },
  eye_separation_ratio: { min: 23, max: 25, unit: "%", name: "Eye Separation" },
  one_eye_apart_ratio: { min: 1.15, max: 1.25, unit: "", name: "One Eye Apart" },
  brow_length_to_face_width_ratio: { min: 3.20, max: 3.25, unit: "", name: "Brow Length Ratio" },
  eyebrow_low_setedness: { min: 1.65, max: 1.75, unit: "", name: "Brow Setedness" },
  interpupillary_mouth_width_ratio: { min: 1.3, max: 1.5, unit: "", name: "IPD-Mouth Ratio" },
  nose_bridge_to_nose_width_ratio: { min: 1.2, max: 1.5, unit: "", name: "Nose Bridge Ratio" },
  ipsilateral_alar_angle_deg: { min: 85, max: 95, unit: "°", name: "Alar Angle" },
  intercanthal_nosal_width_ratio: { min: 1.04, max: 1.16, unit: "", name: "Intercanthal-Nasal" },
  nose_tip_position_mm: { min: 0.05, max: 0.15, unit: "", name: "Nose Tip Protrusion" },
  nasal_index: { min: 0.55, max: 0.70, unit: "", name: "Nasal Index" },
  lower_lip_to_upper_lip_ratio: { min: 1.2, max: 1.6, unit: "", name: "Lip Ratio" },
  mouth_to_nose_width_ratio: { min: 1.3, max: 1.5, unit: "", name: "Mouth-Nose Ratio" },
  mouth_corner_position_mm: { min: -2, max: 2, unit: "mm", name: "Mouth Corner Pos" },
  cupid_bow_depth_mm: { min: 0.14, max: 0.2, unit: "", name: "Cupid's Bow Depth" },
  jaw_frontal_angle_deg: { min: 85, max: 95, unit: "°", name: "Jaw Angle" },
  chin_to_mouth_width_ratio: { min: 0.95, max: 1.15, unit: "", name: "Chin-Mouth Ratio" },
  nose_width_to_face_width_ratio: { min: 0.28, max: 0.32, unit: "", name: "Nose-Face Width" },
  philtrum_ratio: { min: 1.85, max: 2.1, unit: "", name: "Philtrum Ratio" },
  lip_fullness_index: { min: 0.28, max: 0.38, unit: "", name: "Lip Fullness" },
  orbital_width_ratio: { min: 0.22, max: 0.26, unit: "", name: "Orbital Width" },
};

// Full outer ranges for Gaussian falloff calculation
// Values at the outer boundary score near 0; ideal range scores 100%
export const METRIC_OUTER_RANGES: Partial<Record<keyof MetricResults, { outerMin: number; outerMax: number }>> = {
  chin_to_mouth_width_ratio: { outerMin: 0.2, outerMax: 0.7 },
  face_width_to_height_ratio: { outerMin: 1.55, outerMax: 2.41 },
  mouth_to_nose_width_ratio: { outerMin: 1.08, outerMax: 1.84 },
  eyebrow_low_setedness: { outerMin: 0, outerMax: 2 },
  eye_aspect_ratio: { outerMin: 1.52, outerMax: 4.98 },
  eye_brow_tilt_deg: { outerMin: -14.02, outerMax: 31.52 },
  bitemporal_width_percent: { outerMin: 69, outerMax: 120 },
  intercanthal_nosal_width_ratio: { outerMin: 0.47, outerMax: 1.73 },
  interpupillary_mouth_width_ratio: { outerMin: 0.42, outerMax: 1.28 },
  nose_tip_position_mm: { outerMin: -5.32, outerMax: 8.32 },
  jaw_frontal_angle_deg: { outerMin: 54.78, outerMax: 124.22 },
  lateral_canthal_tilt_deg: { outerMin: -4.27, outerMax: 17.97 },
  brow_length_to_face_width_ratio: { outerMin: 0.33, outerMax: 1.22 },
  mid_face_ratio: { outerMin: 0.62, outerMax: 1.35 },
  total_facial_width_to_height_ratio: { outerMin: 1.05, outerMax: 1.66 },
  bigonial_width_percent: { outerMin: 68.51, outerMax: 109.99 },
};

// Male-specific ideal ranges
export const METRIC_RANGES_MALE: MetricRangeMap = {
  ...METRIC_RANGES,
  face_width_to_height_ratio: { min: 1.9, max: 2.2, unit: "", name: "Face Width-to-Height" },
  total_facial_width_to_height_ratio: { min: 0.63, max: 0.76, unit: "", name: "Total Facial Ratio" },
  bigonial_width_percent: { min: 88, max: 96, unit: "%", name: "Bigonial Width" },
  bitemporal_width_percent: { min: 82, max: 92, unit: "%", name: "Bitemporal Width" },
  mid_face_ratio: { min: 0.90, max: 1.00, unit: "", name: "Mid-Face Ratio" },
  lateral_canthal_tilt_deg: { min: 3, max: 7, unit: "°", name: "Canthal Tilt" },
  eye_brow_tilt_deg: { min: 8, max: 15, unit: "°", name: "Eye-Brow Tilt" },
  eye_aspect_ratio: { min: 2.5, max: 3.2, unit: "", name: "Eye Aspect Ratio" },
  eyebrow_low_setedness: { min: 1.65, max: 1.75, unit: "", name: "Brow Setedness" },
  lower_lip_to_upper_lip_ratio: { min: 1.0, max: 1.4, unit: "", name: "Lip Ratio" },
  jaw_frontal_angle_deg: { min: 88, max: 98, unit: "°", name: "Jaw Angle" },
  nose_bridge_to_nose_width_ratio: { min: 1.3, max: 1.6, unit: "", name: "Nose Bridge Ratio" },
  nose_width_to_face_width_ratio: { min: 0.28, max: 0.32, unit: "", name: "Nose-Face Width" },
  nasal_index: { min: 0.60, max: 0.80, unit: "", name: "Nasal Index" },
  philtrum_ratio: { min: 1.85, max: 2.1, unit: "", name: "Philtrum Ratio" },
  lip_fullness_index: { min: 0.25, max: 0.35, unit: "", name: "Lip Fullness" },
  orbital_width_ratio: { min: 0.20, max: 0.25, unit: "", name: "Orbital Width" },
};

// Female-specific ideal ranges
export const METRIC_RANGES_FEMALE: MetricRangeMap = {
  ...METRIC_RANGES,
  face_width_to_height_ratio: { min: 1.7, max: 2.0, unit: "", name: "Face Width-to-Height" },
  total_facial_width_to_height_ratio: { min: 0.66, max: 0.78, unit: "", name: "Total Facial Ratio" },
  bigonial_width_percent: { min: 86, max: 94, unit: "%", name: "Bigonial Width" },
  bitemporal_width_percent: { min: 85, max: 95, unit: "%", name: "Bitemporal Width" },
  cheekbone_height_percent: { min: 38, max: 48, unit: "%", name: "Cheekbone Height" },
  mid_face_ratio: { min: 0.95, max: 1.05, unit: "", name: "Mid-Face Ratio" },
  lateral_canthal_tilt_deg: { min: 4, max: 8, unit: "°", name: "Canthal Tilt" },
  eye_brow_tilt_deg: { min: 8, max: 16, unit: "°", name: "Eye-Brow Tilt" },
  eye_aspect_ratio: { min: 2.8, max: 3.3, unit: "", name: "Eye Aspect Ratio" },
  eyebrow_low_setedness: { min: 1.65, max: 1.75, unit: "", name: "Brow Setedness" },
  lower_lip_to_upper_lip_ratio: { min: 1.1, max: 1.6, unit: "", name: "Lip Ratio" },
  jaw_frontal_angle_deg: { min: 85, max: 96, unit: "°", name: "Jaw Angle" },
  nose_bridge_to_nose_width_ratio: { min: 1.2, max: 1.5, unit: "", name: "Nose Bridge Ratio" },
  mouth_to_nose_width_ratio: { min: 1.35, max: 1.55, unit: "", name: "Mouth-Nose Ratio" },
  lower_third_percent: { min: 31, max: 35, unit: "%", name: "Lower Third" },
  nose_width_to_face_width_ratio: { min: 0.28, max: 0.32, unit: "", name: "Nose-Face Width" },
  nasal_index: { min: 0.55, max: 0.70, unit: "", name: "Nasal Index" },
  philtrum_ratio: { min: 1.85, max: 2.1, unit: "", name: "Philtrum Ratio" },
  lip_fullness_index: { min: 0.28, max: 0.38, unit: "", name: "Lip Fullness" },
  orbital_width_ratio: { min: 0.22, max: 0.26, unit: "", name: "Orbital Width" },
};

// Helper to get gender-appropriate ranges
export function getGenderRanges(gender?: string): MetricRangeMap {
  if (gender === "male") return METRIC_RANGES_MALE;
  if (gender === "female") return METRIC_RANGES_FEMALE;
  return METRIC_RANGES;
}

// Landmark interface
interface Landmark {
  x: number;
  y: number;
  z?: number;
}

// Helper functions
function distance(p1: Landmark, p2: Landmark): number {
  return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
}

function distance3D(p1: Landmark, p2: Landmark): number {
  const z1 = p1.z || 0;
  const z2 = p2.z || 0;
  return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2) + Math.pow(z2 - z1, 2));
}

function angleBetweenPoints(p1: Landmark, p2: Landmark): number {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return Math.atan2(dy, dx) * (180 / Math.PI);
}

function angleFromThreePoints(p1: Landmark, vertex: Landmark, p2: Landmark): number {
  const angle1 = Math.atan2(p1.y - vertex.y, p1.x - vertex.x);
  const angle2 = Math.atan2(p2.y - vertex.y, p2.x - vertex.x);
  let angle = (angle2 - angle1) * (180 / Math.PI);
  if (angle < 0) angle += 360;
  if (angle > 180) angle = 360 - angle;
  return angle;
}

// Get iris scale factor (pixels to mm)
function getIrisScale(landmarks: Landmark[]): number {
  const irisPoint1 = landmarks[468];
  const irisPoint2 = landmarks[473];
  if (!irisPoint1 || !irisPoint2) return 1;
  const irisDiameterPixels = distance(irisPoint1, irisPoint2);
  return irisDiameterPixels > 0 ? 11.7 / irisDiameterPixels : 1;
}

// Main calculation function
export function computeFacialMetrics(rawLandmarks: Landmark[], options?: { imageAspectRatio?: number }): MetricResults {
  if (rawLandmarks.length < 478) {
    console.warn("Insufficient landmarks for full analysis");
  }

  const aspect = options?.imageAspectRatio && options.imageAspectRatio > 0
    ? options.imageAspectRatio
    : 1;
  const landmarks: Landmark[] = rawLandmarks.map((lm, i) => {
      if (!lm) return { x: 0.5, y: 0.5, z: 0 };
      return {
          x: lm.x * aspect,
          y: lm.y,
          z: lm.z,
      };
  });

  const getPt = (idx: number) => landmarks[idx] || { x: 0.5, y: 0.5, z: 0 };

  const irisScale = getIrisScale(landmarks);

  // Key landmarks
  const forehead = getPt(10);
  const glabella = getPt(168);
  const noseTip = getPt(1);
  const subnasale = getPt(2);
  const chin = getPt(152);
  const leftFace = getPt(234);
  const rightFace = getPt(454);

  const leftJaw = getPt(147);
  const rightJaw = getPt(361);
  const leftGonion = rawLandmarks[172] ? getPt(172) : leftJaw;
  const rightGonion = rawLandmarks[397] ? getPt(397) : rightJaw;
  const leftTemple = getPt(21);
  const rightTemple = getPt(251);
  const cheekboneLeft = getPt(234);

  // Eye landmarks
  const leftEyeInner = getPt(133);
  const leftEyeOuter = getPt(33);
  const rightEyeInner = getPt(362);
  const rightEyeOuter = getPt(263);
  const leftEyeTop = getPt(159);
  const leftEyeBottom = getPt(145);

  // Brow landmarks
  const leftBrowInner = getPt(107);
  const leftBrowOuter = getPt(70);
  const rightBrowInner = getPt(336);
  const rightBrowOuter = getPt(300);
  const leftBrowPeak = getPt(105);
  const rightBrowPeak = getPt(334);
  const browBoundary = leftBrowPeak.y < rightBrowPeak.y ? leftBrowPeak : rightBrowPeak;

  // Nose landmarks
  const noseAlar = getPt(279);
  const leftNoseWing = getPt(102);
  const rightNoseWing = getPt(331);

  // Mouth landmarks
  const mouthLeft = getPt(61);
  const mouthRight = getPt(291);
  const upperLipTop = getPt(0);
  const upperLipBottom = getPt(13);
  const lowerLipTop = getPt(14);
  const lowerLipBottom = getPt(17);
  const cupidLeft = getPt(82);
  const cupidRight = getPt(312);

  // Iris centers
  const leftIris = getPt(468);
  const rightIris = getPt(473);

  // Calculate face dimensions
  const faceHeight = distance(forehead, chin);
  const faceWidth = distance(leftFace, rightFace);

  // === VERTICAL PROPORTIONS ===
  const topThird = Math.abs(browBoundary.y - forehead.y);
  const middleThird = Math.abs(subnasale.y - browBoundary.y);
  const lowerThird = Math.abs(chin.y - subnasale.y);
  const totalVertical = topThird + middleThird + lowerThird;

  // === FACE SHAPE & WIDTHS ===
  const jawWidth = distance(leftGonion, rightGonion);
  const templeWidth = distance(leftTemple, rightTemple);
  const cheekboneHeightRatio = faceHeight > 0 ? (cheekboneLeft.y - forehead.y) / faceHeight : 0.5;

  // === EYES & BROWS ===
  const leftCanthalTilt = Math.atan2(
    leftEyeInner.y - leftEyeOuter.y,
    Math.abs(leftEyeOuter.x - leftEyeInner.x)
  ) * (180 / Math.PI);
  const rightCanthalTilt = Math.atan2(
    rightEyeInner.y - rightEyeOuter.y,
    Math.abs(rightEyeOuter.x - rightEyeInner.x)
  ) * (180 / Math.PI);
  const canthalTilt = (leftCanthalTilt + rightCanthalTilt) / 2;

  const leftBrowTilt = Math.atan2(
    Math.abs(leftBrowOuter.y - leftBrowInner.y),
    Math.abs(leftBrowOuter.x - leftBrowInner.x)
  ) * (180 / Math.PI);
  const rightBrowTilt = Math.atan2(
    Math.abs(rightBrowOuter.y - rightBrowInner.y),
    Math.abs(rightBrowOuter.x - rightBrowInner.x)
  ) * (180 / Math.PI);
  const browTilt = (leftBrowTilt + rightBrowTilt) / 2;

  const eyeHeight = distance(leftEyeTop, leftEyeBottom);
  const eyeWidth = distance(leftEyeOuter, leftEyeInner);
  const intercanthalWidth = distance(leftEyeInner, rightEyeInner);
  const leftBrowLength = distance(leftBrowInner, leftBrowOuter);
  const rightBrowLength = distance(rightBrowInner, rightBrowOuter);
  const browLength = (leftBrowLength + rightBrowLength) / 2;
  // Brow low-setedness: vertical distance from lower brow edge to pupil center / eye height
  const leftLowerBrow = getPt(53);
  const rightLowerBrow = getPt(283);
  const leftBrowToPupilV = Math.abs(leftLowerBrow.y - leftIris.y);
  const rightBrowToPupilV = Math.abs(rightLowerBrow.y - rightIris.y);
  const browSetedness = eyeHeight > 0 ? ((leftBrowToPupilV + rightBrowToPupilV) / 2) / eyeHeight : 0;
  const ipd = distance(leftIris, rightIris);
  const mouthWidth = distance(mouthLeft, mouthRight);
  const mouthWidthHorizontal = Math.abs(mouthRight.x - mouthLeft.x);
  const chinWidth = Math.abs(getPt(378).x - getPt(149).x);

  // === NOSE METRICS ===
  // One-eye-apart: intercanthal 2D distance / average eye width (both eyes)
  const intercanthalDist = distance(leftEyeInner, rightEyeInner);
  const rightEyeW = distance(rightEyeOuter, rightEyeInner);
  const avgEyeW = (eyeWidth + rightEyeW) / 2;
  const oneEyeApartRatio = avgEyeW > 0 ? intercanthalDist / avgEyeW : 0;

  const noseBridge = distance(glabella, subnasale);
  const noseWidth = distance(leftNoseWing, rightNoseWing);
  const alarAngle = angleFromThreePoints(leftEyeOuter, subnasale, rightEyeOuter);
  const noseLength = Math.abs(subnasale.y - glabella.y);
  const tipDrop = Math.abs(noseTip.y - subnasale.y);
  const noseTipProtrusion = noseLength > 0 ? tipDrop / noseLength : 0;

  // === MOUTH & CHIN ===
  const upperLipHeight = distance(upperLipTop, upperLipBottom);
  const lowerLipHeight = distance(lowerLipTop, lowerLipBottom);
  const chinHeight = Math.abs(chin.y - lowerLipBottom.y);
  const philtrumHeight = Math.abs(upperLipTop.y - subnasale.y);
  const mouthCornerY = (mouthLeft.y + mouthRight.y) / 2;
  const mouthCenterY = (upperLipTop.y + lowerLipBottom.y) / 2;
  const mouthCornerPos = (mouthCornerY - mouthCenterY) * irisScale;
  const cupidPeakAvgY = (cupidLeft.y + cupidRight.y) / 2;
  // Cupid's bow depth: vertical distance between peaks (82/312) and the
  // inner upper lip center dip (landmark 13) which better represents the actual bow dip
  const cupidCenterDip = getPt(13);
  const cupidBowDepth = Math.abs(cupidCenterDip.y - cupidPeakAvgY) * irisScale;
  const fitSlope = (indices: number[]) => {
    const pts = indices.map((i) => getPt(i));
    const n = pts.length;
    const meanX = pts.reduce((s, p) => s + p.x, 0) / n;
    const meanY = pts.reduce((s, p) => s + p.y, 0) / n;
    const num = pts.reduce((s, p) => s + (p.x - meanX) * (p.y - meanY), 0);
    const den = pts.reduce((s, p) => s + (p.x - meanX) ** 2, 0);
    return den === 0 ? 0 : num / den;
  };

  const leftSlope = fitSlope([172, 136, 150, 149, 148]);
  const rightSlope = fitSlope([397, 365, 379, 378, 377]);
  const leftAngleToH = Math.abs(Math.atan(leftSlope)) * (180 / Math.PI);
  const rightAngleToH = Math.abs(Math.atan(rightSlope)) * (180 / Math.PI);
  const jawAngle = 180 - (leftAngleToH + rightAngleToH);

  // === NEW METRICS ===
  const noseHeight = distance(glabella, subnasale);
  const nasalIndex = noseHeight > 0 ? noseWidth / noseHeight : 0;

  // Philtrum ratio: (lower lip to chin) / (subnasale to upper lip)
  const chinToLowerLip = Math.abs(chin.y - lowerLipBottom.y);
  const philtrumRatio = philtrumHeight > 0 ? chinToLowerLip / philtrumHeight : 0;

  // Lip fullness index: total lip height / lower face height
  const totalLipHeight = distance(upperLipTop, lowerLipBottom);
  const lipFullnessIndex = lowerThird > 0 ? totalLipHeight / lowerThird : 0;

  // Orbital width ratio: single eye width / face width
  const rightEyeWidth = distance(getPt(263), getPt(362));
  const avgEyeWidth = (eyeWidth + rightEyeWidth) / 2;
  const orbitalWidthRatio = faceWidth > 0 ? avgEyeWidth / faceWidth : 0;

  const top_third_percent = totalVertical > 0 ? (topThird / totalVertical) * 100 : 33.3;
  const middle_third_percent = totalVertical > 0 ? (middleThird / totalVertical) * 100 : 33.3;
  const lower_third_percent = totalVertical > 0 ? (lowerThird / totalVertical) * 100 : 33.3;
  
  const face_width_to_height_ratio = Math.abs(glabella.y - upperLipTop.y) > 0 ? Math.abs(leftFace.x - rightFace.x) / Math.abs(glabella.y - upperLipTop.y) : 1.35;
  const total_facial_width_to_height_ratio = faceHeight > 0 ? faceWidth / faceHeight : 1.15;
  const bigonial_width_percent = faceWidth > 0 ? (jawWidth / faceWidth) * 100 : 85.0;
  const bitemporal_width_percent = faceWidth > 0 ? (templeWidth / faceWidth) * 100 : 80.0;
  const cheekbone_height_percent = cheekboneHeightRatio * 100;
  const mid_face_ratio_val = distance(glabella, upperLipTop) > 0 ? ipd / distance(glabella, upperLipTop) : 1.0;
  
  const eye_aspect_ratio = eyeHeight > 0 ? eyeWidth / eyeHeight : 0.41;
  const eye_separation_ratio = faceWidth > 0 ? (intercanthalDist / faceWidth) * 100 : 45.0;
  const brow_length_to_face_width_ratio = browLength > 0 ? faceWidth / browLength : 0.35;
  const interpupillary_mouth_width_ratio = mouthWidth > 0 ? ipd / mouthWidth : 1.12;
  
  const nose_bridge_to_nose_width_ratio = noseWidth > 0 ? Math.abs(subnasale.y - glabella.y) / noseWidth : 0.35;
  const intercanthal_nosal_width_ratio_val = intercanthalWidth > 0 ? noseWidth / intercanthalWidth : 1.0;
  
  const lower_lip_to_upper_lip_ratio_val = upperLipHeight > 0 ? lowerLipHeight / upperLipHeight : 1.6;
  const mouth_to_nose_width_ratio_val = noseWidth > 0 ? mouthWidth / noseWidth : 1.48;
  const chin_to_mouth_width_ratio_val = mouthWidthHorizontal > 0 ? chinWidth / mouthWidthHorizontal : 0.8;
  const nose_width_to_face_width_ratio_val = faceWidth > 0 ? noseWidth / faceWidth : 0.25;
  
  return {
    top_third_percent: isNaN(top_third_percent) ? 33.3 : top_third_percent,
    middle_third_percent: isNaN(middle_third_percent) ? 33.3 : middle_third_percent,
    lower_third_percent: isNaN(lower_third_percent) ? 33.3 : lower_third_percent,
    face_width_to_height_ratio: isNaN(face_width_to_height_ratio) ? 1.35 : face_width_to_height_ratio,
    total_facial_width_to_height_ratio: isNaN(total_facial_width_to_height_ratio) ? 1.15 : total_facial_width_to_height_ratio,
    bigonial_width_percent: isNaN(bigonial_width_percent) ? 85.0 : bigonial_width_percent,
    bitemporal_width_percent: isNaN(bitemporal_width_percent) ? 80.0 : bitemporal_width_percent,
    cheekbone_height_percent: isNaN(cheekbone_height_percent) ? 50.0 : cheekbone_height_percent,
    mid_face_ratio: isNaN(mid_face_ratio_val) ? 1.0 : mid_face_ratio_val,
    lateral_canthal_tilt_deg: isNaN(canthalTilt) ? 4.5 : canthalTilt,
    eye_brow_tilt_deg: isNaN(browTilt) ? 11.0 : browTilt,
    eye_aspect_ratio: isNaN(eye_aspect_ratio) ? 0.41 : eye_aspect_ratio,
    eye_separation_ratio: isNaN(eye_separation_ratio) ? 45.0 : eye_separation_ratio,
    one_eye_apart_ratio: isNaN(oneEyeApartRatio) ? 1.0 : oneEyeApartRatio,
    brow_length_to_face_width_ratio: isNaN(brow_length_to_face_width_ratio) ? 0.35 : brow_length_to_face_width_ratio,
    eyebrow_low_setedness: isNaN(browSetedness) ? 10.0 : browSetedness,
    interpupillary_mouth_width_ratio: isNaN(interpupillary_mouth_width_ratio) ? 1.12 : interpupillary_mouth_width_ratio,
    nose_bridge_to_nose_width_ratio: isNaN(nose_bridge_to_nose_width_ratio) ? 0.35 : nose_bridge_to_nose_width_ratio,
    ipsilateral_alar_angle_deg: isNaN(alarAngle) ? 90.0 : alarAngle,
    intercanthal_nosal_width_ratio: isNaN(intercanthal_nosal_width_ratio_val) ? 1.0 : intercanthal_nosal_width_ratio_val,
    nose_tip_position_mm: isNaN(noseTipProtrusion) ? 2.1 : noseTipProtrusion,
    nasal_index: isNaN(nasalIndex) ? 0.70 : nasalIndex,
    lower_lip_to_upper_lip_ratio: isNaN(lower_lip_to_upper_lip_ratio_val) ? 1.6 : lower_lip_to_upper_lip_ratio_val,
    mouth_to_nose_width_ratio: isNaN(mouth_to_nose_width_ratio_val) ? 1.48 : mouth_to_nose_width_ratio_val,
    mouth_corner_position_mm: isNaN(mouthCornerPos) ? 0.0 : mouthCornerPos,
    cupid_bow_depth_mm: isNaN(cupidBowDepth) ? 2.0 : cupidBowDepth,
    jaw_frontal_angle_deg: isNaN(jawAngle) ? 120.0 : jawAngle,
    chin_to_mouth_width_ratio: isNaN(chin_to_mouth_width_ratio_val) ? 0.8 : chin_to_mouth_width_ratio_val,
    nose_width_to_face_width_ratio: isNaN(nose_width_to_face_width_ratio_val) ? 0.25 : nose_width_to_face_width_ratio_val,
    philtrum_ratio: isNaN(philtrumRatio) ? 0.33 : philtrumRatio,
    lip_fullness_index: isNaN(lipFullnessIndex) ? 0.40 : lipFullnessIndex,
    orbital_width_ratio: isNaN(orbitalWidthRatio) ? 0.20 : orbitalWidthRatio,
  };
}

// Metric weights — key aesthetic features count 1.5x
export const METRIC_WEIGHTS: Partial<Record<keyof MetricResults, number>> = {
  lateral_canthal_tilt_deg: 1.8,
  eye_aspect_ratio: 1.8,
  jaw_frontal_angle_deg: 1.5,
  top_third_percent: 1.5,
  middle_third_percent: 1.5,
  lower_third_percent: 1.5,
  mid_face_ratio: 1.5,
  face_width_to_height_ratio: 1.5,
  nose_width_to_face_width_ratio: 2.0,
  intercanthal_nosal_width_ratio: 1.5,
  nose_bridge_to_nose_width_ratio: 1.3,
  lower_lip_to_upper_lip_ratio: 1.3,
  bigonial_width_percent: 1.3,
  total_facial_width_to_height_ratio: 1.3,
  nasal_index: 1.8,
  orbital_width_ratio: 1.5,
  philtrum_ratio: 1.3,
  lip_fullness_index: 1.3,
};

// Gaussian scoring with outer-range-aware sigma
// Within ideal [min, max] → 1.0 (100%)
// Outside ideal → Gaussian falloff: e^(-(d²)/(2σ²))
// σ is derived from outer range so score ≈ 0.01 at outer boundary
export function getMetricScore(value: number, min: number, max: number, metricKey?: string): number {
  if (value === 0 && min > 0) return 0;
  if (value >= min && value <= max) return 1.0;

  // Distance from nearest ideal edge
  const d = value < min ? min - value : value - max;

  // Determine sigma from outer range if available
  let sigma: number;
  const outer = metricKey ? METRIC_OUTER_RANGES[metricKey as keyof MetricResults] : undefined;
  if (outer) {
    // Use distance from ideal edge to outer edge; at outer edge score ≈ e^(-4.5) ≈ 0.011
    const outerDist = value < min
      ? Math.abs(min - outer.outerMin)
      : Math.abs(outer.outerMax - max);
    sigma = outerDist > 0 ? outerDist / 3 : 1;
  } else {
    // Fallback: sigma = ideal range width
    const halfRange = (max - min) / 2;
    sigma = halfRange > 0 ? halfRange : 1;
  }

  const exponent = -(d * d) / (2 * sigma * sigma);
  return Math.min(1, Math.max(0, Math.exp(exponent)));
}

// Total number of metrics
export const METRIC_COUNT = 32;

// Calculate harmony score (0-100): weighted average of (value / closest ideal)
export function calculateHarmonyFromMetrics(metrics: MetricResults, gender?: string): number {
  const ranges = getGenderRanges(gender);
  let weightedSum = 0;
  let totalWeight = 0;

  Object.entries(metrics).forEach(([key, value]) => {
    const range = ranges[key as keyof MetricResults];
    if (!range) return;
    const score = getMetricScore(value as number, range.min, range.max, key);
    const w = METRIC_WEIGHTS[key as keyof MetricResults] ?? 1.0;
    weightedSum += w * score;
    totalWeight += w;
  });

  if (totalWeight === 0) return 0;
  const avg = weightedSum / totalWeight;
  return Number((avg * 100).toFixed(1));
}

// Get category for a metric
const METRIC_CATEGORY_MAP: Record<string, string> = {
  top_third_percent: "Vertical Proportions",
  middle_third_percent: "Vertical Proportions",
  lower_third_percent: "Vertical Proportions",
  face_width_to_height_ratio: "Face Shape & Widths",
  total_facial_width_to_height_ratio: "Face Shape & Widths",
  bigonial_width_percent: "Face Shape & Widths",
  bitemporal_width_percent: "Face Shape & Widths",
  cheekbone_height_percent: "Face Shape & Widths",
  mid_face_ratio: "Face Shape & Widths",
  lateral_canthal_tilt_deg: "Eyes & Brows",
  eye_brow_tilt_deg: "Eyes & Brows",
  eye_aspect_ratio: "Eyes & Brows",
  eye_separation_ratio: "Eyes & Brows",
  one_eye_apart_ratio: "Eyes & Brows",
  brow_length_to_face_width_ratio: "Eyes & Brows",
  eyebrow_low_setedness: "Eyes & Brows",
  interpupillary_mouth_width_ratio: "Eyes & Brows",
  orbital_width_ratio: "Eyes & Brows",
  nose_bridge_to_nose_width_ratio: "Nose Metrics",
  ipsilateral_alar_angle_deg: "Nose Metrics",
  intercanthal_nosal_width_ratio: "Nose Metrics",
  nose_tip_position_mm: "Nose Metrics",
  nose_width_to_face_width_ratio: "Nose Metrics",
  nasal_index: "Nose Metrics",
  lower_lip_to_upper_lip_ratio: "Mouth & Chin",
  mouth_to_nose_width_ratio: "Mouth & Chin",
  mouth_corner_position_mm: "Mouth & Chin",
  cupid_bow_depth_mm: "Mouth & Chin",
  jaw_frontal_angle_deg: "Mouth & Chin",
  chin_to_mouth_width_ratio: "Mouth & Chin",
  philtrum_ratio: "Mouth & Chin",
  lip_fullness_index: "Mouth & Chin",
};

export function getMetricCategory(key: string): string {
  return METRIC_CATEGORY_MAP[key] || "Mouth & Chin";
}

// Get color indicator for score (0-1 scale)
export function getScoreColor(score: number): "green" | "yellow" | "red" {
  if (score >= 0.8) return "green";
  if (score >= 0.5) return "yellow";
  return "red";
}
