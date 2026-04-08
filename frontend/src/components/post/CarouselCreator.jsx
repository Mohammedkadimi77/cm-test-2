import React, { useState } from "react";
import { appClient } from "@/api/appClient";
import { Plus, Trash2, Image, ChevronLeft, ChevronRight, GripVertical } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/components/ui/use-toast";
import { getFormatConfig } from "@/lib/post-constraints";
import { validateMediaFile } from "@/lib/media-validation";

export default function CarouselCreator({ slides, onSlidesChange, postFormat = "carousel" }) {
  const [previewIndex, setPreviewIndex] = useState(0);
  const { toast } = useToast();

  const addSlide = () => {
    onSlidesChange([...slides, { image_url: "", caption: "" }]);
  };

  const removeSlide = (index) => {
    const newSlides = slides.filter((_, i) => i !== index);
    onSlidesChange(newSlides);
    if (previewIndex >= newSlides.length) setPreviewIndex(Math.max(0, newSlides.length - 1));
  };

  const updateSlide = (index, field, value) => {
    const newSlides = [...slides];
    newSlides[index] = { ...newSlides[index], [field]: value };
    onSlidesChange(newSlides);
  };

  const handleImageUpload = async (index, file) => {
    const formatConfig = getFormatConfig(postFormat);
    const validation = await validateMediaFile({ file, formatConfig, isPdfFormat: false });
    if (!validation.valid) {
      toast({ title: "Image invalide", description: validation.message, variant: "destructive" });
      return;
    }

    const { file_url } = await appClient.integrations.Core.UploadFile({ file });
    updateSlide(index, "image_url", file_url);
  };

  return (
    <div className="space-y-4">
      {/* Preview */}
      {slides.length > 0 && slides.some(s => s.image_url) && (
        <div className="relative rounded-2xl overflow-hidden bg-muted aspect-square max-w-[360px] mx-auto border border-border shadow-sm">
          {slides[previewIndex]?.image_url ? (
            <img src={slides[previewIndex].image_url} alt="Slide importe" className="w-full h-full object-contain bg-white" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              <Image className="w-12 h-12" />
            </div>
          )}
          {slides[previewIndex]?.caption && (
            <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/70 to-transparent">
              <p className="text-white text-sm">{slides[previewIndex].caption}</p>
            </div>
          )}
          {slides.length > 1 && (
            <>
              <button
                onClick={() => setPreviewIndex(Math.max(0, previewIndex - 1))}
                disabled={previewIndex === 0}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPreviewIndex(Math.min(slides.length - 1, previewIndex + 1))}
                disabled={previewIndex === slides.length - 1}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <div className="absolute bottom-12 left-1/2 -translate-x-1/2 flex gap-1.5">
                {slides.map((_, i) => (
                  <div key={i} className={`w-2 h-2 rounded-full transition-all ${i === previewIndex ? "bg-white scale-125" : "bg-white/50"}`} />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Slides list */}
      <div className="space-y-2">
        <AnimatePresence>
          {slides.map((slide, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 border border-border"
            >
              <GripVertical className="w-4 h-4 text-muted-foreground shrink-0" />
              <div className="w-12 h-12 rounded-lg bg-muted overflow-hidden shrink-0">
                {slide.image_url ? (
                  <img src={slide.image_url} alt="Slide importe" className="w-full h-full object-contain bg-white" />
                ) : (
                  <label className="w-full h-full flex items-center justify-center cursor-pointer hover:bg-muted/80">
                    <Image className="w-5 h-5 text-muted-foreground" />
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files[0] && handleImageUpload(index, e.target.files[0])} />
                  </label>
                )}
              </div>
              <Input
                value={slide.caption}
                onChange={(e) => updateSlide(index, "caption", e.target.value)}
                placeholder={`Légende slide ${index + 1}`}
                className="flex-1 bg-card border-border"
              />
              <Button variant="ghost" size="icon" onClick={() => removeSlide(index)} className="shrink-0 text-destructive hover:text-destructive">
                <Trash2 className="w-4 h-4" />
              </Button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <button
        type="button"
        onClick={addSlide}
        className="w-full py-3 rounded-xl border-2 border-dashed border-primary/30 text-primary text-sm font-medium hover:bg-primary/5 transition-all flex items-center justify-center gap-2"
      >
        <Plus className="w-4 h-4" />
        Ajouter un slide
      </button>
    </div>
  );
}