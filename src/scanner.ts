import { lireCookie, type Cookie } from "./cookies.ts";
import { lireCertificat, redirigeVersHttps, type Certificat } from "./https.ts";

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
  cookies: Cookie[];
  certificat: Certificat | null; // null = le site est en HTTP simple
  redirectionHttps: boolean | null; // null = impossible à vérifier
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

// Visite le site et relève tout ce que les règles vont examiner.
export async function scanner(url: URL): Promise<ResultatScan> {
  // fetch suit les redirections ; on abandonne au bout de 10 secondes.
  const reponse = await fetch(url, { signal: AbortSignal.timeout(10_000) });

  // Les cookies arrivent aussi dans les en-têtes : inutile de télécharger la page.
  await reponse.body?.cancel();

  const urlFinale = new URL(reponse.url);
  // Les deux vérifications sont indépendantes : on les lance en même temps.
  const [certificat, redirectionHttps] = await Promise.all([
    urlFinale.protocol === "https:" ? lireCertificat(urlFinale) : null,
    redirigeVersHttps(urlFinale),
  ]);

  return {
    urlFinale: reponse.url,
    statut: reponse.status,
    enTetes: EN_TETES_SECURITE.map((nom) => ({
      nom,
      valeur: reponse.headers.get(nom),
    })),
    cookies: reponse.headers.getSetCookie().map(lireCookie),
    certificat,
    redirectionHttps,
  };
}
