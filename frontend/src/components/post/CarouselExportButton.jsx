import React, { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { appClient } from "@/api/appClient";
import { useToast } from "@/components/ui/use-toast";

const DEFAULT_EXPORT_PAYLOAD = {
  source: "template.html",
  output: "exports/template_slides",
  selector: ".s",
  width: 1080,
  height: 1350,
  prefix: "template_",
  quiet: true,
};

export default function CarouselExportButton({ platforms = ["facebook"], postFormat = "carousel", onQueued }) {
  const [loading, setLoading] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [slidesCount, setSlidesCount] = useState(5);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleExport = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/export-carousel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...DEFAULT_EXPORT_PAYLOAD,
          slides_count: slidesCount,
          prompt,
        }),
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || "Impossible de lancer l'export du carousel.");
      }

      const pngUrls = Array.isArray(payload.pngUrls) ? payload.pngUrls : [];
      if (!pngUrls.length) {
        throw new Error("Aucune image PNG n'a ete generee.");
      }

      const selectedCount = Math.max(1, Math.min(Number(slidesCount) || 1, pngUrls.length));
      const selectedPngUrls = pngUrls.slice(0, selectedCount);

      const carouselSlides = selectedPngUrls.map((url, index) => ({
        title: `Slide ${index + 1}`,
        content: prompt.trim(),
        image_url: url,
      }));

      const createdPost = await appClient.entities.Post.create({
        content: prompt.trim() || carouselSlides.map((slide, index) => `${index + 1}. ${slide.title}`).join("\n"),
        platforms,
        post_format: postFormat,
        is_carousel: true,
        carousel_slides: carouselSlides,
        media_urls: selectedPngUrls,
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

      toast({
        title: "Carousel prêt",
        description: `${selectedPngUrls.length} slide(s) ajoutée(s) à la file d'attente.`,
      });
    } catch (error) {
      toast({
        title: "Génération impossible",
        description: error?.message || "Le script Python n'a pas pu etre lance.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-4 rounded-2xl border border-border bg-card/90 p-4 shadow-sm">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full space-y-2 sm:max-w-[70%]">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Carousel</p>
          <h3 className="text-sm font-semibold text-foreground">Generer le carousel et l'ajouter a la file d'attente</h3>
          <div className="grid gap-2 sm:grid-cols-[1fr_120px]">
            <input
              type="text"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="Décrire votre idée de post..."
              className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-primary"
            />
            <input
              type="number"
              min={1}
              max={10}
              value={slidesCount}
              onChange={(event) => {
                const value = Number(event.target.value);
                setSlidesCount(Number.isNaN(value) ? 1 : Math.max(1, Math.min(10, value)));
              }}
              className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-primary"
              title="Nombre d'images"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={handleExport}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition-all hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {loading ? "Generation..." : "Generer carrousel"}
        </button>
      </div>
    </div>
  );
}