import React from "react";

export default function UserNotRegisteredError() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
        <h1 className="text-xl font-bold text-foreground">Acces non autorise</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Votre compte n'est pas enregistre pour cette application. Contactez un administrateur.
        </p>
      </div>
    </div>
  );
}
