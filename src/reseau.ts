import { lookup } from "node:dns";
import { request as requeteHttp, type IncomingHttpHeaders } from "node:http";
import { request as requeteHttps } from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";

export const DELAI_MAX = 10_000;
const REDIRECTIONS_MAX = 5;

// Plages IPv4 réservées : réseaux privés, machine locale, services cloud internes...
const IPV4_INTERDITES = new BlockList();
for (const [reseau, prefixe] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8], // réseau privé
  ["100.64.0.0", 10],
  ["127.0.0.0", 8], // la machine elle-même (localhost)
  ["169.254.0.0", 16], // contient 169.254.169.254, les secrets des serveurs cloud
  ["172.16.0.0", 12], // réseau privé, souvent Docker
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16], // réseau privé, souvent la box
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  IPV4_INTERDITES.addSubnet(reseau, prefixe, "ipv4");
}

// En IPv6, c'est l'inverse : seule la plage 2000::/3 est publique
const IPV6_PUBLIQUES = new BlockList();
IPV6_PUBLIQUES.addSubnet("2000::", 3, "ipv6");

//sauf ces morceaux réservés, dont certains peuvent cacher une adresse IPv4.
const IPV6_INTERDITES = new BlockList();
IPV6_INTERDITES.addSubnet("2001::", 23, "ipv6");
IPV6_INTERDITES.addSubnet("2001:db8::", 32, "ipv6");
IPV6_INTERDITES.addSubnet("2002::", 16, "ipv6");
IPV6_INTERDITES.addSubnet("3fff::", 20, "ipv6");

export function estAdressePublique(ip: string): boolean {
  if (isIP(ip) === 4) return !IPV4_INTERDITES.check(ip, "ipv4");
  if (isIP(ip) === 6) return IPV6_PUBLIQUES.check(ip, "ipv6") && !IPV6_INTERDITES.check(ip, "ipv6");
  return false;
}

// Une IPv6 est écrite entre crochets dans une URL : on les retire.
export function lireHote(url: URL): string {
  return url.hostname.replace(/^\[|\]$/g, "");
}

// Premier contrôle : ce qu'on peut refuser en lisant simplement l'URL.
export function verifierUrl(url: URL): void {
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Seules les adresses http et https sont acceptées.");
  }
  // url.port est vide quand c'est le port habituel (80 en http, 443 en https).
  if (url.port !== "") {
    throw new Error("Seuls les ports habituels du web (80 et 443) sont acceptés.");
  }
  const hote = lireHote(url);
  if (isIP(hote) && !estAdressePublique(hote)) {
    throw new Error("Cette adresse appartient à un réseau interne.");
  }

  if (url.username || url.password) {
    throw new Error("Les identifiants dans l'URL ne sont pas autorisés.");
  }
}

// Deuxième contrôle : l'adresse IP qui se cache derrière un nom de domaine.
// Node appelle cette fonction au moment de se connecter et utilise l'IP renvoyée :
// le nom ne peut donc pas changer d'adresse entre le contrôle et la connexion.
export const resoudreAdressePublique: LookupFunction = (hote, options, repondre) => {
  lookup(hote, { ...options, all: true }, (erreur, adresses) => {
    if (erreur) return repondre(erreur, "");

    const premiere = adresses[0];
    if (!premiere || !adresses.every(({ address }) => estAdressePublique(address))) {
      return repondre(new Error("Ce nom de domaine mène à un réseau interne."), "");
    }
    if (options.all) return repondre(null, adresses);
    repondre(null, premiere.address, premiere.family);
  });
};

export type Reponse = { statut: number; enTetes: IncomingHttpHeaders };
type Envoyer = (url: URL, signal: AbortSignal) => Promise<Reponse>;

// Envoie une seule requête, sans suivre les redirections.
const envoyerRequete: Envoyer = (url, signal) =>
  new Promise((resolve, reject) => {
    const requete = url.protocol === "https:" ? requeteHttps : requeteHttp;
    requete(
      url,
      {
        agent: false,
        signal,
        lookup: resoudreAdressePublique,
        headers: { accept: "*/*", "user-agent": "node" },
      },
      (reponse) => {
        resolve({ statut: reponse.statusCode ?? 0, enTetes: reponse.headers });
        reponse.destroy(); // les en-têtes suffisent : inutile de télécharger la page
      },
    )
      .on("error", reject)
      .end();
  });

// Visite une URL en contrôlant aussi chaque redirection.
// "envoyer" est remplaçable, pour tester sans Internet.
export async function visiter(
  depart: URL,
  envoyer: Envoyer = envoyerRequete,
): Promise<Reponse & { url: URL }> {
  const signal = AbortSignal.timeout(DELAI_MAX); // un seul délai pour tout le trajet
  let url = depart;

  for (let i = 0; i <= REDIRECTIONS_MAX; i++) {
    verifierUrl(url);
    const reponse = await envoyer(url, signal);
    const destination = reponse.enTetes.location;

    if (![301, 302, 303, 307, 308].includes(reponse.statut) || !destination) {
      return { ...reponse, url };
    }
    url = new URL(destination, url); // la destination peut être relative : /accueil
  }
  throw new Error("Le site redirige trop de fois.");
}
