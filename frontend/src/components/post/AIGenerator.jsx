import React, { useState } from "react";
import { appClient } from "@/api/appClient";
import { Sparkles, Loader2, Wand2 } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import GradientButton from "@/components/ui/GradientButton";
import { motion, AnimatePresence } from "framer-motion";

export default function AIGenerator({ onGenerated, platforms }) {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [showGenerator, setShowGenerator] = useState(false);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    const result = await appClient.integrations.Core.InvokeLLM({
      prompt: `Tu es un expert en community management. Génère un post professionnel pour les réseaux sociaux suivants: ${platforms.join(", ")}.
      
Sujet/Idée: ${prompt}

Génère un post engageant avec:
- Un texte principal accrocheur
- Des hashtags pertinents (5-8)
- Un appel à l'action

Réponds en JSON avec ce format:
{
  "content": "le texte du post",
  "hashtags": ["hashtag1", "hashtag2"]
}`,
      response_json_schema: {
        type: "object",
        properties: {
          content: { type: "string" },
          hashtags: { type: "array", items: { type: "string" } }
        }
      }
    });
    onGenerated(result);
    setLoading(false);
    setShowGenerator(false);
    setPrompt("");
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => setShowGenerator(!showGenerator)}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-primary to-accent text-white text-xs font-semibold shadow-md shadow-primary/30 hover:shadow-lg hover:scale-[1.02] transition-all duration-200"
      >
        <Sparkles className="w-4 h-4" />
        Générer avec l'IA
      </button>

      <AnimatePresence>
        {showGenerator && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-3 p-4 rounded-xl bg-gradient-to-br from-primary/5 to-accent/5 border border-primary/20">
              <div className="flex items-center gap-2 mb-3">
                <Wand2 className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold text-foreground">Assistant IA</span>
              </div>
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Décrivez votre idée de post... (ex: Promotion de notre nouvelle collection printemps)"
                className="mb-3 bg-card/80 border-primary/20 focus:border-primary resize-none"
                rows={3}
              />
              <GradientButton onClick={handleGenerate} disabled={loading || !prompt.trim()}>
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Génération...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Générer le post
                  </>
                )}
              </GradientButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}