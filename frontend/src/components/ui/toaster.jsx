import React, { useEffect, useState } from "react";

export function Toaster() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const onToast = (event) => {
      const toast = event.detail;
      setItems((prev) => [...prev, toast]);
      setTimeout(() => {
        setItems((prev) => prev.filter((item) => item.id !== toast.id));
      }, 3000);
    };

    window.addEventListener("app:toast", onToast);
    return () => window.removeEventListener("app:toast", onToast);
  }, []);

  return (
    <div className="fixed right-4 top-4 z-[100] flex w-[320px] max-w-[90vw] flex-col gap-2">
      {items.map((item) => (
        <div
          key={item.id}
          className={[
            "rounded-xl border p-3 shadow-lg backdrop-blur",
            item.variant === "destructive"
              ? "border-red-300 bg-red-50 text-red-900"
              : "border-border bg-card text-card-foreground",
          ].join(" ")}
        >
          <p className="text-sm font-semibold">{item.title}</p>
          {item.description ? <p className="mt-1 text-xs opacity-80">{item.description}</p> : null}
        </div>
      ))}
    </div>
  );
}
