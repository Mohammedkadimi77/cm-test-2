import React, { useState } from "react";
import { ThumbsUp, MessageCircle, Share2, Globe, MoreHorizontal, ChevronLeft, ChevronRight } from "lucide-react";
import { normalizeFormat } from "@/lib/post-constraints";
import StoryFrame from "./StoryFrame";

export default function FacebookSim({ post }) {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(post.likes || 0);
  const [carouselIdx, setCarouselIdx] = useState(0);
  const postFormat = post.post_format || "standard";
  const normalizedFormat = normalizeFormat(postFormat);
  const isPortraitFormat = normalizedFormat === "reel" || normalizedFormat === "story";

  const handleLike = () => {
    setLiked(!liked);
    setLikeCount(prev => liked ? prev - 1 : prev + 1);
  };

  const slides = post.is_carousel ? post.carousel_slides : [];
  const images = post.media_urls?.length ? post.media_urls : [];

  if (normalizedFormat === "story") {
    const storyMedia = slides[0]?.image_url || images[0];

    return (
      <StoryFrame platformLabel="Facebook Story" username="SocialHub Page" post={post} accent="#1877F2">
        {storyMedia ? (
          <img src={storyMedia} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1877F2] via-blue-600 to-sky-400">
            <div className="text-center">
              <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-full border border-white/30 bg-white/15 text-3xl backdrop-blur-sm">
                📷
              </div>
              <p className="text-sm font-semibold">Story Facebook</p>
            </div>
          </div>
        )}
      </StoryFrame>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm max-w-[500px] mx-auto font-inter border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 p-4">
        <div className="w-10 h-10 rounded-full bg-[#1877F2] flex items-center justify-center text-white font-bold text-sm">S</div>
        <div className="flex-1">
          <div className="flex items-center gap-1">
            <p className="text-sm font-semibold text-gray-900">SocialHub Page</p>
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#1877F2] text-[9px] text-white">✓</span>
          </div>
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <span>{post.published_date ? new Date(post.published_date).toLocaleDateString("fr-FR") : "Maintenant"}</span>
            <span>·</span>
            <Globe className="w-3 h-3" />
          </div>
        </div>
        <MoreHorizontal className="w-5 h-5 text-gray-400" />
      </div>

      {/* Content */}
      <div className="px-4 pb-3">
        <p className="text-sm text-gray-900 whitespace-pre-wrap">{post.content}</p>
        {post.hashtags?.length > 0 && (
          <p className="text-sm text-blue-600 mt-1">{post.hashtags.join(" ")}</p>
        )}
      </div>

      {/* Media */}
      {(slides.length > 0 || images.length > 0) && (
        <div className="relative group bg-gradient-to-br from-gray-100 to-gray-200 overflow-hidden">
          {slides.length > 0 ? (
            <>
              {slides[carouselIdx]?.image_url && (
                <img
                  src={slides[carouselIdx].image_url}
                  alt=""
                  className={isPortraitFormat ? "w-full aspect-[9/16] object-cover" : "w-full aspect-square object-cover"}
                />
              )}
              <div className="absolute inset-0 pointer-events-none ring-1 ring-inset ring-gray-300/50" />
              {slides.length > 1 && (
                <>
                  <button onClick={() => setCarouselIdx(Math.max(0, carouselIdx - 1))} disabled={carouselIdx === 0} className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/85 flex items-center justify-center disabled:opacity-30 hover:bg-white shadow-md transition-all">
                    <ChevronLeft className="w-4 h-4 text-gray-900" />
                  </button>
                  <button onClick={() => setCarouselIdx(Math.min(slides.length - 1, carouselIdx + 1))} disabled={carouselIdx === slides.length - 1} className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/85 flex items-center justify-center disabled:opacity-30 hover:bg-white shadow-md transition-all">
                    <ChevronRight className="w-4 h-4 text-gray-900" />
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
          ) : images.length > 0 && (
            <>
              <img
                src={images[0]}
                alt=""
                className={isPortraitFormat ? "w-full aspect-[9/16] object-cover" : "w-full aspect-video object-cover"}
              />
              <div className="absolute inset-0 pointer-events-none ring-1 ring-inset ring-gray-300/50" />
            </>
          )}
        </div>
      )}

      {/* Stats */}
      <div className="px-4 py-2 flex items-center justify-between text-xs text-gray-500 border-b border-gray-100">
        <div className="flex items-center gap-1">
          <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center">
            <ThumbsUp className="w-3 h-3 text-white" />
          </div>
          <span>{likeCount}</span>
        </div>
        <div className="flex gap-3">
          <span>{post.comments || 0} commentaires</span>
          <span>{post.shares || 0} partages</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center px-2 py-1">
        <button onClick={handleLike} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md hover:bg-gray-100 text-sm font-medium ${liked ? "text-[#1877F2]" : "text-gray-600"}`}>
          <ThumbsUp className={`w-5 h-5 ${liked ? "fill-blue-600" : ""}`} />
          J'aime
        </button>
        <button className="flex-1 flex items-center justify-center gap-2 py-2 rounded-md hover:bg-gray-100 text-sm font-medium text-gray-600">
          <MessageCircle className="w-5 h-5" /> Commenter
        </button>
        <button className="flex-1 flex items-center justify-center gap-2 py-2 rounded-md hover:bg-gray-100 text-sm font-medium text-gray-600">
          <Share2 className="w-5 h-5" /> Partager
        </button>
      </div>
    </div>
  );
}