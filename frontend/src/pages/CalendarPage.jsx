import React, { useState, useMemo } from "react";
import { appClient } from "@/api/appClient";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, X } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isSameMonth, addMonths, subMonths, getDay, startOfWeek, endOfWeek } from "date-fns";
import { fr } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { getPlatformConfig } from "@/components/ui/PlatformBadge";

export default function CalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ["posts"],
    queryFn: () => appClient.entities.Post.list("-created_date", 200),
  });

  const getPostDate = (post) => {
    if (post.status === "scheduled" && post.scheduled_date) return new Date(post.scheduled_date);
    if (post.published_date) return new Date(post.published_date);
    return new Date(post.created_date);
  };

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const calendarDays = eachDayOfInterval({ start: calStart, end: calEnd });

  const postsOnDay = useMemo(() => {
    const map = {};
    posts.forEach(post => {
      const date = getPostDate(post);
      const key = format(date, "yyyy-MM-dd");
      if (!map[key]) map[key] = [];
      map[key].push(post);
    });
    return map;
  }, [posts]);

  const selectedPosts = selectedDate ? (postsOnDay[format(selectedDate, "yyyy-MM-dd")] || []) : [];

  const weekDays = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
          <CalendarIcon className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Calendrier</h1>
          <p className="text-sm text-muted-foreground">Visualisez tous vos posts planifiés et publiés</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <div className="lg:col-span-2 bg-card rounded-2xl border border-border p-5 shadow-sm">
          {/* Month nav */}
          <div className="flex items-center justify-between mb-5">
            <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="p-2 rounded-xl hover:bg-muted transition-all">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-foreground capitalize">
              {format(currentMonth, "MMMM yyyy", { locale: fr })}
            </h2>
            <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-2 rounded-xl hover:bg-muted transition-all">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Week headers */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {weekDays.map(d => (
              <div key={d} className="text-center text-xs font-semibold text-muted-foreground py-2">{d}</div>
            ))}
          </div>

          {/* Days */}
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((day) => {
              const key = format(day, "yyyy-MM-dd");
              const dayPosts = postsOnDay[key] || [];
              const isToday = isSameDay(day, new Date());
              const isSelected = selectedDate && isSameDay(day, selectedDate);
              const isCurrentMonth = isSameMonth(day, currentMonth);

              return (
                <button
                  key={key}
                  onClick={() => setSelectedDate(day)}
                  className={`
                    relative p-2 rounded-xl text-sm min-h-[70px] lg:min-h-[80px] transition-all text-left flex flex-col
                    ${!isCurrentMonth ? "opacity-30" : ""}
                    ${isSelected ? "bg-primary/10 border-2 border-primary" : "hover:bg-muted border-2 border-transparent"}
                    ${isToday && !isSelected ? "border-2 border-primary/30" : ""}
                  `}
                >
                  <span className={`text-xs font-semibold ${isToday ? "text-primary" : "text-foreground"}`}>
                    {format(day, "d")}
                  </span>
                  {dayPosts.length > 0 && (
                    <div className="flex flex-wrap gap-0.5 mt-1">
                      {dayPosts.slice(0, 3).map((p, i) => (
                        <div
                          key={i}
                          className={`w-2 h-2 rounded-full ${
                            p.status === "published" ? "bg-emerald-500" :
                            p.status === "scheduled" ? "bg-amber-500" : "bg-gray-400"
                          }`}
                        />
                      ))}
                      {dayPosts.length > 3 && <span className="text-[10px] text-muted-foreground">+{dayPosts.length - 3}</span>}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Publié</div>
            <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Planifié</div>
            <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-gray-400" /> Brouillon</div>
          </div>
        </div>

        {/* Day detail */}
        <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
          <AnimatePresence mode="wait">
            {selectedDate ? (
              <motion.div key={format(selectedDate, "yyyy-MM-dd")} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-foreground capitalize">
                    {format(selectedDate, "EEEE d MMMM", { locale: fr })}
                  </h3>
                  <button onClick={() => setSelectedDate(null)} className="p-1 rounded-lg hover:bg-muted">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {selectedPosts.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">Aucun post ce jour</p>
                ) : (
                  <div className="space-y-3">
                    {selectedPosts.map((post) => (
                      <div key={post.id} className="p-3 rounded-xl bg-muted/50 border border-border">
                        <div className="flex items-center gap-2 mb-2">
                          {post.platforms?.map(p => {
                            const config = getPlatformConfig(p);
                            return (
                              <span key={p} className="inline-flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-white p-1 ring-1 ring-black/10 shadow-sm" title={config.label}>
                                <img src={config.image} alt={config.label} className="h-4 w-4 object-contain" />
                              </span>
                            );
                          })}
                          <Badge className={`ml-auto text-[10px] ${
                            post.status === "published" ? "bg-emerald-100 text-emerald-700" :
                            post.status === "scheduled" ? "bg-amber-100 text-amber-700" :
                            "bg-gray-100 text-gray-600"
                          }`}>
                            {post.status === "published" ? "Publié" : post.status === "scheduled" ? "Planifié" : "Brouillon"}
                          </Badge>
                        </div>
                        <p className="text-xs text-foreground line-clamp-3">{post.content}</p>
                        {post.hashtags?.length > 0 && (
                          <p className="text-[10px] text-primary mt-1 truncate">{post.hashtags.join(" ")}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12">
                <CalendarIcon className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">Sélectionnez un jour pour voir les posts</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}