import React from "react";

function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

function Badge({ className, children }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        "bg-secondary text-secondary-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}

export { Badge };
