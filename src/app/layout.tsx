import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Scanner de sécurité web",
  description: "Vérifie les protections d'un site et explique comment les améliorer.",
};

// Le cadre commun à toutes les pages.
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
