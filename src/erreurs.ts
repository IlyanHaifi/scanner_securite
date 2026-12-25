const MESSAGES: Record<string, string> = {
  ERR_INVALID_URL: "Cette adresse n'est pas valide.",
  ENOTFOUND: "Ce site est introuvable.",
  ECONNREFUSED: "Le site refuse la connexion.",
  ABORT_ERR: "Le site met trop de temps à répondre.",
  CERT_HAS_EXPIRED: "Le certificat du site a expiré.",
  ERR_TLS_CERT_ALTNAME_INVALID: "Le certificat ne correspond pas à ce site.",
};

// Transforme une erreur technique en message compréhensible.
export function expliquerErreur(erreur: unknown): string {
  if (!(erreur instanceof Error)) return "Erreur inconnue.";

  // Les erreurs de Node ont un code. Les nôtres n'en ont pas : leur message est déjà clair.
  if (!("code" in erreur)) return erreur.message;
  const code = String(erreur.code);
  return MESSAGES[code] ?? `Connexion impossible (${code}).`;
}
