function localStore(key) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocal(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const POST_KEY = "app_posts";

function generateId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `post-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Impossible de lire le fichier image."));
    reader.readAsDataURL(file);
  });
}

export const appClient = {
  auth: {
    async me() {
      return { id: "local-user", role: "admin", name: "Local User" };
    },
    logout() {},
    redirectToLogin() {
      window.location.href = "/";
    },
  },
  entities: {
    Post: {
      async list() {
        return localStore(POST_KEY);
      },
      async create(payload) {
        const posts = localStore(POST_KEY);
        const item = {
          id: generateId(),
          created_date: new Date().toISOString(),
          ...payload,
        };
        const next = [item, ...posts];
        const saved = saveLocal(POST_KEY, next);
        if (!saved) {
          throw new Error("Impossible de sauvegarder le post (stockage local saturé). Supprimez quelques medias puis réessayez.");
        }
        return item;
      },
      async update(id, payload) {
        const posts = localStore(POST_KEY);
        const next = posts.map((post) => (post.id === id ? { ...post, ...payload } : post));
        const saved = saveLocal(POST_KEY, next);
        if (!saved) {
          throw new Error("Impossible de mettre à jour le post (stockage local saturé).");
        }
        return next.find((post) => post.id === id) || null;
      },
      async delete(id) {
        const posts = localStore(POST_KEY);
        const next = posts.filter((post) => post.id !== id);
        const saved = saveLocal(POST_KEY, next);
        if (!saved) {
          throw new Error("Impossible de supprimer le post (stockage local saturé).");
        }
        return { success: true };
      },
    },
  },
  integrations: {
    Core: {
      async UploadFile({ file }) {
        if (!file) {
          return { file_url: "" };
        }

        // Keep the exact user image in-memory/local storage for clear previews.
        const fileUrl = await fileToDataUrl(file);
        return { file_url: fileUrl };
      },
      async InvokeLLM() {
        return {
          content: "Voici un post genere localement pour tester l'application.",
          hashtags: ["#social", "#marketing", "#contenu"],
        };
      },
    },
  },
};
