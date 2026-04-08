import React, { useState } from "react";
import { appClient } from "@/api/appClient";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, Monitor, Smartphone } from "lucide-react";
import PlatformBadge from "@/components/ui/PlatformBadge";
import FacebookSim from "@/components/simulation/FacebookSim";
import InstagramSim from "@/components/simulation/InstagramSim";
import TwitterSim from "@/components/simulation/TwitterSim";
import LinkedInSim from "@/components/simulation/LinkedInSim";
import TikTokSim from "@/components/simulation/TikTokSim";
import { includesPlatform, normalizeFormat } from "@/lib/post-constraints";

const ALL_PLATFORMS = ["facebook", "instagram", "x", "linkedin", "tiktok"];

const SimComponent = {
  facebook: FacebookSim,
  instagram: InstagramSim,
  x: TwitterSim,
  linkedin: LinkedInSim,
  tiktok: TikTokSim,
};

export default function Simulation() {
  const [activePlatform, setActivePlatform] = useState("facebook");
  const [viewMode, setViewMode] = useState("desktop");
  const [instagramTab, setInstagramTab] = useState("posts");

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ["posts"],
    queryFn: () => appClient.entities.Post.list("-created_date", 50),
  });

  const filteredPosts = posts.filter(p =>
    p.status === "published" && includesPlatform(p.platforms || [], activePlatform)
  );

  const simulationPosts =
    activePlatform !== "instagram"
      ? filteredPosts
      : instagramTab === "reels"
        ? filteredPosts.filter((post) => normalizeFormat(post.post_format) === "reel")
        : filteredPosts.filter((post) => normalizeFormat(post.post_format) !== "reel");

  const Comp = SimComponent[activePlatform];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center">
            <Eye className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Simulation</h1>
            <p className="text-sm text-muted-foreground">Prévisualisez vos posts comme sur chaque plateforme</p>
          </div>
        </div>

        {/* View mode toggle */}
        <div className="flex items-center gap-1 bg-muted rounded-xl p-1">
          <button
            onClick={() => setViewMode("desktop")}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
              viewMode === "desktop" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            <Monitor className="w-4 h-4" /> Desktop
          </button>
          <button
            onClick={() => setViewMode("mobile")}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
              viewMode === "mobile" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            <Smartphone className="w-4 h-4" /> Mobile
          </button>
        </div>
      </div>

      {/* Platform buttons */}
      <div className="flex flex-wrap gap-2">
        {ALL_PLATFORMS.map(p => (
          <PlatformBadge
            key={p}
            platform={p}
            size="lg"
            selected={activePlatform === p}
            onClick={() => {
              setActivePlatform(p);
              if (p === "instagram") {
                setInstagramTab("posts");
              }
            }}
          />
        ))}
      </div>

      {activePlatform === "instagram" && (
        <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/40 p-1 w-fit">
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

      {/* Simulation area */}
      <div className={`flex justify-center ${viewMode === "mobile" ? "max-w-[380px] mx-auto" : ""}`}>
        <div className={`w-full ${viewMode === "mobile" ? "border-4 border-gray-800 rounded-[2rem] p-3 bg-gray-100" : ""}`}>
          {viewMode === "mobile" && (
            <div className="w-20 h-1 bg-gray-800 rounded-full mx-auto mb-3" />
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={activePlatform}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {isLoading ? (
                <div className="space-y-4">
                  {[1,2].map(i => <div key={i} className="h-60 rounded-xl bg-muted animate-pulse" />)}
                </div>
              ) : simulationPosts.length === 0 ? (
                <div className="text-center py-16 bg-card rounded-2xl border border-border">
                  <Eye className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-muted-foreground">
                    {activePlatform === "instagram" && instagramTab === "reels"
                      ? "Aucun reel Instagram pour le moment"
                      : "Aucun post publié sur cette plateforme"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">Créez et publiez un post pour voir la simulation</p>
                </div>
              ) : (
                <div className={
                  activePlatform === "instagram" && viewMode === "desktop"
                    ? "grid grid-cols-3 gap-4"
                    : "space-y-6"
                }>
                  {simulationPosts.map(post => (
                    <div key={post.id}>
                      <Comp post={post} />
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {viewMode === "mobile" && (
            <div className="w-28 h-1 bg-gray-800 rounded-full mx-auto mt-3" />
          )}
        </div>
      </div>
    </div>
  );
}