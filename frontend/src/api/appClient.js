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
  } catch {
    // Ignore storage errors in fallback mode.
  }
}

const POST_KEY = "app_posts";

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
          id: crypto.randomUUID(),
          created_date: new Date().toISOString(),
          ...payload,
        };
        const next = [item, ...posts];
        saveLocal(POST_KEY, next);
        return item;
      },
      async update(id, payload) {
        const posts = localStore(POST_KEY);
        const next = posts.map((post) => (post.id === id ? { ...post, ...payload } : post));
        saveLocal(POST_KEY, next);
        return next.find((post) => post.id === id) || null;
      },
      async delete(id) {
        const posts = localStore(POST_KEY);
        const next = posts.filter((post) => post.id !== id);
        saveLocal(POST_KEY, next);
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
