import React, { useState } from "react";
import { Heart, MessageCircle, Send, Bookmark, MoreHorizontal, ChevronLeft, ChevronRight } from "lucide-react";
import { normalizeFormat } from "@/lib/post-constraints";
import StoryFrame from "./StoryFrame";

export default function InstagramSim({ post }) {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(post.likes || 0);
  const [saved, setSaved] = useState(false);
  const [carouselIdx, setCarouselIdx] = useState(0);
  const postFormat = post.post_format || "instagram_post";
  const normalizedFormat = normalizeFormat(postFormat);
  const isReel = normalizedFormat === "reel";
  const isStory = normalizedFormat === "story";
  const isCarousel = normalizedFormat === "carousel";

  const slides = post.is_carousel ? post.carousel_slides : [];
  const images = post.media_urls?.length ? post.media_urls : [];

  if (isStory) {
    const storyMedia = slides[0]?.image_url || images[0];

    return (
      <StoryFrame platformLabel="Instagram Story" username="socialhub" location="Paris, France" post={post} accent="#E1306C">
        {storyMedia ? (
          <img src={storyMedia} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-pink-500 via-purple-600 to-orange-400">
            <div className="text-center">
              <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-full border border-white/30 bg-white/15 text-3xl backdrop-blur-sm">
                📸
              </div>
              <p className="text-sm font-semibold">Story Instagram</p>
            </div>
          </div>
        )}
      </StoryFrame>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm max-w-[470px] mx-auto font-inter border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 p-3">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-500 via-purple-500 to-orange-400 p-[2px]">
          <div className="w-full h-full rounded-full bg-white flex items-center justify-center text-xs font-bold text-gray-900">S</div>
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-1">
            <p className="text-sm font-semibold text-gray-900">socialhub</p>
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-sky-500 text-[9px] text-white">✓</span>
          </div>
          <p className="text-[11px] text-gray-400">Paris, France</p>
        </div>
        <MoreHorizontal className="w-5 h-5 text-gray-900" />
      </div>

      {/* Media */}
      <div className={[
        "relative bg-gradient-to-br from-gray-100 to-gray-200 overflow-hidden group",
        isReel || isStory ? "aspect-[9/16]" : "aspect-square",
      ].join(" ")}>
        {isCarousel && slides.length > 0 ? (
          <>
            {slides[carouselIdx]?.image_url ? (
              <img src={slides[carouselIdx].image_url} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-400 bg-gradient-to-br from-gray-100 to-gray-200">📷</div>
            )}
            {/* Cadre élégant autour de l'image */}
            <div className="absolute inset-0 pointer-events-none ring-1 ring-inset ring-gray-300/50" />
            {slides.length > 1 && (
              <>
                <button onClick={() => setCarouselIdx(Math.max(0, carouselIdx - 1))} disabled={carouselIdx === 0} className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/85 flex items-center justify-center disabled:opacity-0 hover:bg-white shadow-md transition-all">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button onClick={() => setCarouselIdx(Math.min(slides.length - 1, carouselIdx + 1))} disabled={carouselIdx === slides.length - 1} className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/85 flex items-center justify-center disabled:opacity-0 hover:bg-white shadow-md transition-all">
                  <ChevronRight className="w-4 h-4" />
                </button>
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1 px-2 py-1 bg-black/30 rounded-full backdrop-blur-sm">
                  {slides.map((_, i) => <div key={i} className={`w-1.5 h-1.5 rounded-full transition-all ${i === carouselIdx ? "bg-blue-400 w-3" : "bg-white/60"}`} />)}
                </div>
                <div className="absolute top-3 right-3 bg-black/50 px-2 py-1 rounded-full text-[11px] font-semibold text-white backdrop-blur-sm">
                  {carouselIdx + 1}/{slides.length}
                </div>
              </>
            )}
          </>
        ) : images.length > 0 ? (
          <>
            <img src={images[0]} alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 pointer-events-none ring-1 ring-inset ring-gray-300/50" />
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-100 to-pink-100">
            <span className="text-4xl">📷</span>
          </div>
        )}
      </div>

      {(isReel || isStory) && (
        <div className="px-3 py-2 text-[11px] font-semibold text-pink-600 bg-pink-50 border-t border-pink-100">
          {isReel ? "Format Reel - plein ecran vertical" : "Format Story - plein ecran vertical"}
        </div>
      )}

      {/* Actions */}
      <div className="p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-4">
            <button onClick={() => { setLiked(!liked); setLikeCount(prev => liked ? prev - 1 : prev + 1); }}>
              <Heart className={`w-6 h-6 ${liked ? "fill-red-500 text-red-500" : "text-gray-900"}`} />
            </button>
            <MessageCircle className="w-6 h-6 text-gray-900" />
            <Send className="w-6 h-6 text-gray-900" />
          </div>
          <button onClick={() => setSaved(!saved)}>
            <Bookmark className={`w-6 h-6 ${saved ? "fill-gray-900 text-gray-900" : "text-gray-900"}`} />
          </button>
        </div>
        <p className="text-sm font-semibold text-gray-900 mb-1">{likeCount} J'aime</p>
        <p className="text-sm text-gray-900">
          <span className="font-semibold">socialhub</span>{" "}
          {post.content}
        </p>
        {post.hashtags?.length > 0 && (
          <p className="text-sm text-blue-800 mt-1">{post.hashtags.join(" ")}</p>
        )}
        <p className="text-xs text-gray-400 mt-2">
          Voir les {post.comments || 0} commentaires
        </p>
      </div>
    </div>
  );
}