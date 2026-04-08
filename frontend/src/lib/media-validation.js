const MB = 1024 * 1024;
const IMAGE_MAX_SIZE_MB = 8;
const VIDEO_MAX_SIZE_MB = 50;
const PDF_MAX_SIZE_MB = 20;

export async function validateMediaFile({ file, formatConfig, isPdfFormat = false }) {
  if (!file) {
    return { valid: false, message: "Fichier manquant." };
  }

  const fileName = (file.name || "").toLowerCase();
  const isPdf = file.type === "application/pdf" || fileName.endsWith(".pdf");
  const isImage = file.type.startsWith("image/");
  const isVideo = file.type.startsWith("video/");

  if (isPdfFormat) {
    if (!isPdf) {
      return { valid: false, message: "Ce format accepte uniquement les fichiers PDF." };
    }

    if (file.size > PDF_MAX_SIZE_MB * MB) {
      return { valid: false, message: `Le PDF depasse ${PDF_MAX_SIZE_MB} MB.` };
    }

    return { valid: true };
  }

  if (isImage) {
    if (file.size > IMAGE_MAX_SIZE_MB * MB) {
      return { valid: false, message: `L'image depasse ${IMAGE_MAX_SIZE_MB} MB.` };
    }

    return { valid: true };
  }

  if (isVideo) {
    if (file.size > VIDEO_MAX_SIZE_MB * MB) {
      return { valid: false, message: `La video depasse ${VIDEO_MAX_SIZE_MB} MB.` };
    }

    return { valid: true };
  }

  return { valid: false, message: "Type de fichier non supporte." };
}
