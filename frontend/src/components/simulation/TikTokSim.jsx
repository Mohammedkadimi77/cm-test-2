import React, { useState } from "react";
import { Heart, MessageCircle, Share2, Bookmark, Music } from "lucide-react";
import { normalizeFormat } from "@/lib/post-constraints";

export default function TikTokSim({ post }) {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(post.likes || 0);

  const images = post.media_urls?.length ? post.media_urls : [];
  const slides = post.is_carousel ? post.carousel_slides?.filter(s => s.image_url) : [];
  const mainImage = slides[0]?.image_url || images[0];
  const postFormat = post.post_format || "standard";
  const normalizedFormat = normalizeFormat(postFormat);

  return (
    <div className="relative bg-black rounded-[28px] overflow-hidden max-w-[320px] mx-auto aspect-[9/16] font-inter border border-white/10 shadow-xl">
      {/* Background */}
      {mainImage ? (
        <img src={mainImage} alt="" className="absolute inset-0 w-full h-full object-cover" />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-b from-gray-800 to-black" />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/80" />

      {/* Right actions */}
      <div className="absolute right-3 bottom-32 flex flex-col items-center gap-5">
        <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur flex items-center justify-center text-white font-bold text-sm border-2 border-white">S</div>
        <button onClick={() => { setLiked(!liked); setLikeCount(prev => liked ? prev - 1 : prev + 1); }} className="flex flex-col items-center">
          <Heart className={`w-7 h-7 ${liked ? "fill-red-500 text-red-500" : "text-white"}`} />
          <span className="text-white text-xs mt-1">{likeCount}</span>
        </button>
        <div className="flex flex-col items-center">
          <MessageCircle className="w-7 h-7 text-white" />
          <span className="text-white text-xs mt-1">{post.comments || 0}</span>
        </div>
        <div className="flex flex-col items-center">
          <Bookmark className="w-7 h-7 text-white" />
          <span className="text-white text-xs mt-1">Save</span>
        </div>
        <div className="flex flex-col items-center">
          <Share2 className="w-7 h-7 text-white" />
          <span className="text-white text-xs mt-1">{post.shares || 0}</span>
        </div>
        <div className="w-8 h-8 rounded-full bg-gray-800 border-2 border-white animate-spin-slow flex items-center justify-center shadow-lg">
          <Music className="w-3 h-3 text-white" />
        </div>
      </div>

      {/* Bottom info */}
      <div className="absolute bottom-4 left-3 right-16">
        <p className="text-white font-bold text-sm">@socialhub</p>
        <p className="text-white text-xs mt-1 line-clamp-3">{post.content}</p>
        {post.hashtags?.length > 0 && (
          <p className="text-white/80 text-xs mt-1">{post.hashtags.slice(0, 3).join(" ")}</p>
        )}
        <div className="flex items-center gap-2 mt-2">
          <Music className="w-3 h-3 text-white" />
          <span className="text-white text-xs">Son original - socialhub</span>
        </div>
      </div>

      <div className="absolute top-3 left-3 rounded-full bg-black/40 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur">
        {normalizedFormat.toUpperCase()}
      </div>
    </div>
  );
}