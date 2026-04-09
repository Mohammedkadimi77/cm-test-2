import React, { useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Film, Images, Send, Sparkles, Trash2, X } from "lucide-react";
import { appClient } from "@/api/appClient";
import PlatformBadge from "@/components/ui/PlatformBadge";
import PostForm from "@/components/post/PostForm";
import HtmlToPngTool from "@/components/post/HtmlToPngTool";
import CarouselExportButton from "@/components/post/CarouselExportButton";
import FacebookSim from "@/components/simulation/FacebookSim";
import InstagramSim from "@/components/simulation/InstagramSim";
import TwitterSim from "@/components/simulation/TwitterSim";
import LinkedInSim from "@/components/simulation/LinkedInSim";
import TikTokSim from "@/components/simulation/TikTokSim";
import { getAllowedFormats, getFormatConfig, includesPlatform, normalizeFormat } from "@/lib/post-constraints";
import { useToast } from "@/components/ui/use-toast";
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, startOfMonth, startOfWeek, subMonths } from "date-fns";
import { fr } from "date-fns/locale";

const ALL_PLATFORMS = ["facebook", "instagram", "x", "linkedin", "tiktok"];

const PLATFORM_COMPONENTS = {
  facebook: FacebookSim,
  instagram: InstagramSim,
  x: TwitterSim,
  linkedin: LinkedInSim,
  tiktok: TikTokSim,
};

const FORMAT_META = {
  standard: { label: "Standard", className: "bg-slate-100 text-slate-700" },
  image: { label: "Image", className: "bg-sky-100 text-sky-700" },
  video: { label: "Video", className: "bg-indigo-100 text-indigo-700" },
  text: { label: "Text", className: "bg-emerald-100 text-emerald-700" },
  thread: { label: "Thread", className: "bg-teal-100 text-teal-700" },
  article: { label: "Article", className: "bg-amber-100 text-amber-700" },
  pdf: { label: "PDF", className: "bg-amber-100 text-amber-700" },
  reel: { label: "Reel", className: "bg-pink-100 text-pink-700" },
  carousel: { label: "Carousel", className: "bg-violet-100 text-violet-700" },
  story: { label: "Story", className: "bg-amber-100 text-amber-700" },
  vertical_9_16: { label: "Reel", className: "bg-pink-100 text-pink-700" },
  portrait_4_5: { label: "Image", className: "bg-sky-100 text-sky-700" },
  square_1_1: { label: "Image", className: "bg-sky-100 text-sky-700" },
  instagram_carousel: { label: "Carousel", className: "bg-violet-100 text-violet-700" },
};

const actionButtonStyle = {
  background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
  color: "#fff",
  fontSize: ".72rem",
  fontWeight: 600,
  padding: ".55rem .8rem",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: ".4rem",
  cursor: "pointer",
  transition: "transform .2s ease, box-shadow .2s ease, background .2s ease",
  boxShadow: "0 2px 8px #6366f14d",
};

