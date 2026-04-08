import React from "react";
import { normalizePlatform } from "@/lib/post-constraints";

const PLATFORM_CONFIG = {
  facebook: { label: "Facebook", color: "#1877F2", image: "/Facebook_f_logo_(2019).svg.png" },
  instagram: { label: "Instagram", color: "#E1306C", image: "/Logo-Instagram-1.png" },
  x: { label: "X", color: "#000000", image: "/x-twitter-logo-on-black-circle-5694247.png" },
  linkedin: { label: "LinkedIn", color: "#0A66C2", image: "/linkedin.png" },
  tiktok: { label: "TikTok", color: "#111111", image: "/tiktko.png" },
};

export function getPlatformConfig(platform) {
  const normalizedPlatform = normalizePlatform(platform);

  return PLATFORM_CONFIG[normalizedPlatform] || { label: platform, color: "#64748b", image: "" };
}

function withAlpha(hexColor, alphaHex) {
  return `${hexColor}${alphaHex}`;
}

function getBadgeStyle(platform, selected) {
  const config = getPlatformConfig(platform);

  if (selected) {
    if (platform === "instagram") {
      return {
        background: "linear-gradient(135deg, #F58529 0%, #DD2A7B 45%, #8134AF 70%, #515BD4 100%)",
        borderColor: "#DD2A7B",
        color: "#ffffff",
      };
    }

    return {
      backgroundColor: config.color,
      borderColor: config.color,
      color: "#ffffff",
    };
  }

  return {
    backgroundColor: withAlpha(config.color, "1A"),
    borderColor: withAlpha(config.color, "66"),
    color: config.color,
  };
}

export default function PlatformBadge({ platform, selected = false, size = "md", onClick }) {
  const config = getPlatformConfig(platform);
  const sizeClass = size === "lg" ? "px-4 py-2 text-sm" : "px-3 py-1.5 text-xs";
  const logoWrapClass = size === "lg" ? "h-6 w-6 p-1" : "h-5 w-5 p-0.5";
  const logoImgClass = size === "lg" ? "h-4 w-4" : "h-3.5 w-3.5";

  return (
    <button
      type="button"
      onClick={onClick}
      style={getBadgeStyle(platform, selected)}
      className={[
        "inline-flex items-center gap-2 rounded-full border font-medium transition-all hover:brightness-95",
        sizeClass,
      ].join(" ")}
    >
      {config.image ? (
        <span className={["inline-flex items-center justify-center overflow-hidden rounded-full bg-white ring-1 ring-black/10", logoWrapClass].join(" ")}>
          <img src={config.image} alt={config.label} className={["object-contain", logoImgClass].join(" ")} />
        </span>
      ) : null}
      {config.label}
    </button>
  );
}
