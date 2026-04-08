import React from "react";
import { appClient } from "@/api/appClient";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { PenSquare, Calendar, Eye, TrendingUp, Clock, Send, FileText, Users } from "lucide-react";
import { getPlatformConfig } from "@/components/ui/PlatformBadge";
import GradientButton from "@/components/ui/GradientButton";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

const StatCard = ({ icon: Icon, label, value, color, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
    className="bg-card rounded-2xl p-5 border border-border shadow-sm hover:shadow-md transition-all"
  >
    <div className="flex items-center justify-between mb-3">
      <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
    </div>
    <p className="text-2xl font-bold text-foreground">{value}</p>
    <p className="text-sm text-muted-foreground mt-1">{label}</p>
  </motion.div>
);

export default function Dashboard() {
  const { data: posts = [], isLoading } = useQuery({
    queryKey: ["posts"],
    queryFn: () => appClient.entities.Post.list("-created_date", 100),
  });

  const published = posts.filter(p => p.status === "published");
  const scheduled = posts.filter(p => p.status === "scheduled");
  const drafts = posts.filter(p => p.status === "draft");
  const totalEngagement = published.reduce((sum, p) => sum + (p.likes || 0) + (p.comments || 0) + (p.shares || 0), 0);

  const recentPosts = posts.slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Vue d'ensemble de vos réseaux sociaux</p>
        </div>
        <Link to="/create">
          <GradientButton>
            <PenSquare className="w-4 h-4" />
            Nouveau Post
          </GradientButton>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Send} label="Posts publiés" value={published.length} color="bg-gradient-to-br from-primary to-accent" delay={0} />
        <StatCard icon={Clock} label="Posts planifiés" value={scheduled.length} color="bg-gradient-to-br from-amber-400 to-orange-500" delay={0.05} />
        <StatCard icon={FileText} label="Brouillons" value={drafts.length} color="bg-gradient-to-br from-gray-400 to-gray-500" delay={0.1} />
        <StatCard icon={TrendingUp} label="Engagement total" value={totalEngagement} color="bg-gradient-to-br from-emerald-400 to-teal-500" delay={0.15} />
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { to: "/create", icon: PenSquare, label: "Créer un Post", desc: "Publiez sur plusieurs plateformes", color: "from-primary to-accent" },
          { to: "/calendar", icon: Calendar, label: "Calendrier", desc: "Voir les posts planifiés", color: "from-amber-400 to-orange-500" },
          { to: "/simulation", icon: Eye, label: "Simulation", desc: "Prévisualiser vos posts", color: "from-emerald-400 to-teal-500" },
        ].map((action, i) => (
          <Link key={action.to} to={action.to}>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.05 }}
              className="p-5 rounded-2xl bg-card border border-border hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all group cursor-pointer"
            >
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${action.color} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                <action.icon className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-semibold text-foreground">{action.label}</h3>
              <p className="text-sm text-muted-foreground mt-1">{action.desc}</p>
            </motion.div>
          </Link>
        ))}
      </div>

      {/* Recent posts */}
      <div>
        <h2 className="text-lg font-bold text-foreground mb-4">Posts récents</h2>
        {isLoading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />)}
          </div>
        ) : recentPosts.length === 0 ? (
          <div className="text-center py-12 bg-card rounded-2xl border border-border">
            <PenSquare className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">Aucun post encore. Créez votre premier post!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {recentPosts.map((post, i) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-4 p-4 bg-card rounded-xl border border-border hover:border-primary/20 transition-all"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground truncate">{post.content}</p>
                  <div className="flex items-center gap-2 mt-2">
                    {post.platforms?.map(p => {
                      const config = getPlatformConfig(p);
                      return (
                        <span key={p} className="inline-flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-white p-1 ring-1 ring-black/10 shadow-sm" title={config.label}>
                          <img src={config.image} alt={config.label} className="h-4 w-4 object-contain" />
                        </span>
                      );
                    })}
                    <span className="text-xs text-muted-foreground">
                      {post.created_date && format(new Date(post.created_date), "d MMM yyyy", { locale: fr })}
                    </span>
                  </div>
                </div>
                <Badge className={`shrink-0 text-xs ${
                  post.status === "published" ? "bg-emerald-100 text-emerald-700" :
                  post.status === "scheduled" ? "bg-amber-100 text-amber-700" :
                  "bg-gray-100 text-gray-600"
                }`}>
                  {post.status === "published" ? "Publié" : post.status === "scheduled" ? "Planifié" : "Brouillon"}
                </Badge>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}