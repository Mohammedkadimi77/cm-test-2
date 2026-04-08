import React, { useState } from "react";
import { FileText, ThumbsUp, MessageCircle, Repeat2, Send, MoreHorizontal, Globe } from "lucide-react";
import { normalizeFormat } from "@/lib/post-constraints";

export default function LinkedInSim({ post }) {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(post.likes || 0);

  const images = post.media_urls?.length ? post.media_urls : [];
  const slides = post.is_carousel ? post.carousel_slides?.filter(s => s.image_url) : [];
  const postFormat = post.post_format || "standard";
  const normalizedFormat = normalizeFormat(postFormat);
  const isPortraitFormat = normalizedFormat === "reel" || normalizedFormat === "story";
  const isPdfMedia = (url) => typeof url === "string" && url.toLowerCase().includes(".pdf");
  const getFileName = (url) => {
    const fileName = url.split("/").pop() || url;
    return decodeURIComponent(fileName.split("?")[0]);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm max-w-[550px] mx-auto font-inter border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="flex items-start gap-3 p-4 pb-2">
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-700 to-blue-800 flex items-center justify-center text-white font-bold shrink-0">S</div>
        <div className="flex-1">
          <div className="flex items-center gap-1">
            <p className="text-sm font-semibold text-gray-900">SocialHub</p>
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-sky-600 text-[9px] text-white">✓</span>
          </div>
          <p className="text-xs text-gray-500">Community Management Platform</p>
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <span>1h</span>
            <span>·</span>
            <Globe className="w-3 h-3" />
          </div>
        </div>
        <button className="rounded-full border border-blue-700 px-3 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50">+ Suivre</button>
        <MoreHorizontal className="w-5 h-5 text-gray-400" />
      </div>

      {/* Content */}
      <div className="px-4 pb-3">
        <p className="text-sm text-gray-900 whitespace-pre-wrap">{post.content}</p>
        {post.hashtags?.length > 0 && (
          <p className="text-sm text-blue-700 font-medium mt-2">{post.hashtags.join(" ")}</p>
        )}
      </div>

      {/* Media */}
      {(slides.length > 0 || images.length > 0) && (
        <div>
          {normalizedFormat === "pdf" && images[0] ? (
            <div className="mx-4 mb-3 overflow-hidden rounded-xl border border-amber-200 bg-white">
              <div className="flex items-center gap-3 border-b border-amber-200 bg-amber-50 px-4 py-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                  <FileText className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-amber-900">Document PDF</p>
                  <p className="truncate text-xs text-amber-700">{getFileName(images[0])}</p>
                </div>
              </div>

              <iframe
                src={`${images[0]}#toolbar=0&navpanes=0&scrollbar=1`}
                title="Apercu PDF"
                className="h-[460px] w-full bg-white"
              />

              <div className="border-t border-amber-100 px-4 py-2 text-xs text-amber-700">
                Si l'apercu ne se charge pas dans votre navigateur, ouvrez le PDF dans un nouvel onglet.
              </div>
            </div>
          ) : slides.length > 0 ? (
            <div className="flex overflow-x-auto gap-2 px-4 pb-3 scrollbar-hide">
              {slides.map((s, i) => s.image_url && (
                <img key={i} src={s.image_url} alt="" className={[
                  "rounded-lg shrink-0 object-cover",
                  isPortraitFormat ? "w-40 h-56" : "w-48 h-48",
                ].join(" ")} />
              ))}
            </div>
          ) : images[0] && isPdfMedia(images[0]) ? (
            <div className="mx-4 mb-3 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <FileText className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-amber-900">Document PDF</p>
                <p className="truncate text-xs text-amber-700">{getFileName(images[0])}</p>
              </div>
            </div>
          ) : images[0] && (
            <img src={images[0]} alt="" className={["w-full object-cover", isPortraitFormat ? "aspect-[9/16]" : "aspect-video"].join(" ")} />
          )}
        </div>
      )}

      {/* Stats */}
      <div className="px-4 py-2 flex items-center justify-between text-xs text-gray-500 border-b border-gray-100">
        <div className="flex items-center gap-1">
          <div className="flex -space-x-1">
            <span className="w-4 h-4 rounded-full bg-blue-600 flex items-center justify-center text-[8px] text-white">👍</span>
            <span className="w-4 h-4 rounded-full bg-red-500 flex items-center justify-center text-[8px] text-white">❤️</span>
          </div>
          <span>{likeCount}</span>
        </div>
        <span>{post.comments || 0} commentaires · {post.shares || 0} republications</span>
      </div>

      {/* Actions */}
      <div className="flex items-center px-2 py-1">
        <button onClick={() => { setLiked(!liked); setLikeCount(prev => liked ? prev - 1 : prev + 1); }} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md hover:bg-gray-100 text-sm font-medium ${liked ? "text-blue-700" : "text-gray-600"}`}>
          <ThumbsUp className={`w-5 h-5 ${liked ? "fill-blue-700" : ""}`} /> J'aime
        </button>
        <button className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md hover:bg-gray-100 text-sm font-medium text-gray-600">
          <MessageCircle className="w-5 h-5" /> Commenter
        </button>
        <button className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md hover:bg-gray-100 text-sm font-medium text-gray-600">
          <Repeat2 className="w-5 h-5" /> Republier
        </button>
        <button className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md hover:bg-gray-100 text-sm font-medium text-gray-600">
          <Send className="w-5 h-5" /> Envoyer
        </button>
      </div>

      {postFormat !== "standard" && (
        <div className="px-4 pb-3 text-[11px] font-semibold text-blue-700">
          Format {postFormat.toUpperCase()} - affichage adapte
        </div>
      )}

      {normalizedFormat === "article" && (
        <div className="px-4 pb-3 text-[11px] font-semibold text-amber-700">
          Article LinkedIn - contenu long sans media
        </div>
      )}

      {normalizedFormat === "pdf" && (
        <div className="px-4 pb-3 text-[11px] font-semibold text-amber-700">
          PDF LinkedIn - document partage
        </div>
      )}
    </div>
  );
}