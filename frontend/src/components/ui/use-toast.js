export function useToast() {
  const toast = ({ title = "Notification", description = "", variant = "default" } = {}) => {
    if (typeof window === "undefined") return;

    window.dispatchEvent(
      new CustomEvent("app:toast", {
        detail: { title, description, variant, id: Date.now() },
      }),
    );

    if (variant === "destructive") {
      console.error(`${title}: ${description}`);
      return;
    }

    console.log(`${title}: ${description}`);
  };

  return { toast };
}
