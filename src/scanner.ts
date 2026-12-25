// Les en-têtes de sécurité que l'on cherche dans la réponse du site.
const EN_TETES_SECURITE = [
  "strict-transport-security",
  "content-security-policy",
  "x-frame-options",
  "x-content-type-options",
  "referrer-policy",
];

export type ResultatEnTete = {
  nom: string;
  valeur: string | null; // null = le site n'envoie pas cet en-tête
};

export type ResultatScan = {
  urlFinale: string;
  statut: number;
  enTetes: ResultatEnTete[];
};

// Transforme ce que tape l'utilisateur en URL valide.
export function lireUrl(saisie: string): URL {
  const complete = saisie.includes("://") ? saisie : `https://${saisie}`;
  const url = new URL(complete); // lève une erreur si l'adresse est invalide

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Seules les adresses http et https sont acceptées.");
  }
  return url;
}

// Visite le site et relève ses en-têtes de sécurité.
export async function scanner(url: URL): Promise<ResultatScan> {
  // fetch suit les redirections ; on abandonne au bout de 10 secondes.
  const reponse = await fetch(url, { signal: AbortSignal.timeout(10_000) });

  // Seuls les en-têtes nous intéressent : inutile de télécharger la page.
  await reponse.body?.cancel();

  return {
    urlFinale: reponse.url,
    statut: reponse.status,
    enTetes: EN_TETES_SECURITE.map((nom) => ({
      nom,
      valeur: reponse.headers.get(nom),
    })),
  };
}
