import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// "wdth" donne accès aux lettres élargies, utilisées pour les titres.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"] });

export const metadata: Metadata = {
  title: "Scanner de sécurité web",
  description: "Vérifie les protections d'un site et explique comment les améliorer.",
};

// Le cadre commun à toutes les pages.
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={archivo.className}>
      <body>{children}</body>
    </html>
  );
}