export default function Studio() {
  const [activePlatform, setActivePlatform] = useState("facebook");
  const [mode, setMode] = useState("simulation");
  const [previewMode, setPreviewMode] = useState("desktop");
  const [instagramTab, setInstagramTab] = useState("posts");
  const [statusFilter, setStatusFilter] = useState("published");
  const [queueScheduleValues, setQueueScheduleValues] = useState({});
  const [queueActionLoading, setQueueActionLoading] = useState({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDiscardConfirmOpen, setIsDiscardConfirmOpen] = useState(false);
  const [selectedCreateFormat, setSelectedCreateFormat] = useState("");
  const [createFlowMode, setCreateFlowMode] = useState("");
  const [pendingShortcut, setPendingShortcut] = useState(null);
  const [pickedMediaFile, setPickedMediaFile] = useState(null);
  const [pickedMediaNonce, setPickedMediaNonce] = useState(0);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const shortcutFileInputRef = useRef(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ["posts"],
    queryFn: () => appClient.entities.Post.list("-created_date", 200),
  });

  const visiblePosts = useMemo(
    () => posts.filter((post) => includesPlatform(post.platforms || [], activePlatform)),
    [posts, activePlatform],
  );

  const platformCreateFormats = useMemo(() => {
    return getAllowedFormats([activePlatform]).map((formatValue) => ({
      value: formatValue,
      label: getFormatConfig(formatValue).label,
    }));
  }, [activePlatform]);

  const createFormatShortcuts = useMemo(() => {
    const allowed = new Set(getAllowedFormats([activePlatform]));
    const shortcuts = [];

    const photoVideoValue = ["image", "video", "standard", "square_1_1", "portrait_4_5", "story"].find((value) => allowed.has(value));
    if (photoVideoValue) {
      shortcuts.push({
        id: "photo-video",
        label: "Photo/Video",
        value: photoVideoValue,
        icon: Images,
      });
    }

    const carouselValue = ["carousel", "instagram_carousel"].find((value) => allowed.has(value));
    if (carouselValue) {
      shortcuts.push({
        id: "carousel",
        label: "Carrousel",
        value: carouselValue,
        icon: CalendarDays,
      });
    }

    const reelValue = ["reel", "vertical_9_16"].find((value) => allowed.has(value));
    if (reelValue) {
      shortcuts.push({
        id: "reel",
        label: "Reel",
        value: reelValue,
        icon: Film,
      });
    }

    return shortcuts;
  }, [activePlatform]);

  const filteredPostsByStatus = useMemo(() => {
    return visiblePosts.filter((post) => {
      if (statusFilter === "published") {
        return post.status === "published";
      }
      if (statusFilter === "scheduled") {
        return post.status === "scheduled";
      }
      return post.status === "draft" || !post.status;
    });
  }, [visiblePosts, statusFilter]);

  const getPostDate = (post) => new Date(post.scheduled_date || post.published_date || post.created_date);

  const postsByDay = useMemo(() => {
    const map = {};
    posts.forEach((post) => {
      const key = format(getPostDate(post), "yyyy-MM-dd");
      if (!map[key]) {
        map[key] = [];
      }
      map[key].push(post);
    });
    return map;
  }, [posts]);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const calendarDays = eachDayOfInterval({ start: gridStart, end: gridEnd });
  const selectedDayKey = format(selectedDate, "yyyy-MM-dd");
  const selectedPosts = postsByDay[selectedDayKey] || [];
  const weekDays = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

  const SimComponent = PLATFORM_COMPONENTS[activePlatform];
  const isInstagram = activePlatform === "instagram";

  const simulationPosts = useMemo(() => {
    const sourcePosts = filteredPostsByStatus;

    if (!isInstagram) {
      return sourcePosts;
    }

    if (instagramTab === "reels") {
      return sourcePosts.filter((post) => normalizeFormat(post.post_format) === "reel");
    }

    return sourcePosts.filter((post) => normalizeFormat(post.post_format) !== "reel");
  }, [filteredPostsByStatus, isInstagram, instagramTab]);

  const queuePosts = useMemo(
    () => visiblePosts.filter((post) => post.status === "draft" || !post.status),
    [visiblePosts],
  );

  const isMobilePreview = previewMode === "mobile";

  const renderPreviewShell = (children) => {
    if (!isMobilePreview) {
      return <div className="w-full">{children}</div>;
    }

    return (
      <div className="mx-auto w-[450px] max-w-full">
        <div className="relative h-[850px] w-[450px] max-w-full rounded-[2.4rem] border-[7px] border-slate-900 bg-slate-900 p-2 shadow-[0_20px_50px_-22px_rgba(2,6,23,0.85)]">
          <div className="absolute left-1/2 top-1.5 h-5 w-30 -translate-x-1/2 rounded-b-2xl bg-slate-900" />
          <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-[1.95rem] bg-slate-50">
            <div className="flex items-center justify-between bg-slate-100 px-4 pb-1 pt-2 text-[10px] font-semibold text-slate-600">
              <span>9:41</span>
              <div className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                <span className="h-1.5 w-3.5 rounded-sm bg-slate-500" />
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-2">{children}</div>
            <div className="flex justify-center py-2">
              <div className="h-1.5 w-24 rounded-full bg-slate-300" />
            </div>
          </div>
        </div>
      </div>
    );
  };

  const getPreviewComponentForPost = (post) => {
    const primaryPlatform = Array.isArray(post.platforms) && post.platforms.length > 0
      ? post.platforms[0]
      : activePlatform;
    return PLATFORM_COMPONENTS[primaryPlatform] || SimComponent;
  };

  const setQueueLoading = (postId, value) => {
    setQueueActionLoading((prev) => ({ ...prev, [postId]: value }));
  };

  const handleQueueAIEdition = async (post) => {
    setQueueLoading(post.id, true);
    try {
      const result = await appClient.integrations.Core.InvokeLLM({
        prompt: `Tu es un expert en community management. Ameliore ce post pour les plateformes ${
          (post.platforms || []).join(", ") || "reseaux sociaux"
        }.

Post actuel:
${post.content || ""}

Retourne un JSON avec:
{
  "content": "post ameliore",
  "hashtags": ["#...", "#..."]
}`,
        response_json_schema: {
          type: "object",
          properties: {
            content: { type: "string" },
            hashtags: { type: "array", items: { type: "string" } },
          },
        },
      });

      const nextHashtags = Array.isArray(result?.hashtags)
        ? result.hashtags.map((tag) => (tag.startsWith("#") ? tag : `#${tag}`))
        : post.hashtags || [];

      await appClient.entities.Post.update(post.id, {
        content: (result?.content || post.content || "").trim(),
        hashtags: nextHashtags,
      });

      queryClient.invalidateQueries({ queryKey: ["posts"] });
      toast({ title: "Post modifie", description: "Le brouillon a ete ameliore avec l'IA." });
    } catch {
      toast({ title: "Erreur", description: "Impossible de modifier ce post avec l'IA.", variant: "destructive" });
    } finally {
      setQueueLoading(post.id, false);
    }
  };

  const handleQueueSchedule = async (post) => {
    const scheduled = queueScheduleValues[post.id];
    if (!scheduled) {
      toast({ title: "Date manquante", description: "Selectionnez une date avant de planifier.", variant: "destructive" });
      return;
    }

    const parsedDate = new Date(scheduled);
    if (Number.isNaN(parsedDate.getTime())) {
      toast({ title: "Date invalide", description: "La date choisie est invalide.", variant: "destructive" });
      return;
    }

    setQueueLoading(post.id, true);
    try {
      await appClient.entities.Post.update(post.id, {
        status: "scheduled",
        scheduled_date: parsedDate.toISOString(),
        published_date: null,
      });

      queryClient.invalidateQueries({ queryKey: ["posts"] });
      setQueueScheduleValues((prev) => {
        const next = { ...prev };
        delete next[post.id];
        return next;
      });
      toast({ title: "Post planifie", description: "Le post a ete planifie pour cette plateforme." });
    } catch {
      toast({ title: "Erreur", description: "Impossible de planifier ce post.", variant: "destructive" });
    } finally {
      setQueueLoading(post.id, false);
    }
  };

  const handleQueuePublishNow = async (post) => {
    setQueueLoading(post.id, true);
    try {
      await appClient.entities.Post.update(post.id, {
        status: "published",
        published_date: new Date().toISOString(),
        scheduled_date: null,
        likes: Math.floor(Math.random() * 500),
        comments: Math.floor(Math.random() * 50),
        shares: Math.floor(Math.random() * 30),
      });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      toast({ title: "Post publie", description: "Le post a ete publie pour cette plateforme." });
    } catch {
      toast({ title: "Erreur", description: "Impossible de publier ce post.", variant: "destructive" });
    } finally {
      setQueueLoading(post.id, false);
    }
  };

  const handleQueueDelete = async (post) => {
    setQueueLoading(post.id, true);
    try {
      await appClient.entities.Post.delete(post.id);
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      toast({ title: "Post supprime", description: "Le post a ete retire de la file d'attente de cette plateforme." });
    } catch {
      toast({ title: "Erreur", description: "Impossible de supprimer ce post.", variant: "destructive" });
    } finally {
      setQueueLoading(post.id, false);
    }
  };

  const getFormatMeta = (post) => FORMAT_META[post.post_format || "standard"] || FORMAT_META.standard;

  const triggerShortcutPicker = (formatShortcut) => {
    // Pour les carousels, rester sur la page principale (pas de popup)
    if (formatShortcut.value === "carousel" || formatShortcut.value === "instagram_carousel") {
      setCreateFlowMode("post");
      setSelectedCreateFormat(formatShortcut.value);
      setIsModalOpen(false);
      return;
    }

    // Pour les autres formats (photo, video, reel), demander la sélection d'un fichier
    setPendingShortcut(formatShortcut);
    if (shortcutFileInputRef.current) {
      shortcutFileInputRef.current.value = "";
      shortcutFileInputRef.current.click();
    }
  };

  const handleShortcutFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file || !pendingShortcut) {
      return;
    }

    setSelectedCreateFormat(pendingShortcut.value);
    setPickedMediaFile(file);
    setPickedMediaNonce((prev) => prev + 1);
    setIsModalOpen(true);
    setPendingShortcut(null);
    event.target.value = "";
  };

  const handleModalBackdropClick = (event) => {
    if (event.target !== event.currentTarget) {
      return;
    }

    setIsDiscardConfirmOpen(true);
  };

  const handleCancelDiscard = () => {
    setIsDiscardConfirmOpen(false);
  };

  const handleConfirmDiscard = () => {
    setIsDiscardConfirmOpen(false);
    setIsModalOpen(false);
  };

  return (
    <div className="relative min-h-screen bg-transparent p-4 lg:p-8">
      <div className="studio-wave-stage" aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-[1300px] space-y-10">
        <div className="mx-auto max-w-5xl px-1">
          <div className="flex flex-col items-center gap-4">
            <div className="flex flex-wrap items-center justify-center gap-2">
              {ALL_PLATFORMS.map((platform) => (
                <PlatformBadge
                  key={platform}
                  platform={platform}
                  size="lg"
                  selected={activePlatform === platform}
                  onClick={() => {
                    setActivePlatform(platform);
                    setMode("simulation");
                    setSelectedCreateFormat("");
                    if (platform === "instagram") {
                      setInstagramTab("posts");
                    }
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Section de creation guidee */}
        <div className="mx-auto max-w-5xl px-1">
          <div className="space-y-4 text-center">
            <div>
              <h3 className="text-sm font-bold text-foreground">Choisissez le mode de creation</h3>
              <p className="text-xs text-muted-foreground">Plateforme active: {activePlatform}</p>
            </div>

            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCreateFlowMode("post");
                  setSelectedCreateFormat("");
                }}
                className={[
                  "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors",
                  createFlowMode === "post"
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border bg-muted/30 text-foreground hover:border-primary/40",
                ].join(" ")}
              >
                Post unique
              </button>

              <button
                type="button"
                onClick={() => {
                  setCreateFlowMode("strategy");
                  setSelectedCreateFormat("");
                }}
                className={[
                  "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors",
                  createFlowMode === "strategy"
                    ? "border-amber-300 bg-amber-50 text-amber-700"
                    : "border-border bg-muted/30 text-foreground hover:border-amber-300",
                ].join(" ")}
              >
                Strategie
              </button>
            </div>

            {createFlowMode && (
              <div className="mx-auto w-full max-w-4xl space-y-3">
                <div className="rounded-2xl border border-border bg-card px-3 py-3 shadow-sm">
                  <input
                    ref={shortcutFileInputRef}
                    type="file"
                    accept={
                      pendingShortcut?.id === "reel"
                        ? "video/*"
                        : "image/*,video/*"
                    }
                    className="hidden"
                    onChange={handleShortcutFileChange}
                  />
                  <div className="flex items-center gap-3 rounded-xl bg-muted/50 px-3 py-2">
                    <div className="h-10 w-10 shrink-0 rounded-full bg-black" />
                    <input
                      type="text"
                      placeholder="Description de votre poste ..."
                      className="flex-1 rounded-full border border-border bg-muted px-4 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
                    />
                    <div className="flex items-center gap-2 pl-1">
                      {createFormatShortcuts.map((formatShortcut) => {
                        const Icon = formatShortcut.icon;
                        const isSelected = selectedCreateFormat === formatShortcut.value;
                        return (
                          <button
                            key={formatShortcut.id}
                            type="button"
                            onClick={() => triggerShortcutPicker(formatShortcut)}
                            className="group relative"
                          >
                            <span
                              className={[
                                "flex h-9 w-9 items-center justify-center rounded-lg border transition-all",
                                isSelected
                                  ? "border-primary bg-primary/10 text-primary"
                                  : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-primary",
                              ].join(" ")}
                            >
                              <Icon className="h-5 w-5" />
                            </span>
                            <span className="pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-md border border-border bg-card px-2 py-1 text-[10px] font-semibold text-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
                              {formatShortcut.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      const defaultFormat = createFormatShortcuts[0]?.value || platformCreateFormats[0]?.value || "image";
                      setCreateFlowMode("post");
                      setSelectedCreateFormat(defaultFormat);
                      setIsModalOpen(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-primary/35 bg-primary/10 px-4 py-2 text-xs font-semibold text-primary transition-all hover:bg-primary/20"
                  >
                    <Sparkles className="h-4 w-4" />
                    Generer avec AI
                  </button>
                </div>

                {createFormatShortcuts.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    Aucun format photo, carrousel ou reel disponible pour cette plateforme.
                  </p>
                )}

                {(selectedCreateFormat === "carousel" || selectedCreateFormat === "instagram_carousel") ? (
                  <CarouselExportButton
                    platforms={[activePlatform]}
                    postFormat={selectedCreateFormat}
                    onQueued={() => {
                      setIsModalOpen(false);
                      setMode("simulation");
                      setStatusFilter("queue");
                    }}
                  />
                ) : (
                  <HtmlToPngTool platforms={[activePlatform]} postFormat={selectedCreateFormat || (createFormatShortcuts[0]?.value || "image")} />
                )}
              </div>
            )}

            {!createFlowMode && (
              <p className="text-xs text-muted-foreground">Selectionnez un mode pour afficher les options de creation.</p>
            )}

          </div>
        </div>

        <div className="mx-auto max-w-6xl px-1">
            <div className="mb-4 flex items-center justify-center gap-3">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <div className="flex items-center gap-1 rounded-xl bg-muted p-1">
                  <button
                    type="button"
                    onClick={() => setStatusFilter("published")}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                      statusFilter === "published" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                    }`}
                  >
                    Publiés
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter("scheduled")}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                      statusFilter === "scheduled" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                    }`}
                  >
                    Planifiés
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter("queue")}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                      statusFilter === "queue" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                    }`}
                  >
                    File d'attente
                  </button>
                </div>

                <div className="flex items-center gap-1 rounded-xl bg-muted p-1">
                <button
                  type="button"
                  onClick={() => setPreviewMode("desktop")}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                    previewMode === "desktop" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("mobile")}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                    previewMode === "mobile" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  Mobile
                </button>
                </div>
              </div>
            </div>

            {isLoading ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <div key={i} className="h-56 animate-pulse rounded-xl bg-muted" />
                ))}
              </div>
            ) : statusFilter === "queue" ? (
              queuePosts.length === 0 ? (
                <div className="py-16 text-center">
                  <p className="text-sm text-muted-foreground">
                    Aucun post en file d'attente.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {queuePosts.map((post) => (
                    <div key={post.id} className="flex flex-col rounded-xl border border-border bg-muted/20 p-4">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-muted-foreground">Brouillon en attente</span>
                        <span
                          className={[
                            "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                            getFormatMeta(post).className,
                          ].join(" ")}
                        >
                          {getFormatMeta(post).label}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
                        <div className="rounded-xl border border-border bg-card p-3">
                          {renderPreviewShell(
                            React.createElement(getPreviewComponentForPost(post), { post }),
                          )}
                        </div>

                        <div className="rounded-xl border border-border/80 bg-gradient-to-br from-card to-muted/30 p-3 shadow-sm xl:sticky xl:top-4">
                          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            Actions du post
                          </p>

                          <div className="mb-2 flex flex-wrap items-center gap-2">
                            <input
                              type="datetime-local"
                              value={queueScheduleValues[post.id] || ""}
                              onChange={(e) =>
                                setQueueScheduleValues((prev) => ({
                                  ...prev,
                                  [post.id]: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground"
                            />
                            <button
                              type="button"
                              onClick={() => handleQueueSchedule(post)}
                              disabled={Boolean(queueActionLoading[post.id])}
                              className="inline-flex items-center justify-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary transition-all hover:bg-primary/20 disabled:opacity-60"
                            >
                              <Clock className="h-4 w-4" />
                              Planifier
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleQueueAIEdition(post)}
                              disabled={Boolean(queueActionLoading[post.id])}
                              className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground transition-all hover:bg-muted disabled:opacity-60"
                            >
                              <Sparkles className="h-4 w-4 text-primary" />
                              {queueActionLoading[post.id] ? "Edition IA..." : "Editer IA"}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleQueuePublishNow(post)}
                              disabled={Boolean(queueActionLoading[post.id])}
                              className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition-all hover:bg-emerald-100 disabled:opacity-60"
                            >
                              <Send className="h-4 w-4" />
                              Publier
                            </button>

                            <button
                              type="button"
                              onClick={() => handleQueueDelete(post)}
                              disabled={Boolean(queueActionLoading[post.id])}
                              className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition-all hover:bg-red-100 disabled:opacity-60"
                            >
                              <Trash2 className="h-4 w-4" />
                              Supprimer
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : simulationPosts.length === 0 ? (
              <div className="py-16 text-center">
                <p className="text-sm text-muted-foreground">
                  {statusFilter === "published"
                    ? "Aucun post publié pour cette plateforme."
                    : statusFilter === "scheduled"
                      ? "Aucun post planifié pour cette plateforme."
                      : isInstagram && instagramTab === "reels"
                    ? "Aucun reel Instagram. Ajoutez un post avec le format Reel."
                    : "Aucun post pour cette plateforme. Cliquez sur Ajouter un post."}
                </p>
              </div>
            ) : (
              renderPreviewShell(
                <>
                  {isInstagram && (
                    <div className="mb-4 flex items-center gap-2 rounded-xl border border-border bg-muted/40 p-1 w-fit">
                      <button
                        type="button"
                        onClick={() => setInstagramTab("posts")}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                          instagramTab === "posts" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                        }`}
                      >
                        Posts
                      </button>
                      <button
                        type="button"
                        onClick={() => setInstagramTab("reels")}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                          instagramTab === "reels" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                        }`}
                      >
                        Reels
                      </button>
                    </div>
                  )}

                  <div className={isInstagram && previewMode === "desktop" ? "grid grid-cols-1 gap-4 xl:grid-cols-3" : "space-y-6"}>
                    {simulationPosts.map((post) => (
                      <div key={post.id} className="w-full">
                        <SimComponent post={post} />
                      </div>
                    ))}
                  </div>
                </>,
              )
            )}
        </div>
      </div>

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={handleModalBackdropClick}
        >
          <div className="max-h-[92vh] w-full max-w-3xl overflow-auto rounded-2xl border border-border bg-card p-4 shadow-2xl lg:p-6">
            <div className="mb-4 flex items-center justify-between">
             
              <button
                type="button"
                onClick={() => setIsDiscardConfirmOpen(true)}
                className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            {(selectedCreateFormat === "carousel" || selectedCreateFormat === "instagram_carousel") ? (
              <CarouselExportButton
                platforms={[activePlatform]}
                postFormat={selectedCreateFormat}
                onQueued={() => {
                  setIsModalOpen(false);
                  setMode("simulation");
                  setStatusFilter("queue");
                }}
              />
            ) : (
              <PostForm
                key={`${activePlatform}-${selectedCreateFormat}-${createFlowMode}-${pickedMediaNonce}`}
                initialPlatforms={[activePlatform]}
                lockPlatforms
                initialPostFormat={selectedCreateFormat || (createFormatShortcuts[0]?.value || platformCreateFormats[0]?.value || "image")}
                initialMediaFile={pickedMediaFile}
                hideFormatSelector
                initialStrategyMode={createFlowMode === "strategy"}
                lockStrategyMode
                hideStrategySelector
                onSuccess={() => {
                  setIsModalOpen(false);
                  setMode("simulation");
                  setStatusFilter("queue");
                }}
              />
            )}
          </div>
        </div>
      )}

      {isDiscardConfirmOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4"
          onClick={handleCancelDiscard}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border bg-card p-5 text-center shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h4 className="text-base font-semibold text-foreground">Confirmer la fermeture</h4>
            <p className="mt-2 text-sm text-muted-foreground">
              Le post en cours de creation sera supprime. Voulez-vous vraiment fermer la popup ?
            </p>
            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleCancelDiscard}
                className="rounded-lg border border-border bg-muted px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-muted/80"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmDiscard}
                className="rounded-lg border border-primary/40 bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:brightness-105"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
