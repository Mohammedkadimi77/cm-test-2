import React, { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { appClient } from "@/api/appClient";
import { Loader2, Sparkles } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { isCarouselFormat, FORMAT_OPTIONS } from "@/lib/post-constraints";

const API_BASE_URL = import.meta.env.VITE_HTML2PNG_API_URL || "http://127.0.0.1:8000";

// Dimensions optimisées par plateforme et format
const PLATFORM_DIMENSIONS = {
  instagram: {
    carousel: { width: 1080, height: 1080 },
    story: { width: 1080, height: 1920 },
    reel: { width: 1080, height: 1920 },
    image: { width: 1080, height: 1080 },
  },
  facebook: {
    carousel: { width: 1080, height: 1080 },
    story: { width: 1080, height: 1920 },
    reel: { width: 1080, height: 1920 },
    image: { width: 1080, height: 1080 },
  },
  linkedin: {
    carousel: { width: 1080, height: 1080 },
    image: { width: 1080, height: 1080 },
  },
  x: {
    image: { width: 1024, height: 512 },
  },
  tiktok: {
    reel: { width: 1080, height: 1920 },
  },
};

function getDimensionsForFormat(format, platforms = ["facebook"]) {
  // Utiliser la première plateforme pour déterminer les dimensions
  const platform = platforms?.[0] || "facebook";
  const platformPresets = PLATFORM_DIMENSIONS[platform] || {};
  const dims = platformPresets[format];
  
  if (dims) {
    return dims;
  }
  
  // Fallback sur les dimensions par défaut selon le format
  const formatConfig = FORMAT_OPTIONS[format] || {};
  const ratio = formatConfig.ratio || "1:1";
  
  if (ratio === "16:9") {
    return { width: 1920, height: 1080 };
  }
  if (ratio === "9:16") {
    return { width: 1080, height: 1920 };
  }
  
  // Default à 1:1
  return { width: 1080, height: 1080 };
}

function triggerDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

async function downloadFromApi(fileUrl, fileName) {
  const response = await fetch(fileUrl);
  if (!response.ok) {
    throw new Error("Impossible de telecharger le fichier genere.");
  }
  const blob = await response.blob();
  triggerDownload(blob, fileName);
}

export default function HtmlToPngTool({ platforms = ["facebook"], postFormat = "image", onQueued }) {
  const [idea, setIdea] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isCarousel = isCarouselFormat(postFormat);

  const baseName = useMemo(() => {
    const safeTitle = (idea || "export").trim();
    return safeTitle.replace(/[^a-z0-9-_]+/gi, "-").replace(/^-+|-+$/g, "") || "export";
  }, [idea]);

  const generateSingleWithApi = async () => {
    const { width, height } = getDimensionsForFormat(postFormat, platforms);
    
    const response = await fetch(`${API_BASE_URL}/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title: "Apercu image",
        prompt: idea,
        width,
        height,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || "Erreur API inconnue.");
    }

    const payload = await response.json();
    const html = String(payload.html || "").trim();
    const content = String(payload.content || idea || "Post genere par IA").trim();
    const hashtags = Array.isArray(payload.hashtags) ? payload.hashtags : [];
    if (!html) {
      throw new Error("L'API n'a pas renvoye de HTML.");
    }

    const pngUrl = `${API_BASE_URL}${payload.png_download_url}`;
    const htmlUrl = `${API_BASE_URL}${payload.html_download_url}`;

    const createdPost = await appClient.entities.Post.create({
      content,
      platforms,
      post_format: postFormat,
      is_carousel: false,
      carousel_slides: [],
      media_urls: [pngUrl],
      hashtags,
      status: "draft",
      scheduled_date: null,
      published_date: null,
      likes: 0,
      comments: 0,
      shares: 0,
    });

    queryClient.invalidateQueries({ queryKey: ["posts"] });
    onQueued?.(createdPost);

    setResult({
      mode: "single",
      note: payload.note,
      htmlUrl,
      pngUrl,
      slideUrls: [],
      zipUrl: null,
      slides: [],
    });

    await downloadFromApi(htmlUrl, `${baseName}.html`);
    await downloadFromApi(pngUrl, `${baseName}.png`);
  };

  const generateCarouselWithApi = async () => {
    const { width, height } = getDimensionsForFormat(postFormat, platforms);
    const platform = platforms?.[0] || "instagram";
    
    const response = await fetch(`${API_BASE_URL}/generate-carousel`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt: idea,
        slides_count: 5,
        brand_label: "Devaito Style",
        platform,
        width,
        height,
        wait_ms: 250,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || "Erreur API inconnue.");
    }

    const payload = await response.json();
    const slideUrls = Array.isArray(payload.slide_png_download_urls)
      ? payload.slide_png_download_urls.map((url) => `${API_BASE_URL}${url}`)
      : [];
    const htmlUrl = payload.html_download_url ? `${API_BASE_URL}${payload.html_download_url}` : "";
    const zipUrl = payload.zip_download_url ? `${API_BASE_URL}${payload.zip_download_url}` : "";
    const generatedSlides = Array.isArray(payload.slides) ? payload.slides : [];

    if (!slideUrls.length) {
      throw new Error("Aucune slide PNG n'a ete retournee par l'API.");
    }

    const carouselSlides = generatedSlides.map((slide, index) => ({
      title: slide?.title || `Slide ${index + 1}`,
      content: slide?.desc || "",
      image_url: slideUrls[index] || "",
    })).filter((slide) => slide.image_url);

    const content = carouselSlides
      .map((slide, index) => `${index + 1}. ${slide.title} - ${slide.content}`)
      .join("\n") || idea;

    const createdPost = await appClient.entities.Post.create({
      content,
      platforms,
      post_format: postFormat,
      is_carousel: true,
      carousel_slides: carouselSlides,
      media_urls: slideUrls,
      hashtags: [],
      status: "draft",
      scheduled_date: null,
      published_date: null,
      likes: 0,
      comments: 0,
      shares: 0,
    });

    queryClient.invalidateQueries({ queryKey: ["posts"] });
    onQueued?.(createdPost);

    setResult({
      mode: "carousel",
      note: payload.note,
      htmlUrl,
      pngUrl: null,
      slideUrls,
      zipUrl,
      slides: generatedSlides,
    });
  };

  const generateWithApi = async () => {
    if (!idea.trim()) {
      toast({ title: "Prompt manquant", description: "Decrivez le visuel a generer.", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      if (isCarousel) {
        await generateCarouselWithApi();
      } else {
        await generateSingleWithApi();
      }

      toast({
        title: "Generation terminee",
        description: isCarousel
          ? "Le carrousel est genere et ajoute en brouillon."
          : "Le post est genere, converti en PNG et ajoute en brouillon.",
      });
    } catch (error) {
      toast({
        title: "Erreur",
        description: error?.message || "Impossible de generer le contenu via l'API.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl rounded-2xl border border-border bg-card/70 p-3">
      <div className="grid gap-2 md:grid-cols-[1fr_auto] md:items-center">
        <input
          type="text"
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          placeholder="Décrire votre idée de post..."
          className="rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"
        />

        <button
          type="button"
          onClick={generateWithApi}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/20 disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {loading ? "Generation..." : isCarousel ? "Generer carrousel IA" : "Generer avec IA"}
        </button>
      </div>

      {result && (
        <div className="mt-4 rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 to-purple-500/5 p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-foreground">✨ Resultat generation</p>
              <p className="text-xs text-muted-foreground">{result.mode === "carousel" ? "Carrousel" : "Post image"} {result.note && `• ${result.note}`}</p>
            </div>
          </div>

          {result.mode === "carousel" && result.slideUrls?.length > 0 && (
            <div className="mb-4">
              <p className="mb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Aperçu des {result.slideUrls.length} slides</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {result.slideUrls.map((url, index) => (
                  <div 
                    key={url} 
                    className="group relative overflow-hidden rounded-xl border-2 border-primary/30 bg-card shadow-md transition-all hover:shadow-lg hover:border-primary/60"
                  >
                    <div className="aspect-square overflow-hidden bg-muted">
                      <img 
                        src={url} 
                        alt={`Slide ${index + 1}`} 
                        className="h-full w-full object-cover transition-transform group-hover:scale-105" 
                      />
                    </div>
                    <div className="absolute inset-0 rounded-[9px] ring-1 ring-inset ring-white/10" />
                    <p className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/50 to-transparent px-2 py-1 text-center text-[10px] font-bold text-white">
                      Slide {index + 1}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {result.zipUrl && (
              <button
                type="button"
                onClick={() => downloadFromApi(result.zipUrl, `${baseName}-carousel.zip`)}
                className="inline-flex items-center gap-1 rounded-lg border border-primary/50 bg-gradient-to-r from-primary/20 to-purple-500/20 px-3 py-2 text-xs font-semibold text-primary transition-all hover:border-primary hover:from-primary/30 hover:to-purple-500/30 hover:shadow-md"
              >
                📦 ZIP ({result.slideUrls?.length || 0} slides)
              </button>
            )}

            {result.htmlUrl && (
              <button
                type="button"
                onClick={() => downloadFromApi(result.htmlUrl, `${baseName}.html`)}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground transition-all hover:bg-muted hover:shadow-md"
              >
                🎨 HTML
              </button>
            )}

            {result.mode === "single" && result.pngUrl && (
              <button
                type="button"
                onClick={() => downloadFromApi(result.pngUrl, `${baseName}.png`)}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground transition-all hover:bg-muted hover:shadow-md"
              >
                🖼️ PNG
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
