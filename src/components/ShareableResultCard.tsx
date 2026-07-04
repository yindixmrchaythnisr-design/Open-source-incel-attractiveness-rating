import React, { useRef, useState } from "react";
import html2canvas from "html2canvas";
import { Button } from "@/components/ui/button";
import { Download, X } from "lucide-react";
import type { MetricResults } from "@/lib/facialMetrics";
import { getGenderRanges, getMetricScore, calculateHarmonyFromMetrics } from "@/lib/facialMetrics";

export type Gender = "male" | "female" | string;

interface ShareableResultCardProps {
  metrics: MetricResults;
  gender?: Gender;
  analysisImage?: string | null;
  onClose: () => void;
}

export function computeHarmonyScore(metrics: MetricResults, gender?: string): number {
  return calculateHarmonyFromMetrics(metrics, gender);
}

function categoryScore(
  metrics: MetricResults,
  keys: (keyof MetricResults)[],
  gender?: string
): number {
  const ranges = getGenderRanges(gender);
  let total = 0;
  let count = 0;
  keys.forEach((k) => {
    const range = ranges[k];
    if (!range) return;
    total += getMetricScore(metrics[k], range.min, range.max, k);
    count++;
  });
  return count > 0 ? (total / count) * 100 : 0;
}

const CATEGORIES: { label: string; keys: (keyof MetricResults)[] }[] = [
  {
    label: "Facial Thirds",
    keys: ["top_third_percent", "middle_third_percent", "lower_third_percent"],
  },
  {
    label: "Facial Shape",
    keys: ["face_width_to_height_ratio", "total_facial_width_to_height_ratio", "bitemporal_width_percent", "cheekbone_height_percent", "mid_face_ratio", "interpupillary_mouth_width_ratio"],
  },
  {
    label: "Eyes & Brows",
    keys: [
      "lateral_canthal_tilt_deg",
      "eye_brow_tilt_deg",
      "eye_aspect_ratio",
      "eye_separation_ratio",
      "one_eye_apart_ratio",
      "eyebrow_low_setedness",
      "brow_length_to_face_width_ratio",
      "orbital_width_ratio",
    ],
  },
  {
    label: "Nose",
    keys: [
      "nose_bridge_to_nose_width_ratio",
      "ipsilateral_alar_angle_deg",
      "nasal_index",
      "intercanthal_nosal_width_ratio",
      "nose_width_to_face_width_ratio",
      "nose_tip_position_mm",
    ],
  },
  {
    label: "Mouth",
    keys: [
      "lower_lip_to_upper_lip_ratio",
      "mouth_to_nose_width_ratio",
      "mouth_corner_position_mm",
      "philtrum_ratio",
      "lip_fullness_index",
      "cupid_bow_depth_mm",
    ],
  },
  {
    label: "Mandible",
    keys: [
      "jaw_frontal_angle_deg",
      "bigonial_width_percent",
      "chin_to_mouth_width_ratio",
    ],
  },
];

const getScoreBarColor = (score: number): string => {
  if (score >= 80) return "#00c853";
  if (score >= 50) return "#ffd600";
  return "#ff1744";
};

