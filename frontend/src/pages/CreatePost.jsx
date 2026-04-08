import React from "react";
import PostForm from "@/components/post/PostForm";
import { useNavigate } from "react-router-dom";
import { PenSquare } from "lucide-react";

export default function CreatePost() {
  const navigate = useNavigate();

  return (
    <div className="max-w-[700px] mx-auto space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <PenSquare className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Créer un Post</h1>
            <p className="text-sm text-muted-foreground">Publiez sur plusieurs plateformes en même temps</p>
          </div>
        </div>
      </div>

      {/* Form Card */}
      <div className="bg-card rounded-2xl border border-border p-6 shadow-sm">
        <PostForm onSuccess={() => navigate("/simulation")} />
      </div>
    </div>
  );
}