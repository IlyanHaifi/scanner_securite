import { lireCookie, type Cookie } from "./cookies.ts";
import { lireCertificat, redirigeVersHttps, type Certificat } from "./https.ts";
import { verifierUrl, visiter } from "./reseau.ts";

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

  verifierUrl(url);
  return url;
}

// Visite le site et relève tout ce que les règles vont examiner.
export async function scanner(depart: URL): Promise<ResultatScan> {
  const { url, statut, enTetes } = await visiter(depart);

  // Les deux vérifications sont indépendantes : on les lance en même temps.
  const [certificat, redirectionHttps] = await Promise.all([
    url.protocol === "https:" ? lireCertificat(url) : null,
    redirigeVersHttps(url),
  ]);

  return {
    urlFinale: url.href,
    statut,
    enTetes: EN_TETES_SECURITE.map((nom) => ({
      nom,
      valeur: enTetes[nom]?.toString() ?? null,
    })),
    cookies: (enTetes["set-cookie"] ?? []).map(lireCookie),
    certificat,
    redirectionHttps,
  };
}
