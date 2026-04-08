import React, { useEffect, useState } from "react";
import { appClient } from "@/api/appClient";
import { useQueryClient } from "@tanstack/react-query";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { FileText, Send, Clock, Upload, X, Sparkles } from "lucide-react";
import PlatformBadge from "@/components/ui/PlatformBadge";
import GradientButton from "@/components/ui/GradientButton";
import AIGenerator from "./AIGenerator";
import CarouselCreator from "./CarouselCreator";
import { motion } from "framer-motion";
import { useToast } from "@/components/ui/use-toast";
import { getAllowedFormats, getFormatConfig, getPostConstraints, isCarouselFormat } from "@/lib/post-constraints";

const ALL_PLATFORMS = ["facebook", "instagram", "x", "linkedin", "tiktok"];

export default function PostForm({ onSuccess }) {
  const [content, setContent] = useState("");
  const [platforms, setPlatforms] = useState(["facebook"]);
  const [postFormat, setPostFormat] = useState(() => getAllowedFormats(["facebook"])[0] || "image");
  const [carouselSlides, setCarouselSlides] = useState([]);
  const [mediaUrls, setMediaUrls] = useState([]);
  const [hashtags, setHashtags] = useState("");
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledDate, setScheduledDate] = useState("");
  const [isStrategyMode, setIsStrategyMode] = useState(false);
  const [strategyStartDate, setStrategyStartDate] = useState("");
  const [strategyEndDate, setStrategyEndDate] = useState("");
  const [strategyPostCount, setStrategyPostCount] = useState(6);
  const [strategyUseAI, setStrategyUseAI] = useState(false);
  const [strategyAIPrompt, setStrategyAIPrompt] = useState("");
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const constraints = getPostConstraints(platforms, postFormat);
  const allowedFormats = getAllowedFormats(platforms);
  const formatOptions = allowedFormats.map((formatValue) => ({
    value: formatValue,
    label: getFormatConfig(formatValue).label,
  }));

  useEffect(() => {
    if (allowedFormats.length > 0 && !allowedFormats.includes(postFormat)) {
      setPostFormat(allowedFormats[0]);
    }
  }, [allowedFormats, postFormat]);

  const togglePlatform = (p) => {
    setPlatforms(prev => prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p]);
  };

  const handleImageUpload = async (file) => {
    const { file_url } = await appClient.integrations.Core.UploadFile({ file });
    setMediaUrls(prev => [...prev, file_url]);
  };

  const isPdfFormat = postFormat === "pdf";

  const getFileName = (url) => {
    const fileName = url.split("/").pop() || url;
    return fileName.split("?")[0];
  };

  const handleAIGenerated = (result) => {
    setContent(result.content || "");
    if (result.hashtags) setHashtags(result.hashtags.join(" "));
  };

  const buildStrategyDates = (startRaw, endRaw, count) => {
    const DAY_MS = 24 * 60 * 60 * 1000;
    const start = new Date(startRaw);
    const end = new Date(endRaw);
    const now = new Date();

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start >= end || start <= now) {
      return null;
    }

    const startDay = new Date(start);
    startDay.setHours(0, 0, 0, 0);

    const endDay = new Date(end);
    endDay.setHours(0, 0, 0, 0);

    const totalDays = Math.floor((endDay.getTime() - startDay.getTime()) / DAY_MS) + 1;
    if (totalDays < count) {
      return null;
    }

    const pickDayOffsets = Array.from({ length: count }, (_, idx) => {
      if (count === 1) {
        return 0;
      }
      return Math.floor((idx * (totalDays - 1)) / (count - 1));
    });

    return pickDayOffsets.map((dayOffset) => {
      const date = new Date(startDay);
      date.setDate(startDay.getDate() + dayOffset);
      date.setHours(start.getHours(), start.getMinutes(), 0, 0);
      return date.toISOString();
    });
  };

  const normalizeHashtags = (value) =>
    value
      .split(/\s+/)
      .filter(Boolean)
      .map((tag) => (tag.startsWith("#") ? tag : `#${tag}`));

  const generateStrategyPostsWithAI = async (count) => {
    const idea = strategyAIPrompt.trim() || content.trim();
    if (!idea) {
      throw new Error("Ajoutez un sujet pour générer une stratégie IA.");
    }

    const result = await appClient.integrations.Core.InvokeLLM({
      prompt: `Tu es un expert en community management. Génère une série de ${count} posts différents pour ${platforms.join(", ")}.

Sujet: ${idea}
Format souhaité: ${postFormat}

Chaque post doit inclure:
- content: texte du post
- hashtags: 4 à 8 hashtags pertinents

Réponds strictement en JSON avec ce format:
{
  "posts": [
    { "content": "...", "hashtags": ["#...", "#..."] }
  ]
}`,
      response_json_schema: {
        type: "object",
        properties: {
          posts: {
            type: "array",
            items: {
              type: "object",
              properties: {
                content: { type: "string" },
                hashtags: { type: "array", items: { type: "string" } },
              },
            },
          },
        },
      },
    });

    const aiPosts = Array.isArray(result?.posts)
      ? result.posts
      : result?.content
        ? [{ content: result.content, hashtags: result.hashtags || [] }]
        : [];

    const fallbackHashtags = normalizeHashtags(hashtags);

    return Array.from({ length: count }, (_, idx) => {
      const aiItem = aiPosts[idx] || aiPosts[aiPosts.length - 1] || null;
      if (!aiItem) {
        return {
          content: `${idea}\n\nPost ${idx + 1}/${count}`,
          hashtags: fallbackHashtags,
        };
      }

      return {
        content: (aiItem.content || `${idea}\n\nPost ${idx + 1}/${count}`).trim(),
        hashtags: Array.isArray(aiItem.hashtags)
          ? aiItem.hashtags.map((tag) => (tag.startsWith("#") ? tag : `#${tag}`))
          : fallbackHashtags,
      };
    });
  };

  const createStrategyPosts = async () => {
    if (!strategyUseAI && !content.trim()) {
      toast({ title: "Erreur", description: "Ajoutez du contenu et sélectionnez au moins une plateforme", variant: "destructive" });
      return;
    }

    if (platforms.length === 0) {
      toast({ title: "Erreur", description: "Sélectionnez au moins une plateforme", variant: "destructive" });
      return;
    }

    if (!strategyStartDate || !strategyEndDate) {
      toast({
        title: "Période manquante",
        description: "Sélectionnez une date de début et une date de fin pour la stratégie.",
        variant: "destructive",
      });
      return;
    }

    if (!strategyUseAI && content.trim().length > constraints.maxContentLength) {
      toast({
        title: "Contenu trop long",
        description: `La limite est de ${constraints.maxContentLength} caractères pour ce format/ces plateformes.`,
        variant: "destructive",
      });
      return;
    }

    const carouselMediaCount = carouselSlides.filter((slide) => slide.image_url).length;
    const mediaCount = isCarouselFormat(postFormat) ? carouselMediaCount : mediaUrls.length;

    if (isCarouselFormat(postFormat) && carouselMediaCount > 10) {
      toast({
        title: "Carousel trop long",
        description: "Un carousel peut contenir au maximum 10 slides.",
        variant: "destructive",
      });
      return;
    }

    if (mediaCount < constraints.minMedia) {
      toast({
        title: "Média requis",
        description: "Ajoutez un média conforme au format sélectionné.",
        variant: "destructive",
      });
      return;
    }

    if (constraints.maxMedia > 0 && mediaCount > constraints.maxMedia) {
      toast({
        title: "Trop de médias",
        description: `Ce format accepte au maximum ${constraints.maxMedia} média(s).`,
        variant: "destructive",
      });
      return;
    }

    if (strategyPostCount < 2 || strategyPostCount > 60) {
      toast({
        title: "Nombre de posts invalide",
        description: "Choisissez un nombre entre 2 et 60.",
        variant: "destructive",
      });
      return;
    }

    const strategyDates = buildStrategyDates(strategyStartDate, strategyEndDate, strategyPostCount);
    if (!strategyDates) {
      toast({
        title: "Période invalide",
        description: "Utilisez une période dans les prochains jours avec au moins 1 jour distinct par post.",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const isCarousel = isCarouselFormat(postFormat);
      const normalizedHashtags = normalizeHashtags(hashtags);
      const generatedPosts = strategyUseAI
        ? await generateStrategyPostsWithAI(strategyDates.length)
        : strategyDates.map((_, idx) => ({
            content: `${content.trim()}\n\nSérie ${idx + 1}/${strategyDates.length}`,
            hashtags: normalizedHashtags,
          }));

      for (let idx = 0; idx < strategyDates.length; idx += 1) {
        const strategyPost = generatedPosts[idx];
        const finalContent = (strategyPost.content || "").trim();
        if (!finalContent) {
          continue;
        }

        await appClient.entities.Post.create({
          content: finalContent,
          platforms,
          post_format: postFormat,
          is_carousel: isCarousel,
          carousel_slides: isCarousel ? carouselSlides : [],
          media_urls: mediaUrls,
          hashtags: Array.isArray(strategyPost.hashtags) ? strategyPost.hashtags : normalizedHashtags,
          status: "scheduled",
          scheduled_date: strategyDates[idx],
          published_date: null,
          likes: 0,
          comments: 0,
          shares: 0,
        });
      }

      queryClient.invalidateQueries({ queryKey: ["posts"] });
      toast({
        title: "Stratégie créée",
        description: `${strategyDates.length} posts ont été planifiés automatiquement.`,
      });

      setContent("");
      setPlatforms(["facebook"]);
      setPostFormat(getAllowedFormats(["facebook"])[0] || "image");
      setCarouselSlides([]);
      setMediaUrls([]);
      setHashtags("");
      setIsScheduled(false);
      setScheduledDate("");
      setIsStrategyMode(false);
      setStrategyStartDate("");
      setStrategyEndDate("");
      setStrategyPostCount(6);
      setStrategyUseAI(false);
      setStrategyAIPrompt("");
      onSuccess?.();
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (status) => {
    if (isStrategyMode && status !== "draft") {
      await createStrategyPosts();
      return;
    }

    if (status === "draft") {
      if (platforms.length === 0) {
        toast({ title: "Erreur", description: "Sélectionnez au moins une plateforme", variant: "destructive" });
        return;
      }

      setSaving(true);
      try {
        const isCarousel = isCarouselFormat(postFormat);
        await appClient.entities.Post.create({
          content: content.trim() || "(Brouillon en attente)",
          platforms,
          post_format: postFormat,
          is_carousel: isCarousel,
          carousel_slides: isCarousel ? carouselSlides : [],
          media_urls: mediaUrls,
          hashtags: hashtags.split(/\s+/).filter(Boolean).map((t) => (t.startsWith("#") ? t : `#${t}`)),
          status: "draft",
          scheduled_date: null,
          published_date: null,
          likes: 0,
          comments: 0,
          shares: 0,
        });
        queryClient.invalidateQueries({ queryKey: ["posts"] });
        toast({ title: "Ajouté à la file d'attente", description: "Le brouillon est prêt à être édité ou planifié." });

        setContent("");
        setPlatforms(["facebook"]);
        setPostFormat(getAllowedFormats(["facebook"])[0] || "image");
        setCarouselSlides([]);
        setMediaUrls([]);
        setHashtags("");
        setIsScheduled(false);
        setScheduledDate("");
        onSuccess?.();
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!content.trim() || platforms.length === 0) {
      toast({ title: "Erreur", description: "Ajoutez du contenu et sélectionnez au moins une plateforme", variant: "destructive" });
      return;
    }

    if (content.trim().length > constraints.maxContentLength) {
      toast({
        title: "Contenu trop long",
        description: `La limite est de ${constraints.maxContentLength} caractères pour ce format/ces plateformes.`,
        variant: "destructive",
      });
      return;
    }

    const carouselMediaCount = carouselSlides.filter((slide) => slide.image_url).length;
    const mediaCount = isCarouselFormat(postFormat) ? carouselMediaCount : mediaUrls.length;

    if (isCarouselFormat(postFormat) && carouselMediaCount > 10) {
      toast({
        title: "Carousel trop long",
        description: "Un carousel peut contenir au maximum 10 slides.",
        variant: "destructive",
      });
      return;
    }

    if (mediaCount < constraints.minMedia) {
      toast({
        title: "Média requis",
        description: "Ajoutez un média conforme au format sélectionné.",
        variant: "destructive",
      });
      return;
    }

    if (constraints.maxMedia > 0 && mediaCount > constraints.maxMedia) {
      toast({
        title: "Trop de médias",
        description: `Ce format accepte au maximum ${constraints.maxMedia} média(s).`,
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    const isCarousel = isCarouselFormat(postFormat);
    const postData = {
      content,
      platforms,
      post_format: postFormat,
      is_carousel: isCarousel,
      carousel_slides: isCarousel ? carouselSlides : [],
      media_urls: mediaUrls,
      hashtags: hashtags.split(/\s+/).filter(Boolean).map(t => t.startsWith("#") ? t : `#${t}`),
      status,
      scheduled_date: status === "scheduled" ? scheduledDate : null,
      published_date: status === "published" ? new Date().toISOString() : null,
      likes: status === "published" ? Math.floor(Math.random() * 500) : 0,
      comments: status === "published" ? Math.floor(Math.random() * 50) : 0,
      shares: status === "published" ? Math.floor(Math.random() * 30) : 0,
    };
    await appClient.entities.Post.create(postData);
    queryClient.invalidateQueries({ queryKey: ["posts"] });
    toast({ title: "Succès!", description: status === "published" ? "Post publié avec succès" : status === "scheduled" ? "Post planifié" : "Brouillon sauvegardé" });
    // Reset
    setContent(""); setPlatforms(["facebook"]); setPostFormat(getAllowedFormats(["facebook"])[0] || "image");
    setCarouselSlides([]); setMediaUrls([]); setHashtags("");
    setIsScheduled(false); setScheduledDate("");
    setSaving(false);
    onSuccess?.();
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Platforms */}
      <div>
        <Label className="text-sm font-semibold text-foreground mb-3 block">Plateformes</Label>
        <p className="mb-2 text-[11px] text-muted-foreground">
          Vous pouvez en sélectionner plusieurs. Le post sera publié sur tous les réseaux choisis en même temps.
        </p>
        <div className="flex flex-wrap gap-2">
          {ALL_PLATFORMS.map(p => (
            <PlatformBadge key={p} platform={p} selected={platforms.includes(p)} onClick={() => togglePlatform(p)} />
          ))}
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">
          Réseaux sélectionnés: {platforms.length > 0 ? platforms.join(", ") : "aucun"}
        </p>

        <div className="mt-4">
          <Label className="text-sm font-semibold text-foreground mb-2 block">Format du post</Label>
          <p className="mb-2 text-[11px] text-muted-foreground">
            Formats disponibles selon la plateforme sélectionnée.
          </p>
          <div className="flex flex-wrap gap-2">
            {formatOptions.map((formatOption) => (
              <button
                key={formatOption.value}
                type="button"
                onClick={() => setPostFormat(formatOption.value)}
                className={[
                  "rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all",
                  postFormat === formatOption.value
                    ? "border-primary bg-primary text-white shadow-sm"
                    : "border-border bg-card text-foreground hover:border-primary/50",
                ].join(" ")}
              >
                {formatOption.label}
              </button>
            ))}
            {formatOptions.length === 0 && (
              <span className="text-xs text-muted-foreground">Aucun format disponible pour cette sélection.</span>
            )}
          </div>
          {postFormat && (
            <div className="mt-3 rounded-xl border border-border bg-muted/40 p-3 text-xs text-foreground">
              <p><span className="font-semibold">Dimensions :</span> {getFormatConfig(postFormat).dimensions}</p>
              <p className="mt-1"><span className="font-semibold">Ratio :</span> {getFormatConfig(postFormat).ratio}</p>
              <p className="mt-1"><span className="font-semibold">Usage :</span> {getFormatConfig(postFormat).usage}</p>
            </div>
          )}
        </div>
      </div>

      {/* AI Generator */}
      <AIGenerator onGenerated={handleAIGenerated} platforms={platforms} />

      {/* Content */}
      <div>
        <Label className="text-sm font-semibold text-foreground mb-2 block">Contenu du post</Label>
        <Textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Écrivez votre post ici..."
          className="min-h-[140px] bg-card border-border resize-none text-sm"
        />
        <div className="flex justify-between mt-1">
          <span className="text-xs text-muted-foreground">{content.length} / {constraints.maxContentLength} caractères</span>
          {content.length > constraints.maxContentLength && (
            <span className="text-xs text-destructive">⚠️ Dépasse la limite autorisée</span>
          )}
        </div>
      </div>

      {/* Hashtags */}
      <div>
        <Label className="text-sm font-semibold text-foreground mb-2 block">Hashtags</Label>
        <Input
          value={hashtags}
          onChange={(e) => setHashtags(e.target.value)}
          placeholder="#marketing #socialmedia #growth"
          className="bg-card border-border"
        />
        <p className="mt-1 text-[11px] text-muted-foreground">
          Conseil: utilisez des hashtags courts et précis. {constraints.needsPortrait ? "Le format sélectionné exige une image verticale." : ""}
        </p>
      </div>

      {isCarouselFormat(postFormat) && <CarouselCreator slides={carouselSlides} onSlidesChange={setCarouselSlides} />}

      {/* Media upload (non-carousel) */}
      {!isCarouselFormat(postFormat) && constraints.maxMedia > 0 && (
        <div>
          <Label className="text-sm font-semibold text-foreground mb-2 block">Médias</Label>
          <div className="flex flex-wrap gap-3">
            {mediaUrls.map((url, i) => (
              <div key={i} className="relative h-28 w-28 rounded-xl overflow-hidden group border border-border bg-muted/40">
                {isPdfFormat ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-amber-50 px-2 text-center">
                    <FileText className="h-8 w-8 text-amber-600" />
                    <span className="text-[10px] font-semibold text-amber-800 line-clamp-2 break-all">
                      {getFileName(url)}
                    </span>
                  </div>
                ) : (
                  <img src={url} alt="Media importe" className="w-full h-full object-contain" />
                )}
                <button
                  onClick={() => setMediaUrls(prev => prev.filter((_, idx) => idx !== i))}
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3 text-white" />
                </button>
              </div>
            ))}
            <label className="h-28 w-28 rounded-xl border-2 border-dashed border-primary/30 flex items-center justify-center cursor-pointer hover:bg-primary/5 transition-all">
              <Upload className="w-5 h-5 text-primary" />
              <input
                type="file"
                accept={isPdfFormat ? "application/pdf" : "image/*,video/*"}
                className="hidden"
                onChange={(e) => e.target.files[0] && handleImageUpload(e.target.files[0])}
              />
            </label>
          </div>
        </div>
      )}

      {!isCarouselFormat(postFormat) && constraints.maxMedia === 0 && (
        <div className="rounded-xl border border-border bg-muted/40 p-3 text-xs text-foreground">
          <p className="font-semibold">Format sans média</p>
          <p className="mt-1 text-muted-foreground">
            Ce format est destiné au texte seul. Vous pouvez publier un article LinkedIn sans image ni vidéo.
          </p>
        </div>
      )}

      {/* Schedule */}
      <button
        type="button"
        onClick={() => setIsStrategyMode((prev) => !prev)}
        className="flex w-full items-center gap-3 rounded-xl border border-border bg-muted/50 p-4 text-left transition-colors hover:bg-muted/70"
      >
        <Clock className="w-5 h-5 text-primary" />
        <div className="flex-1">
          <Label className="text-sm font-semibold">Créer une stratégie</Label>
          <p className="text-xs text-muted-foreground">Planifiez plusieurs posts sur une durée choisie</p>
        </div>
        <div onClick={(e) => e.stopPropagation()}>
          <Switch checked={isStrategyMode} onCheckedChange={setIsStrategyMode} />
        </div>
      </button>

      {isStrategyMode && (
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-muted/30 p-4 md:grid-cols-3">
          <div>
            <Label className="mb-1 block text-xs font-semibold text-foreground">Début</Label>
            <Input
              type="datetime-local"
              value={strategyStartDate}
              onChange={(e) => setStrategyStartDate(e.target.value)}
              className="bg-card border-border"
            />
          </div>
          <div>
            <Label className="mb-1 block text-xs font-semibold text-foreground">Fin</Label>
            <Input
              type="datetime-local"
              value={strategyEndDate}
              onChange={(e) => setStrategyEndDate(e.target.value)}
              className="bg-card border-border"
            />
          </div>
          <div>
            <Label className="mb-1 block text-xs font-semibold text-foreground">Nombre de posts</Label>
            <Input
              type="number"
              min={2}
              max={60}
              value={strategyPostCount}
              onChange={(e) => setStrategyPostCount(Number(e.target.value) || 2)}
              className="bg-card border-border"
            />
          </div>

          <div className="md:col-span-3 rounded-lg border border-border bg-card/70 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <Label className="text-xs font-semibold text-foreground">Générer automatiquement avec l'IA</Label>
              </div>
              <Switch checked={strategyUseAI} onCheckedChange={setStrategyUseAI} />
            </div>
            {strategyUseAI && (
              <div className="space-y-2">
                <Textarea
                  value={strategyAIPrompt}
                  onChange={(e) => setStrategyAIPrompt(e.target.value)}
                  placeholder="Décrivez le thème de votre stratégie (ex: lancement produit sur 2 semaines)"
                  className="min-h-[84px] bg-card border-border resize-none text-sm"
                />
                <p className="text-[11px] text-muted-foreground">
                  L'IA génère automatiquement {strategyPostCount} posts différents et les planifie sur des jours distincts.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsScheduled((prev) => !prev)}
        className="flex w-full items-center gap-3 rounded-xl border border-border bg-muted/50 p-4 text-left transition-colors hover:bg-muted/70"
        disabled={isStrategyMode}
      >
        <Clock className="w-5 h-5 text-primary" />
        <div className="flex-1">
          <Label className="text-sm font-semibold">Planifier la publication</Label>
          <p className="text-xs text-muted-foreground">
            {isStrategyMode ? "Désactivé car le mode stratégie est actif" : "Choisissez une date et heure"}
          </p>
        </div>
        <div onClick={(e) => e.stopPropagation()}>
          <Switch checked={isScheduled} onCheckedChange={setIsScheduled} />
        </div>
      </button>

      {isScheduled && (
        <Input
          type="datetime-local"
          value={scheduledDate}
          onChange={(e) => setScheduledDate(e.target.value)}
          className="bg-card border-border"
        />
      )}

      {/* Actions */}
      <div className="flex flex-wrap gap-3 pt-2">
        <GradientButton
          onClick={() => handleSubmit(isScheduled ? "scheduled" : "published")}
          disabled={saving}
        >
          {saving ? (
            <span className="animate-pulse">Traitement...</span>
          ) : isStrategyMode ? (
            <><Clock className="w-4 h-4" /> Créer la stratégie</>
          ) : isScheduled ? (
            <><Clock className="w-4 h-4" /> Planifier</>
          ) : (
            <><Send className="w-4 h-4" /> {platforms.length > 1 ? `Publier sur ${platforms.length} plateformes` : "Publier maintenant"}</>
          )}
        </GradientButton>
        <GradientButton variant="secondary" onClick={() => handleSubmit("draft")} disabled={saving}>
          Ajouter a la file d'attente
        </GradientButton>
      </div>
    </motion.div>
  );
}