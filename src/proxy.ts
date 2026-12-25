import { NextResponse, type NextRequest } from "next/server";

// Next.js appelle cette fonction avant d'afficher la page.
// Elle ajoute la Content-Security-Policy, avec un code unique (nonce) à chaque visite :
// seuls les scripts qui portent ce code ont le droit de s'exécuter.
export function proxy(requete: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  // Les outils de développement de Next.js ont besoin de règles plus souples.
  const dev = process.env.NODE_ENV === "development";

  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' ${dev ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  // Next.js lit la CSP dans la requête pour mettre le code sur ses scripts.
  const enTetes = new Headers(requete.headers);
  enTetes.set("Content-Security-Policy", csp);

  const reponse = NextResponse.next({ request: { headers: enTetes } });
  reponse.headers.set("Content-Security-Policy", csp);
  return reponse;
}

export const config = {
  matcher: "/((?!_next/static|_next/image|favicon.ico).*)", // pas utile pour les fichiers fixes
};
