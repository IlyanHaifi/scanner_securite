import type { ResultatScan } from "./scanner.ts";

export type Gravite = "haute" | "moyenne" | "faible";

export type Probleme = {
  titre: string;
  gravite: Gravite;
  risque: string;
  correction: string;
};

export type Note = "A" | "B" | "C" | "D" | "E" | "F";

// Points retirés pour chaque problème, en partant de 100.
const PENALITES: Record<Gravite, number> = { haute: 30, moyenne: 20, faible: 10 };

const SIX_MOIS = 15_552_000; // 180 jours, en secondes

// Une règle examine le scan et renvoie un problème, ou null si tout va bien.
type Regle = (scan: ResultatScan) => Probleme | null;

function lireEnTete(scan: ResultatScan, nom: string): string | null {
  return scan.enTetes.find((enTete) => enTete.nom === nom)?.valeur ?? null;
}

const regleHsts: Regle = (scan) => {
  const valeur = lireEnTete(scan, "strict-transport-security") ?? "";
  const duree = Number(valeur.match(/max-age\s*=\s*"?(\d+)/i)?.[1] ?? 0);
  // Les navigateurs ignorent cet en-tête s'il est reçu en HTTP simple.
  const actif = scan.urlFinale.startsWith("https:") && duree > 0;

  if (actif && duree >= SIX_MOIS) return null;
  return {
    titre: actif ? "HSTS trop court" : "HSTS absent ou inactif",
    gravite: actif ? "faible" : "haute",
    risque: "Un attaquant sur le même réseau peut intercepter une visite faite en HTTP.",
    correction: "Servir le site en HTTPS avec Strict-Transport-Security: max-age=31536000",
  };
};

const regleCsp: Regle = (scan) => {
  if (lireEnTete(scan, "content-security-policy")) return null;
  return {
    titre: "Content-Security-Policy absente",
    gravite: "haute",
    risque: "Si un script malveillant est injecté dans la page (XSS), rien ne le bloque.",
    correction: "Commencer par Content-Security-Policy: default-src 'self', puis autoriser au cas par cas",
  };
};

const regleIframe: Regle = (scan) => {
  const csp = lireEnTete(scan, "content-security-policy") ?? "";
  const frameAncestors = csp
    .split(/[;,]/)
    .map((directive) => directive.trim().toLowerCase().split(/\s+/))
    .find(([nom]) => nom === "frame-ancestors");
  const xFrameOptions = lireEnTete(scan, "x-frame-options") ?? "";

  // Si la CSP contient frame-ancestors, les navigateurs ignorent X-Frame-Options.
  const protege = frameAncestors
    ? !frameAncestors.includes("*")
    : /^(deny|sameorigin)$/i.test(xFrameOptions.trim());

  if (protege) return null;
  return {
    titre: "Affichage dans une iframe non limité",
    gravite: "moyenne",
    risque: "Un autre site peut afficher celui-ci et piéger les clics (clickjacking).",
    correction: "Ajouter frame-ancestors 'self' à la CSP, ou X-Frame-Options: SAMEORIGIN",
  };
};

const regleTypeContenu: Regle = (scan) => {
  const valeur = lireEnTete(scan, "x-content-type-options") ?? "";
  if (valeur.trim().toLowerCase() === "nosniff") return null;
  return {
    titre: "X-Content-Type-Options absent ou invalide",
    gravite: "faible",
    risque: "Le navigateur peut deviner le type d'un fichier et l'exécuter à tort comme un script.",
    correction: "Ajouter X-Content-Type-Options: nosniff",
  };
};

const regleReferrer: Regle = (scan) => {
  if (lireEnTete(scan, "referrer-policy")) return null;
  return {
    titre: "Referrer Policy absente",
    gravite: "faible",
    risque: "Selon le navigateur, l'adresse complète de la page peut être transmise aux autres sites.",
    correction: "Ajouter Referrer-Policy: strict-origin-when-cross-origin",
  };
};

// Pour ajouter une vérification, il suffit d'ajouter une règle ici.
const REGLES: Regle[] = [regleHsts, regleCsp, regleIframe, regleTypeContenu, regleReferrer];

export function analyser(scan: ResultatScan): Probleme[] {
  return REGLES.map((regle) => regle(scan)).filter((probleme) => probleme !== null);
}

export function calculerNote(problemes: Probleme[]): { score: number; note: Note } {
  const penalite = problemes.reduce((total, p) => total + PENALITES[p.gravite], 0);
  const score = Math.max(0, 100 - penalite);

  if (score >= 90) return { score, note: "A" };
  if (score >= 75) return { score, note: "B" };
  if (score >= 60) return { score, note: "C" };
  if (score >= 45) return { score, note: "D" };
  if (score >= 30) return { score, note: "E" };
  return { score, note: "F" };
}
