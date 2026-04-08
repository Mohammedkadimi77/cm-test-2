import React, { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Plus, Send, Sparkles, Trash2, X } from "lucide-react";
import { appClient } from "@/api/appClient";
import PlatformBadge from "@/components/ui/PlatformBadge";
import PostForm from "@/components/post/PostForm";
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
  const [selectedCreateFormat, setSelectedCreateFormat] = useState("");
  const [createFlowMode, setCreateFlowMode] = useState("post");
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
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
    () => posts.filter((post) => post.status === "draft" || !post.status),
    [posts],
  );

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
      toast({ title: "Post planifie", description: "Le post a ete envoye en planification." });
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
      toast({ title: "Post publie", description: "Le post a ete publie immediatement." });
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
      toast({ title: "Post supprime", description: "Le post a ete retire de la file d'attente." });
    } catch {
      toast({ title: "Erreur", description: "Impossible de supprimer ce post.", variant: "destructive" });
    } finally {
      setQueueLoading(post.id, false);
    }
  };

  const getFormatMeta = (post) => FORMAT_META[post.post_format || "standard"] || FORMAT_META.standard;

  return (
    <div className="min-h-screen bg-background p-4 lg:p-8">
      <div className="mx-auto max-w-[1300px] space-y-6">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm lg:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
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

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMode("calendar")}
                style={actionButtonStyle}
                className={`rounded-xl border border-transparent ${
                  mode === "calendar" ? "scale-[1.02]" : "opacity-80 hover:opacity-100"
                }`}
              >
                <CalendarDays className="h-4 w-4" />
                Calendrier
              </button>
            </div>
          </div>
        </div>

        {mode === "simulation" && (
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm lg:p-5">
            <div className="space-y-4 text-center">
              <div>
                <h3 className="text-sm font-bold text-foreground">1. Choisissez le type de post</h3>
                <p className="text-xs text-muted-foreground">Plateforme active: {activePlatform}</p>
              </div>

              <div className="flex flex-wrap justify-center gap-2">
                {platformCreateFormats.map((formatOption) => (
                  <button
                    key={formatOption.value}
                    type="button"
                    onClick={() => setSelectedCreateFormat(formatOption.value)}
                    className={[
                      "rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all",
                      selectedCreateFormat === formatOption.value
                        ? "border-primary bg-primary text-white shadow-sm"
                        : "border-border bg-muted/30 text-foreground hover:border-primary/50",
                    ].join(" ")}
                  >
                    {formatOption.label}
                  </button>
                ))}
              </div>

              {selectedCreateFormat && (
                <div className="mx-auto w-full max-w-xl rounded-xl border border-border bg-muted/20 p-3">
                  <p className="mb-2 text-sm font-semibold text-foreground">2. Choisissez le mode de création</p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCreateFlowMode("post");
                        setIsModalOpen(true);
                      }}
                      className="inline-flex items-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
                    >
                      <Plus className="h-4 w-4" />
                      Post unique
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setCreateFlowMode("strategy");
                        setIsModalOpen(true);
                      }}
                      className="inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 transition-colors hover:bg-amber-100"
                    >
                      <CalendarDays className="h-4 w-4" />
                      Strategie
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {mode === "simulation" ? (
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm lg:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-foreground">Simulation des posts</h2>
              <div className="flex flex-wrap items-center gap-2">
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

                      <div className="mb-4 rounded-xl border border-border bg-card p-3">
                        <div className={previewMode === "mobile" ? "mx-auto max-w-[390px]" : "w-full"}>
                          <div className={previewMode === "mobile" ? "rounded-[2rem] border-4 border-slate-800 bg-slate-100 p-3 shadow-lg" : "w-full"}>
                            {previewMode === "mobile" && <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-slate-800" />}
                            <div className={previewMode === "mobile" ? "mx-auto w-full" : "w-full"}>
                              {React.createElement(getPreviewComponentForPost(post), { post })}
                            </div>
                            {previewMode === "mobile" && <div className="mx-auto mt-3 h-1.5 w-24 rounded-full bg-slate-800" />}
                          </div>
                        </div>
                      </div>

                      <div className="mt-auto rounded-xl border border-border/80 bg-gradient-to-br from-card to-muted/30 p-3 shadow-sm">
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Actions du post
                        </p>

                        <div className="mb-2 grid grid-cols-1 gap-2 md:grid-cols-[1fr_auto]">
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

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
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
              <div className={previewMode === "mobile" ? "mx-auto max-w-[390px]" : "w-full"}>
                <div className={previewMode === "mobile" ? "rounded-[2rem] border-4 border-slate-800 bg-slate-100 p-3 shadow-lg" : "w-full"}>
                  {previewMode === "mobile" && <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-slate-800" />}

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
                      <div key={post.id} className={previewMode === "mobile" ? "mx-auto w-full" : "w-full"}>
                        <SimComponent post={post} />
                      </div>
                    ))}
                  </div>

                  {previewMode === "mobile" && <div className="mx-auto mt-3 h-1.5 w-24 rounded-full bg-slate-800" />}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm lg:p-6">
            <h2 className="mb-4 text-lg font-bold text-foreground">Calendrier des publications</h2>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <div className="mb-4 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                    className="rounded-lg border border-border p-2 hover:bg-muted"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <h3 className="text-sm font-bold capitalize text-foreground">
                    {format(currentMonth, "MMMM yyyy", { locale: fr })}
                  </h3>

                  <button
                    type="button"
                    onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                    className="rounded-lg border border-border p-2 hover:bg-muted"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="mb-2 grid grid-cols-7 gap-1">
                  {weekDays.map((day) => (
                    <div key={day} className="py-2 text-center text-xs font-semibold text-muted-foreground">
                      {day}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {calendarDays.map((day) => {
                    const key = format(day, "yyyy-MM-dd");
                    const dayPosts = postsByDay[key] || [];
                    const isSelected = isSameDay(day, selectedDate);
                    const isInMonth = isSameMonth(day, currentMonth);

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSelectedDate(day)}
                        className={[
                          "min-h-[72px] rounded-xl border p-2 text-left transition-all",
                          isSelected ? "border-primary bg-primary/10" : "border-border hover:bg-muted/60",
                          !isInMonth ? "opacity-35" : "opacity-100",
                        ].join(" ")}
                      >
                        <span className="text-xs font-semibold text-foreground">{format(day, "d")}</span>
                        {dayPosts.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {dayPosts.slice(0, 3).map((post, idx) => (
                              <span
                                key={`${post.id}-${idx}`}
                                className={[
                                  "h-2 w-2 rounded-full",
                                  post.status === "published"
                                    ? "bg-emerald-500"
                                    : post.status === "scheduled"
                                      ? "bg-amber-500"
                                      : "bg-slate-400",
                                ].join(" ")}
                              />
                            ))}
                            {dayPosts.length > 3 && (
                              <span className="text-[10px] font-semibold text-muted-foreground">+{dayPosts.length - 3}</span>
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-muted/30 p-4">
                <h4 className="mb-3 text-sm font-bold text-foreground">
                  {format(selectedDate, "EEEE d MMMM yyyy", { locale: fr })}
                </h4>

                {selectedPosts.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aucun post pour ce jour.</p>
                ) : (
                  <div className="space-y-3">
                    {selectedPosts.map((post) => {
                      const dateValue = post.scheduled_date || post.published_date || post.created_date;
                      return (
                        <div key={post.id} className="rounded-lg border border-border bg-card p-3">
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-foreground">
                              {format(new Date(dateValue), "HH:mm", { locale: fr })}
                            </span>
                            <div className="flex items-center gap-1">
                              <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                                {post.status || "published"}
                              </span>
                              <span
                                className={[
                                  "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                  getFormatMeta(post).className,
                                ].join(" ")}
                              >
                                {getFormatMeta(post).label}
                              </span>
                            </div>
                          </div>
                          <p className="line-clamp-2 text-xs text-foreground">{post.content}</p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-auto rounded-2xl border border-border bg-card p-4 shadow-2xl lg:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-foreground">
                {createFlowMode === "strategy" ? "Ajouter une strategie" : "Ajouter un post"}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <PostForm
              key={`${activePlatform}-${selectedCreateFormat}-${createFlowMode}`}
              initialPlatforms={[activePlatform]}
              lockPlatforms
              initialPostFormat={selectedCreateFormat || (platformCreateFormats[0]?.value || "image")}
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
          </div>
        </div>
      )}
    </div>
  );
}
