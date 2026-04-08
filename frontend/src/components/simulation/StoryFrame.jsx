import React from "react";
import { Send, X } from "lucide-react";

export default function StoryFrame({
  platformLabel,
  username = "socialhub",
  location,
  post,
  accent = "#1877F2",
  children,
}) {
  return (
    <div className="mx-auto h-[850px] w-[450px] max-w-full overflow-hidden rounded-[28px] border border-black/10 bg-black text-white shadow-2xl">
      <div className="relative flex h-full flex-col bg-black">
        <div className="absolute inset-0">{children}</div>

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/92" />

        <div className="relative z-20 px-4 pt-3">
          <div className="flex gap-1.5">
            <span className="h-1 flex-1 rounded-full bg-white/90" />
            <span className="h-1 flex-1 rounded-full bg-white/45" />
            <span className="h-1 flex-1 rounded-full bg-white/25" />
          </div>

          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-white/12 text-sm font-bold backdrop-blur-sm" style={{ boxShadow: `0 0 0 2px ${accent}` }}>
                S
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold leading-none">{username}</p>
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-white text-[9px] font-bold" style={{ color: accent }}>
                    ✓
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-white/70">
                  {platformLabel}
                  {location ? ` · ${location}` : ""}
                </p>
              </div>
            </div>

            <button type="button" className="rounded-full bg-black/25 p-2 text-white/90 backdrop-blur-sm">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="relative z-10 mt-auto px-4 pb-4 pt-24">
          <div className="rounded-[22px] border border-white/12 bg-black/18 p-4 backdrop-blur-xl">
            <p className="text-sm font-semibold leading-5">{post.content}</p>
            {post.hashtags?.length > 0 && (
              <p className="mt-2 text-xs text-white/80">{post.hashtags.slice(0, 4).join(" ")}</p>
            )}

            <div className="mt-4 flex items-center justify-between gap-3">
              <div className="flex flex-1 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-3 text-sm text-white/70 backdrop-blur-sm">
                <span className="flex-1">Envoyer un message...</span>
                <Send className="h-4 w-4" />
              </div>
              <button type="button" className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/10 backdrop-blur-sm">
                <Send className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] text-white/65">
            <span>Story ephemere</span>
            <span>{platformLabel}</span>
          </div>
        </div>
      </div>
    </div>
  );
}