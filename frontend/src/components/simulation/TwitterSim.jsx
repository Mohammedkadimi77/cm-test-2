import React, { useState } from "react";
import { Heart, MessageCircle, Repeat2, BarChart3, Share, MoreHorizontal } from "lucide-react";

export default function TwitterSim({ post }) {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(post.likes || 0);
  const [retweeted, setRetweeted] = useState(false);
  const postFormat = post.post_format || "standard";
  const mediaIsPortrait = postFormat === "reel" || postFormat === "story";

  const images = post.media_urls?.length ? post.media_urls : [];
  const slides = post.is_carousel ? post.carousel_slides?.filter(s => s.image_url) : [];
  const allImages = slides.length > 0 ? slides.map(s => s.image_url) : images;

  return (
    <div className="bg-white rounded-xl shadow-sm max-w-[550px] mx-auto font-inter border border-gray-200 overflow-hidden">
      <div className="p-4">
        {/* Header */}
        <div className="flex gap-3">
          <div className="w-10 h-10 rounded-full bg-gray-900 flex items-center justify-center text-white font-bold text-sm shrink-0">S</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-gray-900">SocialHub</span>
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-sky-500 text-[9px] text-white">✓</span>
              <span className="text-sm text-gray-500">@socialhub</span>
              <span className="text-sm text-gray-500">·</span>
              <span className="text-sm text-gray-500">1h</span>
              <MoreHorizontal className="w-4 h-4 text-gray-400 ml-auto" />
            </div>

            {/* Content */}
            <p className="text-[15px] text-gray-900 mt-1 whitespace-pre-wrap">{post.content}</p>
            {post.hashtags?.length > 0 && (
              <p className="text-[15px] text-blue-500 mt-1">{post.hashtags.join(" ")}</p>
            )}

            {/* Media grid */}
            {allImages.length > 0 && (
              <div className={`mt-3 rounded-2xl overflow-hidden grid gap-0.5 ${allImages.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
                {allImages.slice(0, 4).map((url, i) => (
                  <img
                    key={i}
                    src={url}
                    alt=""
                    className={[
                      "w-full object-cover",
                      allImages.length === 1
                        ? mediaIsPortrait
                          ? "max-h-[420px] aspect-[9/16]"
                          : "max-h-[300px]"
                        : "aspect-square",
                    ].join(" ")}
                  />
                ))}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between mt-3 max-w-[400px]">
              <button className="flex items-center gap-1 text-gray-500 hover:text-blue-500 group">
                <div className="p-2 rounded-full group-hover:bg-blue-50"><MessageCircle className="w-4 h-4" /></div>
                <span className="text-xs">{post.comments || 0}</span>
              </button>
              <button onClick={() => setRetweeted(!retweeted)} className={`flex items-center gap-1 group ${retweeted ? "text-green-500" : "text-gray-500 hover:text-green-500"}`}>
                <div className="p-2 rounded-full group-hover:bg-green-50"><Repeat2 className="w-4 h-4" /></div>
                <span className="text-xs">{(post.shares || 0) + (retweeted ? 1 : 0)}</span>
              </button>
              <button onClick={() => { setLiked(!liked); setLikeCount(prev => liked ? prev - 1 : prev + 1); }} className={`flex items-center gap-1 group ${liked ? "text-pink-500" : "text-gray-500 hover:text-pink-500"}`}>
                <div className="p-2 rounded-full group-hover:bg-pink-50"><Heart className={`w-4 h-4 ${liked ? "fill-pink-500" : ""}`} /></div>
                <span className="text-xs">{likeCount}</span>
              </button>
              <button className="flex items-center gap-1 text-gray-500 hover:text-blue-500 group">
                <div className="p-2 rounded-full group-hover:bg-blue-50"><BarChart3 className="w-4 h-4" /></div>
                <span className="text-xs">{Math.floor(Math.random() * 1000)}</span>
              </button>
              <button className="text-gray-500 hover:text-blue-500 p-2 rounded-full hover:bg-blue-50">
                <Share className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {postFormat !== "standard" && (
        <div className="px-4 pb-3 text-[11px] font-semibold text-slate-500">
          Format {postFormat.toUpperCase()} - contrainte visuelle appliquee
        </div>
      )}
    </div>
  );
}