import { isIP } from "node:net";
import { connect } from "node:tls";
import { DELAI_MAX, lireHote, resoudreAdressePublique, verifierUrl, visiter } from "./reseau.ts";

const UN_JOUR = 24 * 60 * 60 * 1000;

export type Certificat = {
  emetteur: string;
  joursRestants: number;
};

// Ouvre une connexion sécurisée, juste pour lire le certificat du site.
export async function lireCertificat(url: URL): Promise<Certificat> {
  verifierUrl(url);
  const host = lireHote(url);

  return new Promise((resolve, reject) => {
    const socket = connect({
      host,
      port: 443,
      lookup: resoudreAdressePublique, // même protection que pour les autres requêtes
      // Un serveur peut héberger plusieurs sites : on précise lequel on veut.
      servername: isIP(host) ? undefined : host,
    });

    // Appelé seulement si Node juge le certificat valide.
    socket.once("secureConnect", () => {
      const certificat = socket.getPeerCertificate();
      const expiration = new Date(certificat.valid_to).getTime();
      socket.destroy();
      resolve({
        emetteur: String(certificat.issuer.O ?? certificat.issuer.CN ?? "inconnu"),
        joursRestants: Math.floor((expiration - Date.now()) / UN_JOUR),
      });
    });
    socket.setTimeout(DELAI_MAX, () => socket.destroy(new Error("Le serveur ne répond pas.")));
    socket.once("error", reject);
  });
}

// Visite la version http:// du site et regarde si on arrive en https://.
// Renvoie null si on ne peut pas conclure (pas de réponse, page d'erreur...).
export async function redirigeVersHttps(url: URL): Promise<boolean | null> {
  try {
    const reponse = await visiter(new URL(`http://${url.hostname}/`));

    if (reponse.url.protocol === "https:") return true;
    return reponse.statut >= 200 && reponse.statut < 300 ? false : null;
  } catch {
    return null;
  }
}
