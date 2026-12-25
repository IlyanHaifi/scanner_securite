"use server"; // ce fichier s'exécute uniquement sur le serveur

import { expliquerErreur } from "../erreurs.ts";
import { analyser, calculerNote, type Note, type Probleme } from "../regles.ts";
import { lireUrl, scanner } from "../scanner.ts";

export type Etat = {
  saisie: string;
  erreur?: string;
  resultat?: {
    site: string;
    note: Note;
    score: number;
    problemes: Probleme[];
    redirectionHttps: boolean | null;
    joursCertificat: number | null;
    nombreCookies: number;
  };
};

// Appelée quand le visiteur envoie le formulaire.
export async function lancerScan(_precedent: Etat, formulaire: FormData): Promise<Etat> {
  // On ne fait jamais confiance à ce qui vient du navigateur : on vérifie tout ici.
  const valeur = formulaire.get("adresse");
  const saisie = typeof valeur === "string" ? valeur.trim() : "";
  if (!saisie || saisie.length > 2000) {
    return { saisie: "", erreur: "Entre l'adresse d'un site." };
  }

  try {
    const scan = await scanner(lireUrl(saisie));
    const problemes = analyser(scan);
    return {
      saisie,
      resultat: {
        site: new URL(scan.urlFinale).hostname,
        ...calculerNote(problemes),
        problemes,
        redirectionHttps: scan.redirectionHttps,
        joursCertificat: scan.certificat?.joursRestants ?? null,
        nombreCookies: scan.cookies.length,
      },
    };
  } catch (erreur) {
    return { saisie, erreur: expliquerErreur(erreur) };
  }
}
