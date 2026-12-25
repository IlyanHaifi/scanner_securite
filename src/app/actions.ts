"use server"; // ce fichier s'exécute uniquement sur le serveur

import { expliquerErreur } from "../erreurs.ts";
import { analyser, calculerNote, type Note, type Probleme } from "../regles.ts";
import { lireUrl, scanner } from "../scanner.ts";

export type Etat = {
  saisie: string;
  erreur?: string;
  resultat?: { urlFinale: string; note: Note; score: number; problemes: Probleme[] };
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
      resultat: { urlFinale: scan.urlFinale, ...calculerNote(problemes), problemes },
    };
  } catch (erreur) {
    return { saisie, erreur: expliquerErreur(erreur) };
  }
}
