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
const MAX_POSTS_ON_QUOTA_PRESSURE = 40;

function isDataUrl(value) {
  return typeof value === "string" && value.startsWith("data:");
}

function trimPostMedia(post) {
  if (!post || typeof post !== "object") {
    return post;
  }

  const trimmedMediaUrls = Array.isArray(post.media_urls)
    ? post.media_urls.map((url) => (isDataUrl(url) ? "" : url)).filter(Boolean)
    : [];

  const trimmedSlides = Array.isArray(post.carousel_slides)
    ? post.carousel_slides.map((slide) => ({
        ...slide,
        image_url: isDataUrl(slide?.image_url) ? "" : slide?.image_url || "",
      }))
    : [];

  return {
    ...post,
    media_urls: trimmedMediaUrls,
    carousel_slides: trimmedSlides,
  };
}

function normalizePostsForStorage(posts) {
  return Array.isArray(posts) ? posts.map(trimPostMedia) : [];
}

function savePostsWithFallback(posts) {
  if (saveLocal(POST_KEY, posts)) {
    return { saved: true, cleaned: false, truncated: false };
  }

  const cleaned = normalizePostsForStorage(posts);
  if (saveLocal(POST_KEY, cleaned)) {
    return { saved: true, cleaned: true, truncated: false };
  }

  const truncated = cleaned.slice(0, MAX_POSTS_ON_QUOTA_PRESSURE);
  if (saveLocal(POST_KEY, truncated)) {
    return { saved: true, cleaned: true, truncated: true };
  }

  return { saved: false, cleaned: true, truncated: true };
}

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
        const result = savePostsWithFallback(next);
        if (!result.saved) {
          throw new Error("Impossible de sauvegarder le post (stockage local saturé). Supprimez quelques medias puis réessayez.");
        }

        if (result.cleaned || result.truncated) {
          console.warn("[local-storage] Quota pressure detected. Older heavy media payloads were cleaned.");
        }

        return item;
      },
      async update(id, payload) {
        const posts = localStore(POST_KEY);
        const next = posts.map((post) => (post.id === id ? { ...post, ...payload } : post));
        const result = savePostsWithFallback(next);
        if (!result.saved) {
          throw new Error("Impossible de mettre à jour le post (stockage local saturé).");
        }
        return next.find((post) => post.id === id) || null;
      },
      async delete(id) {
        const posts = localStore(POST_KEY);
        const next = posts.filter((post) => post.id !== id);
        const result = savePostsWithFallback(next);
        if (!result.saved) {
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
