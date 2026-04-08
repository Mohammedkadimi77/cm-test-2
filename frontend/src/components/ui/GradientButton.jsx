import React from "react";

function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

export default function GradientButton({
  children,
  className,
  variant = "default",
  type = "button",
  ...props
}) {
  const variantClass =
    variant === "secondary"
      ? "bg-muted text-foreground hover:bg-muted/80"
      : "bg-gradient-to-r from-primary to-accent text-white hover:opacity-90";

  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-50",
        variantClass,
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
