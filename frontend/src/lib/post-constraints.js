export const FORMAT_OPTIONS = {
  image: {
    label: "Image",
    dimensions: "1080 x 1080 px",
    ratio: "1:1",
    usage: "Publication avec une image unique.",
    platforms: ["Instagram", "Facebook", "X", "LinkedIn"],
    maxContentLength: 3000,
    minMedia: 1,
    maxMedia: 1,
    needsPortrait: false,
    maxSlides: 0,
  },
  video: {
    label: "Video",
    dimensions: "1920 x 1080 px",
    ratio: "16:9",
    usage: "Publication avec une video unique.",
    platforms: ["Instagram", "Facebook", "X", "LinkedIn"],
    maxContentLength: 3000,
    minMedia: 1,
    maxMedia: 1,
    needsPortrait: false,
    maxSlides: 0,
  },
  carousel: {
    label: "Carousel",
    dimensions: "1080 x 1080 px",
    ratio: "1:1",
    usage: "Publication multi-slides avec plusieurs medias.",
    platforms: ["Instagram", "Facebook", "LinkedIn"],
    maxContentLength: 3000,
    minMedia: 2,
    maxMedia: 10,
    needsPortrait: false,
    maxSlides: 10,
  },
  story: {
    label: "Story",
    dimensions: "1080 x 1920 px",
    ratio: "9:16",
    usage: "Contenu vertical ephemere.",
    platforms: ["Instagram", "Facebook"],
    maxContentLength: 2200,
    minMedia: 1,
    maxMedia: 1,
    needsPortrait: true,
    maxSlides: 0,
  },
  reel: {
    label: "Reel",
    dimensions: "1080 x 1920 px",
    ratio: "9:16",
    usage: "Video courte verticale.",
    platforms: ["Instagram", "Facebook", "TikTok"],
    maxContentLength: 2200,
    minMedia: 1,
    maxMedia: 1,
    needsPortrait: true,
    maxSlides: 0,
  },
  text: {
    label: "Text",
    dimensions: "Texte uniquement",
    ratio: "N/A",
    usage: "Publication sans media.",
    platforms: ["X", "LinkedIn"],
    maxContentLength: 10000,
    minMedia: 0,
    maxMedia: 0,
    needsPortrait: false,
    maxSlides: 0,
  },
  thread: {
    label: "Thread",
    dimensions: "Texte en fil",
    ratio: "N/A",
    usage: "Serie de messages publies comme un thread.",
    platforms: ["X"],
    maxContentLength: 10000,
    minMedia: 0,
    maxMedia: 0,
    needsPortrait: false,
    maxSlides: 0,
  },
  article: {
    label: "Article",
    dimensions: "Texte long",
    ratio: "N/A",
    usage: "Contenu editorial long.",
    platforms: ["LinkedIn"],
    maxContentLength: 30000,
    minMedia: 0,
    maxMedia: 0,
    needsPortrait: false,
    maxSlides: 0,
  },
  pdf: {
    label: "PDF",
    dimensions: "Document PDF",
    ratio: "N/A",
    usage: "Document PDF a joindre au post LinkedIn.",
    platforms: ["LinkedIn"],
    maxContentLength: 3000,
    minMedia: 1,
    maxMedia: 1,
    needsPortrait: false,
    maxSlides: 0,
  },
};

export const PLATFORM_FORMATS = {
  facebook: ["image", "carousel", "story", "video", "reel"],
  instagram: ["image", "video", "carousel", "story", "reel"],
  x: ["text", "image", "video", "thread"],
  twitter: ["text", "image", "video", "thread"],
  linkedin: ["text", "image", "video", "carousel", "article", "pdf"],
  tiktok: ["reel"],
};

export const PLATFORM_LIMITS = {
  facebook: { maxContentLength: 63206, minMedia: 0, maxMedia: 10 },
  instagram: { maxContentLength: 2200, minMedia: 0, maxMedia: 10 },
  x: { maxContentLength: 10000, minMedia: 0, maxMedia: 4 },
  twitter: { maxContentLength: 10000, minMedia: 0, maxMedia: 4 },
  linkedin: { maxContentLength: 30000, minMedia: 0, maxMedia: 9 },
  tiktok: { maxContentLength: 2200, minMedia: 1, maxMedia: 1 },
};

const PLATFORM_ALIASES = {
  twitter: "x",
};

const FORMAT_ALIASES = {
  vertical_9_16: "reel",
  portrait_4_5: "image",
  square_1_1: "image",
  instagram_carousel: "carousel",
  landscape_16_9: "video",
};

export function normalizePlatform(platform) {
  return PLATFORM_ALIASES[platform] || platform;
}

export function normalizeFormat(format) {
  return FORMAT_ALIASES[format] || format;
}

export function includesPlatform(platforms = [], platform) {
  const normalizedPlatform = normalizePlatform(platform);

  return platforms.some((item) => normalizePlatform(item) === normalizedPlatform);
}

export function getFormatConfig(format) {
  const normalizedFormat = normalizeFormat(format);

  return FORMAT_OPTIONS[normalizedFormat] || FORMAT_OPTIONS.image;
}

export function getAllowedFormats(platforms = []) {
  const selectedPlatforms = platforms.length > 0 ? platforms.map(normalizePlatform) : ["instagram"];

  return selectedPlatforms
    .map((platform) => PLATFORM_FORMATS[platform] || [])
    .reduce((intersection, current, index) => {
      if (index === 0) {
        return current;
      }

      return intersection.filter((format) => current.includes(format));
    }, []);
}

export function isCarouselFormat(format) {
  return normalizeFormat(format) === "carousel";
}

export function isPortraitFormat(format) {
  return Boolean(getFormatConfig(format).needsPortrait);
}

export function getPlatformLimits(platform) {
  const normalizedPlatform = normalizePlatform(platform);

  return PLATFORM_LIMITS[normalizedPlatform] || PLATFORM_LIMITS.instagram;
}

export function getPostConstraints(platforms = [], format = "image") {
  const formatConfig = getFormatConfig(format);
  const platformConfig = platforms.length > 0
    ? platforms.map(getPlatformLimits)
    : [getPlatformLimits("instagram")];

  const platformMaxContent = Math.min(...platformConfig.map((config) => config.maxContentLength));
  const platformMinMedia = Math.max(...platformConfig.map((config) => config.minMedia));
  const platformMaxMedia = Math.min(...platformConfig.map((config) => config.maxMedia));

  return {
    maxContentLength: Math.min(formatConfig.maxContentLength, platformMaxContent),
    minMedia: Math.max(formatConfig.minMedia, platformMinMedia),
    maxMedia: Math.min(formatConfig.maxMedia, platformMaxMedia),
    needsPortrait: formatConfig.needsPortrait,
    maxSlides: formatConfig.maxSlides,
  };
}