const ShareableResultCard = ({
  metrics,
  gender,
  analysisImage,
  onClose,
}: ShareableResultCardProps) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  const harmony = computeHarmonyScore(metrics, gender);

  const handleDownload = async () => {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: "#000000",
        scale: 3,
        useCORS: true,
        logging: false,
      });
      const link = document.createElement("a");
      link.download = `harmony-${harmony.toFixed(1)}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (e) {
      console.error("Download failed:", e);
    }
    setDownloading(false);
  };

  const getTierLabel = (score: number): string => {
    if (score >= 99) return "Apex";
    if (score >= 95) return "Elite";
    if (score >= 90) return "Excellent";
    if (score >= 80) return "Great";
    if (score >= 70) return "Good";
    if (score >= 50) return "Average";
    return "Below Average";
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="max-w-md w-full space-y-4">
        {/* Main Card Container - Plain Black */}
        <div
          ref={cardRef}
          style={{
            background: "#000000",
            borderRadius: "20px",
            padding: "28px 24px",
            fontFamily: "system-ui, -apple-system, sans-serif",
            position: "relative",
            overflow: "hidden",
            border: "1px solid rgba(255,255,255,0.1)",
          }}
        >
          {/* Header */}
          <div style={{ textAlign: "center", marginBottom: "20px", position: "relative" }}>
            <p style={{
              color: "#FFFFFF",
              fontSize: "11px",
              fontWeight: "800",
              letterSpacing: "3px",
              textTransform: "uppercase",
              marginBottom: "4px",
              textShadow: "0 0 10px rgba(107,38,217,0.8), 0 0 20px rgba(107,38,217,0.4)",
            }}>
              PersonalityRating.com
            </p>
            <p style={{
              color: "rgba(255,255,255,0.7)",
              fontSize: "10px",
              fontWeight: "600",
              letterSpacing: "1px",
              textShadow: "0 0 5px rgba(255,255,255,0.5)",
            }}>
              AI Facial Analysis
            </p>
          </div>

          {/* PSL Label */}
          <div style={{ textAlign: "center", marginBottom: "16px", position: "relative" }}>
            <p style={{
              fontSize: "28px",
              fontWeight: "800",
              color: "#fff",
              letterSpacing: "-1px",
              textShadow: "0 0 20px rgba(107,38,217,0.7), 0 0 40px rgba(107,38,217,0.3)",
            }}>
              {getTierLabel(harmony)}
            </p>
          </div>

          {/* Image + Score Container */}
          <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "24px", position: "relative" }}>
            {analysisImage && (
              <div style={{
                width: "100px",
                height: "100px",
                borderRadius: "14px",
                overflow: "hidden",
                border: "2px solid #6B26D9",
                flexShrink: 0,
                boxShadow: "0 0 20px rgba(107,38,217,0.6), 0 0 40px rgba(107,38,217,0.3), inset 0 0 15px rgba(107,38,217,0.4)",
              }}>
                <img
                  src={analysisImage}
                  alt="Analysis"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  crossOrigin="anonymous"
                />
              </div>
            )}
            <div style={{ flex: 1, textAlign: "center" }}>
              <div style={{
                lineHeight: 1.1,
              }}>
                <span style={{
                  fontSize: "44px",
                  fontWeight: "900",
                  color: "#6B26D9", 
                  textShadow: "0 0 15px rgba(107,38,217,0.8), 0 0 30px rgba(107,38,217,0.5)",
                }}>
                  {harmony.toFixed(1)}<span style={{ fontSize: "24px", opacity: 0.8 }}>%</span>
                </span>
                {" "}
              </div>
              <p style={{
                color: "#FFFFFF",
                fontSize: "12px",
                fontWeight: "500",
                marginTop: "6px",
                textShadow: "0 0 8px rgba(255,255,255,0.8), 0 0 15px rgba(255,255,255,0.4)",
              }}>
                Harmony Match / 100
              </p>
            </div>
          </div>

          {/* Categories */}
          <div style={{ display: "flex", flexDirection: "column", gap: "10px", position: "relative" }}>
            {CATEGORIES.map((cat) => {
              const score = categoryScore(metrics, cat.keys, gender);
              const barColor = getScoreBarColor(score);
              return (
                <div key={cat.label}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                    <span style={{ color: "rgba(255,255,255,0.9)", fontSize: "12px", fontWeight: "600" }}>
                      {cat.label}
                    </span>
                    <span style={{ color: barColor, fontSize: "12px", fontWeight: "700" }}>
                      {score.toFixed(1)}%
                    </span>
                  </div>
                  <div style={{
                    height: "6px",
                    borderRadius: "3px",
                    background: "rgba(255,255,255,0.12)",
                    overflow: "hidden",
                  }}>
                    <div
                      style={{
                        height: "100%",
                        width: `${Math.min(100, score)}%`,
                        borderRadius: "3px",
                        background: barColor,
                        boxShadow: `0 0 8px ${barColor}88`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div style={{
            textAlign: "center",
            marginTop: "20px",
            paddingTop: "14px",
            borderTop: "1px solid rgba(255,255,255,0.1)",
          }}>
            <p style={{
              color: "#FFFFFF",
              fontSize: "9px",
              letterSpacing: "2px",
              textTransform: "uppercase",
              textShadow: "0 0 8px rgba(255,255,255,0.8), 0 0 15px rgba(255,255,255,0.4)",
            }}>
              personalityrating.com • AI-Powered Analysis
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3">
          <Button onClick={handleDownload} disabled={downloading} className="flex-1 bg-[#6B26D9] hover:bg-[#5a1fb5] text-white shadow-[0_0_20px_rgba(107,38,217,0.5)] border-0">
            <Download className="w-4 h-4 mr-2" />
            {downloading ? "Generating…" : "Download Image"}
          </Button>
          <Button variant="outline" onClick={onClose} className="border-gray-700 hover:bg-gray-900 text-gray-300">
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ShareableResultCard;
