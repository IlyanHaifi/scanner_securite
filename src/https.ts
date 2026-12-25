import { isIP } from "node:net";
import { connect } from "node:tls";

const DELAI_MAX = 10_000;
const UN_JOUR = 24 * 60 * 60 * 1000;

export type Certificat = {
  emetteur: string;
  joursRestants: number;
};

// Ouvre une connexion sécurisée, juste pour lire le certificat du site.
export function lireCertificat(url: URL): Promise<Certificat> {
  const host = url.hostname.replace(/^\[|\]$/g, ""); // une IPv6 est écrite entre crochets

  return new Promise((resolve, reject) => {
    const socket = connect({
      host,
      port: Number(url.port || 443),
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
    const reponse = await fetch(`http://${url.hostname}/`, {
      signal: AbortSignal.timeout(DELAI_MAX),
    });
    await reponse.body?.cancel();

    if (reponse.url.startsWith("https:")) return true;
    return reponse.ok ? false : null;
  } catch {
    return null;
  }
}
