export type Cookie = {
  nom: string;
  secure: boolean;
  httpOnly: boolean;
  sameSite: string | null; // null = le site ne précise rien
};

// Lit une ligne comme : session=abc123; Secure; HttpOnly; SameSite=Lax
export function lireCookie(ligne: string): Cookie {
  const [nomEtValeur = "", ...options] = ligne.split(";").map((morceau) => morceau.trim());
  const minuscules = options.map((option) => option.toLowerCase());
  const sameSite = minuscules.find((option) => option.startsWith("samesite="));

  // On ne garde pas la valeur du cookie : elle peut être secrète et ne nous sert pas.
  return {
    nom: nomEtValeur.split("=")[0] ?? "",
    secure: minuscules.includes("secure"),
    httpOnly: minuscules.includes("httponly"),
    sameSite: sameSite?.slice("samesite=".length) ?? null,
  };
}
