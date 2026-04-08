import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import { appClient } from "@/api/appClient";
import PlatformBadge from "@/components/ui/PlatformBadge";
import PostForm from "@/components/post/PostForm";
import FacebookSim from "@/components/simulation/FacebookSim";
import InstagramSim from "@/components/simulation/InstagramSim";
import TwitterSim from "@/components/simulation/TwitterSim";
import LinkedInSim from "@/components/simulation/LinkedInSim";
import TikTokSim from "@/components/simulation/TikTokSim";
import { includesPlatform, normalizeFormat } from "@/lib/post-constraints";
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
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ["posts"],
    queryFn: () => appClient.entities.Post.list("-created_date", 200),
  });

  const visiblePosts = useMemo(
    () => posts.filter((post) => includesPlatform(post.platforms || [], activePlatform)),
    [posts, activePlatform],
  );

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
    if (!isInstagram) {
      return visiblePosts;
    }

    if (instagramTab === "reels") {
      return visiblePosts.filter((post) => normalizeFormat(post.post_format) === "reel");
    }

    return visiblePosts.filter((post) => normalizeFormat(post.post_format) !== "reel");
  }, [visiblePosts, isInstagram, instagramTab]);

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

              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                style={actionButtonStyle}
                className="rounded-xl border border-transparent"
              >
                <Plus className="h-4 w-4" />
                Ajouter un post
              </button>
            </div>
          </div>
        </div>

        {mode === "simulation" ? (
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm lg:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-foreground">Simulation des posts</h2>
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

            {isLoading ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <div key={i} className="h-56 animate-pulse rounded-xl bg-muted" />
                ))}
              </div>
            ) : simulationPosts.length === 0 ? (
              <div className="py-16 text-center">
                <p className="text-sm text-muted-foreground">
                  {isInstagram && instagramTab === "reels"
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
              <h3 className="text-lg font-bold text-foreground">Ajouter un post</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <PostForm onSuccess={() => setIsModalOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
