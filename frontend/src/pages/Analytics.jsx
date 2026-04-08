import React from "react";
import { appClient } from "@/api/appClient";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { TrendingUp, Heart, MessageCircle, Share2, BarChart3 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { getPlatformConfig } from "@/components/ui/PlatformBadge";

const COLORS = ["#6366f1", "#ec4899", "#1f2937", "#1d4ed8", "#06b6d4"];

export default function Analytics() {
  const { data: posts = [] } = useQuery({
    queryKey: ["posts"],
    queryFn: () => appClient.entities.Post.list("-created_date", 200),
  });

  const published = posts.filter(p => p.status === "published");
  const totalLikes = published.reduce((s, p) => s + (p.likes || 0), 0);
  const totalComments = published.reduce((s, p) => s + (p.comments || 0), 0);
  const totalShares = published.reduce((s, p) => s + (p.shares || 0), 0);

  // Platform distribution
  const platformCounts = {};
  published.forEach(p => p.platforms?.forEach(pl => { platformCounts[pl] = (platformCounts[pl] || 0) + 1; }));
  const platformData = Object.entries(platformCounts).map(([name, value]) => ({
    name: getPlatformConfig(name).label,
    value,
  }));

  // Engagement by platform
  const platformEngagement = {};
  published.forEach(p => p.platforms?.forEach(pl => {
    if (!platformEngagement[pl]) platformEngagement[pl] = { likes: 0, comments: 0, shares: 0 };
    platformEngagement[pl].likes += (p.likes || 0);
    platformEngagement[pl].comments += (p.comments || 0);
    platformEngagement[pl].shares += (p.shares || 0);
  }));
  const engagementData = Object.entries(platformEngagement).map(([key, val]) => ({
    name: getPlatformConfig(key).label,
    likes: val.likes,
    comments: val.comments,
    shares: val.shares,
  }));

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
          <TrendingUp className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
          <p className="text-sm text-muted-foreground">Performance de vos publications</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: BarChart3, label: "Publications", value: published.length, color: "from-primary to-accent" },
          { icon: Heart, label: "J'aime", value: totalLikes, color: "from-pink-400 to-rose-500" },
          { icon: MessageCircle, label: "Commentaires", value: totalComments, color: "from-blue-400 to-cyan-500" },
          { icon: Share2, label: "Partages", value: totalShares, color: "from-emerald-400 to-teal-500" },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="bg-card rounded-2xl p-5 border border-border"
          >
            <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center mb-3`}>
              <stat.icon className="w-4 h-4 text-white" />
            </div>
            <p className="text-2xl font-bold text-foreground">{stat.value}</p>
            <p className="text-sm text-muted-foreground">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Engagement chart */}
        <div className="bg-card rounded-2xl border border-border p-5">
          <h3 className="font-bold text-foreground mb-4">Engagement par plateforme</h3>
          {engagementData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={engagementData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="likes" fill="#6366f1" radius={[4, 4, 0, 0]} name="J'aime" />
                <Bar dataKey="comments" fill="#8b5cf6" radius={[4, 4, 0, 0]} name="Commentaires" />
                <Bar dataKey="shares" fill="#a78bfa" radius={[4, 4, 0, 0]} name="Partages" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-muted-foreground text-center py-12">Aucune donnée disponible</p>
          )}
        </div>

        {/* Platform distribution */}
        <div className="bg-card rounded-2xl border border-border p-5">
          <h3 className="font-bold text-foreground mb-4">Distribution par plateforme</h3>
          {platformData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={platformData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {platformData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-muted-foreground text-center py-12">Aucune donnée disponible</p>
          )}
        </div>
      </div>
    </div>
  );
}